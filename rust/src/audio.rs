use crate::{
    input::{keyboard_codes, pack_key},
    library::{Library, definitions, pack_file, sound_pattern},
    profile::{Assignment, Device, Settings},
};
use anyhow::{Context, Result, ensure};
use rodio::{Decoder, OutputStream, OutputStreamBuilder, Source, mixer::Mixer};
use std::{
    collections::{BTreeMap, VecDeque},
    fs::File,
    path::Path,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    time::Duration,
};

#[derive(Clone)]
struct Clip {
    data: Arc<[f32]>,
    channels: u16,
    rate: u32,
    begin: usize,
    end: usize,
}

impl Clip {
    fn read(path: &Path, seconds: Option<f32>) -> Result<Self> {
        let decoder = Decoder::try_from(File::open(path)?)
            .with_context(|| format!("Decode {}", path.display()))?;
        let channels = decoder.channels();
        let rate = decoder.sample_rate();
        let count = seconds.map_or(16 * 1024 * 1024, |seconds| {
            (rate as f32 * seconds) as usize * channels as usize
        });
        let data: Arc<[f32]> = decoder.take(count).collect::<Vec<_>>().into();
        let end = data.len() - data.len() % channels as usize;
        ensure!(end > 0, "No audio samples in {}", path.display());
        Ok(Self {
            data,
            channels,
            rate,
            begin: 0,
            end,
        })
    }

    fn section(&self, start_ms: f64, duration_ms: f64) -> Option<Self> {
        if start_ms < 0.0 || duration_ms <= 1.0 {
            return None;
        }
        let frames = |ms| (ms * f64::from(self.rate) / 1000.0) as usize;
        let channels = usize::from(self.channels);
        let begin = frames(start_ms).saturating_mul(channels);
        let end = frames(start_ms + duration_ms)
            .saturating_mul(channels)
            .min(self.end);
        (begin < end).then(|| Self {
            begin,
            end,
            ..self.clone()
        })
    }

    fn compact(&self) -> Self {
        Self {
            data: Arc::from(&self.data[self.begin..self.end]),
            begin: 0,
            end: self.end - self.begin,
            channels: self.channels,
            rate: self.rate,
        }
    }
}

struct Voice {
    clip: Clip,
    position: usize,
    stereo: [f32; 2],
    next_channel: usize,
    live: Arc<AtomicBool>,
}

impl Iterator for Voice {
    type Item = f32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.position >= self.clip.end || !self.live.load(Ordering::Relaxed) {
            return None;
        }
        let offset = self.next_channel.min(usize::from(self.clip.channels) - 1);
        let sample = self.clip.data[self.position + offset] * self.stereo[self.next_channel];
        self.next_channel ^= 1;
        if self.next_channel == 0 {
            self.position += usize::from(self.clip.channels);
        }
        Some(sample)
    }
}

impl Source for Voice {
    fn current_span_len(&self) -> Option<usize> {
        None
    }
    fn channels(&self) -> u16 {
        2
    }
    fn sample_rate(&self) -> u32 {
        self.clip.rate
    }
    fn total_duration(&self) -> Option<Duration> {
        None
    }
}

impl Drop for Voice {
    fn drop(&mut self) {
        self.live.store(false, Ordering::Relaxed);
    }
}

struct SoundPack {
    samples: BTreeMap<String, Clip>,
    fallback: Vec<String>,
}

