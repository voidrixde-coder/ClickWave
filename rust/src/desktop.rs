use crate::protocol;
use anyhow::{Context, Result, bail, ensure};
use base64::{Engine, engine::general_purpose::STANDARD};
use clickwave::{
    input::{Controller, Input},
    library::{Library, pack_file, referenced_files},
    profile::{Device, PRIVACY_VERSION, Profile, Settings, TERMS_VERSION},
    runtime::{self, Runtime},
};
use serde::Deserialize;
use serde_json::{Value, json};
use std::{
    fs,
    path::PathBuf,
    process::Command,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    time::{Duration, Instant},
};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy, EventLoopWindowTarget},
    platform::run_return::EventLoopExtRunReturn,
    window::{Icon, Window, WindowBuilder, WindowId},
};
use tray_icon::{
    MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent,
    menu::{CheckMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem},
};
use wry::{WebContext, WebView, WebViewBuilder, WebViewBuilderExtWindows};

const VERSION: &str = env!("CARGO_PKG_VERSION");
const LOGO: &[u8] = include_bytes!("../../assets/icon.png");

enum AppEvent {
    Request(WindowId, Request),
    Native(runtime::Event),
    Update(Value),
    InstallUpdate,
    Open,
    Toggle,
    Exit,
}

#[derive(Deserialize)]
struct Request {
    id: Option<u64>,
    method: String,
    #[serde(default)]
    args: Vec<Value>,
}

impl Request {
    fn arg(&self, index: usize) -> Result<&Value> {
        self.args.get(index).context("Missing request argument")
    }

    fn text(&self, index: usize) -> Result<&str> {
        self.arg(index)?.as_str().context("Expected text argument")
    }

    fn device(&self, index: usize) -> Result<Device> {
        Ok(serde_json::from_value(self.arg(index)?.clone())?)
    }
}

struct Surface {
    webview: WebView,
    _context: WebContext,
    window: Window,
}

impl Surface {
    fn dispatch(&self, channel: &str, value: Value) {
        self.run(format!("window.__cwEvent({}, {})", json!(channel), value));
    }

    fn reply(&self, id: u64, result: Result<Value>) {
        let (ok, value) = match result {
            Ok(value) => (true, value),
            Err(error) => (false, json!(error.to_string())),
        };
        self.run(format!("window.__cwReply({id},{ok},{value})"));
    }

    fn run(&self, script: String) {
        let _ = self.webview.evaluate_script(&script);
    }
}

struct Desktop {
    profile: Profile,
    root: PathBuf,
    library: Library,
    settings: Settings,
    runtime: Runtime,
    updates: updates::Updates,
    surface: Option<Surface>,
    connected: Arc<AtomicBool>,
    enabled_action: CheckMenuItem,
    route: String,
    ever_opened: bool,
    reopened: bool,
    close_at: Option<Instant>,
    exit_after_close: bool,
    menu_quit: bool,
}

