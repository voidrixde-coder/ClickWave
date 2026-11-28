use super::{Controller, Family, Input};
use crate::profile::Device;
use anyhow::{Context, Result, ensure};
use libloading::Library;
use std::{
    collections::{BTreeMap, BTreeSet},
    ffi::{CStr, c_char, c_void},
    path::PathBuf,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
        mpsc::Sender,
    },
    thread,
    time::{Duration, Instant},
};

const BUTTONS: [(i32, &str); 19] = [
    (0, "south"),
    (1, "east"),
    (2, "west"),
    (3, "north"),
    (4, "back"),
    (5, "guide"),
    (6, "start"),
    (7, "leftStick"),
    (8, "rightStick"),
    (9, "leftShoulder"),
    (10, "rightShoulder"),
    (11, "dpadUp"),
    (12, "dpadDown"),
    (13, "dpadLeft"),
    (14, "dpadRight"),
    (16, "paddle1"),
    (17, "paddle2"),
    (18, "paddle3"),
    (19, "paddle4"),
];

pub struct Controllers {
    stop: Arc<AtomicBool>,
    worker: Option<thread::JoinHandle<()>>,
}

impl Controllers {
    pub fn spawn(sender: Sender<Input>) -> Result<Self> {
        let stop = Arc::new(AtomicBool::new(false));
        let running = stop.clone();
        let worker = thread::Builder::new()
            .name("clickwave-controller".into())
            .spawn(move || {
                if let Err(error) = run(&sender, &running) {
                    let _ = sender.send(Input::Unavailable(Device::Controller, error.to_string()));
                }
            })?;
        Ok(Self {
            stop,
            worker: Some(worker),
        })
    }
}

impl Drop for Controllers {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
        if let Some(worker) = self.worker.take() {
            let _ = worker.join();
        }
    }
}

type Handle = *mut c_void;
type SetHint = unsafe extern "C" fn(*const c_char, *const c_char) -> i32;
type Init = unsafe extern "C" fn(u32) -> i32;
type Quit = unsafe extern "C" fn(u32);
type GetCount = unsafe extern "C" fn() -> i32;
type DeviceIndex = unsafe extern "C" fn(i32) -> i32;
type Update = unsafe extern "C" fn();
type Open = unsafe extern "C" fn(i32) -> Handle;
type Close = unsafe extern "C" fn(Handle);
type Vendor = unsafe extern "C" fn(Handle) -> u16;
type Name = unsafe extern "C" fn(Handle) -> *const c_char;
type Button = unsafe extern "C" fn(Handle, i32) -> u8;
type Axis = unsafe extern "C" fn(Handle, i32) -> i16;
type Joystick = unsafe extern "C" fn(Handle) -> Handle;

struct Sdl {
    _library: Library,
    set_hint: SetHint,
    init: Init,
    quit: Quit,
    count: GetCount,
    instance: DeviceIndex,
    standard: DeviceIndex,
    update: Update,
    open: Open,
    close: Close,
    vendor: Vendor,
    name: Name,
    buttons: Button,
    axes: Axis,
    joystick: Joystick,
    joystick_button: Button,
}

impl Sdl {
    fn load(path: PathBuf) -> Result<Self> {
        // The installer supplies SDL next to the executable. Source builds resolve
        // the exact DLL shipped by the existing Windows controller dependency.
        let library = unsafe { Library::new(path.canonicalize()?) }?;
        unsafe {
            macro_rules! sym {
                ($name:literal) => {
                    *library.get(concat!($name, "\0").as_bytes())?
                };
            }
            Ok(Self {
                set_hint: sym!("SDL_SetHint"),
                init: sym!("SDL_InitSubSystem"),
                quit: sym!("SDL_QuitSubSystem"),
                count: sym!("SDL_NumJoysticks"),
                instance: sym!("SDL_JoystickGetDeviceInstanceID"),
                standard: sym!("SDL_IsGameController"),
                update: sym!("SDL_GameControllerUpdate"),
                open: sym!("SDL_GameControllerOpen"),
                close: sym!("SDL_GameControllerClose"),
                vendor: sym!("SDL_GameControllerGetVendor"),
                name: sym!("SDL_GameControllerName"),
                buttons: sym!("SDL_GameControllerGetButton"),
                axes: sym!("SDL_GameControllerGetAxis"),
                joystick: sym!("SDL_GameControllerGetJoystick"),
                joystick_button: sym!("SDL_JoystickGetButton"),
                _library: library,
            })
        }
    }
}

