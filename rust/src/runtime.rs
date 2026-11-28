use crate::{
    audio::Audio,
    input::{Controller, Input, axis_buttons, controller::Controllers},
    library::Library,
    profile::{Device, Profile, Settings},
};
use anyhow::{Context, Result};
use std::{
    collections::{BTreeMap, BTreeSet},
    sync::{
        Arc, Mutex,
        mpsc::{self, Receiver, Sender},
    },
    thread,
    time::{Duration, Instant},
};

#[derive(Clone, Debug, Default)]
pub struct Snapshot {
    pub held_keys: BTreeSet<u16>,
    pub held_mouse: BTreeSet<&'static str>,
    pub held_pad: BTreeMap<i32, BTreeSet<&'static str>>,
    pub axes: BTreeMap<i32, [f32; 6]>,
    pub devices: Vec<Controller>,
    pub active: Option<i32>,
    pub count: usize,
    pub played: usize,
    pub input_error: Option<String>,
    pub controller_error: Option<String>,
    pub audio_error: Option<String>,
    pub notice: Option<String>,
    pub enabled: bool,
    pub ready: bool,
}

enum Command {
    Settings(Box<Settings>),
    Toggle(bool),
    CameraScroll(bool),
    Exit,
}

pub enum Event {
    Input(Input, bool),
    Enabled(bool),
}

pub struct Runtime {
    tx: Sender<Command>,
    pub snapshot: Arc<Mutex<Snapshot>>,
    worker: Option<thread::JoinHandle<()>>,
}

impl Runtime {
    pub fn start(
        profile: Profile,
        library: Library,
        settings: Settings,
        report: impl Fn(Event) + Send + 'static,
    ) -> Result<Self> {
        let (tx, rx) = mpsc::channel();
        let snapshot = Arc::new(Mutex::new(Snapshot {
            enabled: settings.enabled,
            ..Default::default()
        }));
        let worker_state = snapshot.clone();
        let worker = thread::Builder::new()
            .name("clickwave-sound".into())
            .spawn(move || {
                run(rx, worker_state, profile, library, settings, report);
            })?;
        Ok(Self {
            tx,
            snapshot,
            worker: Some(worker),
        })
    }

    pub fn settings(&self, settings: Settings) {
        let _ = self.tx.send(Command::Settings(Box::new(settings)));
    }

    pub fn enable(&self, enabled: bool) {
        let _ = self.tx.send(Command::Toggle(enabled));
    }

    pub fn camera_scroll(&self, active: bool) {
        let _ = self.tx.send(Command::CameraScroll(active));
    }
}

impl Drop for Runtime {
    fn drop(&mut self) {
        let _ = self.tx.send(Command::Exit);
        if let Some(worker) = self.worker.take() {
            let _ = worker.join();
        }
    }
}

struct Engine {
    snapshot: Arc<Mutex<Snapshot>>,
    library: Library,
    profile: Profile,
    audio: Audio,
    settings: Settings,
    input: Sender<Input>,
    #[cfg(windows)]
    hooks: Option<crate::input::windows::Hooks>,
    controllers: Option<Controllers>,
    wheel_at: Option<Instant>,
    camera_scroll: bool,
    dirty_at: Option<Instant>,
}

fn run(
    commands: Receiver<Command>,
    snapshot: Arc<Mutex<Snapshot>>,
    profile: Profile,
    library: Library,
    settings: Settings,
    report: impl Fn(Event),
) {
    let (input, events) = mpsc::channel();
    let mut engine = Engine {
        snapshot,
        library,
        profile,
        settings,
        input,
        audio: Audio::new(),
        wheel_at: None,
        camera_scroll: false,
        dirty_at: None,
        #[cfg(windows)]
        hooks: None,
        controllers: None,
    };
    engine.initialize();
    loop {
        while let Ok(command) = commands.try_recv() {
            if !engine.command(command) {
                engine.persist();
                return;
            }
        }
        if engine
            .dirty_at
            .is_some_and(|instant| instant.elapsed() >= Duration::from_millis(400))
        {
            engine.persist();
        }
        if let Ok(event) = events.recv_timeout(Duration::from_millis(18)) {
            let before = engine.snapshot.lock().unwrap().played;
            engine.input(event.clone());
            let state = engine.snapshot.lock().unwrap();
            if matches!(event, Input::Toggle) {
                report(Event::Enabled(state.enabled));
            } else {
                report(Event::Input(event, state.played > before));
            }
        }
    }
}

impl Engine {
    fn initialize(&mut self) {
        if self.settings.approved() {
            if let Err(error) = self.audio.open() {
                self.snapshot.lock().unwrap().audio_error = Some(error.to_string());
            }
            for device in Device::ALL {
                if let Err(error) =
                    self.audio
                        .load(&self.library, device, self.settings.pack(device))
                {
                    self.set_notice(error.to_string());
                }
            }
            for (&kind, slots) in &self.settings.map {
                for (key, assignment) in slots {
                    if let Err(error) =
                        self.audio
                            .set_assignment(&self.library, kind, key, Some(assignment))
                    {
                        self.set_notice(error.to_string());
                    }
                }
            }
            #[cfg(windows)]
            if self.hooks.is_none() {
                match crate::input::windows::Hooks::start(self.input.clone()) {
                    Ok(hooks) => self.hooks = Some(hooks),
                    Err(error) => {
                        self.snapshot.lock().unwrap().input_error = Some(error.to_string())
                    }
                }
            }
            if self.controllers.is_none() {
                match Controllers::spawn(self.input.clone()) {
                    Ok(controllers) => self.controllers = Some(controllers),
                    Err(error) => {
                        self.snapshot.lock().unwrap().controller_error = Some(error.to_string())
                    }
                }
            }
        }
        self.snapshot.lock().unwrap().ready = true;
    }