pub fn run() -> Result<()> {
    let packaged = native::has_package_identity();
    if !packaged {
        native::app_model();
    }
    let profile = Profile::discover()?;
    let library = Library::discover(&profile)?;
    if std::env::args().any(|arg| arg == "--check-library") {
        let packs = library.catalog()?;
        let counts = packs
            .into_iter()
            .map(|(kind, packs)| (kind, packs.len()))
            .collect::<std::collections::BTreeMap<_, _>>();
        println!("{}", serde_json::to_string(&counts)?);
        return Ok(());
    }
    let settings = profile.read()?;
    let root = library
        .builtin
        .parent()
        .context("Missing ClickWave resources")?
        .canonicalize()?;
    let mut event_loop = EventLoopBuilder::with_user_event().build();
    let proxy = event_loop.create_proxy();
    let _instance = crate::desktop::native::Instance::acquire(&profile, proxy.clone())?;
    if _instance.is_none() {
        return Ok(());
    }
    let connected = Arc::new(AtomicBool::new(false));
    let sink = connected.clone();
    let input_proxy = proxy.clone();
    let runtime = Runtime::start(
        profile.clone(),
        library.clone(),
        settings.clone(),
        move |event| {
            if sink.load(Ordering::Relaxed) || matches!(event, runtime::Event::Enabled(_)) {
                let _ = input_proxy.send_event(AppEvent::Native(event));
            }
        },
    )?;
    let updates = if packaged {
        updates::Updates::store()
    } else {
        updates::Updates::new(
            profile.root.join("updates-rust"),
            settings.approved() && settings.setup_complete && settings.auto_updates,
            proxy.clone(),
        )?
    };

    let menu = Menu::new();
    let german = settings.lang.as_deref() != Some("en");
    let open = MenuItem::new(
        if german {
            "ClickWave öffnen"
        } else {
            "Open ClickWave"
        },
        true,
        None,
    );
    let enabled_action = CheckMenuItem::new(
        if german {
            "Sounds aktiv"
        } else {
            "Sounds enabled"
        },
        true,
        settings.enabled,
        None,
    );
    let exit = MenuItem::new(if german { "Beenden" } else { "Quit" }, true, None);
    menu.append_items(&[
        &open,
        &enabled_action,
        &PredefinedMenuItem::separator(),
        &exit,
    ])?;
    let pixels = logo(32)?;
    let _tray = TrayIconBuilder::new()
        .with_menu(Box::new(menu))
        .with_tooltip("ClickWave")
        .with_icon(tray_icon::Icon::from_rgba(pixels, 32, 32)?)
        .with_menu_on_left_click(false)
        .build()?;
    let menu_proxy = proxy.clone();
    let (open_id, toggle_id, exit_id) = (
        open.id().clone(),
        enabled_action.id().clone(),
        exit.id().clone(),
    );
    MenuEvent::set_event_handler(Some(Arc::new(move |event: MenuEvent| {
        let action = if event.id == open_id {
            AppEvent::Open
        } else if event.id == toggle_id {
            AppEvent::Toggle
        } else if event.id == exit_id {
            AppEvent::Exit
        } else {
            return;
        };
        let _ = menu_proxy.send_event(action);
    })));
    let tray_proxy = proxy.clone();
    TrayIconEvent::set_event_handler(Some(move |event| {
        if matches!(
            event,
            TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            }
        ) {
            let _ = tray_proxy.send_event(AppEvent::Open);
        }
    }));
    let mut app = Desktop {
        profile,
        library,
        root,
        settings,
        runtime,
        updates,
        connected,
        enabled_action,
        surface: None,
        route: String::new(),
        ever_opened: false,
        reopened: false,
        close_at: None,
        exit_after_close: false,
        menu_quit: false,
    };
    let hidden = std::env::args().any(|arg| arg == "--hidden");
    if !hidden || !app.settings.approved() || !app.settings.setup_complete {
        app.open(&event_loop, &proxy)?;
    }
    event_loop.run_return(|event, target, flow| {
        match event {
            Event::UserEvent(AppEvent::Open) => {
                if let Err(error) = app.open(target, &proxy) {
                    show_error(&format!("{error:#}"));
                }
            }
            Event::UserEvent(AppEvent::Toggle) => app.set_enabled(!app.settings.enabled),
            Event::UserEvent(AppEvent::Exit) => app.request_close(true),
            Event::UserEvent(AppEvent::Native(event)) => app.native(event),
            Event::UserEvent(AppEvent::Update(state)) => {
                if let Some(surface) = &app.surface {
                    surface.dispatch("update", state);
                }
            }
            Event::UserEvent(AppEvent::InstallUpdate) => {
                if app.settings.auto_updates {
                    let _ = app.install();
                }
            }
            Event::UserEvent(AppEvent::Request(window, request)) => {
                if app
                    .surface
                    .as_ref()
                    .is_some_and(|surface| surface.window.id() == window)
                {
                    let result = app.request(&request);
                    if let (Some(id), Some(surface)) = (request.id, &app.surface) {
                        surface.reply(id, result);
                    }
                }
            }
            Event::WindowEvent {
                window_id, event, ..
            } => {
                if let Some(surface) = app
                    .surface
                    .as_ref()
                    .filter(|surface| surface.window.id() == window_id)
                {
                    match event {
                        WindowEvent::CloseRequested => {
                            let exit = !app.settings.approved()
                                || !app.settings.setup_complete
                                || !app.settings.close_to_tray;
                            app.request_close(exit);
                        }
                        WindowEvent::Focused(focused) => {
                            if !focused {
                                app.runtime.camera_scroll(false);
                            }
                            surface.dispatch("visible", json!(!surface.window.is_minimized()));
                        }
                        WindowEvent::Resized(size) => {
                            surface.dispatch(
                                "visible",
                                json!(
                                    size.width > 0
                                        && size.height > 0
                                        && !surface.window.is_minimized()
                                ),
                            );
                        }
                        _ => {}
                    }
                }
            }
            _ => {}
        }
        if app
            .close_at
            .is_some_and(|deadline| deadline <= Instant::now())
        {
            app.finish_close();
        }
        if app.menu_quit {
            *flow = ControlFlow::Exit;
        } else {
            *flow = app
                .close_at
                .map_or(ControlFlow::Wait, ControlFlow::WaitUntil);
        }
    });
    Ok(())
}