struct Pad {
    handle: Handle,
    info: Controller,
    held: BTreeSet<&'static str>,
    axes: [f32; 6],
}

fn run(sender: &Sender<Input>, stop: &AtomicBool) -> Result<()> {
    let exe = std::env::current_exe()?;
    let packaged = exe
        .parent()
        .context("Missing application folder")?
        .join("SDL2.dll");
    let dev_path = exe
        .ancestors()
        .skip(1)
        .map(|root| root.join("node_modules/@kmamal/sdl/dist/SDL2.dll"))
        .find(|path| path.is_file());
    let path = if packaged.is_file() {
        packaged
    } else {
        dev_path.context("SDL2 controller library is missing")?
    };
    let sdl = Sdl::load(path)?;
    let flags = 0x2000; // SDL_INIT_GAMECONTROLLER also initializes joysticks.
    unsafe {
        (sdl.set_hint)(
            c"SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS".as_ptr(),
            c"1".as_ptr(),
        );
        (sdl.set_hint)(
            c"SDL_GAMECONTROLLER_USE_BUTTON_LABELS".as_ptr(),
            c"0".as_ptr(),
        );
        ensure!(
            (sdl.init)(flags) == 0,
            "SDL could not initialize controller input"
        );
    }
    let mut pads = BTreeMap::new();
    let mut next_scan = Instant::now();
    while !stop.load(Ordering::Relaxed) {
        let now = Instant::now();
        unsafe {
            (sdl.update)();
        }
        if now >= next_scan {
            scan(&sdl, &mut pads, sender);
            next_scan = now + Duration::from_millis(250);
        }
        for pad in pads.values_mut() {
            poll(&sdl, pad, sender);
        }
        thread::sleep(Duration::from_millis(if pads.is_empty() { 125 } else { 8 }));
    }
    unsafe {
        for pad in pads.values() {
            (sdl.close)(pad.handle);
        }
        (sdl.quit)(flags);
    }
    Ok(())
}

fn scan(sdl: &Sdl, pads: &mut BTreeMap<i32, Pad>, sender: &Sender<Input>) {
    let mut changed = false;
    unsafe {
        let present = (0..(sdl.count)())
            .filter(|&index| (sdl.standard)(index) != 0)
            .map(|index| ((sdl.instance)(index), index))
            .filter(|(id, _)| *id >= 0)
            .collect::<BTreeMap<_, _>>();
        pads.retain(|id, pad| {
            if present.contains_key(id) {
                true
            } else {
                (sdl.close)(pad.handle);
                changed = true;
                false
            }
        });
        for (id, index) in present {
            if pads.contains_key(&id) {
                continue;
            }
            let handle = (sdl.open)(index);
            if handle.is_null() {
                continue;
            }
            let name_ptr = (sdl.name)(handle);
            let name = if name_ptr.is_null() {
                "Controller".into()
            } else {
                CStr::from_ptr(name_ptr).to_string_lossy().into_owned()
            };
            let family = Family::detect((sdl.vendor)(handle), &name);
            pads.insert(
                id,
                Pad {
                    handle,
                    info: Controller { id, name, family },
                    held: BTreeSet::new(),
                    axes: [0.0; 6],
                },
            );
            changed = true;
        }
    }
    if changed {
        let _ = sender.send(Input::Devices(
            pads.values().map(|pad| pad.info.clone()).collect(),
        ));
    }
}

fn poll(sdl: &Sdl, pad: &mut Pad, sender: &Sender<Input>) {
    unsafe {
        let id = pad.info.id;
        for (index, key) in BUTTONS {
            let down = (sdl.buttons)(pad.handle, index) != 0;
            let changed = if down {
                pad.held.insert(key)
            } else {
                pad.held.remove(key)
            };
            if changed {
                let _ = sender.send(Input::Button { id, key, down });
            }
        }
        for axis in 0..6 {
            let raw = f32::from((sdl.axes)(pad.handle, axis as i32));
            let mut value = if axis >= 4 {
                raw.max(0.0) / 32767.0
            } else {
                raw / 32768.0
            };
            if axis >= 4 && pad.info.family == Family::Nintendo {
                let joy = (sdl.joystick)(pad.handle);
                if !joy.is_null() && (sdl.joystick_button)(joy, 18 + (axis as i32 - 4)) != 0 {
                    value = 1.0;
                }
            }
            let value = if value.abs() < 0.012 {
                0.0
            } else {
                (value * 200.0).round() / 200.0
            };
            if value != pad.axes[axis] {
                pad.axes[axis] = value;
                let _ = sender.send(Input::Axis { id, axis, value });
            }
        }
    }
}

