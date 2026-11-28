# Sound catalog

ClickWave includes **250 keyboard profiles, 80 mouse profiles, and 50 controller profiles**, plus a pack of eight scroll sounds. The 277 web-derived profiles use recorded and reworked samples. Profiles contain sounds for their device inputs, with release or scroll sounds where provided. Included sounds work offline.

## Web sample sources

- [Keyboard Soundpack 1 by unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) and [keyboard recordings by StavSounds](https://freesound.org/people/StavSounds/), sourced from [Clatterbox's CC0 audio packs](https://github.com/zordhalo/clatterbox/tree/main/src-tauri/resources/packs). The original file names are listed there.
- [Keyboard Typing by j1987](https://freesound.org/people/j1987/sounds/79388/), [Mouse Clicks & Scrolls by OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/), and [Gamepad Quickly Pressing Buttons by FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) from Freesound, licensed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- [UI Audio](https://kenney.nl/assets/ui-audio) and [Interface Sounds](https://kenney.nl/assets/interface-sounds) by Kenney, sourced from the [audio mirror](https://github.com/GeorgeQLe/assets-sfx-ui). The CC0 licenses are in `assets/licenses/`.

The profiles trim and normalize the recordings, combine samples for device inputs, and use filtering, pitch, or resonance to vary tone. `packs/index.json` records the source and main sample for each web-derived profile. For regeneration, `tools/expand_web_packs.py` expects `clatterbox.zip`, `sfx-ui.zip`, and the Freesound HQ previews `79388-keyboard.mp3`, `320146-mouse.mp3`, and `740413-gamepad.mp3`.

## Keyboard (250)

| Name | Type | Source | License |
|---|---|---|---|
| CherryMX Red · ABS keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Red · PBT keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Blue · ABS keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Blue · PBT keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Brown · ABS keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Brown · PBT keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Black · ABS keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Black · PBT keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| Topre Purple Hybrid · PBT keycaps | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| EG Oreo | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| EG Crystal Purple | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| NK Cream | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| pandas | Recording | kbsim von Thomas Lai (MIT, via KeySounds) | MIT |
| MX Black · Full Travel | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| MX Brown · Full Travel | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| MX Blue · Full Travel | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| Full Creamy Goodness | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| Turquoise (Full Travel) | Recording | Mechvibes (MIT, via KeySounds) | MIT |
| Deep Thock (Synth) | Synthesized | MechKeys (MIT) | MIT |
| Bubble Pop (Synth) | Synthesized | MechKeys (MIT) | MIT |
| Laptop Keyboard (Synth) | Synthesized | MechKeys (MIT) | MIT |
| Arcade Blips (Synth) | Synthesized | MechKeys (MIT) | MIT |
| Typewriter (Synth) | Synthesized | MechKeys (MIT) | MIT |
| Audio Pack 1 | Recording | wayclick_soundpacks (Community) | Community |
| Rosenclick | Recording | wayclick_soundpacks (Community) | Community |
| Tealios V2 | Recording | wayclick_soundpacks (Community) | GPL-3.0 |
| Glorious Panda | Recording | wayclick_soundpacks (Community) | Community |
| Minimal Tick | Recording | wayclick_soundpacks (Community) | Community |
| SteelSeries Apex Pro V2 | Recording | wayclick_soundpacks (Community) | Community |
| Sine Bumps | Recording | wayclick_soundpacks (Community) | Community |
| Unicomp Classic | Recording | wayclick_soundpacks (Community) | Community |
| Kailh Box White | Recording | wayclick_soundpacks (Community) | Community |
| Zoom75 Real | Recording | Contributor-provided recording | Eigen |
| Zoom75 Real 2 (clean) | Recording | Contributor-provided recording | Eigen |
| Synth Thock | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Marmor | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Holzblock | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Membran | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Blase | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Schreibmaschine | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Retro Klick | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Soft Tap | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Glas | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Cream Thock | Synthesized | Synthesized with Python and NumPy | CC0 |
| CherryMX Blue · ABS keycaps · Tief | Variant | DSP-Variante „Tief“ von CherryMX Blue · ABS keycaps | MIT |
| CherryMX Brown · PBT keycaps · Knackig | Variant | DSP-Variante „Knackig“ von CherryMX Brown · PBT keycaps | MIT |
| CherryMX Red · ABS keycaps · Dumpf | Variant | DSP-Variante „Dumpf“ von CherryMX Red · ABS keycaps | MIT |
| CherryMX Black · PBT keycaps · Raum | Variant | DSP-Variante „Raum“ von CherryMX Black · PBT keycaps | MIT |
| Topre Purple Hybrid · PBT keycaps · Gedämpft | Variant | DSP-Variante „Gedämpft“ von Topre Purple Hybrid · PBT keycaps | MIT |
| EG Oreo · Hell | Variant | DSP-Variante „Hell“ von EG Oreo | MIT |
| EG Crystal Purple · Tief | Variant | DSP-Variante „Tief“ von EG Crystal Purple | MIT |
| NK Cream · Knackig | Variant | DSP-Variante „Knackig“ von NK Cream | MIT |
| Kailh Box White · Dumpf | Variant | DSP-Variante „Dumpf“ von Kailh Box White | Community |
| Tealios V2 · Raum | Variant | DSP-Variante „Raum“ von Tealios V2 | GPL-3.0 |
| SteelSeries Apex Pro V2 · Gedämpft | Variant | DSP-Variante „Gedämpft“ von SteelSeries Apex Pro V2 | Community |
| Unicomp Classic · Hell | Variant | DSP-Variante „Hell“ von Unicomp Classic | Community |
| MX Blue · Full Travel · Tief | Variant | DSP-Variante „Tief“ von MX Blue · Full Travel | MIT |
| Turquoise (Full Travel) · Knackig | Variant | DSP-Variante „Knackig“ von Turquoise (Full Travel) | MIT |
| pandas · Dumpf | Variant | DSP-Variante „Dumpf“ von pandas | MIT |
| Zoom75 Real · Raum | Variant | DSP-Variante „Raum“ von Zoom75 Real | Eigen |
| Zoom75 Real 2 (clean) · Gedämpft | Variant | DSP-Variante „Gedämpft“ von Zoom75 Real 2 (clean) | Eigen |
| CherryMX Blue · PBT keycaps · Hell | Variant | DSP-Variante „Hell“ von CherryMX Blue · PBT keycaps | MIT |
| CherryMX Brown · ABS keycaps · Tief | Variant | DSP-Variante „Tief“ von CherryMX Brown · ABS keycaps | MIT |
| CherryMX Red · PBT keycaps · Knackig | Variant | DSP-Variante „Knackig“ von CherryMX Red · PBT keycaps | MIT |
| CherryMX Black · ABS keycaps · Dumpf | Variant | DSP-Variante „Dumpf“ von CherryMX Black · ABS keycaps | MIT |
| Full Creamy Goodness · Raum | Variant | DSP-Variante „Raum“ von Full Creamy Goodness | MIT |
| MX Black · Full Travel · Gedämpft | Variant | DSP-Variante „Gedämpft“ von MX Black · Full Travel | MIT |
| MX Brown · Full Travel · Hell | Variant | DSP-Variante „Hell“ von MX Brown · Full Travel | MIT |
| Rosenclick · Tief | Variant | DSP-Variante „Tief“ von Rosenclick | Community |
| Glorious Panda · Knackig | Variant | DSP-Variante „Knackig“ von Glorious Panda | Community |
| Sine Bumps · Dumpf | Variant | DSP-Variante „Dumpf“ von Sine Bumps | Community |
| Minimal Tick · Raum | Variant | DSP-Variante „Raum“ von Minimal Tick | Community |
| Audio Pack 1 · Gedämpft | Variant | DSP-Variante „Gedämpft“ von Audio Pack 1 | Community |
| CherryMX Blue · ABS keycaps · Gedämpft | Variant | DSP-Variante „Gedämpft“ von CherryMX Blue · ABS keycaps | MIT |
| CherryMX Brown · PBT keycaps · Hell | Variant | DSP-Variante „Hell“ von CherryMX Brown · PBT keycaps | MIT |
| CherryMX Red · ABS keycaps · Tief | Variant | DSP-Variante „Tief“ von CherryMX Red · ABS keycaps | MIT |
| CherryMX Black · PBT keycaps · Knackig | Variant | DSP-Variante „Knackig“ von CherryMX Black · PBT keycaps | MIT |
| Topre Purple Hybrid · PBT keycaps · Dumpf | Variant | DSP-Variante „Dumpf“ von Topre Purple Hybrid · PBT keycaps | MIT |
| EG Oreo · Raum | Variant | DSP-Variante „Raum“ von EG Oreo | MIT |
| EG Crystal Purple · Gedämpft | Variant | DSP-Variante „Gedämpft“ von EG Crystal Purple | MIT |
| Office 01 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 02 · Carbon | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 03 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 04 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Mouserelease 05 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 06 · Ceramic | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 07 · Glass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 08 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 09 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 10 · Resonant | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 11 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 12 · Carbon | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 13 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 14 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 15 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 16 · Ceramic | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 17 · Glass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 18 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 19 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Back 20 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 21 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 22 · Carbon | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 23 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 24 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Close 25 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 26 · Ceramic | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 27 · Glass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 28 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 29 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 30 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 31 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 32 · Carbon | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 33 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 34 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 35 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 36 · Ceramic | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 37 · Glass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 38 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 39 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Drop 40 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 41 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 42 · Carbon | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 43 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 44 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 45 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 46 · Ceramic | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 47 · Glass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 48 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 49 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 50 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 51 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 52 · Carbon | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 53 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 54 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glitch 55 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 56 · Ceramic | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 57 · Glass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 58 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 59 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Maximize 60 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 61 · Direct | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 62 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 63 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Maximize 64 · Arcade | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 65 · Felt | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 66 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 67 · Glass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Maximize 68 · Walnut | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 69 · Brass | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 70 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 71 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Minimize 72 · Carbon | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 73 · Low Profile | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 74 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 75 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Minimize 76 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 77 · Glass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 78 · Walnut | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Minimize 79 · Brass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 80 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 81 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Open 82 · Carbon | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 83 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 84 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Open 85 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 86 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 87 · Glass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 88 · Walnut | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 89 · Brass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 90 · Resonant | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 91 · Direct | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 92 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 93 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 94 · Arcade | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 95 · Felt | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 96 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Scroll 97 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 98 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 99 · Brass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Select 100 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 101 · Direct | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 102 · Carbon | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Select 103 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 104 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 105 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 106 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 107 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 108 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 109 · Brass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 110 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Tick 111 · Direct | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 112 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Tick 113 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 114 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Toggle 115 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 116 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Toggle 117 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 118 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 119 · Brass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 120 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 121 · Direct | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 122 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 123 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 124 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 125 · Felt | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 126 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 127 · Glass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 128 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 129 · Brass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 130 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 131 · Direct | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 132 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 133 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 134 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 135 · Felt | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 136 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 137 · Glass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 138 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 139 · Brass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 140 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 141 · Direct | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 142 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 143 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 144 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 145 · Felt | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 146 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 147 · Glass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 148 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 149 · Brass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 150 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 151 · Direct | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 152 · Carbon | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 153 · Low Profile | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 154 · Arcade | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 155 · Felt | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 156 · Ceramic | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 157 · Glass | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 158 · Walnut | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Office 159 · Walnut | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 160 · Brass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 161 · Resonant | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 162 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Mouserelease 163 · Carbon | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 164 · Low Profile | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 165 · Arcade | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 166 · Felt | Variant | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 167 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 168 · Glass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 169 · Walnut | Variant | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 170 · Brass | Variant | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |

## Mouse (80)

| Name | Type | Source | License |
|---|---|---|---|
| Ping | Recording | Mechvibes (MIT) | MIT |
| Holz | Recording | Mechvibes (MIT) | MIT |
| Vibration | Recording | Mechvibes (MIT) | MIT |
| Chat | Recording | Mechvibes (MIT) | MIT |
| Logitech G502 | Recording | Mechvibes++ (MIT) | MIT |
| Razer Mamba Elite | Recording | Mechvibes++ (MIT) | MIT |
| Corsair M65 Elite | Recording | Mechvibes++ (MIT) | MIT |
| Corsair Harpoon RGB | Recording | Mechvibes++ (MIT) | MIT |
| Apple Magic Mouse | Recording | Mechvibes++ (MIT) | MIT |
| Amazon Gaming Mouse | Recording | Mechvibes++ (MIT) | MIT |
| Logitech M570 Trackball | Recording | Mechvibes++ (MIT) | MIT |
| Logitech G502 · Tief | Variant | DSP-Variante „Tief“ von Logitech G502 | MIT |
| Razer Mamba Elite · Hell | Variant | DSP-Variante „Hell“ von Razer Mamba Elite | MIT |
| Corsair M65 Elite · Gedämpft | Variant | DSP-Variante „Gedämpft“ von Corsair M65 Elite | MIT |
| Apple Magic Mouse · Raum | Variant | DSP-Variante „Raum“ von Apple Magic Mouse | MIT |
| Amazon Gaming Mouse · Knackig | Variant | DSP-Variante „Knackig“ von Amazon Gaming Mouse | MIT |
| Synth Optischer Klick | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Leiser Klick | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Arcade | Synthesized | Synthesized with Python and NumPy | CC0 |
| Synth Blubb | Synthesized | Synthesized with Python and NumPy | CC0 |
| Logitech Click 01 · Direct | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Click 02 · Carbon | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Mouserelease 03 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 04 · Arcade | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Click 05 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 06 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 07 · Glass | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Mouseclick 08 · Walnut | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 09 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 10 · Resonant | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 11 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 12 · Carbon | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 13 · Low Profile | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 14 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 15 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 16 · Ceramic | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 17 · Glass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 18 · Walnut | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 19 · Brass | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 20 · Resonant | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 21 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 22 · Carbon | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 23 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 24 · Arcade | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 25 · Felt | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 26 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 27 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 28 · Walnut | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 29 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 30 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 31 · Direct | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 32 · Carbon | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 33 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 34 · Arcade | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 35 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 36 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 37 · Glass | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 38 · Walnut | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 39 · Brass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 40 · Resonant | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 41 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 42 · Carbon | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 43 · Low Profile | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 44 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 45 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 46 · Ceramic | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 47 · Glass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 48 · Walnut | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 49 · Brass | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 50 · Resonant | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 51 · Direct | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 52 · Carbon | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 53 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Select 54 · Arcade | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 55 · Felt | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 56 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Select 57 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 58 · Walnut | Variant | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 59 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Select 60 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |

## Controller (50)

| Name | Type | Source | License |
|---|---|---|---|
| Arcade Click | Synthesized | ClickWave | MIT |
| Soft Switch | Synthesized | ClickWave | MIT |
| Retro Pulse | Synthesized | ClickWave | MIT |
| F310 Press 01 · Direct | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Click 02 · Carbon | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 03 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| F310 Press 04 · Arcade | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Click 05 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 06 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| F310 Press 07 · Glass | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 08 · Walnut | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 09 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| F310 Press 10 · Resonant | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 11 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Back 12 · Carbon | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 13 · Low Profile | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 14 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Back 15 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 16 · Ceramic | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 17 · Glass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Close 18 · Walnut | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 19 · Brass | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 20 · Resonant | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Close 21 · Direct | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 22 · Carbon | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 23 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 24 · Arcade | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 25 · Felt | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 26 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 27 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 28 · Walnut | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 29 · Brass | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Drop 30 · Resonant | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 31 · Direct | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 32 · Carbon | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Drop 33 · Low Profile | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 34 · Arcade | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 35 · Felt | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 36 · Ceramic | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 37 · Glass | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 38 · Walnut | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 39 · Brass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 40 · Resonant | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 41 · Direct | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 42 · Carbon | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 43 · Low Profile | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 44 · Arcade | Variant | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glitch 45 · Felt | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 46 · Ceramic | Variant | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Click 47 · Glass | Variant | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |

## Scroll wheel (1)

| Name | Type | Source | License |
|---|---|---|---|
| Scroll Ticks | Synthesized | Synthesized with Python and NumPy | CC0 |
