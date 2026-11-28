'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const call = (ch, ...a) => ipcRenderer.invoke(ch, ...a);

// Bewusst NICHT „api“ genannt: window.api kollidierte früher mit Variablen im Renderer.
contextBridge.exposeInMainWorld('desktop', {
  diag: () => call('diag'),
  listPacks: () => call('packs:list'),
  readPack: (kind, id) => call('packs:read', kind, id),
  deletePack: (kind, id) => call('packs:delete', kind, id),
  importPack: (mode) => call('packs:import', mode),
  saveSound: (name, bytes) => call('sounds:save', name, bytes),
  readSound: (id) => call('sounds:read', id),
  deleteSound: (id) => call('sounds:delete', id),
  openPacksFolder: () => call('packs:open-folder'),
  getSettings: () => call('settings:get'),
  setSettings: (s) => call('settings:set', s),
  setEnabled: (v) => ipcRenderer.send('enabled:set', v),
  updateStatus: () => call('update:status'),
  checkUpdate: () => call('update:check'),
  installUpdate: () => call('update:install'),
  onUpdate: (cb) => ipcRenderer.on('update:state', (_e, state) => cb(state)),
  onInput: (cb) => ipcRenderer.on('input', (_e, m) => cb(m)),
  onEnabled: (cb) => ipcRenderer.on('enabled', (_e, v) => cb(v)),
  windowVisible: () => call('window:visible'),
  onWindowVisible: (cb) => ipcRenderer.on('window:visible', (_e, v) => cb(v)),
});
