use super::{Input, physical_key};
use anyhow::{Context, Result};
use std::{cell::RefCell, ptr::null_mut, sync::mpsc, thread};
use windows_sys::Win32::{
    Foundation::{LPARAM, LRESULT, WPARAM},
    System::{LibraryLoader::GetModuleHandleW, Threading::GetCurrentThreadId},
    UI::{
        Input::KeyboardAndMouse::{
            MOD_ALT, MOD_CONTROL, MOD_NOREPEAT, RegisterHotKey, UnregisterHotKey,
        },
        WindowsAndMessaging::*,
    },
};

thread_local! {
    static INPUT: RefCell<Option<mpsc::Sender<Input>>> = const { RefCell::new(None) };
}

const HOTKEY: i32 = 4321;

pub struct Hooks {
    id: u32,
    worker: Option<thread::JoinHandle<()>>,
}

impl Hooks {
    pub fn start(sender: mpsc::Sender<Input>) -> Result<Self> {
        let (ready, status) = mpsc::sync_channel(1);
        let worker = thread::Builder::new()
            .name("clickwave-input".into())
            .spawn(move || {
                INPUT.set(Some(sender));
                unsafe {
                    pump(ready);
                }
            })?;
        let id = status.recv().context("Input hook thread stopped")??;
        Ok(Self {
            id,
            worker: Some(worker),
        })
    }
}

impl Drop for Hooks {
    fn drop(&mut self) {
        unsafe {
            PostThreadMessageW(self.id, WM_QUIT, 0, 0);
        }
        if let Some(worker) = self.worker.take() {
            let _ = worker.join();
        }
    }
}

unsafe fn pump(ready: mpsc::SyncSender<Result<u32, std::io::Error>>) {
    unsafe {
        let module = GetModuleHandleW(std::ptr::null());
        let mut message: MSG = std::mem::zeroed();
        PeekMessageW(&mut message, null_mut(), 0, 0, PM_NOREMOVE);
        let key_hook = SetWindowsHookExW(WH_KEYBOARD_LL, Some(keyboard), module, 0);
        if key_hook.is_null() {
            let _ = ready.send(Err(std::io::Error::last_os_error()));
            return;
        }
        let mouse_hook = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse), module, 0);
        if mouse_hook.is_null() {
            let _ = ready.send(Err(std::io::Error::last_os_error()));
            UnhookWindowsHookEx(key_hook);
            return;
        }
        RegisterHotKey(
            null_mut(),
            HOTKEY,
            MOD_CONTROL | MOD_ALT | MOD_NOREPEAT,
            u32::from(b'M'),
        );
        let _ = ready.send(Ok(GetCurrentThreadId()));
        while GetMessageW(&mut message, null_mut(), 0, 0) > 0 {
            if message.message == WM_HOTKEY && message.wParam == HOTKEY as usize {
                emit(Input::Toggle);
            }
        }
        UnregisterHotKey(null_mut(), HOTKEY);
        UnhookWindowsHookEx(mouse_hook);
        UnhookWindowsHookEx(key_hook);
    }
}

fn emit(input: Input) {
    INPUT.with_borrow(|sender| {
        if let Some(sender) = sender {
            let _ = sender.send(input);
        }
    });
}

unsafe extern "system" fn keyboard(action: i32, message: WPARAM, details: LPARAM) -> LRESULT {
    unsafe {
        if action == 0 {
            let event = &*(details as *const KBDLLHOOKSTRUCT);
            if let Some(code) = physical_key(
                event.vkCode,
                event.scanCode,
                event.flags & LLKHF_EXTENDED != 0,
            ) {
                emit(Input::Key {
                    code,
                    down: event.flags & LLKHF_UP == 0,
                });
            }
        }
        CallNextHookEx(null_mut(), action, message, details)
    }
}

unsafe extern "system" fn mouse(action: i32, message: WPARAM, details: LPARAM) -> LRESULT {
    unsafe {
        if action == 0 {
            let kind = message as u32;
            let event = &*(details as *const MSLLHOOKSTRUCT);
            let flag = (event.mouseData >> 16) as u16;
            let key = match kind {
                WM_LBUTTONDOWN | WM_LBUTTONUP => Some("left"),
                WM_RBUTTONDOWN | WM_RBUTTONUP => Some("right"),
                WM_MBUTTONDOWN | WM_MBUTTONUP => Some("middle"),
                WM_XBUTTONDOWN | WM_XBUTTONUP if flag == XBUTTON1 as u16 => Some("back"),
                WM_XBUTTONDOWN | WM_XBUTTONUP if flag == XBUTTON2 as u16 => Some("forward"),
                _ => None,
            };
            if let Some(key) = key {
                let down = matches!(
                    kind,
                    WM_LBUTTONDOWN | WM_RBUTTONDOWN | WM_MBUTTONDOWN | WM_XBUTTONDOWN
                );
                emit(Input::Mouse { key, down });
            } else if kind == WM_MOUSEWHEEL {
                emit(Input::Wheel((flag as i16).signum() as i8));
            }
        }
        CallNextHookEx(null_mut(), action, message, details)
    }
}
