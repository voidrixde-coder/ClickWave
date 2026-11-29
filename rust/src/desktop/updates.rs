use super::{AppEvent, VERSION};
use anyhow::{Context, Result, bail, ensure};
use semver::Version;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::{self, Read, Write},
    path::{Path, PathBuf},
    process::Command,
    ptr::{null, null_mut},
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
        mpsc,
    },
    thread,
    time::Duration,
};
use tao::event_loop::EventLoopProxy;
use url::Url;
use windows_sys::Win32::Networking::WinHttp::*;

const FEED: &str = "https://api.github.com/repos/voidrixde-coder/ClickWave/releases/latest";
const MAX_INSTALLER: u64 = 512 * 1024 * 1024;

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    assets: Vec<Asset>,
}

#[derive(Deserialize)]
struct Asset {
    name: String,
    size: u64,
    digest: Option<String>,
    browser_download_url: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
struct Pending {
    version: Version,
    sha256: String,
    size: u64,
}

pub struct Updates {
    state: Arc<Mutex<Value>>,
    github: Option<GitHubUpdates>,
}

struct GitHubUpdates {
    root: PathBuf,
    automatic: Arc<AtomicBool>,
    request: mpsc::SyncSender<bool>,
}

impl Updates {
    pub fn store() -> Self {
        Self {
            state: Arc::new(Mutex::new(json!({ "phase": "store", "current": VERSION }))),
            github: None,
        }
    }

    pub fn is_store(&self) -> bool {
        self.github.is_none()
    }

    pub fn new(root: PathBuf, automatic: bool, proxy: EventLoopProxy<AppEvent>) -> Result<Self> {
        let state = Arc::new(Mutex::new(json!({ "phase": "idle", "current": VERSION })));
        let auto = Arc::new(AtomicBool::new(automatic));
        let (request, rx) = mpsc::sync_channel(1);
        let worker_state = state.clone();
        let worker_root = root.clone();
        let worker_auto = auto.clone();
        thread::Builder::new().name("clickwave-updates".into()).spawn(move || {
            let report = |value: Value| {
                *worker_state.lock().unwrap() = value.clone();
                let _ = proxy.send_event(AppEvent::Update(value));
            };
            if worker_auto.load(Ordering::Relaxed) {
                if let Ok(pending) = pending(&worker_root) {
                    report(json!({ "phase": "ready", "current": VERSION, "version": pending.version }));
                    let _ = proxy.send_event(AppEvent::InstallUpdate);
                } else {
                    check(&worker_root, false, &report);
                }
            }
            loop {
                match rx.recv_timeout(Duration::from_secs(120)) {
                    Ok(manual) => check(&worker_root, manual, &report),
                    Err(mpsc::RecvTimeoutError::Timeout) if worker_auto.load(Ordering::Relaxed) => check(&worker_root, false, &report),
                    Err(mpsc::RecvTimeoutError::Timeout) => (),
                    Err(mpsc::RecvTimeoutError::Disconnected) => return,
                }
            }
        })?;
        Ok(Self {
            state,
            github: Some(GitHubUpdates {
                root,
                automatic: auto,
                request,
            }),
        })
    }

    pub fn status(&self) -> Value {
        self.state.lock().unwrap().clone()
    }

    pub fn automatic(&self, value: bool) {
        let Some(github) = &self.github else { return };
        if value && !github.automatic.swap(value, Ordering::Relaxed) {
            self.check(false);
        } else if !value {
            github.automatic.store(false, Ordering::Relaxed);
        }
    }

    pub fn check(&self, manual: bool) {
        if let Some(github) = &self.github {
            let _ = github.request.try_send(manual);
        }
    }