impl Desktop {
    fn open(
        &mut self,
        target: &EventLoopWindowTarget<AppEvent>,
        proxy: &EventLoopProxy<AppEvent>,
    ) -> Result<()> {
        if let Some(surface) = &self.surface {
            surface.window.set_minimized(false);
            surface.window.set_focus();
            return Ok(());
        }
        let window = WindowBuilder::new()
            .with_title("ClickWave")
            .with_inner_size(LogicalSize::new(1100, 760))
            .with_min_inner_size(LogicalSize::new(360, 510))
            .with_visible(false)
            .with_window_icon(Some(Icon::from_rgba(logo(64)?, 64, 64)?))
            .build(target)?;
        let id = window.id();
        let root = self.root.clone();
        let library = self.library.clone();
        let mut context = WebContext::new(Some(self.profile.root.join("WebView2")));
        let url = format!("clickwave://localhost/renderer/index.html{}", self.route);
        let proxy = proxy.clone();
        let webview = WebViewBuilder::new_with_web_context(&mut context)
            .with_url(url)
            .with_https_scheme(true)
            .with_autoplay(true)
            .with_devtools(cfg!(debug_assertions))
            .with_navigation_handler(|url| protocol::trusted_url(&url))
            .with_initialization_script_for_main_only(include_str!("bridge.js"), true)
            .with_custom_protocol(protocol::SCHEME.to_owned(), move |_, request| {
                protocol::serve(&root, &library, request)
            })
            .with_ipc_handler(move |request| {
                if request.body().len() <= 17 * 1024 * 1024
                    && protocol::trusted_url(&request.uri().to_string())
                {
                    if let Ok(request) = serde_json::from_str(request.body()) {
                        let _ = proxy.send_event(AppEvent::Request(id, request));
                    }
                }
            })
            .build(&window)
            .context("Open ClickWave window using Microsoft Edge WebView2")?;
        self.reopened = self.ever_opened;
        self.ever_opened = true;
        self.connected.store(true, Ordering::Relaxed);
        window.set_visible(true);
        window.set_focus();
        self.surface = Some(Surface {
            webview,
            _context: context,
            window,
        });
        Ok(())
    }

    fn request_close(&mut self, exit: bool) {
        self.exit_after_close |= exit;
        if let Some(surface) = &self.surface {
            self.close_at = Some(Instant::now() + Duration::from_millis(750));
            surface.run("window.__cwPrepareClose()".into());
        } else {
            self.finish_close();
        }
    }

    fn finish_close(&mut self) {
        self.close_at = None;
        self.connected.store(false, Ordering::Relaxed);
        self.runtime.camera_scroll(false);
        self.surface.take();
        if self.exit_after_close {
            self.menu_quit = true;
        }
    }

