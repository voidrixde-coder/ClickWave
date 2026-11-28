# ClickWave

ClickWave gives your keyboard, mouse, and controller their own sound, including while you use other applications. It ships with **250 keyboard profiles, 80 mouse profiles, 50 controller profiles, and 8 scroll sounds**. For recording sources and licenses, see the [sound catalog](SOUNDLISTE.md) and [credits](CREDITS.md).

## Download

Get the 64-bit Windows installer from the [latest GitHub release](https://github.com/voidrixde-coder/ClickWave/releases/latest).

On first launch, ClickWave guides you through language, terms and privacy, appearance, an optional controller test, and sound previews. You can reopen the guide under **Settings → Data & Setup**.

## Features

- **Live 3D views** show your inputs on the keyboard, mouse, and controller. Drag the model to rotate. Click the canvas and scroll to zoom.
- **Device tests** let you try keys, clicks, the scroll wheel, sticks, and triggers on the model or with your own hardware.
- **Sound assignments** give individual keys, mouse buttons, scrolling, and controller inputs their own sounds, volume, pitch, or mute settings.
- **Sound library** includes search, tone filters, previews, and favorites. Import Mechvibes v1 or v2 packs from a ZIP or folder, or pick your own WAV, MP3, OGG, FLAC, or M4A file.
- **Appearance** includes light, dark, and system modes, six presets, custom colors and backgrounds, device colors, and reduced motion.
- **Language and layout** pair German with ISO-DE QWERTZ and English with US-ANSI QWERTY. The keyboard switches between compact and full-size layouts.
- **Background audio** can be toggled from the tray or with **Ctrl+Alt+M**. Settings include startup behavior, master volume, and stereo width.

ClickWave detects Xbox, PlayStation, and Nintendo controllers connected through your operating system over USB or Bluetooth. Unknown controllers use the Xbox model for the preview. Browser mode supports standard-mapped gamepads while the page is active.

## Windows updates

The installed Windows app checks GitHub at startup and every two minutes. The top-right status shows availability and download progress. Choose **Restart now** to install a downloaded update immediately, or let ClickWave install it on the next launch. Manual checks and automatic update preferences are under **Settings → Updates**.

If you installed v2.2.0 before the repository became public and see a GitHub sign-in prompt, install v2.2.1 once to switch to the public update feed.

## Build from source

Use [Node.js 22 or later](https://nodejs.org).

```bash
npm install
npm start
```

Build the Windows installer and update metadata with `npm run dist -- --win nsis --publish never`. The output is in `dist`. A Windows release includes the installer, its block map, and `latest.yml`. Build the portable Windows version with `npx electron-builder --win portable --x64`.

| Platform | Input support |
| --- | --- |
| Windows | Global input is available in the desktop app. |
| macOS | Allow ClickWave under **Privacy & Security → Accessibility** and **Input Monitoring**. |
| Linux | Global input works under X11. On Wayland, input is captured in the app window. |

## Sound pack format

Mechvibes-compatible packs use a `config.json` and audio. V1 keyboard definitions use libuiohook scan codes. For example, A is `30`, and `30-up` is its release sound. V2 uses names such as `KeyA`, `Space`, and `MouseLeft`. When a key has no sample, ClickWave can use a fallback from the pack.

Controller packs set `"type": "controller"`. V1 definitions use positions such as `south`, `dpadUp`, and `rightTrigger`, with an optional `-up` release sample. `south` is A on Xbox, Cross on PlayStation, and B on Nintendo.

## Project files and diagnostics

- `main.js` and `preload.js` handle the Electron window, tray, and app communication.
- `lib/` contains input hooks, pack management, profile migration, and updates.
- `renderer/` contains the interface, audio engine, and 3D views.
- `packs/` contains the included sounds and waveform index.
- `tools/` contains pack generation and validation scripts. Run `npm run check` for translations, pack imports, controller handling, and update tests.

Settings, imported packs, and custom sounds are stored in the local Electron profile. **Settings → Diagnostics** shows input mode, audio status, and recent inputs.
