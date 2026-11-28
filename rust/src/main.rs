#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

#[cfg(windows)]
mod desktop;
#[cfg(windows)]
mod protocol;

#[cfg(windows)]
fn main() {
    if let Err(error) = desktop::run() {
        eprintln!("ClickWave: {error:#}");
        desktop::show_error(&format!("{error:#}"));
        std::process::exit(1);
    }
}

#[cfg(not(windows))]
fn main() {
    eprintln!("The ClickWave Rust desktop build currently targets Windows.");
}