    fn set_enabled(&mut self, enabled: bool) {
        self.settings.enabled = enabled;
        self.enabled_action.set_checked(enabled);
        self.runtime.enable(enabled);
        if let Some(surface) = &self.surface {
            surface.dispatch("enabled", json!(enabled));
        }
    }

    fn native(&mut self, event: runtime::Event) {
        match event {
            runtime::Event::Enabled(enabled) => self.set_enabled(enabled),
            runtime::Event::Input(input, played) => {
                if let (Some(surface), Some(message)) =
                    (&self.surface, input_message(input, played))
                {
                    surface.dispatch("input", message);
                }
            }
        }
    }

    fn request(&mut self, request: &Request) -> Result<Value> {
        match request.method.as_str() {
            "diag" => {
                let snapshot = self.runtime.snapshot.lock().unwrap();
                let setup = self.settings.approved();
                Ok(json!({
                    "hook": { "ok": setup && snapshot.input_error.is_none(), "error": snapshot.input_error, "keyboard": "scancode" },
                    "controller": { "ok": setup && snapshot.controller_error.is_none(), "error": snapshot.controller_error, "devices": devices(&snapshot.devices) },
                    "setupLanguage": std::env::args().find_map(|arg| arg.strip_prefix("--setup-lang=").map(str::to_owned)).filter(|lang| matches!(lang.as_str(), "en" | "de")),
                    "privacyVersion": PRIVACY_VERSION, "termsVersion": TERMS_VERSION, "platform": "win32",
                    "arch": "x64", "electron": null, "runtime": "Rust", "version": VERSION, "reopened": self.reopened,
                    "storeManaged": self.updates.is_store(),
                    "inputCount": snapshot.count, "playedCount": snapshot.played,
                    "userData": self.profile.root, "packsDir": self.library.user, "enabled": self.settings.enabled,
                }))
            }
            "settings:get" => Ok(serde_json::to_value(&self.settings)?),
            "settings:set" => {
                let next: Settings = serde_json::from_value(request.arg(0)?.clone())?;
                if !self.updates.is_store() && next.autostart != self.settings.autostart {
                    native::autostart(next.autostart)?;
                }
                self.settings = next;
                self.enabled_action.set_checked(self.settings.enabled);
                self.runtime.settings(self.settings.clone());
                self.updates.automatic(
                    self.settings.approved()
                        && self.settings.setup_complete
                        && self.settings.auto_updates,
                );
                Ok(json!(true))
            }
            "enabled:set" => {
                let enabled = request.arg(0)?.as_bool().context("Invalid enabled state")?;
                if enabled != self.settings.enabled {
                    self.set_enabled(enabled);
                }
                Ok(Value::Null)
            }
            "window:visible" => Ok(json!(
                self.surface
                    .as_ref()
                    .is_some_and(|surface| !surface.window.is_minimized())
            )),
            "window:close-ready" => {
                if self.close_at.is_some() {
                    self.finish_close();
                }
                Ok(Value::Null)
            }
            "window:route" => {
                let hash = request.text(0)?;
                if [
                    "#home",
                    "#library",
                    "#editor",
                    "#look",
                    "#settings",
                    "#controllers",
                    "#controllers/keyboard",
                    "#controllers/mouse",
                    "#controllers/controller",
                ]
                .contains(&hash)
                {
                    self.route = hash.into();
                }
                Ok(Value::Null)
            }
            "window:orbit" => {
                self.runtime
                    .camera_scroll(request.arg(0)?.as_bool().unwrap_or(false));
                Ok(Value::Null)
            }
            "packs:list" => Ok(serde_json::to_value(self.library.catalog()?)?),
            "packs:info" => {
                let (config, root) = self.library.pack(request.device(0)?, request.text(1)?)?;
                let names = referenced_files(&config)
                    .into_iter()
                    .filter(|name| pack_file(&root, name).is_ok())
                    .collect::<Vec<_>>();
                Ok(json!({ "config": config, "names": names }))
            }
            "packs:delete" => {
                let kind = request.device(0)?;
                let id = request.text(1)?;
                let existed = self.library.user.join(kind.id()).join(id).is_dir();
                self.library.delete_pack(kind, id)?;
                Ok(json!(existed))
            }
            "packs:import" => self.import(request.text(0)?),
            "packs:open-folder" => {
                fs::create_dir_all(&self.library.user)?;
                Command::new("explorer.exe")
                    .arg(&self.library.user)
                    .spawn()?;
                Ok(json!(true))
            }
            "sounds:save" => {
                let file = request.text(0)?;
                let encoded = request.text(1)?;
                ensure!(encoded.len() <= 16 * 1024 * 1024, "Sound exceeds 12 MB");
                let data = STANDARD.decode(encoded)?;
                Ok(serde_json::to_value(
                    self.library.store_sound(file, &data)?,
                )?)
            }
            "sounds:delete" => {
                let path = self.library.sound(request.text(0)?)?;
                if path.is_file() {
                    fs::remove_file(path)?;
                }
                Ok(json!(true))
            }
            "update:status" => Ok(self.updates.status()),
            "update:check" => {
                self.updates.check(true);
                Ok(self.updates.status())
            }
            "update:install" => {
                self.install()?;
                Ok(json!(true))
            }
            _ => bail!("Unknown ClickWave operation"),
        }
    }

