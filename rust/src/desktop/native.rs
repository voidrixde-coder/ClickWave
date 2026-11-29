use super::AppEvent;
use anyhow::{Result, ensure};
use clickwave::profile::Profile;
use std::{
    collections::hash_map::DefaultHasher,
    hash::{Hash, Hasher},
    ptr::{null, null_mut},
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    thread,
};
use tao::event_loop::EventLoopProxy;
use windows_sys::Win32::{
    Foundation::{
        CloseHandle, ERROR_ALREADY_EXISTS, ERROR_FILE_NOT_FOUND, ERROR_INSUFFICIENT_BUFFER,
        GetLastError, HANDLE,
        WAIT_OBJECT_0,
    },
    Storage::Packaging::Appx::GetCurrentPackageFullName,
    System::{
        Registry::{
            HKEY_CURRENT_USER, KEY_SET_VALUE, REG_SZ, RegCloseKey, RegDeleteValueW, RegOpenKeyExW,
            RegSetValueExW,
        },
        Threading::{CreateEventW, CreateMutexW, INFINITE, SetEvent, WaitForSingleObject},
    },
    UI::Shell::SetCurrentProcessExplicitAppUserModelID,
};

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain([0]).collect()
}

pub fn has_package_identity() -> bool {
    let mut length = 0;
    unsafe {
        GetCurrentPackageFullName(&mut length, null_mut()) == ERROR_INSUFFICIENT_BUFFER
    }
}

pub fn app_model() {
    unsafe {
        SetCurrentProcessExplicitAppUserModelID(wide("de.mechsound.app").as_ptr());
    }
}

pub fn autostart(enabled: bool) -> Result<()> {
    let mut key = null_mut();
    let path = wide(r"Software\Microsoft\Windows\CurrentVersion\Run");
    let name = wide("ClickWave");
    unsafe {
        let opened = RegOpenKeyExW(HKEY_CURRENT_USER, path.as_ptr(), 0, KEY_SET_VALUE, &mut key);
        ensure!(
            opened == 0,
            "Cannot access Windows autostart settings ({opened})"
        );
        let status = if enabled {
            let command = wide(&format!(
                "\"{}\" --hidden",
                std::env::current_exe()?.display()
            ));
            RegSetValueExW(
                key,
                name.as_ptr(),
                0,
                REG_SZ,
                command.as_ptr().cast(),
                (command.len() * 2) as u32,
            )
        } else {
            RegDeleteValueW(key, name.as_ptr())
        };
        RegCloseKey(key);
        ensure!(
            status == 0 || (!enabled && status == ERROR_FILE_NOT_FOUND),
            "Cannot change Windows autostart settings ({status})"
        );
    }
    Ok(())
}

pub struct Instance {
    event: HANDLE,
    mutex: HANDLE,
    stop: Arc<AtomicBool>,
    worker: Option<thread::JoinHandle<()>>,
}

impl Instance {
    pub fn acquire(profile: &Profile, proxy: EventLoopProxy<AppEvent>) -> Result<Option<Self>> {
        let mut hash = DefaultHasher::new();
        profile
            .root
            .to_string_lossy()
            .to_lowercase()
            .hash(&mut hash);
        let base = format!("Local\\ClickWave.Rust.{:016x}", hash.finish());
        let event_name = wide(&format!("{base}.open"));
        let lock_name = wide(&format!("{base}.instance"));
        let (event, mutex) = unsafe {
            let event = CreateEventW(null(), 0, 0, event_name.as_ptr());
            if event.is_null() {
                return Err(std::io::Error::last_os_error().into());
            }
            let mutex = CreateMutexW(null(), 0, lock_name.as_ptr());
            let last = GetLastError();
            if mutex.is_null() {
                CloseHandle(event);
                return Err(std::io::Error::from_raw_os_error(last as i32).into());
            }
            if last == ERROR_ALREADY_EXISTS {
                SetEvent(event);
                CloseHandle(event);
                CloseHandle(mutex);
                return Ok(None);
            }
            (event, mutex)
        };
        let stop = Arc::new(AtomicBool::new(false));
        let mut instance = Self {
            event,
            mutex,
            stop: stop.clone(),
            worker: None,
        };
        let event_id = event as usize;
        instance.worker = Some(
            thread::Builder::new()
                .name("clickwave-instance".into())
                .spawn(move || {
                    while unsafe { WaitForSingleObject(event_id as HANDLE, INFINITE) }
                        == WAIT_OBJECT_0
                    {
                        if stop.load(Ordering::Acquire) || proxy.send_event(AppEvent::Open).is_err()
                        {
                            break;
                        }
                    }
                })?,
        );
        Ok(Some(instance))
    }
}

impl Drop for Instance {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Release);
        unsafe {
            SetEvent(self.event);
        }
        if let Some(worker) = self.worker.take() {
            let _ = worker.join();
        }
        unsafe {
            CloseHandle(self.mutex);
            CloseHandle(self.event);
        }
    }
}