#[cfg(all(test, windows))]
mod tests {
    use super::*;

    #[repr(C)]
    struct VirtualPad {
        version: u16,
        kind: u16,
        axes: u16,
        buttons: u16,
        hats: u16,
        vendor: u16,
        product: u16,
        padding: u16,
        button_mask: u32,
        axis_mask: u32,
        name: *const c_char,
        callbacks: [*mut c_void; 7],
    }

    #[test]
    fn switch_triggers_are_independent_and_include_digital_binding() -> Result<()> {
        let project = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("..");
        let path = std::env::var_os("CLICKWAVE_TEST_SDL")
            .map(PathBuf::from)
            .unwrap_or_else(|| project.join("node_modules/@kmamal/sdl/dist/SDL2.dll"));
        let sdl = Sdl::load(path)?;
        unsafe {
            let attach = sdl
                ._library
                .get::<unsafe extern "C" fn(*const VirtualPad) -> i32>(
                    b"SDL_JoystickAttachVirtualEx\0",
                )?;
            let detach = sdl
                ._library
                .get::<unsafe extern "C" fn(i32) -> i32>(b"SDL_JoystickDetachVirtual\0")?;
            let set_axis = sdl
                ._library
                .get::<unsafe extern "C" fn(Handle, i32, i16) -> i32>(
                    b"SDL_JoystickSetVirtualAxis\0",
                )?;
            let set_button = sdl
                ._library
                .get::<unsafe extern "C" fn(Handle, i32, u8) -> i32>(
                    b"SDL_JoystickSetVirtualButton\0",
                )?;
            assert_eq!((sdl.init)(0x2000), 0);
            let raw = VirtualPad {
                version: 1,
                kind: 1,
                axes: 6,
                buttons: 20,
                hats: 0,
                vendor: 0x057e,
                product: 0x2009,
                padding: 0,
                button_mask: (1 << 20) - 1,
                axis_mask: (1 << 6) - 1,
                name: c"QA Switch Pro Controller".as_ptr(),
                callbacks: [std::ptr::null_mut(); 7],
            };
            let index = attach(&raw);
            assert!(index >= 0);
            let id = (sdl.instance)(index);
            let handle = (sdl.open)(index);
            assert!(!handle.is_null());
            let joy = (sdl.joystick)(handle);
            assert!(!joy.is_null());
            let mut pad = Pad {
                handle,
                info: Controller {
                    id,
                    name: "QA Switch".into(),
                    family: Family::Nintendo,
                },
                held: BTreeSet::new(),
                axes: [0.0; 6],
            };
            let (tx, rx) = std::sync::mpsc::channel();
            assert_eq!(set_axis(joy, 4, i16::MIN), 0);
            assert_eq!(set_axis(joy, 5, i16::MIN), 0);
            (sdl.update)();
            poll(&sdl, &mut pad, &tx);
            assert_eq!(pad.axes[4..], [0.0, 0.0]);
            assert_eq!(set_axis(joy, 4, i16::MAX), 0);
            (sdl.update)();
            poll(&sdl, &mut pad, &tx);
            assert_eq!(pad.axes[4..], [1.0, 0.0]);
            assert!(rx.try_iter().any(|event| matches!(
                event,
                Input::Axis {
                    axis: 4,
                    value: 1.0,
                    ..
                }
            )));
            assert_eq!(set_axis(joy, 4, i16::MIN), 0);
            assert_eq!(set_button(joy, 19, 1), 0);
            (sdl.update)();
            poll(&sdl, &mut pad, &tx);
            assert_eq!(pad.axes[4..], [0.0, 1.0]);
            assert_eq!(set_button(joy, 19, 0), 0);
            (sdl.update)();
            poll(&sdl, &mut pad, &tx);
            assert_eq!(pad.axes[4..], [0.0, 0.0]);
            (sdl.close)(handle);
            assert_eq!(detach(index), 0);
            (sdl.quit)(0x2000);
        }
        Ok(())
    }
}
