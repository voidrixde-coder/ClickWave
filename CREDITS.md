# Herkunft & Lizenzen der Sounds

Alle Packs liegen im **Mechvibes-v1-Format** (`config.json` + `sound.ogg`-Sprite). Die vollständige Liste mit Quelle je Pack steht in
[`SOUNDLISTE.md`](SOUNDLISTE.md). Die Packs wurden dafür auf ein einheitliches Format umgerechnet (Sprite, normalisierte Lautstärke).

ClickWave 2.1 enthält 277 zusätzliche, für Geräte-Eingaben bearbeitete Profile aus CC0-Web-Samples. Die Aufnahmequellen und die Bearbeitung stehen in [SOUNDLISTE.md](SOUNDLISTE.md).

| Quelle | Inhalt | Lizenz |
|---|---|---|
| [Mechvibes](https://github.com/hainguyents13/mechvibes) (Hải Nguyễn) | CherryMX (Red/Blue/Brown/Black × ABS/PBT), Topre Purple, EG Oreo, EG Crystal Purple, NK Cream, 4 Maus-Sounds | MIT |
| [KeySounds](https://github.com/viaansharma57-png/KeySounds) / MechKeys | Weitergabe der Mechvibes-Packs inkl. Full-Travel-Packs (Turquoise, Cream, MX Blue/Brown/Black Travel) | MIT |
| [kbsim](https://github.com/tplai/kbsim) (Thomas Lai) | Holy Pandas | MIT |
| [MechKeys](https://github.com/viraj-rgb/MechKeys) | 5 synthetische Tastatur-Packs (Thock, Bubble, Laptop, Arcade, Typewriter) | MIT |
| [Mechvibes++](https://github.com/PyroCalzone/MechVibesPlusPlus) | 7 Maus-Packs (Logitech G502, Razer Mamba, Corsair M65/Harpoon, Apple Magic Mouse, Amazon, Logitech M570) | MIT (Repo) |
| [wayclick_soundpacks](https://github.com/dusklinux/wayclick_soundpacks) | Audio Pack 1, Rosenclick, Tealios V2, Glorious Panda, Minimal Tick, SteelSeries Apex Pro V2, Sine Bumps, Unicomp Classic, Kailh Box White | Community, keine Lizenzdatei im Repo; **Tealios V2: GPL-3.0** |
| MechSound 1.1 | Arcade Click, Soft Switch und Retro Pulse (synthetische Controller-Sounds) | MIT |
| Eigene Aufnahmen (Upload) | Zoom75 Real, Zoom75 Real 2 (clean) | von dir |
| `tools/build_packs.py` | 8 Scroll-Ticks (synthetisch), 36 DSP-Varianten (Pitch/Filter/Raum) + 10 Tastatur- und 4 Maus-Synth-Packs | als Ableitung der Originale bzw. CC0 |

## 3D-Ansichten & App-Logo

| Quelle | Verwendung |
|---|---|
| Von dir bereitgestelltes „Neon-C mit Klangwellenring.png“ | App-Logo und Programmicon (`assets/icon.png`, `assets/icon.ico`) |
| Bereitgestellte Blender-/glTF-Dateien für Xbox und PlayStation | 3D-Ansichten, für ClickWave nach glTF/Draco umgewandelt |
| [Computer mouse](https://blendswap.com/blend/7353) von neogen22 | M510-Maus, für ClickWave eingefärbt, in animierbare Teile unterteilt und als glTF/Draco exportiert. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), Lizenzdatei unter `assets/licenses/mouse-neogen22.txt`. |
| Bereitgestelltes Modell `Vallarta_Christopher_HW2_Controller.obj` | Switch-Pro-Controller, eingefärbt, beschriftet und als glTF/Draco exportiert. Der Modellname nennt Christopher Vallarta. Das Archiv enthält keine Lizenzangabe. |
| [Three.js](https://github.com/mrdoob/three.js) | lokaler WebGL-Renderer und glTF-Lader; MIT, siehe `renderer/js/vendor/LICENSE` |
| [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) | mitgelieferte UI-Schrift, SIL Open Font License 1.1, siehe `renderer/assets/fonts/manrope-ofl.txt` |
| [Google Draco](https://github.com/google/draco) | glTF-Geometriekompression; Apache-2.0, siehe `renderer/js/vendor/draco/LICENSE` |
| [GitHub CLI](https://github.com/cli/cli) | GitHub-Anmeldung für Updates im Windows-Installer. MIT, siehe `resources/github-cli/LICENSE` in der Installation. |

**Hinweise**

- Die Aufnahmen aus Community-Repos haben teils keine ausdrückliche Lizenz. Für den privaten Gebrauch ist das unkritisch; wenn du die App
  **weitergibst oder verkaufst**, prüfe vorher die Rechte der wayclick-Packs und der Mouse-Packs, oder entferne sie (`packs/…` löschen und
  `packs/index.json` anpassen).
- Spiele-Sounds (z. B. Animal Crossing, Cry of Fear, osu!) aus dem wayclick-Repo wurden bewusst **nicht** übernommen.
- Mechvibes-Lizenz: MIT, © Hải Nguyễn. Diese App ist ein eigenständiger Nachbau und nicht mit Mechvibes verbunden.
