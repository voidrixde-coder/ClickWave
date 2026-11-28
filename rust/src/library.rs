use crate::profile::{Device, Profile, UserSound, read_json};
use anyhow::{Context, Result, bail, ensure};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    collections::{BTreeMap, BTreeSet},
    fs, io,
    path::{Component, Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(default)]
pub struct PackMeta {
    pub id: String,
    pub name: String,
    pub source: String,
    pub origin: String,
    pub license: String,
    pub tags: Vec<String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub wave: Vec<f32>,
    pub keys: usize,
    pub kb: usize,
    pub user: bool,
}

impl Default for PackMeta {
    fn default() -> Self {
        Self {
            id: String::new(),
            name: String::new(),
            source: String::new(),
            origin: String::new(),
            license: String::new(),
            tags: Vec::new(),
            wave: Vec::new(),
            keys: 0,
            kb: 0,
            user: false,
        }
    }
}

#[derive(Clone, Debug)]
pub struct Library {
    pub builtin: PathBuf,
    pub user: PathBuf,
    pub sounds: PathBuf,
}

impl Library {
    pub fn discover(profile: &Profile) -> Result<Self> {
        let here = std::env::current_exe()?;
        let cwd = std::env::current_dir()?;
        let explicit = std::env::var_os("CLICKWAVE_ASSETS").map(PathBuf::from);
        let roots = explicit
            .into_iter()
            .chain(here.ancestors().skip(1).map(Path::to_path_buf))
            .chain(cwd.ancestors().map(Path::to_path_buf));
        let builtin = roots
            .map(|root| root.join("packs"))
            .find(|packs| packs.join("index.json").is_file())
            .context("Could not locate the bundled ClickWave sound packs")?;
        Ok(Self {
            builtin,
            user: profile.root.join("packs"),
            sounds: profile.root.join("sounds"),
        })
    }

    pub fn catalog(&self) -> Result<BTreeMap<Device, Vec<PackMeta>>> {
        let mut catalog: BTreeMap<Device, Vec<PackMeta>> =
            read_json(&self.builtin.join("index.json"))?;
        for kind in Device::ALL {
            let rows = catalog.entry(kind).or_default();
            if kind == Device::Scroll {
                continue;
            }
            let base = self.user.join(kind.id());
            if !base.is_dir() {
                continue;
            }
            let mut imported = Vec::new();
            for entry in fs::read_dir(base)? {
                let entry = entry?;
                let Ok(cfg) = read_json::<Value>(&entry.path().join("config.json")) else {
                    continue;
                };
                let id = entry.file_name().to_string_lossy().into_owned();
                let author = cfg["author"].as_str();
                imported.push(PackMeta {
                    name: cfg["name"].as_str().unwrap_or(&id).to_owned(),
                    id,
                    source: author
                        .map_or("Imported".to_owned(), |author| format!("Import · {author}")),
                    license: cfg["license"].as_str().unwrap_or_default().to_owned(),
                    tags: serde_json::from_value(cfg["tags"].clone()).unwrap_or_default(),
                    keys: definitions(&cfg).map_or(0, |defs| defs.len()),
                    origin: "import".to_owned(),
                    user: true,
                    ..Default::default()
                });
            }
            imported.sort_by(|a, b| a.name.cmp(&b.name));
            rows.extend(imported);
        }
        Ok(catalog)
    }

    pub fn pack(&self, device: Device, id: &str) -> Result<(Value, PathBuf)> {
        validate_id(id)?;
        for root in [&self.user, &self.builtin] {
            let folder = root.join(device.id()).join(id);
            let config = folder.join("config.json");
            if config.is_file() {
                return Ok((read_json(&config)?, folder));
            }
        }
        bail!("Sound pack '{id}' not found")
    }

    pub fn import_folder(&self, source: &Path) -> Result<(Device, PackMeta)> {
        let source = find_pack(source)?;
        let mut cfg: Value = read_json(&source.join("config.json"))?;
        let names = referenced_files(&cfg);
        let files = names
            .iter()
            .filter_map(|name| pack_file(&source, name).ok().map(|path| (name, path)))
            .collect::<Vec<_>>();
        ensure!(
            !files.is_empty() && definitions(&cfg).is_some(),
            "Pack needs a config.json and at least one audio file"
        );
        let device = detect_device(&cfg);
        let name = cfg["name"]
            .as_str()
            .or_else(|| source.file_name().and_then(|p| p.to_str()))
            .unwrap_or("Pack")
            .to_owned();
        let id = unique_id(&name);
        let root = self.user.join(device.id());
        fs::create_dir_all(&root)?;
        let staging = tempfile::tempdir_in(&root)?;
        for (rel, path) in files {
            let out = staging.path().join(rel);
            fs::create_dir_all(out.parent().context("Invalid pack filename")?)?;
            fs::copy(path, out)?;
        }
        cfg["id"] = Value::from(id.clone());
        fs::write(
            staging.path().join("config.json"),
            serde_json::to_vec_pretty(&cfg)?,
        )?;
        fs::rename(staging.path(), root.join(&id))?;
        let meta = PackMeta {
            id,
            name,
            user: true,
            origin: "import".into(),
            ..Default::default()
        };
        Ok((device, meta))
    }