    fn command(&mut self, command: Command) -> bool {
        match command {
            Command::Settings(next) => {
                let started = self.settings.approved();
                let previous = std::mem::replace(&mut self.settings, *next);
                self.snapshot.lock().unwrap().enabled = self.settings.enabled;
                self.dirty_at = Some(Instant::now());
                if !started && self.settings.approved() {
                    self.initialize();
                }
                if started && !self.settings.approved() {
                    #[cfg(windows)]
                    {
                        self.hooks = None;
                    }
                    self.controllers = None;
                    self.audio = Audio::new();
                }
                if started && self.settings.approved() {
                    self.sync_audio(&previous);
                }
            }
            Command::Toggle(enabled) => {
                self.settings.enabled = enabled;
                self.snapshot.lock().unwrap().enabled = enabled;
                self.dirty_at = Some(Instant::now());
            }
            Command::CameraScroll(active) => self.camera_scroll = active,
            Command::Exit => return false,
        }
        true
    }

    fn sync_audio(&mut self, previous: &Settings) {
        for device in Device::INPUTS {
            if previous.pack(device) != self.settings.pack(device) {
                if let Err(error) =
                    self.audio
                        .load(&self.library, device, self.settings.pack(device))
                {
                    self.set_notice(error.to_string());
                }
            }
            let before = previous.map.get(&device);
            let after = self.settings.map.get(&device);
            let keys = before
                .into_iter()
                .flat_map(|slots| slots.keys())
                .chain(after.into_iter().flat_map(|slots| slots.keys()))
                .collect::<BTreeSet<_>>();
            for key in keys {
                let old = before.and_then(|slots| slots.get(key));
                let next = after.and_then(|slots| slots.get(key));
                if old != next {
                    if let Err(error) = self.audio.set_assignment(&self.library, device, key, next)
                    {
                        self.set_notice(error.to_string());
                    }
                }
            }
        }
    }

    fn persist(&mut self) {
        if self.dirty_at.take().is_some() {
            if let Err(error) = self
                .profile
                .save(&self.settings)
                .context("Save ClickWave settings")
            {
                self.set_notice(error.to_string());
            }
        }
    }

    fn set_notice(&self, notice: String) {
        self.snapshot.lock().unwrap().notice = Some(notice);
    }

    fn input(&mut self, event: Input) {
        match event {
            Input::Key { code, down } => {
                let mut state = self.snapshot.lock().unwrap();
                let changed = if down {
                    state.held_keys.insert(code)
                } else {
                    state.held_keys.remove(&code)
                };
                drop(state);
                if changed {
                    self.play(Device::Keyboard, &code.to_string(), down, 0);
                }
            }
            Input::Mouse { key, down } => {
                let mut state = self.snapshot.lock().unwrap();
                if down {
                    state.held_mouse.insert(key);
                } else {
                    state.held_mouse.remove(key);
                }
                drop(state);
                self.play(Device::Mouse, key, down, 0);
            }
            Input::Wheel(direction) => {
                let now = Instant::now();
                if !self.camera_scroll
                    && direction != 0
                    && self.wheel_at.is_none_or(|instant| {
                        now.duration_since(instant) >= Duration::from_millis(60)
                    })
                {
                    self.wheel_at = Some(now);
                    self.play(Device::Mouse, "wheel", true, direction);
                }
            }
            Input::Button { id, key, down } => self.controller(id, key, down),
            Input::Axis { id, axis, value } => {
                self.snapshot.lock().unwrap().axes.entry(id).or_default()[axis] = value;
                for &(key, direction) in axis_buttons(axis) {
                    let held = self
                        .snapshot
                        .lock()
                        .unwrap()
                        .held_pad
                        .get(&id)
                        .is_some_and(|held| held.contains(key));
                    let threshold = if held { 0.42 } else { 0.60 };
                    self.controller(id, key, value * direction >= threshold);
                }
            }
            Input::Devices(devices) => {
                let ids = devices
                    .iter()
                    .map(|device| device.id)
                    .collect::<BTreeSet<_>>();
                let mut state = self.snapshot.lock().unwrap();
                state.held_pad.retain(|id, _| ids.contains(id));
                state.axes.retain(|id, _| ids.contains(id));
                if state.active.is_none_or(|id| !ids.contains(&id)) {
                    state.active = devices.first().map(|device| device.id);
                }
                state.devices = devices;
            }
            Input::Toggle => {
                self.settings.enabled = !self.settings.enabled;
                self.snapshot.lock().unwrap().enabled = self.settings.enabled;
                self.dirty_at = Some(Instant::now());
            }
            Input::Unavailable(device, error) => {
                let mut state = self.snapshot.lock().unwrap();
                if device == Device::Controller {
                    state.controller_error = Some(error);
                } else {
                    state.input_error = Some(error);
                }
            }
        }
    }

    fn controller(&mut self, id: i32, key: &'static str, down: bool) {
        let mut state = self.snapshot.lock().unwrap();
        let held = state.held_pad.entry(id).or_default();
        let changed = if down {
            held.insert(key)
        } else {
            held.remove(key)
        };
        if changed && down {
            state.active = Some(id);
        }
        drop(state);
        if changed {
            self.play(Device::Controller, key, down, 0);
        }
    }

    fn play(&mut self, kind: Device, key: &str, down: bool, wheel: i8) {
        let played = self.audio.play(&self.settings, kind, key, !down, wheel);
        if down || played {
            let mut state = self.snapshot.lock().unwrap();
            state.played += usize::from(played);
            state.count += usize::from(down);
        }
    }
}
