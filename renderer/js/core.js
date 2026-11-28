import { Engine, K, DEVICE_KINDS } from './engine.js';
import { t } from './i18n.js';
import { toast } from './widgets.js';
import { keyLabel, MOUSE_LABEL_KEY } from './keys.js';

import { padFamily, padLabel, PAD_FAMILIES } from './controller.js';
export { K, DEVICE_KINDS };

export const desktop = window.desktop || null;      // von preload.js (nur in Electron)

// ---------------------------------------------------------------- Ereignis-Bus
const bus = new EventTarget();
export const on = (name, fn) => bus.addEventListener(name, fn);
export const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));

// ---------------------------------------------------------------- Backend (Electron oder Browser-Testmodus)
const unwrap = (r) => { if (!r.ok) throw new Error(r.error); return r.data; };
const memSounds = new Map();                          // nur Browser-Modus (nicht persistent)
export const backend = desktop ? {
  list: async () => unwrap(await desktop.listPacks()),
  read: async (k, id) => unwrap(await desktop.readPack(k, id)),
  getSettings: () => desktop.getSettings(),
  setSettings: (s) => desktop.setSettings(s),
  importPack: async (mode) => unwrap(await desktop.importPack(mode)),
  deletePack: async (k, id) => unwrap(await desktop.deletePack(k, id)),
  openFolder: async () => unwrap(await desktop.openPacksFolder()),
  saveSound: async (name, bytes) => unwrap(await desktop.saveSound(name, bytes)),
  readSound: async (id) => unwrap(await desktop.readSound(id)),
  deleteSound: async (id) => unwrap(await desktop.deleteSound(id)),
} : {
  list: async () => (await fetch('../packs/index.json')).json(),
  read: async (k, id) => {
    const base = `../packs/${k}/${id}/`;
    const config = await (await fetch(base + 'config.json')).json();
    return { config, files: { [config.sound]: new Uint8Array(await (await fetch(base + config.sound)).arrayBuffer()) } };
  },
  getSettings: async () => { try { return JSON.parse(localStorage.getItem('clickwave') || localStorage.getItem('mechsound') || '{}'); } catch { return {}; } },
  setSettings: async (s) => { try { localStorage.setItem('clickwave', JSON.stringify(s)); } catch { /* ok */ } },
  saveSound: async (name, bytes) => { const id = name + '-' + Date.now(); memSounds.set(id, bytes); return { id, name }; },
  readSound: async (id) => memSounds.get(id),
  deleteSound: async (id) => memSounds.delete(id),
};

// ---------------------------------------------------------------- Zustand
export const DEFAULTS = {
  privacyVersion: 0, termsVersion: 0, setupComplete: false,
  lang: null, mode: 'system', accent: '#6366f1', themeId: 'indigo', randomOnStart: false,
  bg: { type: 'none', image: null, preset: null, blur: 8, dim: 45 },
  studioStyle: 'glass', studioDensity: 'roomy', deviceColors: {},
  masterVol: 1, panWidth: 1, previewOnSelect: true, wheelFromPack: false, reduceMotion: false, startPage: 'home',
  autoUpdates: true,
  enabled: true, kbEnabled: true, kbCompact: true, mouseEnabled: true, kbPack: 'cherrymx-blue-abs', mousePack: 'logi-g502',
  padEnabled: true, padPack: 'arcade-click', padVol: 0.8, kbVol: 0.8, mouseVol: 0.8, pitchVar: 0.03, pan: true, keyUp: true, autostart: false, closeToTray: true,
  fav: { keyboard: [], mouse: [], controller: [] },
  map: { keyboard: {}, mouse: {}, controller: {} },                  // Overrides: Taste/Maustaste -> Slot
  userSounds: [],                                    // [{ id, name }]
};
export const S = {};
export const engine = new Engine(S);
export const ui = { packs: { keyboard: [], mouse: [], controller: [], scroll: [] }, waves: {}, loading: { keyboard: 0, mouse: 0, controller: 0 }, hook: null, padBackend: null, padDevices: [], padActive: null, padHeld: new Map(), padAxes: new Map(), counter: 0, played: 0, events: [] };
export const activePad = () => ui.padDevices.find((pad) => pad.id === ui.padActive);
export const activePadFamily = () => {
  const family = padFamily(activePad());
  return Object.hasOwn(PAD_FAMILIES, family) ? family : 'xbox';
};
export const padStatus = () => {
  const pad = activePad();
  if (!pad) return t(ui.padBackend ? 'pad.disconnected' : 'pad.unavailable');
  const family = PAD_FAMILIES[padFamily(pad)] || t('nav.controller');
  return t('pad.connected', { family, n: ui.padDevices.length });
};
export const meta = (kind, id) => (ui.packs[kind] || []).find((p) => p.id === id);

