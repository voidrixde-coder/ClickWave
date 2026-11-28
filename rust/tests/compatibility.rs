use clickwave::{
    audio::Audio,
    input::{Family, axis_buttons, pack_key, physical_key},
    library::Library,
    profile::{Assignment, Device, Profile, Settings},
};
use serde_json::json;
use std::path::Path;

fn library(temporary: &Path) -> Library {
    Library {
        builtin: Path::new(env!("CARGO_MANIFEST_DIR")).join("../packs"),
        user: temporary.join("packs"),
        sounds: temporary.join("sounds"),
    }
}

#[test]
fn preserves_electron_profile_and_assignments() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let profile = Profile {
        root: dir.path().to_owned(),
    };
    let source = json!({
        "privacyVersion": 1, "termsVersion": 1, "setupComplete": true, "lang": "de",
        "kbPack": "cherrymx-blue-abs", "padPack": "arcade-click", "customFutureSetting": "preserved",
        "map": {"keyboard": {"44": {"t":"none"}}, "mouse": {"wheel": {
            "t":"pack", "kind":"scroll", "pack":"scroll-ticks", "key":"wood", "vol":0.8, "pitch":2
        }}}
    });
    std::fs::write(
        dir.path().join("settings.json"),
        serde_json::to_vec(&source)?,
    )?;
    let original = profile.read()?;
    assert!(original.approved());
    assert!(matches!(
        original.map[&Device::Keyboard]["44"],
        Assignment::None
    ));
    assert_eq!(original.lang.as_deref(), Some("de"));
    assert_eq!(original.extra["customFutureSetting"], "preserved");
    profile.save(&original)?;
    profile.save(&original)?;
    let saved = profile.read()?;
    assert_eq!(saved.map, original.map);
    assert_eq!(saved.extra, original.extra);
    Ok(())
}

#[test]
fn reads_and_decodes_shipped_profiles_and_imports() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let lib = library(dir.path());
    let catalog = lib.catalog()?;
    assert_eq!(
        [
            catalog[&Device::Keyboard].len(),
            catalog[&Device::Mouse].len(),
            catalog[&Device::Controller].len()
        ],
        [250, 80, 50]
    );
    let settings = Settings::default();
    let mut audio = Audio::new();
    for device in Device::ALL {
        audio.load(&lib, device, settings.pack(device))?;
    }
    let source = lib.builtin.join("controller/arcade-click");
    let (kind, pack) = lib.import_folder(&source)?;
    assert_eq!(kind, Device::Controller);
    assert!(lib.pack(kind, &pack.id).is_ok());
    audio.load(&lib, kind, &pack.id)?;
    lib.delete_pack(kind, &pack.id)?;
    assert!(lib.pack(kind, &pack.id).is_err());
    Ok(())
}

#[test]
fn keeps_physical_layout_and_controller_identities() {
    assert_eq!(physical_key(0x5a, 0x15, false), Some(21));
    assert_eq!(physical_key(0x59, 0x2c, false), Some(44));
    assert_eq!(physical_key(0xe2, 0x56, false), Some(86));
    assert_eq!(pack_key(Device::Keyboard, "KeyZ"), Some("44".into()));
    assert_eq!(
        Family::detect(0x054c, "Wireless Controller"),
        Family::PlayStation
    );
    assert_eq!(Family::detect(0x057e, "Pro Controller"), Family::Nintendo);
    assert_eq!(Family::detect(0x045e, "Wireless Controller"), Family::Xbox);
    assert_eq!(axis_buttons(4), &[("leftTrigger", 1.0)]);
    assert_eq!(axis_buttons(5), &[("rightTrigger", 1.0)]);
}
