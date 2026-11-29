# ClickWave

ClickWave gives your keyboard, mouse, and controller their own sound, including while you use other applications. It ships with **250 keyboard profiles, 80 mouse profiles, 50 controller profiles, and 8 scroll sounds**. For recording sources and licenses, see the [sound catalog](SOUNDLISTE.md) and [credits](CREDITS.md).

## Download

Get the 64-bit Windows installer from the [latest GitHub release](https://github.com/voidrixde-coder/ClickWave/releases/latest).

See the devices and listen to the included sounds on the [ClickWave website](https://voidrixde-coder.github.io/ClickWave/).

ClickWave 3.0.0 runs its Windows desktop and background audio in Rust. Close the window to the system tray to free the 3D view and keep your input sounds active. The tray process used around 10 MB of private RAM in our Windows test. An open 3D window uses more memory.

To move from 2.x to 3.0.0, run the new installer once. It installs the Rust edition in its own program folder and reads your existing settings, sound packs, and assignments. The installer is unsigned and may trigger a Windows SmartScreen prompt.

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

The [code signing policy](CODE_SIGNING.md) describes the Windows signing workflow. The [privacy policy](PRIVACY.md) covers input, local storage and update requests.

## Windows updates

The installed Windows app checks GitHub at startup and every two minutes. The top-right status shows availability and download progress. Choose **Restart now** to install a downloaded update immediately, or let ClickWave install it on the next launch. Manual checks and automatic update preferences are under **Settings → Updates**.

The Electron update channel stays on 2.2.1. The one-time installer switch enables the Rust edition's update channel.

## Build from source

### Windows desktop in Rust

Run `cargo build --locked --release --manifest-path rust/Cargo.toml`. The Rust desktop runs the existing interface and device models in the Windows WebView2 Runtime. Global keyboard and mouse input, SDL controller input, playback, profile storage, tray, and updates run in the Rust process. Closing to the tray releases the WebView2 window and keeps the sounds active.

The Rust desktop reads the ClickWave data under `%APPDATA%\ClickWave`. To test with separate settings, set `CLICKWAVE_PROFILE` to a new folder before launching. Place the [SDL 2.32.8 Windows DLL](https://github.com/libsdl-org/SDL/releases/tag/release-2.32.8) beside the executable, or run from the source checkout with the existing SDL dependency installed.

For unpackaged Windows GNU builds, place the x64 WebView2 SDK loader DLL beside the executable as well. The installer supplies it. Use `-Target x86_64-pc-windows-gnullvm` to bundle an LLVM GNU build.

The native background audio engine supports WAV, MP3, FLAC, AAC/MP4 and Vorbis. Opus audio can still be previewed in the interface. Native Opus playback remains open.

Build an installer with `rust/installer/build.ps1` and supply the paths to `makensis.exe`, `SDL2.dll` and SDL's license using `-Nsis`, `-SdlDll` and `-SdlLicense`. For a signed build, supply `-CertificateThumbprint` from a trusted Windows code-signing identity. The build verifies the signatures on the app and installer.

### Microsoft Store package

ClickWave can be packaged as MSIX for Store signing. Use the package name, publisher, and publisher display name from [Product identity in Partner Center](https://learn.microsoft.com/windows/apps/publish/view-app-identity-details). Use the x64 Rust release binary and the matching x64 runtime DLLs.

```powershell
./rust/installer/build-msix.ps1 -MakeAppx $makeAppxPath -Executable $clickWaveExe `
  -SdlDll $sdlDll -SdlLicense $sdlLicense -WebView2Loader $webView2Loader `
  -PackageName $packageName -Publisher $publisher -PublisherDisplayName $publisherDisplayName `
  -Version 3.1.1.0
```

The resulting package uses Store-managed updates. The standalone app's registry-based startup setting is unavailable in the Store edition. Submit the MSIX using the assigned product identity for Microsoft Store certification and signing. Use a test environment for package testing.

### Electron build and browser preview

Use [Node.js 22 or later](https://nodejs.org).

```bash
npm install
npm start
```

Build the Windows installer and update metadata with `npm run dist -- --win nsis --publish never`. The output is in `dist`. A Windows release includes the installer, its block map, and `latest.yml`. Build the portable Windows version with `npx electron-builder --win portable --x64`.

Use `npm run dist:win:signed` for a signed Windows release. The build in `dist/signed` requires a trusted code-signing identity. Configure its [electron-builder signing options](https://www.electron.build/v26/docs/features/code-signing/code-signing-win/) and keep credentials in the build environment. Before publishing, confirm that Windows reports a valid Authenticode signature for both the installer and `win-unpacked/ClickWave.exe`. Upload the installer, block map, and `latest.yml` from that same build. SmartScreen may still warn on early downloads while the installer builds reputation. [Microsoft SmartScreen guidance](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation)

| Platform | Input support |
| --- | --- |
| Windows | Global input is available in the desktop app. |
| macOS | Allow ClickWave under **Privacy & Security → Accessibility** and **Input Monitoring**. |
| Linux | Global input works under X11. On Wayland, input is captured in the app window. |

## Sound pack format

Mechvibes-compatible packs use a `config.json` and audio. V1 keyboard definitions use libuiohook scan codes. For example, A is `30`, and `30-up` is its release sound. V2 uses names such as `KeyA`, `Space`, and `MouseLeft`. When a key has no sample, ClickWave can use a fallback from the pack.

Controller packs set `"type": "controller"`. V1 definitions use positions such as `south`, `dpadUp`, and `rightTrigger`, with an optional `-up` release sample. `south` is A on Xbox, Cross on PlayStation, and B on Nintendo.

## Project files and diagnostics

- `rust/` contains the Windows desktop host, audio, input, update, and installer code. Use `cargo test --locked --manifest-path rust/Cargo.toml` to check profile compatibility, sound packs, and controller input.
- `main.js`, `preload.js`, and `lib/` contain the legacy Electron host and its desktop services.
- `renderer/` contains the interface, audio engine, and 3D views.
- `packs/` contains the included sounds and waveform index.
- `tools/` contains pack generation and validation scripts. Run `npm run check` for translations, pack imports, controller handling, and update tests.

Settings, imported packs, and custom sounds are stored in the local ClickWave profile. **Settings → Diagnostics** shows input mode, audio status, and recent inputs.