export function loadSettings(raw) {
  const d = structuredClone(DEFAULTS);
  Object.assign(S, d, raw);
  S.bg = { ...d.bg, ...(raw.bg || {}) };
  S.deviceColors = { ...(raw.deviceColors || {}) };
  S.fav = { ...d.fav, ...(raw.fav || {}) };
  S.map = { ...d.map, ...(raw.map || {}) };
  S.userSounds = Array.isArray(raw.userSounds) ? raw.userSounds : [];
  for (const key of ['masterVol', 'panWidth', ...Object.values(K).map(({ vol }) => vol)]) {
    S[key] = Number.isFinite(S[key]) ? Math.max(0, Math.min(1, S[key])) : DEFAULTS[key];
  }
}
let saveTimer = null;
export function saveNow() {
  clearTimeout(saveTimer);
  return backend.setSettings(JSON.parse(JSON.stringify(S)));
}
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveNow().catch(console.error), 250);
}

export function setKeyboardCompact(compact) {
  if (compact === S.kbCompact) return;
  S.kbCompact = compact; save(); emit('keyboard-size');
}

// ---------------------------------------------------------------- Packs dekodieren (mit Cache)
const decoded = new Map();
const MAX_CACHED_PACKS = 4;
const MAX_CACHED_PACK_BYTES = 8 * 1024 * 1024;
let decodedBytes = 0;

function dropDecoded(key) {
  const entry = decoded.get(key);
  if (!entry) return;
  decodedBytes -= entry.bytes;
  decoded.delete(key);
}

function limitDecoded() {
  while (decoded.size > MAX_CACHED_PACKS || decodedBytes > MAX_CACHED_PACK_BYTES) {
    dropDecoded(decoded.keys().next().value);
  }
}
export function waveOfDef(d) {
  const data = d.buf.getChannelData(0), sr = d.buf.sampleRate, from = Math.floor(d.start * sr), to = Math.min(data.length, from + Math.floor(Math.min(d.dur, 0.16) * sr));
  const n = 36, step = Math.max(1, Math.floor((to - from) / n)), out = [];
  for (let i = 0; i < n; i++) { let m = 0; for (let j = from + i * step; j < Math.min(to, from + (i + 1) * step); j++) m = Math.max(m, Math.abs(data[j])); out.push(m); }
  const mx = Math.max(...out, 1e-6);
  return out.map((v) => Math.round((v / mx) ** 0.6 * 100));
}
function computeWave(pk) {
  const key = pk.defs['30'] ? '30' : pk.defs.left ? 'left' : Object.keys(pk.defs).find((k) => !k.endsWith('-up'));
  return pk.defs[key] ? waveOfDef(pk.defs[key]) : null;
}
export function getDecoded(kind, id) {
  const k = kind + '/' + id;
  const cached = decoded.get(k);
  if (cached) {
    decoded.delete(k);
    decoded.set(k, cached);
    return cached.promise;
  }
  const entry = { bytes: 0, promise: null };
  entry.promise = backend.read(kind, id).then((raw) => engine.decodePack(kind, raw)).then((pk) => {
    if (!ui.waves[k] && !meta(kind, id)?.wave) ui.waves[k] = computeWave(pk);
    if (decoded.get(k) === entry) {
      const buffers = new Set(Object.values(pk.defs).map(({ buf }) => buf));
      for (const buf of buffers) entry.bytes += 4 * buf.length * buf.numberOfChannels;
      decodedBytes += entry.bytes;
      limitDecoded();
    }
    return pk;
  });
  entry.promise.catch(() => { if (decoded.get(k) === entry) dropDecoded(k); });
  decoded.set(k, entry);
  limitDecoded();
  return entry.promise;
}
export const waveOf = (kind, p) => p.wave || ui.waves[kind + '/' + p.id] || null;
export function forgetPack(kind, id) { dropDecoded(kind + '/' + id); }

export function clearSoundCache() {
  decoded.clear();
  decodedBytes = 0;
  fileDefs.clear();
}

export async function selectPack(kind, id, { preview = S.previewOnSelect } = {}) {
  const token = ++ui.loading[kind];
  try {
    const pk = await getDecoded(kind, id);
    if (token !== ui.loading[kind]) return;          // neuere Auswahl hat Vorrang
    engine.packs[kind] = pk;
    S[K[kind].pack] = id; save();
    emit('active');
    if (preview) { await engine.resume(); engine.preview(kind); }
  } catch (e) {
    toast(t('toast.packFail', { name: meta(kind, id)?.name || id, err: e.message }), 'bad');
  }
}
export function step(kind, dir) {
  const list = ui.packs[kind]; if (!list.length) return;
  const i = Math.max(0, list.findIndex((p) => p.id === S[K[kind].pack]));
  selectPack(kind, list[(i + dir + list.length) % list.length].id);
}
export const randomPack = (kind) => { const l = ui.packs[kind]; if (l.length) selectPack(kind, l[Math.floor(Math.random() * l.length)].id); };