impl SoundPack {
    fn load(library: &Library, device: Device, id: &str) -> Result<Self> {
        let (config, root) = library.pack(device, id)?;
        let defs = definitions(&config).context("Missing pack definitions")?;
        let mut samples = BTreeMap::new();
        let mut decoded: BTreeMap<String, Option<Clip>> = BTreeMap::new();
        let mut decode = |name: &str| {
            decoded
                .entry(name.to_owned())
                .or_insert_with(|| {
                    pack_file(&root, name)
                        .and_then(|path| Clip::read(&path, None))
                        .ok()
                })
                .clone()
        };
        if config["definitions"].is_object() {
            let default = config["audio_file"].as_str().unwrap_or_default();
            for (name, entry) in defs {
                let audio_file = entry["audio_file"].as_str().unwrap_or(default);
                let (Some(key), Some(timing), Some(audio)) = (
                    pack_key(device, name),
                    entry["timing"].as_array(),
                    decode(audio_file),
                ) else {
                    continue;
                };
                for (index, span) in timing.iter().take(2).enumerate() {
                    if let (Some(start), Some(end)) = (span[0].as_f64(), span[1].as_f64()) {
                        if let Some(sample) = audio.section(start, end - start) {
                            samples.insert(
                                if index == 0 {
                                    key.clone()
                                } else {
                                    format!("{key}-up")
                                },
                                sample,
                            );
                        }
                    }
                }
            }
        } else if config["key_define_type"] == "multi" {
            for (name, value) in defs {
                if let Some(clip) = value.as_str().and_then(&mut decode) {
                    samples.insert(name.clone(), clip);
                }
            }
            if device == Device::Keyboard {
                let pool = sound_pattern(config["sound"].as_str().unwrap_or_default())
                    .filter_map(|name| decode(&name))
                    .collect::<Vec<_>>();
                let up = config["soundup"].as_str().and_then(&mut decode);
                for code in keyboard_codes() {
                    if !pool.is_empty() {
                        samples
                            .entry(code.to_string())
                            .or_insert_with(|| pool[usize::from(code) % pool.len()].clone());
                    }
                    if let Some(up) = &up {
                        samples
                            .entry(format!("{code}-up"))
                            .or_insert_with(|| up.clone());
                    }
                }
            }
        } else {
            let audio = config["sound"]
                .as_str()
                .and_then(&mut decode)
                .context("Audio file missing")?;
            for (name, span) in defs {
                if let (Some(start), Some(duration)) = (span[0].as_f64(), span[1].as_f64()) {
                    if let Some(sample) = audio.section(start, duration) {
                        samples.insert(name.clone(), sample);
                    }
                }
            }
        }
        let presses = samples
            .keys()
            .filter(|key| !key.ends_with("-up"))
            .cloned()
            .collect::<Vec<_>>();
        ensure!(!presses.is_empty(), "No playable sounds in '{id}'");
        let letters = presses
            .iter()
            .filter(|key| {
                key.parse::<u16>()
                    .is_ok_and(|code| (16..=50).contains(&code))
            })
            .cloned()
            .collect::<Vec<_>>();
        let fallback = if letters.is_empty() { presses } else { letters };
        Ok(Self { samples, fallback })
    }

    fn input(&self, device: Device, key: &str, up: bool) -> Option<Clip> {
        if up {
            return self
                .samples
                .get(&format!("{key}-up"))
                .or_else(|| {
                    (device == Device::Controller)
                        .then(|| self.samples.get("south-up"))
                        .flatten()
                })
                .cloned();
        }
        if let Some(exact) = self.samples.get(key) {
            return Some(exact.clone());
        }
        let candidate = match device {
            Device::Keyboard => self
                .fallback
                .get(key.parse::<usize>().ok()? % self.fallback.len())
                .map(String::as_str),
            Device::Controller => {
                if self.samples.contains_key("south") {
                    Some("south")
                } else {
                    self.fallback.first().map(String::as_str)
                }
            }
            Device::Mouse if matches!(key, "middle" | "back" | "forward") => Some("left"),
            _ => None,
        }?;
        self.samples.get(candidate).cloned()
    }
}

enum Override {
    Mute,
    Samples {
        down: Clip,
        up: Option<Clip>,
        volume: f32,
        speed: f32,
    },
}

pub struct Audio {
    stream: Option<OutputStream>,
    active: BTreeMap<Device, SoundPack>,
    overrides: BTreeMap<(Device, String), Override>,
    voices: VecDeque<Arc<AtomicBool>>,
}

impl Audio {
    pub fn new() -> Self {
        Self {
            stream: None,
            active: BTreeMap::new(),
            overrides: BTreeMap::new(),
            voices: VecDeque::new(),
        }
    }

    pub fn open(&mut self) -> Result<()> {
        if self.stream.is_none() {
            let mut stream =
                OutputStreamBuilder::open_default_stream().context("Open Windows audio output")?;
            stream.log_on_drop(false);
            self.stream = Some(stream);
        }
        Ok(())
    }

    pub fn load(&mut self, library: &Library, device: Device, id: &str) -> Result<()> {
        let pack = SoundPack::load(library, device, id)?;
        self.active.insert(device, pack);
        Ok(())
    }

