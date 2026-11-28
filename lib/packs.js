'use strict';
/* Pack-Verwaltung ohne Electron-Abhängigkeit (testbar mit plain Node). */
const fs = require('fs');
const path = require('path');
const os = require('os');

const KINDS = ['keyboard', 'mouse', 'controller'];            // importierbar
const BUILTIN_KINDS = [...KINDS, 'scroll'];
const safe = (s) => path.basename(String(s));
const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'pack';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const isV2 = (c) => c && typeof c.definitions === 'object' && c.definitions !== null;

function listPacks(builtinDir, userDir) {
  const out = Object.fromEntries(BUILTIN_KINDS.map((kind) => [kind, []]));
  try {
    const idx = readJson(path.join(builtinDir, 'index.json'));
    for (const k of BUILTIN_KINDS) out[k] = [...(idx[k] || [])];
  } catch (e) { console.error('index.json fehlt oder ist defekt:', e.message); }
  for (const kind of KINDS) {
    const base = path.join(userDir, kind);
    if (!fs.existsSync(base)) continue;
    for (const id of fs.readdirSync(base)) {
      try {
        const c = readJson(path.join(base, id, 'config.json'));
        out[kind].push({
          id, name: c.name || id, origin: 'import', source: c.author ? `Import · ${c.author}` : 'Importiert',
          license: c.license || '', tags: c.tags || [], keys: Object.keys(c.defines || c.definitions || {}).length,
          kb: 0, user: true,
        });
      } catch { /* kaputtes Pack ignorieren */ }
    }
  }
  return out;
}

function resolveDir(builtinDir, userDir, kind, id) {
  kind = safe(kind); id = safe(id);
  for (const base of [path.join(userDir, kind), path.join(builtinDir, kind)]) {
    const d = path.join(base, id);
    if (fs.existsSync(path.join(d, 'config.json'))) return d;
  }
  return null;
}

/** Alle vom Config referenzierten Audiodateien einsammeln (v1 single/multi, v2 single/multi). */
function referencedFiles(config) {
  const names = new Set();
  const add = (n) => { if (typeof n === 'string' && n) names.add(n); };
  if (isV2(config)) {
    add(config.audio_file);
    Object.values(config.definitions).forEach((d) => d && add(d.audio_file));
  } else if (config.key_define_type === 'multi') {
    Object.values(config.defines || {}).forEach(add);
    const m = /\{(\d+)-(\d+)\}/.exec(config.sound || '');
    if (m) for (let i = +m[1]; i <= +m[2]; i++) add(config.sound.replace(m[0], i));
    add(config.soundup);
  } else add(config.sound);
  return [...names];
}

function readPack(builtinDir, userDir, kind, id) {
  const dir = resolveDir(builtinDir, userDir, kind, id);
  if (!dir) throw new Error('Pack nicht gefunden: ' + id);
  const config = readJson(path.join(dir, 'config.json'));
  const files = {};
  const root = path.resolve(dir) + path.sep;
  for (const rel of referencedFiles(config)) {
    const p = path.resolve(dir, rel);
    if (p.startsWith(root) && fs.existsSync(p)) files[rel] = fs.readFileSync(p);
  }
  return { config, files };
}

function detectKind(cfg) {
  if (KINDS.includes(cfg.type)) return cfg.type;
  const keys = Object.keys(cfg.defines || cfg.definitions || {});
  return keys.some((k) => /^Mouse/.test(k) || k === 'left' || k === 'right') ? 'mouse' : 'keyboard';
}

function validate(cfg, dir) {
  if (!cfg || typeof cfg !== 'object') throw new Error('config.json ist leer oder kein Objekt.');
  if (!cfg.defines && !isV2(cfg)) throw new Error('Weder „defines“ (v1) noch „definitions“ (v2) in der config.json gefunden.');
  const files = referencedFiles(cfg);
  if (!files.length) throw new Error('Die config.json verweist auf keine Audiodatei.');
  const missing = files.filter((f) => !fs.existsSync(path.resolve(dir, f)));
  if (missing.length === files.length) throw new Error(`Audiodatei fehlt: ${missing[0]}`);
}

function findConfigDir(root) {
  if (fs.existsSync(path.join(root, 'config.json'))) return root;
  for (const e of fs.readdirSync(root, { withFileTypes: true }))
    if (e.isDirectory() && fs.existsSync(path.join(root, e.name, 'config.json'))) return path.join(root, e.name);
  return null;
}

function importFromDir(userDir, srcDir) {
  const dir = findConfigDir(srcDir);
  if (!dir) throw new Error('Keine config.json gefunden.');
  const cfg = readJson(path.join(dir, 'config.json'));
  validate(cfg, dir);
  const kind = detectKind(cfg);
  const id = slug(cfg.name || path.basename(dir)) + '-' + Date.now().toString(36);
  const dst = path.join(userDir, kind, id);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(dir, dst, { recursive: true });
  cfg.id = id;
  fs.writeFileSync(path.join(dst, 'config.json'), JSON.stringify(cfg, null, 1));
  return { kind, id, name: cfg.name || id };
}

function extractZip(file, dest) {
  const AdmZip = require('adm-zip');
  const root = path.resolve(dest);
  for (const e of new AdmZip(file).getEntries()) {
    const target = path.resolve(root, e.entryName);
    if (target !== root && !target.startsWith(root + path.sep)) continue;   // Zip-Slip blockieren
    if (e.isDirectory) { fs.mkdirSync(target, { recursive: true }); continue; }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, e.getData());
  }
}

function importFromZip(userDir, zipFile) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mechsound-'));
  try { extractZip(zipFile, tmp); return importFromDir(userDir, tmp); }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

function deletePack(userDir, kind, id) {
  const d = path.join(userDir, safe(kind), safe(id));
  if (!fs.existsSync(d)) return false;
  fs.rmSync(d, { recursive: true, force: true });
  return true;
}

// ---------------------------------------------------------------- Eigene Sound-Dateien (pro Taste / Mausrad)
const AUDIO_EXT = new Set(['.wav', '.mp3', '.ogg', '.flac', '.m4a', '.aac', '.opus', '.webm']);
const MAX_SOUND_BYTES = 12 * 1024 * 1024;

function saveSound(soundsDir, name, bytes) {
  const ext = path.extname(String(name)).toLowerCase();
  if (!AUDIO_EXT.has(ext)) throw new Error('Dateityp nicht unterstützt: ' + (ext || '?'));
  const buf = Buffer.from(bytes);
  if (!buf.length) throw new Error('Die Datei ist leer.');
  if (buf.length > MAX_SOUND_BYTES) throw new Error('Die Datei ist zu groß (max. 12 MB).');
  fs.mkdirSync(soundsDir, { recursive: true });
  const id = slug(path.basename(name, ext)) + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + ext;
  fs.writeFileSync(path.join(soundsDir, id), buf);
  return { id, name: path.basename(name) };
}
function readSound(soundsDir, id) {
  const p = path.join(soundsDir, safe(id));
  if (!fs.existsSync(p)) throw new Error('Sound-Datei nicht gefunden.');
  return fs.readFileSync(p);
}
function deleteSound(soundsDir, id) {
  const p = path.join(soundsDir, safe(id));
  if (!fs.existsSync(p)) return false;
  fs.rmSync(p, { force: true });
  return true;
}

module.exports = { saveSound, readSound, deleteSound, listPacks, readPack, importFromDir, importFromZip, deletePack, referencedFiles, detectKind, isV2 };