    pub fn install(&self) -> Result<()> {
        let github = self.github.as_ref().context("Updates are managed by Microsoft Store")?;
        let update = pending(&github.root)?;
        Command::new(github.root.join(installer_name(&update.version)))
            .arg("/S")
            .arg("/RESTART")
            .arg(format!("/WAITPID={}", std::process::id()))
            .spawn()
            .context("Open ClickWave update installer")?;
        Ok(())
    }
}

fn check(root: &Path, manual: bool, report: &impl Fn(Value)) {
    report(json!({ "phase": "checking", "current": VERSION, "manual": manual }));
    let finished = || -> Result<_> {
        let mut response = HttpResponse::get(FEED)?;
        let mut data = Vec::new();
        (&mut response)
            .take(2 * 1024 * 1024)
            .read_to_end(&mut data)?;
        let feed: Release = serde_json::from_slice(&data)?;
        let tag = feed.tag_name.strip_prefix('v').unwrap_or(&feed.tag_name);
        let version = Version::parse(tag)?;
        if version <= Version::parse(VERSION)? || !version.pre.is_empty() {
            return Ok(json!({ "phase": "current", "current": VERSION, "manual": manual }));
        }
        let artifact = installer_name(&version);
        let asset = feed
            .assets
            .into_iter()
            .find(|asset| asset.name == artifact)
            .context("Windows installer missing from release")?;
        let sha256 = asset
            .digest
            .and_then(|hash| hash.strip_prefix("sha256:").map(str::to_owned))
            .filter(|hash| hash.len() == 64 && hash.bytes().all(|byte| byte.is_ascii_hexdigit()))
            .context("GitHub installer checksum missing")?;
        ensure!(
            asset.size > 0 && asset.size <= MAX_INSTALLER,
            "Unexpected installer size"
        );
        let expected = format!(
            "https://github.com/voidrixde-coder/ClickWave/releases/download/{}/{artifact}",
            feed.tag_name
        );
        ensure!(
            asset.browser_download_url == expected,
            "Unexpected download URL"
        );
        report(
            json!({ "phase": "available", "current": VERSION, "version": version, "manual": manual }),
        );
        if let Ok(existing) = pending(root) {
            if existing.version == version && existing.sha256 == sha256 {
                return Ok(
                    json!({ "phase": "ready", "current": VERSION, "version": version, "manual": manual }),
                );
            }
        }
        fs::create_dir_all(root)?;
        let mut incoming = HttpResponse::get(&asset.browser_download_url)?;
        let mut temporary = tempfile::NamedTempFile::new_in(root)?;
        let mut digest = Sha256::new();
        let mut copied = 0;
        let mut progress = 0;
        let mut chunk = [0; 64 * 1024];
        loop {
            let len = incoming.read(&mut chunk)?;
            if len == 0 {
                break;
            }
            copied += len as u64;
            ensure!(copied <= asset.size, "Installer exceeds expected size");
            let bytes = &chunk[..len];
            digest.update(bytes);
            temporary.write_all(bytes)?;
            let percent = (copied * 100 / asset.size).min(99);
            if percent > progress {
                progress = percent;
                report(
                    json!({ "phase": "downloading", "current": VERSION, "version": version, "percent": percent, "manual": manual }),
                );
            }
        }
        ensure!(
            copied == asset.size
                && format!("{:x}", digest.finalize()).eq_ignore_ascii_case(&sha256),
            "Installer checksum does not match GitHub"
        );
        temporary.as_file().sync_all()?;
        temporary.persist(root.join(artifact))?;
        let mut marker = tempfile::NamedTempFile::new_in(root)?;
        serde_json::to_writer(
            &mut marker,
            &Pending {
                version: version.clone(),
                sha256,
                size: copied,
            },
        )?;
        marker.as_file().sync_all()?;
        marker.persist(root.join("pending.json"))?;
        Ok(json!({ "phase": "ready", "current": VERSION, "version": version, "manual": manual }))
    };
    report(
        finished()
            .unwrap_or_else(|_| json!({ "phase": "error", "current": VERSION, "manual": manual })),
    );
}

fn installer_name(version: &Version) -> String {
    format!("ClickWave-{version}-Windows-x64.exe")
}

fn pending(root: &Path) -> Result<Pending> {
    let result: Pending = clickwave::profile::read_json(&root.join("pending.json"))?;
    ensure!(
        result.version > Version::parse(VERSION)? && result.version.pre.is_empty(),
        "Update version is not newer"
    );
    ensure!(
        result.size > 0 && result.size <= MAX_INSTALLER,
        "Invalid update size"
    );
    let mut file = fs::File::open(root.join(installer_name(&result.version)))?;
    ensure!(
        file.metadata()?.len() == result.size,
        "Cached installer size changed"
    );
    let mut digest = Sha256::new();
    io::copy(&mut file, &mut digest)?;
    ensure!(
        format!("{:x}", digest.finalize()).eq_ignore_ascii_case(&result.sha256),
        "Cached installer checksum changed"
    );
    Ok(result)
}

struct Handle(*mut std::ffi::c_void);

impl Handle {
    fn new(raw: *mut std::ffi::c_void) -> io::Result<Self> {
        if raw.is_null() {
            Err(io::Error::last_os_error())
        } else {
            Ok(Self(raw))
        }
    }
}

impl Drop for Handle {
    fn drop(&mut self) {
        unsafe {
            WinHttpCloseHandle(self.0);
        }
    }
}

struct HttpResponse {
    request: Handle,
    _connection: Handle,
    _session: Handle,
}

impl HttpResponse {
    fn get(address: &str) -> Result<Self> {
        let mut url = Url::parse(address)?;
        for _ in 0..5 {
            let host = url.host_str().context("Updater URL has no host")?;
            ensure!(
                url.scheme() == "https"
                    && url.port_or_known_default() == Some(443)
                    && matches!(
                        host,
                        "api.github.com"
                            | "github.com"
                            | "release-assets.githubusercontent.com"
                            | "objects.githubusercontent.com"
                    ),
                "Unexpected update server"
            );
            let host = wide(host);
            let path = match url.query() {
                Some(q) => format!("{}?{q}", url.path()),
                None => url.path().into(),
            };
            let path = wide(&path);
            let name = wide(&format!("ClickWave/{VERSION}"));
            unsafe {
                let session = Handle::new(WinHttpOpen(
                    name.as_ptr(),
                    WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
                    null(),
                    null(),
                    0,
                ))?;
                WinHttpSetTimeouts(session.0, 5000, 8000, 10000, 25000);
                let connection = Handle::new(WinHttpConnect(session.0, host.as_ptr(), 443, 0))?;
                let request = Handle::new(WinHttpOpenRequest(
                    connection.0,
                    wide("GET").as_ptr(),
                    path.as_ptr(),
                    null(),
                    null(),
                    null(),
                    WINHTTP_FLAG_SECURE,
                ))?;
                let redirect = WINHTTP_OPTION_REDIRECT_POLICY_NEVER;
                checked(WinHttpSetOption(
                    request.0,
                    WINHTTP_OPTION_REDIRECT_POLICY,
                    (&redirect as *const u32).cast(),
                    4,
                ))?;
                checked(WinHttpSendRequest(request.0, null(), 0, null(), 0, 0, 0))?;
                checked(WinHttpReceiveResponse(request.0, null_mut()))?;
                let mut status = 0u32;
                let mut size = 4;
                checked(WinHttpQueryHeaders(
                    request.0,
                    WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                    null(),
                    (&mut status as *mut u32).cast(),
                    &mut size,
                    null_mut(),
                ))?;
                if matches!(status, 301 | 302 | 303 | 307 | 308) {
                    let mut location = [0u16; 8192];
                    let mut size = (location.len() * 2) as u32;
                    checked(WinHttpQueryHeaders(
                        request.0,
                        WINHTTP_QUERY_LOCATION,
                        null(),
                        location.as_mut_ptr().cast(),
                        &mut size,
                        null_mut(),
                    ))?;
                    let end = location
                        .iter()
                        .position(|&value| value == 0)
                        .unwrap_or(location.len());
                    url = url.join(&String::from_utf16(&location[..end])?)?;
                    continue;
                }
                ensure!(status == 200, "GitHub returned HTTP {status}");
                return Ok(Self {
                    request,
                    _connection: connection,
                    _session: session,
                });
            }
        }
        bail!("Too many GitHub download redirects")
    }
}

impl Read for HttpResponse {
    fn read(&mut self, buffer: &mut [u8]) -> io::Result<usize> {
        let mut got = 0;
        let len = buffer.len().min(u32::MAX as usize) as u32;
        checked(unsafe {
            WinHttpReadData(self.request.0, buffer.as_mut_ptr().cast(), len, &mut got)
        })?;
        Ok(got as usize)
    }
}

fn checked(ok: i32) -> io::Result<()> {
    if ok == 0 {
        Err(io::Error::last_os_error())
    } else {
        Ok(())
    }
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain([0]).collect()
}