    fn install(&mut self) -> Result<()> {
        self.updates.install()?;
        if let Some(surface) = &self.surface {
            surface.dispatch(
                "update",
                json!({ "phase": "installing", "current": VERSION }),
            );
        }
        self.request_close(true);
        Ok(())
    }

    fn import(&self, mode: &str) -> Result<Value> {
        let dialog = rfd::FileDialog::new();
        let selected = match mode {
            "zip" => dialog.add_filter("ZIP", &["zip"]).pick_file(),
            "folder" => dialog.pick_folder(),
            _ => bail!("Unknown sound-pack import format"),
        };
        let Some(path) = selected else {
            return Ok(json!({ "canceled": true }));
        };
        let (kind, pack) = if mode == "zip" {
            self.library.import_zip(&path)?
        } else {
            self.library.import_folder(&path)?
        };
        Ok(json!({ "kind": kind, "id": pack.id, "name": pack.name }))
    }
}

fn logo(size: u32) -> Result<Vec<u8>> {
    Ok(image::load_from_memory(LOGO)?
        .resize_exact(size, size, image::imageops::FilterType::Lanczos3)
        .into_rgba8()
        .into_raw())
}

fn devices(controllers: &[Controller]) -> Vec<Value> {
    controllers
        .iter()
        .map(|pad| json!({ "id": pad.id, "name": pad.name, "type": pad.family.name() }))
        .collect()
}

fn input_message(input: Input, played: bool) -> Option<Value> {
    let message = match input {
        Input::Key { code, down } => json!({ "t": if down { "kd" } else { "ku" }, "code": code }),
        Input::Mouse { key, down } => {
            let b = match key {
                "left" => 1,
                "right" => 2,
                "middle" => 3,
                "back" => 4,
                "forward" => 5,
                _ => return None,
            };
            json!({ "t": if down { "md" } else { "mu" }, "b": b })
        }
        Input::Wheel(dir) => json!({ "t": "wh", "dir": dir }),
        Input::Button { id, key, down } => {
            json!({ "t": "gb", "id": id, "button": key, "down": down })
        }
        Input::Axis { id, axis, value } => {
            let name = [
                "leftStickX",
                "leftStickY",
                "rightStickX",
                "rightStickY",
                "leftTrigger",
                "rightTrigger",
            ]
            .get(axis)?;
            json!({ "t": "ga", "id": id, "axis": name, "value": value })
        }
        Input::Devices(list) => json!({ "t": "gp", "devices": devices(&list) }),
        Input::Toggle | Input::Unavailable(..) => return None,
    };
    let mut message = message;
    message["native"] = json!(true);
    message["played"] = json!(played);
    Some(message)
}

pub fn show_error(message: &str) {
    let _ = rfd::MessageDialog::new()
        .set_title("ClickWave")
        .set_description(message)
        .set_level(rfd::MessageLevel::Error)
        .show();
}

mod native;
mod updates;