    pub fn set_assignment(
        &mut self,
        library: &Library,
        device: Device,
        key: &str,
        assignment: Option<&Assignment>,
    ) -> Result<()> {
        let key = (device, key.to_owned());
        let Some(assignment) = assignment else {
            self.overrides.remove(&key);
            return Ok(());
        };
        let value = match assignment {
            Assignment::None => Override::Mute,
            Assignment::File { id, vol, pitch, .. } => {
                let clip = Clip::read(&library.sound(id)?, Some(1.5))?;
                Override::Samples {
                    down: clip,
                    up: None,
                    volume: *vol,
                    speed: 2_f32.powf(pitch / 12.0),
                }
            }
            Assignment::Pack {
                kind,
                pack,
                key,
                vol,
                pitch,
                ..
            } => {
                let pack = SoundPack::load(library, *kind, pack)?;
                let clip = pack.samples.get(key).context("Sample not found")?.compact();
                let up = pack.samples.get(&format!("{key}-up")).map(Clip::compact);
                Override::Samples {
                    down: clip,
                    up,
                    volume: *vol,
                    speed: 2_f32.powf(pitch / 12.0),
                }
            }
        };
        self.overrides.insert(key, value);
        Ok(())
    }

    pub fn play(
        &mut self,
        settings: &Settings,
        device: Device,
        key: &str,
        up: bool,
        wheel: i8,
    ) -> bool {
        if !settings.approved()
            || !settings.enabled
            || !settings.device_enabled(device)
            || (up && !settings.key_up)
        {
            return false;
        }
        let override_device = if device == Device::Scroll {
            Device::Mouse
        } else {
            device
        };
        let override_key = if device == Device::Scroll {
            "wheel"
        } else {
            key
        };
        let assignment = self
            .overrides
            .get(&(override_device, override_key.to_owned()));
        let (clip, gain, speed) = match assignment {
            Some(Override::Mute) => return false,
            Some(Override::Samples {
                down,
                up: release,
                volume,
                speed,
            }) => (
                if up {
                    release.clone()
                } else {
                    Some(down.clone())
                },
                *volume,
                *speed,
            ),
            None if device == Device::Mouse
                && key == "wheel"
                && (!settings.wheel_from_pack || up) =>
            {
                return false;
            }
            None => (
                self.active
                    .get(&device)
                    .and_then(|pack| pack.input(device, key, up)),
                if up { 0.8 } else { 1.0 },
                1.0,
            ),
        };
        let Some(clip) = clip else {
            return false;
        };
        let pitch = 1.0 + (rand::random::<f32>() * 2.0 - 1.0) * settings.pitch_var.clamp(0.0, 0.5);
        let speed = speed * pitch * if wheel > 0 { 1.05 } else { 1.0 };
        let pan = if settings.pan {
            device_pan(device, key) * settings.pan_width.clamp(0.0, 1.0)
        } else {
            0.0
        };
        let volume =
            settings.master_vol.clamp(0.0, 1.0) * settings.volume(device) * gain.clamp(0.0, 2.0);
        self.play_clip(clip, volume, speed, pan)
    }

    fn play_clip(&mut self, clip: Clip, volume: f32, speed: f32, pan: f32) -> bool {
        let Some(mixer) = self.stream.as_ref().map(OutputStream::mixer) else {
            return false;
        };
        let voice = add_voice(mixer, clip, volume, speed, pan);
        self.voices.retain(|live| live.load(Ordering::Relaxed));
        if self.voices.len() >= 32 {
            if let Some(live) = self.voices.pop_front() {
                live.store(false, Ordering::Relaxed);
            }
        }
        self.voices.push_back(voice);
        true
    }
}

fn add_voice(mixer: &Mixer, clip: Clip, volume: f32, speed: f32, pan: f32) -> Arc<AtomicBool> {
    let live = Arc::new(AtomicBool::new(true));
    let voice = Voice {
        position: clip.begin,
        clip,
        stereo: [volume * (1.0 - pan.max(0.0)), volume * (1.0 + pan.min(0.0))],
        next_channel: 0,
        live: live.clone(),
    };
    mixer.add(voice.speed(speed.clamp(0.125, 8.0)));
    live
}

fn device_pan(device: Device, key: &str) -> f32 {
    match device {
        Device::Keyboard => {
            let (first, width) = match key.parse::<u16>().ok() {
                Some(2..=11) => (2, 9),
                Some(16..=25) => (16, 9),
                Some(30..=38) => (30, 8),
                Some(44..=50) => (44, 6),
                _ => return 0.0,
            };
            ((key.parse::<u16>().unwrap() - first) as f32 / width as f32 - 0.5) * 1.1
        }
        Device::Controller
            if key.starts_with("left") || key.starts_with("dpad") || key == "west" =>
        {
            -0.45
        }
        Device::Controller
            if key.starts_with("right") || matches!(key, "south" | "north" | "east") =>
        {
            0.45
        }
        _ => 0.0,
    }
}