export async function refreshPacks() { ui.packs = { keyboard: [], mouse: [], controller: [], scroll: [], ...(await backend.list()) }; emit('packs'); }

// ---------------------------------------------------------------- eigene Sounds & Overrides
const fileDefs = new Map();
export async function fileDef(id) {
  const cached = fileDefs.get(id);
  if (cached) fileDefs.delete(id);
  const pending = cached || backend.readSound(id).then((bytes) => engine.defFromFile(bytes));
  fileDefs.set(id, pending);
  if (!cached) pending.catch(() => { if (fileDefs.get(id) === pending) fileDefs.delete(id); });
  if (fileDefs.size > 8) fileDefs.delete(fileDefs.keys().next().value);
  return pending;
}
export async function addSoundFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  try { await engine.defFromFile(bytes); } catch { throw new Error(t('err.badAudio', { name: file.name })); }
  const saved = await backend.saveSound(file.name, bytes);
  S.userSounds.push(saved); save();
  return saved;
}
export async function removeSoundFile(id) {
  await backend.deleteSound(id);
  S.userSounds = S.userSounds.filter((s) => s.id !== id);
  for (const kind of DEVICE_KINDS) for (const [k, sl] of Object.entries(S.map[kind])) if (sl.t === 'file' && sl.id === id) delete S.map[kind][k];
  fileDefs.delete(id); save(); rebuildOverrides();
}

async function resolveSlot(slot) {
  if (slot.t === 'none') return 'mute';
  const vol = slot.vol ?? 1, rate = 2 ** ((slot.pitch || 0) / 12);
  if (slot.t === 'file') return { def: await fileDef(slot.id), up: null, vol, rate };
  const pk = await getDecoded(slot.kind, slot.pack), def = pk.defs[slot.key];
  return def ? { def, up: pk.defs[slot.key + '-up'] || null, vol, rate } : null;
}
let overrideVersion = 0;
export async function rebuildOverrides() {
  const version = ++overrideVersion;
  const out = Object.fromEntries(DEVICE_KINDS.map((kind) => [kind, {}]));
  await Promise.all(DEVICE_KINDS.flatMap((kind) => Object.entries(S.map[kind]).map(async ([key, slot]) => {
    try {
      const resolved = await resolveSlot(slot);
      if (resolved) out[kind][key] = resolved;
    } catch (error) {
      console.warn('Override nicht ladbar', kind, key, error);
    }
  })));
  if (version !== overrideVersion) return;
  engine.ovr = out;
  emit('overrides');
}
/** Slot für mehrere Tasten setzen (slot = null entfernt den Override). */
export function setSlot(kind, keys, slot) {
  for (const k of keys) {
    if (slot) S.map[kind][k] = { ...slot }; else delete S.map[kind][k];
  }
  save(); return rebuildOverrides();
}
export function patchSlot(kind, keys, patch) {
  for (const k of keys) if (S.map[kind][k] && S.map[kind][k].t !== 'none') Object.assign(S.map[kind][k], patch);
  save(); return rebuildOverrides();
}

// ---------------------------------------------------------------- Beschriftungen
export function sampleLabel(kind, key) {
  if (kind === 'keyboard') return keyLabel(+key);
  if (kind === 'controller') return padLabel(key, activePadFamily());
  if (kind === 'mouse') return MOUSE_LABEL_KEY[key] ? t(MOUSE_LABEL_KEY[key]) : String(key);
  return String(key).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());      // Scroll-Packs
}
export function slotLabel(slot) {
  if (!slot) return t('slot.default');
  if (slot.t === 'none') return t('slot.muted');
  if (slot.t === 'file') return slot.name;
  return `${meta(slot.kind, slot.pack)?.name || slot.pack} · ${sampleLabel(slot.kind, slot.key)}`;
}

// ---------------------------------------------------------------- Import
export async function doImport(mode) {
  try {
    const r = await backend.importPack(mode);
    if (r.canceled) return;
    await refreshPacks();
    toast(t('toast.imported', { name: r.name }), 'ok');
    ui.libTab = r.kind;
    await selectPack(r.kind, r.id);
  } catch (e) { toast(t('toast.importFail', { err: e.message }), 'bad'); }
}
