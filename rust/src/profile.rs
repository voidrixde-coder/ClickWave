use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    collections::BTreeMap,
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};

pub const PRIVACY_VERSION: u32 = 1;
pub const TERMS_VERSION: u32 = 1;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Device {
    Keyboard,
    Mouse,
    Controller,
    Scroll,
}

impl Device {
    pub const ALL: [Self; 4] = [Self::Keyboard, Self::Mouse, Self::Controller, Self::Scroll];
    pub const INPUTS: [Self; 3] = [Self::Keyboard, Self::Mouse, Self::Controller];

    pub fn id(self) -> &'static str {
        match self {
            Self::Keyboard => "keyboard",
            Self::Mouse => "mouse",
            Self::Controller => "controller",
            Self::Scroll => "scroll",
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct UserSound {
    pub id: String,
    pub name: String,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "t", rename_all = "lowercase")]
pub enum Assignment {
    None,
    File {
        id: String,
        #[serde(default)]
        name: String,
        #[serde(default = "one")]
        vol: f32,
        #[serde(default)]
        pitch: f32,
    },
    Pack {
        kind: Device,
        pack: String,
        key: String,
        #[serde(default)]
        name: String,
        #[serde(default = "one")]
        vol: f32,
        #[serde(default)]
        pitch: f32,
    },
}

fn one() -> f32 {
    1.0
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub privacy_version: u32,
    pub terms_version: u32,
    pub setup_complete: bool,
    pub lang: Option<String>,
    pub mode: String,
    pub theme_id: String,
    pub accent: String,
    pub random_on_start: bool,
    pub bg: Value,
    pub studio_style: String,
    pub studio_density: String,
    pub device_colors: BTreeMap<String, String>,
    pub enabled: bool,
    pub kb_enabled: bool,
    pub mouse_enabled: bool,
    pub pad_enabled: bool,
    pub kb_compact: bool,
    pub kb_pack: String,
    pub mouse_pack: String,
    pub pad_pack: String,
    pub kb_vol: f32,
    pub mouse_vol: f32,
    pub pad_vol: f32,
    pub master_vol: f32,
    pub pan: bool,
    pub pan_width: f32,
    pub pitch_var: f32,
    pub key_up: bool,
    pub preview_on_select: bool,
    pub wheel_from_pack: bool,
    pub autostart: bool,
    pub close_to_tray: bool,
    pub start_page: String,
    pub reduce_motion: bool,
    pub auto_updates: bool,
    pub map: BTreeMap<Device, BTreeMap<String, Assignment>>,
    pub fav: BTreeMap<Device, Vec<String>>,
    pub user_sounds: Vec<UserSound>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            privacy_version: 0,
            terms_version: 0,
            setup_complete: false,
            lang: None,
            mode: "system".into(),
            theme_id: "indigo".into(),
            accent: "#6366f1".into(),
            random_on_start: false,
            bg: serde_json::json!({ "type": "none", "image": null, "preset": null, "blur": 8, "dim": 45 }),
            studio_style: "glass".into(),
            studio_density: "roomy".into(),
            device_colors: BTreeMap::new(),
            enabled: true,
            kb_enabled: true,
            mouse_enabled: true,
            pad_enabled: true,
            kb_compact: true,
            kb_pack: "cherrymx-blue-abs".into(),
            mouse_pack: "logi-g502".into(),
            pad_pack: "arcade-click".into(),
            kb_vol: 0.8,
            mouse_vol: 0.8,
            pad_vol: 0.8,
            master_vol: 1.0,
            pan: true,
            pan_width: 1.0,
            pitch_var: 0.03,
            key_up: true,
            preview_on_select: true,
            wheel_from_pack: false,
            autostart: false,
            close_to_tray: true,
            start_page: "home".into(),
            reduce_motion: false,
            auto_updates: true,
            map: Device::INPUTS
                .into_iter()
                .map(|kind| (kind, BTreeMap::new()))
                .collect(),
            fav: Device::INPUTS
                .into_iter()
                .map(|kind| (kind, Vec::new()))
                .collect(),
            user_sounds: Vec::new(),
            extra: BTreeMap::new(),
        }
    }
}

impl Settings {
    pub fn approved(&self) -> bool {
        self.privacy_version == PRIVACY_VERSION && self.terms_version == TERMS_VERSION
    }

    pub fn pack(&self, device: Device) -> &str {
        match device {
            Device::Keyboard => &self.kb_pack,
            Device::Mouse => &self.mouse_pack,
            Device::Controller => &self.pad_pack,
            Device::Scroll => "scroll-ticks",
        }
    }

    pub fn volume(&self, device: Device) -> f32 {
        match device {
            Device::Keyboard => self.kb_vol,
            Device::Mouse | Device::Scroll => self.mouse_vol,
            Device::Controller => self.pad_vol,
        }
        .clamp(0.0, 1.0)
    }

    pub fn device_enabled(&self, device: Device) -> bool {
        match device {
            Device::Keyboard => self.kb_enabled,
            Device::Mouse | Device::Scroll => self.mouse_enabled,
            Device::Controller => self.pad_enabled,
        }
    }
}

#[derive(Clone, Debug)]
pub struct Profile {
    pub root: PathBuf,
}

impl Profile {
    pub fn discover() -> Result<Self> {
        if let Some(path) = std::env::var_os("CLICKWAVE_PROFILE") {
            return Ok(Self {
                root: PathBuf::from(path),
            });
        }
        let base = PathBuf::from(std::env::var_os("APPDATA").context("APPDATA is unavailable")?);
        let profile = Self {
            root: base.join("ClickWave"),
        };
        if !profile.root.join("settings.json").is_file() {
            for name in ["MechSound", "mechsound"] {
                let legacy = base.join(name);
                if legacy.join("settings.json").is_file() {
                    for folder in ["packs", "sounds"] {
                        copy_legacy(&legacy.join(folder), &profile.root.join(folder))?;
                    }
                    let settings: Settings = read_json(&legacy.join("settings.json"))?;
                    profile.save(&settings)?;
                    break;
                }
            }
        }
        Ok(profile)
    }

    pub fn read(&self) -> Result<Settings> {
        let path = self.root.join("settings.json");
        if path.is_file() {
            read_json(&path)
        } else {
            Ok(Settings::default())
        }
    }

    pub fn save(&self, settings: &Settings) -> Result<()> {
        fs::create_dir_all(&self.root)?;
        let mut file = tempfile::NamedTempFile::new_in(&self.root)?;
        serde_json::to_writer_pretty(&mut file, settings)?;
        file.write_all(b"\n")?;
        file.as_file().sync_all()?;
        file.persist(self.root.join("settings.json"))?;
        Ok(())
    }
}

pub fn read_json<T: serde::de::DeserializeOwned>(path: &Path) -> Result<T> {
    let raw = fs::read_to_string(path).with_context(|| format!("Read {}", path.display()))?;
    Ok(serde_json::from_str(raw.trim_start_matches('\u{feff}'))
        .with_context(|| format!("Read {}", path.display()))?)
}

fn copy_legacy(source: &Path, target: &Path) -> io::Result<()> {
    if !source.is_dir() {
        return Ok(());
    }
    fs::create_dir_all(target)?;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let ty = entry.file_type()?;
        let destination = target.join(entry.file_name());
        if ty.is_dir() {
            copy_legacy(&entry.path(), &destination)?;
        } else if ty.is_file() && !destination.exists() {
            fs::copy(entry.path(), destination)?;
        }
    }
    Ok(())
}
