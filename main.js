'use strict';
const { app, BrowserWindow, ipcMain, dialog, Tray, Menu, nativeImage, globalShortcut, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { Worker } = require('node:worker_threads');
const packs = require('./lib/packs');
const { startControllers } = require('./lib/controllers');
const { migrateLegacyProfile } = require('./lib/profile');
const { createUpdates } = require('./lib/updates');

if (process.platform === 'win32') app.setAppUserModelId('de.mechsound.app');
const PRIVACY_VERSION = 1;
const TERMS_VERSION = 1;
const setupApproved = (s) => s.privacyVersion === PRIVACY_VERSION && s.termsVersion === TERMS_VERSION;
const BUILTIN = path.join(__dirname, 'packs');
const userDir = () => path.join(app.getPath('userData'), 'packs');
const soundsDir = () => path.join(app.getPath('userData'), 'sounds');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const ICON = path.join(__dirname, 'assets', 'icon.png');
const WINDOW_ICON = process.platform === 'win32' ? path.join(__dirname, 'assets', 'icon.ico') : ICON;

let win = null, tray = null, quitting = false, enabled = true;
let hook = { ok: false, error: null }, controllers = null, controllerError = null;
let inputReady;
let updates;
const sendInput = (message) => { if (win && !win.isDestroyed()) win.webContents.send('input', message); };
const windowVisible = () => !!win && !win.isDestroyed() && win.isVisible() && !win.isMinimized();

// ---------------------------------------------------------------- Einstellungen
const readSettings = () => { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { return {}; } };
function writeSettings(s) {
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2));
}

// ---------------------------------------------------------------- Globale Eingabe (libuiohook)
async function startWindowsKeyboard() {
  let worker;
  try { worker = new Worker(path.join(__dirname, 'lib', 'windows-keyboard.js')); }
  catch (error) { console.error('Windows keyboard:', error.message); return false; }
  return new Promise((resolve) => {
    let ready = false;
    const timeout = setTimeout(() => { worker.terminate(); resolve(false); }, 3000);
    worker.on('message', (message) => {
      if (message.ready) {
        ready = true;
        clearTimeout(timeout);
        app.once('before-quit', () => worker.postMessage('stop'));
        resolve(true);
      } else if (message.error) {
        console.error('Windows keyboard:', message.error);
      } else if (ready) sendInput(message);
    });
    worker.on('error', (error) => console.error('Windows keyboard:', error.message));
    worker.once('exit', () => { clearTimeout(timeout); resolve(false); });
  });
}

async function startHook() {
  let uIOhook;
  try { ({ uIOhook } = require('uiohook-napi')); }
  catch (e) { hook = { ok: false, error: 'uiohook-napi konnte nicht geladen werden: ' + e.message }; return; }
  const physicalKeyboard = process.platform === 'win32' && await startWindowsKeyboard();
  if (!physicalKeyboard) {
    const position = ({ keycode }) => keycode === 0x0e46 ? 86 : keycode;
    uIOhook.on('keydown', (e) => sendInput({ t: 'kd', code: position(e) }));
    uIOhook.on('keyup', (e) => sendInput({ t: 'ku', code: position(e) }));
  }
  uIOhook.on('mousedown', (e) => sendInput({ t: 'md', b: e.button }));
  uIOhook.on('mouseup', (e) => sendInput({ t: 'mu', b: e.button }));
  uIOhook.on('wheel', (e) => sendInput({ t: 'wh', dir: e.rotation > 0 ? 1 : -1 }));
  try { uIOhook.start(); hook = { ok: true, error: null, keyboard: physicalKeyboard ? 'scancode' : 'uiohook' }; }
  catch (e) { hook = { ok: false, error: 'Hook-Start fehlgeschlagen: ' + e.message }; }
  app.on('before-quit', () => { try { uIOhook.stop(); } catch { /* egal */ } });
}

function startApprovedInput(settings) {
  if (!setupApproved(settings)) return;
  inputReady ??= (async () => {
    try { controllers = startControllers(sendInput); }
    catch (error) { controllerError = error.message; console.error('Controller:', controllerError); }
    await startHook();
    globalShortcut.register('CommandOrControl+Alt+M', () => setEnabled(!enabled));
    buildTray();
  })();
  return inputReady;
}

// ---------------------------------------------------------------- Fenster & Tray
function createWindow(hidden) {
  win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 760, minHeight: 560, show: !hidden,
    title: 'ClickWave', backgroundColor: '#12141b', autoHideMenuBar: true, icon: WINDOW_ICON,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: false,
      backgroundThrottling: false,                    // Sound muss auch im Hintergrund sofort kommen
      autoplayPolicy: 'no-user-gesture-required',     // AudioContext startet ohne Klick
    },
  });
  win.setMenuBarVisibility(false);
  for (const event of ['show', 'hide', 'minimize', 'restore']) {
    win.on(event, () => win.webContents.send('window:visible', windowVisible()));
  }
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    const settings = readSettings();
    if (setupApproved(settings) && settings.setupComplete && settings.closeToTray !== false) win.hide();
    else app.quit();
  });
}

