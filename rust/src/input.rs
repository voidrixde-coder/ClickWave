use crate::profile::Device;

#[cfg(windows)]
pub mod windows;

pub mod controller;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Family {
    Xbox,
    PlayStation,
    Nintendo,
}

impl Family {
    pub fn name(self) -> &'static str {
        match self {
            Self::Xbox => "Xbox",
            Self::PlayStation => "PlayStation",
            Self::Nintendo => "Nintendo",
        }
    }

    pub fn detect(vendor: u16, name: &str) -> Self {
        let name = name.to_ascii_lowercase();
        if vendor == 0x054c
            || [
                "playstation",
                "dualshock",
                "dualsense",
                "ps4 controller",
                "ps5 controller",
            ]
            .iter()
            .any(|alias| name.contains(alias))
        {
            Self::PlayStation
        } else if vendor == 0x057e
            || ["nintendo", "switch pro", "switchpro", "joy-con"]
                .iter()
                .any(|alias| name.contains(alias))
        {
            Self::Nintendo
        } else {
            Self::Xbox
        }
    }
}

#[derive(Clone, Debug)]
pub struct Controller {
    pub id: i32,
    pub name: String,
    pub family: Family,
}

#[derive(Clone, Debug)]
pub enum Input {
    Key {
        code: u16,
        down: bool,
    },
    Mouse {
        key: &'static str,
        down: bool,
    },
    Wheel(i8),
    Button {
        id: i32,
        key: &'static str,
        down: bool,
    },
    Axis {
        id: i32,
        axis: usize,
        value: f32,
    },
    Devices(Vec<Controller>),
    Toggle,
    Unavailable(Device, String),
}

pub fn physical_key(vk: u32, scan: u32, extended: bool) -> Option<u16> {
    if scan == 0 || scan > 0xff || vk == 0xe7 {
        return None;
    }
    let scan = scan as u16;
    let code = match vk {
        0x13 => 0x0e45, // Pause
        0x90 => 0x45,   // NumLock
        _ if !extended => scan,
        _ if matches!(
            scan,
            0x0d | 0x1c
                | 0x1d
                | 0x35
                | 0x37
                | 0x38
                | 0x46
                | 0x47
                | 0x49
                | 0x4f
                | 0x51
                | 0x52
                | 0x53
                | 0x5b
                | 0x5c
                | 0x5d
        ) =>
        {
            0x0e00 | scan
        }
        _ => 0xe000 | scan,
    };
    Some(code)
}

pub fn axis_buttons(axis: usize) -> &'static [(&'static str, f32)] {
    match axis {
        0 => &[("leftStickLeft", -1.0), ("leftStickRight", 1.0)],
        1 => &[("leftStickUp", -1.0), ("leftStickDown", 1.0)],
        2 => &[("rightStickLeft", -1.0), ("rightStickRight", 1.0)],
        3 => &[("rightStickUp", -1.0), ("rightStickDown", 1.0)],
        4 => &[("leftTrigger", 1.0)],
        5 => &[("rightTrigger", 1.0)],
        _ => &[],
    }
}

pub fn pack_key(device: Device, name: &str) -> Option<String> {
    let key = match device {
        Device::Keyboard => {
            let keys = KEY_CODES.get_or_init(|| {
                serde_json::from_str(include_str!("../assets/key-codes.json"))
                    .expect("bundled key codes")
            });
            return keys.get(name).map(u16::to_string);
        }
        Device::Mouse | Device::Scroll => match name {
            "MouseLeft" => "left",
            "MouseRight" => "right",
            "MouseMiddle" => "middle",
            "MouseWheel" | "MouseScroll" => "wheel",
            "MouseBack" => "back",
            "MouseForward" => "forward",
            _ => return None,
        },
        Device::Controller => match name {
            "a" => "south",
            "b" => "east",
            "x" => "west",
            "y" => "north",
            _ => name,
        },
    };
    Some(key.into())
}

pub fn keyboard_codes() -> impl Iterator<Item = u16> {
    (1..=83).chain([
        86, 87, 88, 3612, 3613, 3637, 3639, 3640, 3653, 3655, 3657, 3663, 3665, 3666, 3667, 3675,
        3676, 3677, 57416, 57419, 57421, 57424,
    ])
}

static KEY_CODES: std::sync::OnceLock<std::collections::BTreeMap<String, u16>> =
    std::sync::OnceLock::new();
