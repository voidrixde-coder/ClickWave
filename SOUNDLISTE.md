# Soundbibliothek

ClickWave enthält **250 Tastatur-, 80 Maus- und 50 Controller-Profile** sowie ein Zusatzprofil mit acht Mausrad-Sounds. Die 277 neuen Profile verwenden Web-Aufnahmen und weiterbearbeitete Samples. Ein Profil enthält passende Anschläge für die Eingaben des jeweiligen Geräts sowie je nach Profil Loslass- oder Scroll-Sounds. Die mitgelieferten Sounds funktionieren offline.

## Quellen der Web-Samples

- [Keyboard Soundpack 1 von unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) und [StavSounds-Tastaturaufnahmen](https://freesound.org/people/StavSounds/), übernommen aus den [CC0-Audiopaketen von Clatterbox](https://github.com/zordhalo/clatterbox/tree/main/src-tauri/resources/packs). Dort stehen die Dateinamen der jeweiligen Originalaufnahmen.
- [Keyboard Typing von j1987](https://freesound.org/people/j1987/sounds/79388/), [Mouse Clicks & Scrolls von OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) und [Gamepad Quickly Pressing Buttons von FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) auf Freesound, jeweils [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- [UI Audio](https://kenney.nl/assets/ui-audio) und [Interface Sounds](https://kenney.nl/assets/interface-sounds) von Kenney, übernommen aus dem [Audio-Mirror](https://github.com/GeorgeQLe/assets-sfx-ui) mit beiliegenden CC0-Lizenzen unter `assets/licenses/`.

Die neuen Profile kürzen und normalisieren die Originale, kombinieren passende Anschläge und verwenden je nach Klangfarbe Filter, Tonhöhe oder Resonanzen. `packs/index.json` dokumentiert die Quellen und das Hauptsample jedes neuen Profils. `tools/expand_web_packs.py` erwartet einen Ordner mit `clatterbox.zip`, `sfx-ui.zip` sowie den drei Freesound-HQ-Vorschauen `79388-keyboard.mp3`, `320146-mouse.mp3` und `740413-gamepad.mp3`.

## Tastatur (250)

| Name | Typ | Quelle | Lizenz |
|---|---|---|---|
| CherryMX Red · ABS keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Red · PBT keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Blue · ABS keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Blue · PBT keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Brown · ABS keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Brown · PBT keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Black · ABS keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| CherryMX Black · PBT keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| Topre Purple Hybrid · PBT keycaps | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| EG Oreo | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| EG Crystal Purple | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| NK Cream | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| pandas | Aufnahme | kbsim von Thomas Lai (MIT, via KeySounds) | MIT |
| MX Black · Full Travel | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| MX Brown · Full Travel | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| MX Blue · Full Travel | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| Full Creamy Goodness | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| Turquoise (Full Travel) | Aufnahme | Mechvibes (MIT, via KeySounds) | MIT |
| Deep Thock (Synth) | Synthetisch | MechKeys (MIT) | MIT |
| Bubble Pop (Synth) | Synthetisch | MechKeys (MIT) | MIT |
| Laptop Keyboard (Synth) | Synthetisch | MechKeys (MIT) | MIT |
| Arcade Blips (Synth) | Synthetisch | MechKeys (MIT) | MIT |
| Typewriter (Synth) | Synthetisch | MechKeys (MIT) | MIT |
| Audio Pack 1 | Aufnahme | wayclick_soundpacks (Community) | Community |
| Rosenclick | Aufnahme | wayclick_soundpacks (Community) | Community |
| Tealios V2 | Aufnahme | wayclick_soundpacks (Community) | GPL-3.0 |
| Glorious Panda | Aufnahme | wayclick_soundpacks (Community) | Community |
| Minimal Tick | Aufnahme | wayclick_soundpacks (Community) | Community |
| SteelSeries Apex Pro V2 | Aufnahme | wayclick_soundpacks (Community) | Community |
| Sine Bumps | Aufnahme | wayclick_soundpacks (Community) | Community |
| Unicomp Classic | Aufnahme | wayclick_soundpacks (Community) | Community |
| Kailh Box White | Aufnahme | wayclick_soundpacks (Community) | Community |
| Zoom75 Real | Aufnahme | Eigene Aufnahme (Upload) | Eigen |
| Zoom75 Real 2 (clean) | Aufnahme | Eigene Aufnahme (Upload) | Eigen |
| Synth Thock | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Marmor | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Holzblock | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Membran | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Blase | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Schreibmaschine | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Retro Klick | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Soft Tap | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Glas | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Cream Thock | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| CherryMX Blue · ABS keycaps · Tief | Variante | DSP-Variante „Tief“ von CherryMX Blue · ABS keycaps | MIT |
| CherryMX Brown · PBT keycaps · Knackig | Variante | DSP-Variante „Knackig“ von CherryMX Brown · PBT keycaps | MIT |
| CherryMX Red · ABS keycaps · Dumpf | Variante | DSP-Variante „Dumpf“ von CherryMX Red · ABS keycaps | MIT |
| CherryMX Black · PBT keycaps · Raum | Variante | DSP-Variante „Raum“ von CherryMX Black · PBT keycaps | MIT |
| Topre Purple Hybrid · PBT keycaps · Gedämpft | Variante | DSP-Variante „Gedämpft“ von Topre Purple Hybrid · PBT keycaps | MIT |
| EG Oreo · Hell | Variante | DSP-Variante „Hell“ von EG Oreo | MIT |
| EG Crystal Purple · Tief | Variante | DSP-Variante „Tief“ von EG Crystal Purple | MIT |
| NK Cream · Knackig | Variante | DSP-Variante „Knackig“ von NK Cream | MIT |
| Kailh Box White · Dumpf | Variante | DSP-Variante „Dumpf“ von Kailh Box White | Community |
| Tealios V2 · Raum | Variante | DSP-Variante „Raum“ von Tealios V2 | GPL-3.0 |
| SteelSeries Apex Pro V2 · Gedämpft | Variante | DSP-Variante „Gedämpft“ von SteelSeries Apex Pro V2 | Community |
| Unicomp Classic · Hell | Variante | DSP-Variante „Hell“ von Unicomp Classic | Community |
| MX Blue · Full Travel · Tief | Variante | DSP-Variante „Tief“ von MX Blue · Full Travel | MIT |
| Turquoise (Full Travel) · Knackig | Variante | DSP-Variante „Knackig“ von Turquoise (Full Travel) | MIT |
| pandas · Dumpf | Variante | DSP-Variante „Dumpf“ von pandas | MIT |
| Zoom75 Real · Raum | Variante | DSP-Variante „Raum“ von Zoom75 Real | Eigen |
| Zoom75 Real 2 (clean) · Gedämpft | Variante | DSP-Variante „Gedämpft“ von Zoom75 Real 2 (clean) | Eigen |
| CherryMX Blue · PBT keycaps · Hell | Variante | DSP-Variante „Hell“ von CherryMX Blue · PBT keycaps | MIT |
| CherryMX Brown · ABS keycaps · Tief | Variante | DSP-Variante „Tief“ von CherryMX Brown · ABS keycaps | MIT |
| CherryMX Red · PBT keycaps · Knackig | Variante | DSP-Variante „Knackig“ von CherryMX Red · PBT keycaps | MIT |
| CherryMX Black · ABS keycaps · Dumpf | Variante | DSP-Variante „Dumpf“ von CherryMX Black · ABS keycaps | MIT |
| Full Creamy Goodness · Raum | Variante | DSP-Variante „Raum“ von Full Creamy Goodness | MIT |
| MX Black · Full Travel · Gedämpft | Variante | DSP-Variante „Gedämpft“ von MX Black · Full Travel | MIT |
| MX Brown · Full Travel · Hell | Variante | DSP-Variante „Hell“ von MX Brown · Full Travel | MIT |
| Rosenclick · Tief | Variante | DSP-Variante „Tief“ von Rosenclick | Community |
| Glorious Panda · Knackig | Variante | DSP-Variante „Knackig“ von Glorious Panda | Community |
| Sine Bumps · Dumpf | Variante | DSP-Variante „Dumpf“ von Sine Bumps | Community |
| Minimal Tick · Raum | Variante | DSP-Variante „Raum“ von Minimal Tick | Community |
| Audio Pack 1 · Gedämpft | Variante | DSP-Variante „Gedämpft“ von Audio Pack 1 | Community |
| CherryMX Blue · ABS keycaps · Gedämpft | Variante | DSP-Variante „Gedämpft“ von CherryMX Blue · ABS keycaps | MIT |
| CherryMX Brown · PBT keycaps · Hell | Variante | DSP-Variante „Hell“ von CherryMX Brown · PBT keycaps | MIT |
| CherryMX Red · ABS keycaps · Tief | Variante | DSP-Variante „Tief“ von CherryMX Red · ABS keycaps | MIT |
| CherryMX Black · PBT keycaps · Knackig | Variante | DSP-Variante „Knackig“ von CherryMX Black · PBT keycaps | MIT |
| Topre Purple Hybrid · PBT keycaps · Dumpf | Variante | DSP-Variante „Dumpf“ von Topre Purple Hybrid · PBT keycaps | MIT |
| EG Oreo · Raum | Variante | DSP-Variante „Raum“ von EG Oreo | MIT |
| EG Crystal Purple · Gedämpft | Variante | DSP-Variante „Gedämpft“ von EG Crystal Purple | MIT |
| Office 01 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 02 · Carbon | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 03 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 04 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Mouserelease 05 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 06 · Ceramic | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 07 · Glass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 08 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 09 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 10 · Resonant | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 11 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 12 · Carbon | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 13 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 14 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 15 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 16 · Ceramic | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 17 · Glass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 18 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 19 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Back 20 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 21 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 22 · Carbon | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 23 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 24 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Close 25 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 26 · Ceramic | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 27 · Glass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 28 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 29 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 30 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 31 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 32 · Carbon | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 33 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 34 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 35 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 36 · Ceramic | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 37 · Glass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 38 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 39 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Drop 40 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 41 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 42 · Carbon | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 43 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 44 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 45 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 46 · Ceramic | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 47 · Glass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 48 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 49 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 50 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 51 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 52 · Carbon | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 53 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 54 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glitch 55 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 56 · Ceramic | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 57 · Glass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 58 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 59 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Maximize 60 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 61 · Direct | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 62 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 63 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Maximize 64 · Arcade | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 65 · Felt | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 66 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 67 · Glass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Maximize 68 · Walnut | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 69 · Brass | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 70 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 71 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Minimize 72 · Carbon | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Office 73 · Low Profile | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Desk 74 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 75 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Minimize 76 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 77 · Glass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 78 · Walnut | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Minimize 79 · Brass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 80 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 81 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Open 82 · Carbon | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 83 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 84 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Open 85 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 86 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 87 · Glass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 88 · Walnut | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 89 · Brass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 90 · Resonant | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 91 · Direct | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 92 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 93 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 94 · Arcade | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 95 · Felt | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 96 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Scroll 97 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 98 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 99 · Brass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Select 100 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 101 · Direct | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 102 · Carbon | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Select 103 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 104 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 105 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 106 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 107 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 108 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Switch 109 · Brass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 110 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Tick 111 · Direct | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 112 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Tick 113 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 114 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Toggle 115 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 116 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Toggle 117 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Desk 118 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 119 · Brass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 120 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 121 · Direct | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 122 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 123 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 124 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 125 · Felt | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 126 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 127 · Glass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 128 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 129 · Brass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 130 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 131 · Direct | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 132 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 133 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 134 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 135 · Felt | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 136 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 137 · Glass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 138 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 139 · Brass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 140 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 141 · Direct | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 142 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 143 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 144 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 145 · Felt | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 146 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 147 · Glass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 148 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 149 · Brass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 150 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 151 · Direct | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 152 · Carbon | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 153 · Low Profile | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 154 · Arcade | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 155 · Felt | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 156 · Ceramic | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 157 · Glass | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Desk 158 · Walnut | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Office 159 · Walnut | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 160 · Brass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 161 · Resonant | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 162 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Mouserelease 163 · Carbon | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 164 · Low Profile | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 165 · Arcade | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |
| Desk 166 · Felt | Variante | [j1987](https://freesound.org/people/j1987/sounds/79388/) | CC0-1.0 |
| Click 167 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 168 · Glass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Office 169 · Walnut | Variante | [unicaegames](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | CC0-1.0 |
| Tactile 170 · Brass | Variante | [StavSounds via Clatterbox](https://freesound.org/people/StavSounds/) | CC0-1.0 |

## Maus (80)

| Name | Typ | Quelle | Lizenz |
|---|---|---|---|
| Ping | Aufnahme | Mechvibes (MIT) | MIT |
| Holz | Aufnahme | Mechvibes (MIT) | MIT |
| Vibration | Aufnahme | Mechvibes (MIT) | MIT |
| Chat | Aufnahme | Mechvibes (MIT) | MIT |
| Logitech G502 | Aufnahme | Mechvibes++ (MIT) | MIT |
| Razer Mamba Elite | Aufnahme | Mechvibes++ (MIT) | MIT |
| Corsair M65 Elite | Aufnahme | Mechvibes++ (MIT) | MIT |
| Corsair Harpoon RGB | Aufnahme | Mechvibes++ (MIT) | MIT |
| Apple Magic Mouse | Aufnahme | Mechvibes++ (MIT) | MIT |
| Amazon Gaming Mouse | Aufnahme | Mechvibes++ (MIT) | MIT |
| Logitech M570 Trackball | Aufnahme | Mechvibes++ (MIT) | MIT |
| Logitech G502 · Tief | Variante | DSP-Variante „Tief“ von Logitech G502 | MIT |
| Razer Mamba Elite · Hell | Variante | DSP-Variante „Hell“ von Razer Mamba Elite | MIT |
| Corsair M65 Elite · Gedämpft | Variante | DSP-Variante „Gedämpft“ von Corsair M65 Elite | MIT |
| Apple Magic Mouse · Raum | Variante | DSP-Variante „Raum“ von Apple Magic Mouse | MIT |
| Amazon Gaming Mouse · Knackig | Variante | DSP-Variante „Knackig“ von Amazon Gaming Mouse | MIT |
| Synth Optischer Klick | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Leiser Klick | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Arcade | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Synth Blubb | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
| Logitech Click 01 · Direct | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Click 02 · Carbon | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Mouserelease 03 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 04 · Arcade | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Click 05 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 06 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 07 · Glass | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Mouseclick 08 · Walnut | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 09 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 10 · Resonant | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 11 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 12 · Carbon | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 13 · Low Profile | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 14 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 15 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 16 · Ceramic | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 17 · Glass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 18 · Walnut | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 19 · Brass | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 20 · Resonant | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 21 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Logitech Click 22 · Carbon | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 23 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 24 · Arcade | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 25 · Felt | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 26 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 27 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 28 · Walnut | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 29 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 30 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 31 · Direct | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 32 · Carbon | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 33 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 34 · Arcade | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 35 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scratch 36 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 37 · Glass | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 38 · Walnut | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 39 · Brass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 40 · Resonant | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 41 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 42 · Carbon | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 43 · Low Profile | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 44 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 45 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 46 · Ceramic | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 47 · Glass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 48 · Walnut | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 49 · Brass | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 50 · Resonant | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Scroll 51 · Direct | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 52 · Carbon | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 53 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Select 54 · Arcade | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 55 · Felt | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 56 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Select 57 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| Logitech Click 58 · Walnut | Variante | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/320146/) | CC0-1.0 |
| Switch 59 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Select 60 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |

## Controller (50)

| Name | Typ | Quelle | Lizenz |
|---|---|---|---|
| Arcade Click | Synthetisch | ClickWave | MIT |
| Soft Switch | Synthetisch | ClickWave | MIT |
| Retro Pulse | Synthetisch | ClickWave | MIT |
| F310 Press 01 · Direct | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Click 02 · Carbon | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 03 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| F310 Press 04 · Arcade | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Click 05 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 06 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| F310 Press 07 · Glass | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 08 · Walnut | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Rollover 09 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| F310 Press 10 · Resonant | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 11 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Back 12 · Carbon | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 13 · Low Profile | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 14 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Back 15 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 16 · Ceramic | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 17 · Glass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Close 18 · Walnut | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 19 · Brass | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 20 · Resonant | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Close 21 · Direct | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 22 · Carbon | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 23 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 24 · Arcade | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 25 · Felt | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 26 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Confirmation 27 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 28 · Walnut | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 29 · Brass | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Drop 30 · Resonant | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 31 · Direct | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 32 · Carbon | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Drop 33 · Low Profile | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 34 · Arcade | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 35 · Felt | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 36 · Ceramic | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 37 · Glass | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 38 · Walnut | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 39 · Brass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 40 · Resonant | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 41 · Direct | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glass 42 · Carbon | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 43 · Low Profile | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Switch 44 · Arcade | Variante | [Kenney](https://kenney.nl/assets/ui-audio) | CC0-1.0 |
| Glitch 45 · Felt | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |
| F310 Press 46 · Ceramic | Variante | [FOSSarts](https://freesound.org/people/FOSSarts/sounds/740413/) | CC0-1.0 |
| Click 47 · Glass | Variante | [Kenney](https://kenney.nl/assets/interface-sounds) | CC0-1.0 |

## Mausrad (1)

| Name | Typ | Quelle | Lizenz |
|---|---|---|---|
| Scroll Ticks | Synthetisch | Synthetisch erzeugt (Python/NumPy) | CC0 |