function setEnabled(v) {
  enabled = !!v;
  if (win && !win.isDestroyed()) win.webContents.send('enabled', enabled);
  buildTray();
}

function buildTray() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'ClickWave öffnen', click: () => { win.show(); win.focus(); } },
    { label: 'Sounds aktiv', type: 'checkbox', checked: enabled, enabled: !!inputReady, click: (i) => setEnabled(i.checked) },
    { type: 'separator' },
    { label: 'Beenden', click: () => { quitting = true; app.quit(); } },
  ]));
}

function createTray() {
  try {
    tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 20, height: 20 }));
    tray.setToolTip('ClickWave');
    tray.on('click', () => (win.isVisible() ? win.hide() : (win.show(), win.focus())));
    buildTray();
  } catch (e) { console.error('Tray nicht verfügbar:', e.message); }
}

// ---------------------------------------------------------------- IPC
const wrap = (fn) => async (_e, ...a) => { try { return { ok: true, data: await fn(...a) }; } catch (e) { return { ok: false, error: e.message }; } };

ipcMain.handle('diag', async () => {
  await inputReady;
  return {
    hook, controller: { ok: !!controllers, error: controllerError, devices: controllers?.devices() || [] },
    setupLanguage: ['de', 'en'].find((lang) => process.argv.includes('--setup-lang=' + lang)),
    privacyVersion: PRIVACY_VERSION, termsVersion: TERMS_VERSION, platform: process.platform, arch: process.arch, electron: process.versions.electron,
    userData: app.getPath('userData'), packsDir: userDir(), enabled,
  };
});
ipcMain.handle('packs:list', wrap(() => packs.listPacks(BUILTIN, userDir())));
ipcMain.handle('packs:read', wrap((kind, id) => packs.readPack(BUILTIN, userDir(), kind, id)));
ipcMain.handle('packs:delete', wrap((kind, id) => packs.deletePack(userDir(), kind, id)));
ipcMain.handle('packs:import', wrap(async (mode) => {
  const r = await dialog.showOpenDialog(win, mode === 'zip'
    ? { title: 'Mechvibes-Pack (ZIP) wählen', properties: ['openFile'], filters: [{ name: 'ZIP-Archiv', extensions: ['zip'] }] }
    : { title: 'Pack-Ordner wählen', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  return mode === 'zip' ? packs.importFromZip(userDir(), r.filePaths[0]) : packs.importFromDir(userDir(), r.filePaths[0]);
}));
ipcMain.handle('packs:open-folder', wrap(async () => { fs.mkdirSync(userDir(), { recursive: true }); await shell.openPath(userDir()); return true; }));
ipcMain.handle('sounds:save', wrap((name, bytes) => packs.saveSound(soundsDir(), name, bytes)));
ipcMain.handle('sounds:read', wrap((id) => packs.readSound(soundsDir(), id)));
ipcMain.handle('sounds:delete', wrap((id) => packs.deleteSound(soundsDir(), id)));
ipcMain.handle('settings:get', () => readSettings());
ipcMain.handle('settings:set', async (_e, s) => {
  writeSettings(s);
  try { app.setLoginItemSettings({ openAtLogin: !!s.autostart, args: s.autostart ? ['--hidden'] : [] }); } catch { /* Linux ohne Support */ }
  await startApprovedInput(s);
  if (setupApproved(s) && s.setupComplete) updates?.start();
  return true;
});
ipcMain.on('enabled:set', (_e, v) => setEnabled(v));
ipcMain.handle('window:visible', windowVisible);
ipcMain.handle('update:status', () => updates?.status());
ipcMain.handle('update:check', () => updates?.check(true));
ipcMain.handle('update:install', () => updates?.install());

// ---------------------------------------------------------------- Start
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
  app.whenReady().then(() => {
    try { migrateLegacyProfile(app.getPath('appData'), app.getPath('userData')); }
    catch (error) { console.error('Legacy profile:', error.message); }
    const settings = readSettings();
    const setupPending = !setupApproved(settings) || !settings.setupComplete;
    updates = createUpdates({
      app, supported: process.platform === 'win32' && app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE
        && fs.existsSync(path.join(process.resourcesPath, 'app-update.yml')),
      automatic: () => readSettings().autoUpdates !== false,
      report: (state) => { if (win && !win.isDestroyed()) win.webContents.send('update:state', state); },
    });
    createWindow(process.argv.includes('--hidden') && !setupPending);
    createTray();
    startApprovedInput(settings);
    if (!setupPending) updates.start();
  });
  app.on('before-quit', () => { quitting = true; controllers?.stop(); updates?.stop(); });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', () => { /* läuft im Tray weiter */ });
}