    pub fn import_zip(&self, source: &Path) -> Result<(Device, PackMeta)> {
        const MAX_UNPACKED: u64 = 512 * 1024 * 1024;
        let mut zip = zip::ZipArchive::new(fs::File::open(source)?)?;
        ensure!(zip.len() <= 8192, "Too many entries in sound-pack archive");
        let staging = tempfile::tempdir()?;
        let mut remaining = MAX_UNPACKED;
        for index in 0..zip.len() {
            let mut file = zip.by_index(index)?;
            if file.is_dir() || file.is_symlink() {
                continue;
            }
            let Some(name) = file.enclosed_name() else {
                continue;
            };
            let out = staging.path().join(name);
            fs::create_dir_all(out.parent().context("Invalid archive filename")?)?;
            ensure!(file.size() <= remaining, "Sound-pack archive is too large");
            let mut output = fs::File::create_new(out)?;
            let written = io::copy(&mut io::Read::take(&mut file, remaining + 1), &mut output)?;
            ensure!(written <= remaining, "Sound-pack archive is too large");
            remaining -= written;
        }
        self.import_folder(staging.path())
    }

    pub fn delete_pack(&self, device: Device, id: &str) -> Result<()> {
        validate_id(id)?;
        let folder = self.user.join(device.id()).join(id);
        if folder.is_dir() {
            fs::remove_dir_all(folder)?;
        }
        Ok(())
    }

    pub fn store_sound(&self, name: &str, data: &[u8]) -> Result<UserSound> {
        let file = Path::new(name);
        let name = file
            .file_name()
            .and_then(|p| p.to_str())
            .context("Missing sound filename")?;
        let ext = file
            .extension()
            .and_then(|p| p.to_str())
            .unwrap_or_default()
            .to_lowercase();
        ensure!(
            matches!(
                ext.as_str(),
                "wav" | "mp3" | "ogg" | "flac" | "m4a" | "aac" | "opus" | "webm"
            ),
            "Unsupported audio format"
        );
        let size = data.len();
        ensure!(
            size > 0 && size <= 12 * 1024 * 1024,
            "Audio file must be between 1 byte and 12 MB"
        );
        let id = format!(
            "{}.{ext}",
            unique_id(file.file_stem().and_then(|p| p.to_str()).unwrap_or("sound"))
        );
        fs::create_dir_all(&self.sounds)?;
        let mut output = fs::File::create_new(self.sounds.join(&id))?;
        io::Write::write_all(&mut output, data)?;
        Ok(UserSound {
            id,
            name: name.into(),
        })
    }

    pub fn sound(&self, id: &str) -> Result<PathBuf> {
        validate_id(id)?;
        Ok(self.sounds.join(id))
    }
}

pub fn pack_file(root: &Path, name: &str) -> Result<PathBuf> {
    let file = Path::new(name);
    ensure!(
        file.components()
            .all(|part| matches!(part, Component::Normal(_) | Component::CurDir)),
        "Invalid sound path '{name}'"
    );
    let root = root.canonicalize()?;
    let resolved = root.join(file).canonicalize()?;
    ensure!(
        resolved.starts_with(&root) && resolved.is_file(),
        "Invalid sound path '{name}'"
    );
    Ok(resolved)
}

pub fn definitions(cfg: &Value) -> Option<&serde_json::Map<String, Value>> {
    cfg["definitions"]
        .as_object()
        .or_else(|| cfg["defines"].as_object())
}

pub fn sound_pattern(pattern: &str) -> impl Iterator<Item = String> {
    let expanded = || -> Option<_> {
        let (before, rest) = pattern.split_once('{')?;
        let (range, after) = rest.split_once('}')?;
        let (start, end) = range.split_once('-')?;
        let (start, end) = (start.parse::<u32>().ok()?, end.parse::<u32>().ok()?);
        if end.saturating_sub(start) > 4096 {
            return None;
        }
        Some((start..=end).map(move |n| format!("{before}{n}{after}")))
    };
    expanded().into_iter().flatten()
}

pub fn referenced_files(cfg: &Value) -> BTreeSet<String> {
    let mut files = BTreeSet::new();
    let mut add = |value: &Value| {
        if let Some(name) = value.as_str().filter(|name| !name.is_empty()) {
            files.insert(name.to_owned());
        }
    };
    if let Some(defs) = cfg["definitions"].as_object() {
        add(&cfg["audio_file"]);
        for def in defs.values() {
            add(&def["audio_file"]);
        }
    } else if cfg["key_define_type"] == "multi" {
        for def in definitions(cfg).into_iter().flat_map(|defs| defs.values()) {
            add(def);
        }
        add(&cfg["soundup"]);
        if let Some(pattern) = cfg["sound"].as_str() {
            files.extend(sound_pattern(pattern));
        }
    } else {
        add(&cfg["sound"]);
    }
    files
}

fn detect_device(cfg: &Value) -> Device {
    if let Some(device) = Device::INPUTS
        .into_iter()
        .find(|kind| cfg["type"] == kind.id())
    {
        return device;
    }
    let mouse = definitions(cfg).is_some_and(|defs| {
        defs.keys()
            .any(|key| matches!(key.as_str(), "left" | "right") || key.starts_with("Mouse"))
    });
    if mouse {
        Device::Mouse
    } else {
        Device::Keyboard
    }
}

fn find_pack(root: &Path) -> Result<PathBuf> {
    if root.join("config.json").is_file() {
        return Ok(root.to_owned());
    }
    for entry in fs::read_dir(root)? {
        let entry = entry?;
        if entry.file_type()?.is_dir() && entry.path().join("config.json").is_file() {
            return Ok(entry.path());
        }
    }
    bail!("No config.json found")
}

fn validate_id(id: &str) -> Result<()> {
    ensure!(
        !id.is_empty() && !id.contains(['/', '\\', ':']) && id != "." && id != "..",
        "Invalid sound identifier"
    );
    Ok(())
}

fn unique_id(name: &str) -> String {
    let slug = name
        .to_lowercase()
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-");
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    format!("{}-{stamp:x}", if slug.is_empty() { "pack" } else { &slug })
}
