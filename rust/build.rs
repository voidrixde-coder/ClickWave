use std::env;

fn main() -> std::io::Result<()> {
    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        return Ok(());
    }
    let version = env!("CARGO_PKG_VERSION");
    let mut resource = winresource::WindowsResource::new();
    if let Ok(windres) = env::var("CLICKWAVE_WINDRES") {
        resource.set_windres_path(&windres);
    }
    if let Ok(ar) = env::var("CLICKWAVE_AR") {
        resource.set_ar_path(&ar);
    }
    resource
        .set("ProductName", "ClickWave")
        .set("FileDescription", "ClickWave desktop sound studio")
        .set("OriginalFilename", "ClickWave.exe")
        .set("ProductVersion", version)
        .set("FileVersion", version)
        .set("LegalCopyright", "ClickWave contributors")
        .compile()
}
