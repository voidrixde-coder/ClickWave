# ClickWave

Desktop-App für Tastatur-, Maus- und Controller-Sounds, **auch in anderen Programmen**. Mechvibes-kompatibel, mit **250 Tastatur-, 80 Maus- und 50 Controller-Profilen sowie 8 Scroll-Sounds**
(Liste: [`SOUNDLISTE.md`](SOUNDLISTE.md), Herkunft: [`CREDITS.md`](CREDITS.md)).

## Starten

```bash
npm install
npm start
```

Voraussetzung für den Start aus dem Quellcode ist [Node.js 22 oder neuer](https://nodejs.org). `npm run dist` baut einen Installer im Ordner `dist`. Mit `npx electron-builder --win portable --x64` entsteht die portable Windows-App.

Beim ersten Start führt ClickWave durch Sprache, Nutzungsbedingungen, Datenschutzhinweis, Design, einen optionalen Controller-Test und die Soundvorschau. Unter **Einstellungen → Daten & Setup** lassen sich der Assistent, der Datenschutzhinweis und die Nutzungsbedingungen erneut öffnen. Unter **Design → Geräte** hat jedes Modell seine eigene Gehäusefarbe.

### Updates unter Windows

Installierte Windows-Versionen prüfen GitHub beim Start und alle zwei Minuten. Sobald ein Update verfügbar ist, zeigt ClickWave den Download oben rechts an. Nach dem Download kannst du direkt neu starten. Bei aktivierten automatischen Updates wird ein bereits geladenes Update beim nächsten Start installiert. Unter **Einstellungen → Updates** kannst du die Prüfung auch manuell auslösen. Für das private Repository muss dein GitHub-Konto Zugriff haben.

| System | Hinweis |
|---|---|
| Windows | Läuft direkt. Manche Virenscanner melden globale Tastatur-Hooks (`uiohook`) fälschlich; ggf. Ausnahme setzen. |
| macOS | *Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen* (und „Eingabeüberwachung“) für die App erlauben. |
| Linux | Globale Hooks funktionieren unter X11. Unter reinem Wayland hört die App nur auf Eingaben im eigenen Fenster. |

## Funktionen

- **Start:** 3D-Tastatur, Maus in Schrägansicht und Controller zeigen deine Eingaben. Die Tastatur wechselt per Schaltfläche zwischen Kompakt- und Vollformat. Jedes Gerät hat eigene Soundpacks, Lautstärke, Vorschau und einen Ein/Aus-Schalter.
- **Tasten (Editor):** Jeder Tastatur- und Maustaste, dem Mausrad, Controller-Tasten, Triggern und Stick-Richtungen einen **eigenen Sound** geben (aus der Bibliothek oder eigene Audiodatei),
  dazu Lautstärke, Tonhöhe oder stumm schalten. Mehrfachauswahl per Shift/Strg oder Gruppen (Buchstaben, Zahlen, F-Tasten …).
- **Gerätetests:** Tastatur, Maus und Controller haben eigene Live-Ansichten. Probiere Eingaben direkt am 3D-Modell, prüfe das Mausrad und untersuche analoge Sticks oder Trigger.
- **Mausrad:** eigene Belegung oder optional der Scroll-Sound aus dem gewählten Mausprofil.
- **Bibliothek:** Suche, Klangfarben, Quellfilter, Sortierung, Favoriten und Hör-Vorschau vor der Auswahl.
- **Design:** Hell / Dunkel / System, sechs Oberflächenvorlagen, acht Akzentfarben, eigene Farben und Hintergründe sowie eine Option für reduzierte Animationen.
- **Einstellungen:** Gesamtlautstärke, Stereo-Breite, automatische Vorschau, gewünschte Startseite, Daten & Setup sowie Diagnose.
- **Sprache:** Deutsch verwendet ISO-DE mit QWERTZ, Englisch verwendet US-ANSI mit QWERTY. Die Umschaltung unten links ändert gleichzeitig Sprache und Tastaturdarstellung.
- **Import:** Mechvibes-Packs v1 und v2 als ZIP oder Ordner. Eigene Audiodateien (WAV, MP3, OGG, FLAC, M4A) im Sound-Picker.
- Global ein/aus per Tray oder **Strg+Alt+M**, Autostart im Tray, Voice-Pool (32 Stimmen) ohne Knacken.

Controller per USB oder Bluetooth mit dem Betriebssystem verbinden. ClickWave erkennt Xbox, PlayStation und Nintendo anhand des gemeldeten Gerätetyps und zeigt das passende Gehäuse, die Tastenbeschriftung und die Anordnung. Bei unbekannter Gerätekennung verwendet die Vorschau das Xbox-Modell. ClickWave verarbeitet weiterhin die Eingaben des verbundenen Controllers. Im Tray empfängt SDL weiterhin Eingaben. Im Browsermodus unterstützt die App standardbelegte Gamepads bei sichtbarer Seite.

Unter **Einstellungen → Diagnose** stehen der Eingabemodus, Audioinformationen und die letzten Eingaben. Auf der Startseite erscheint ein Hinweis, wenn Eingaben nur im Fenster erfasst werden.

## Projektstruktur

```
main.js / preload.js     Electron: Fenster, Tray, globale Hooks (uiohook-napi), IPC
lib/packs.js             Packs lesen/importieren, eigene Sound-Dateien
lib/controllers.js       Controller-Geräte und Eingabeereignisse über SDL
renderer/js/             engine.js (Audio), core.js (Zustand, Overrides), picker.js, widgets.js, theme.js, i18n.js, keys.js, pages/
renderer/css/app.css     Design-System
packs/                   die mitgelieferten Sounds + index.json (inkl. Wellenformen)
tools/                   build_packs.py, validate_packs.py, test_packs.js, check_i18n.mjs
```

Gespeichert wird in deinem Benutzerordner (Electron `userData`): `settings.json`, `packs/` (importierte Packs), `sounds/` (eigene Dateien).

## Eigene Packs

Format wie Mechvibes: `config.json` + Audio. v1-Tastencodes sind libuiohook-Codes (Esc = 1, A = 30, Space = 57 …), `"30-up"` ist der Loslass-Sound.
v2 nutzt Tastennamen (`KeyA`, `Space`, `MouseLeft` …). Fehlt eine Taste im Pack, nimmt die App einen Buchstaben-Sound als Ersatz.

Controller-Packs setzen `"type": "controller"`. Im v1-Format verwenden sie positionsbasierte Namen wie `south`, `dpadUp` und `rightTrigger`, optional mit `-up` für Loslass-Sounds. `south` ist beispielsweise A auf Xbox, Kreuz auf PlayStation und B auf Nintendo.

## Fehlersuche

- **„Nur im Fenster“:** Der globale Hook läuft nicht (macOS-Rechte, Wayland, oder `uiohook-napi` nicht installiert). Die genaue Meldung steht unter *Einstellungen → Diagnose*.
- **Kein Ton:** Prüfe den Sounds-Schalter und die Gesamtlautstärke. In den Gerätetests kannst du Eingaben gezielt ausprobieren.
- **Tests:** `npm run check` (Übersetzungen + Pack-Import), `npm run validate` (alle Packs).
