import { DOM_TO_UIO, MOUSE_V2, ALL_CODES, keyPan } from './keys.js';

import { padPan, sdlKey } from './controller.js';

export const K = {
  keyboard: { pack: 'kbPack', vol: 'kbVol', on: 'kbEnabled' },
  mouse: { pack: 'mousePack', vol: 'mouseVol', on: 'mouseEnabled' },
  controller: { pack: 'padPack', vol: 'padVol', on: 'padEnabled' },
};
export const DEVICE_KINDS = Object.keys(K);

const MAX_VOICES = 32;               // begrenzter Voice-Pool wie im Original
const MAX_FILE_SEC = 1.5;            // eigene Dateien werden pro Anschlag auf diese Länge gekürzt
const toAB = (u8) => (u8 instanceof ArrayBuffer ? u8 : u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));

export class Engine {
  /** @param {object} settings  gemeinsames, veränderliches Settings-Objekt */
  constructor(settings) {
    this.s = settings;
    this.ctx = null; this.master = null;
    this.packs = Object.fromEntries(DEVICE_KINDS.map((kind) => [kind, null]));
    this.ovr = Object.fromEntries(DEVICE_KINDS.map((kind) => [kind, {}]));      // aufgelöste Overrides: key -> 'mute' | { def, up, vol, rate }
    this.voices = [];
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.08;
    this.master = ctx.createGain();
    this.master.gain.value = this.s.masterVol ?? 1;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.ctx = ctx;
    return ctx;
  }
  resume() { const c = this.ensure(); return c.state === 'running' ? Promise.resolve() : c.resume(); }
  updateVolume() { if (this.master) this.master.gain.setTargetAtTime(this.s.masterVol, this.ctx.currentTime, .025); }
  get info() {
    const c = this.ctx;
    return c ? { state: c.state, rate: c.sampleRate, latency: Math.round(((c.baseLatency || 0) + (c.outputLatency || 0)) * 1000) } : { state: 'idle', rate: 0, latency: 0 };
  }

  // ------------------------------------------------------------ Dekodieren (v1 + v2, single + multi, Scroll-Packs)
  async decodeFile(bytes) { return this.ensure().decodeAudioData(toAB(bytes).slice(0)); }

  async decodePack(kind, { config, files }) {
    const cache = {};
    const decode = async (name) => {
      if (!(name in cache)) cache[name] = files[name] ? await this.decodeFile(files[name]) : null;
      return cache[name];
    };
    const defs = {};
    const put = (key, buf, startMs, durMs) => {
      if (!buf || !(durMs > 1)) return;
      defs[key] = { buf, start: startMs / 1000, dur: Math.max(0.001, Math.min(durMs / 1000, buf.duration - startMs / 1000)) };
    };

    if (config.definitions) {                                      // Mechvibes v2
      for (const [name, d] of Object.entries(config.definitions)) {
        const key = kind === 'controller' ? sdlKey(name) : kind === 'mouse' ? MOUSE_V2[name] : DOM_TO_UIO[name];
        const timing = d && d.timing;
        if (!key || !Array.isArray(timing)) continue;
        const buf = await decode(d.audio_file || config.audio_file);
        timing.slice(0, 2).forEach(([a, b], i) => put(i === 0 ? String(key) : key + '-up', buf, a, b - a));
      }
    } else if (config.key_define_type === 'multi') {               // v1: eine Datei je Taste
      for (const [k, n] of Object.entries(config.defines || {})) if (typeof n === 'string') { const b = await decode(n); put(k, b, 0, b ? b.duration * 1000 : 0); }
      const m = /\{(\d+)-(\d+)\}/.exec(config.sound || '');
      const pool = [];
      if (m) for (let i = +m[1]; i <= +m[2]; i++) { const b = await decode(config.sound.replace(m[0], i)); if (b) pool.push(b); }
      const up = config.soundup ? await decode(config.soundup) : null;
      if (kind === 'keyboard') for (const c of ALL_CODES) {
        if (pool.length && !defs[c]) put(String(c), pool[c % pool.length], 0, pool[c % pool.length].duration * 1000);
        if (up && !defs[c + '-up']) put(c + '-up', up, 0, up.duration * 1000);
      }
    } else {                                                        // v1: ein Sprite, [start, dauer]
      const buf = await decode(config.sound);
      if (!buf) throw new Error('Audio file “' + config.sound + '” missing');
      for (const [k, v] of Object.entries(config.defines || {})) if (Array.isArray(v) && v.length === 2) put(k, buf, v[0], v[1]);
    }

    const pressKeys = Object.keys(defs).filter((k) => !k.endsWith('-up'));
    if (!pressKeys.length) throw new Error('No playable sounds in this pack');
    const letters = pressKeys.filter((k) => +k >= 16 && +k <= 50);
    return { config, defs, fallback: letters.length ? letters : pressKeys };
  }

  async loadPack(kind, raw) { const pk = await this.decodePack(kind, raw); this.packs[kind] = pk; return pk; }

  /** Eigene Datei → Sample-Definition (gekürzt) */
  async defFromFile(bytes) {
    const buf = await this.decodeFile(bytes);
    if (buf.duration <= MAX_FILE_SEC) return { buf, start: 0, dur: buf.duration };
    const frames = Math.floor(MAX_FILE_SEC * buf.sampleRate);
    const sample = this.ctx.createBuffer(buf.numberOfChannels, frames, buf.sampleRate);
    for (let channel = 0; channel < buf.numberOfChannels; channel++) {
      sample.copyToChannel(buf.getChannelData(channel).subarray(0, frames), channel);
    }
    return { buf: sample, start: 0, dur: sample.duration };
  }

  // ------------------------------------------------------------ Abspielen
  /** Einzelnes Sample abspielen (Vorschau, Overrides). */
  playDef(d, { vol = 1, rate = 1, pan = 0 } = {}) {
    const ctx = this.ensure();
    if (ctx.state !== 'running') ctx.resume();
    const t = ctx.currentTime, src = ctx.createBufferSource();
    src.buffer = d.buf; src.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g);
    let tail = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
    tail.connect(this.master);
    const voice = { src, g, tail };
    if (this.voices.length >= MAX_VOICES) this._steal(this.voices.shift(), t);
    this.voices.push(voice);
    src.onended = () => {
      const i = this.voices.indexOf(voice); if (i >= 0) this.voices.splice(i, 1);
      try { src.disconnect(); g.disconnect(); tail.disconnect(); } catch { /* ok */ }
    };
    src.start(t, d.start, d.dur);
    return true;
  }
  _steal(v, t) {          // ältesten Sound kurz ausblenden statt hart abzuschneiden (kein Knacken)
    try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 0.006); v.src.stop(t + 0.008); } catch { /* ok */ }
  }

  /**
   * Eingabe-Ereignis abspielen.
   * @returns {boolean} true, wenn tatsächlich ein Sound gestartet wurde
   */
  play(kind, key, up = false, dir = 0) {
    const s = this.s, pk = this.packs[kind];
    const setting = K[kind];
    if (!this.ctx || !s.enabled || !setting || !s[setting.on]) return false;
    if (up && !s.keyUp) return false;

    const name = String(key);
    const o = this.ovr[kind][name];
    let d, vol = s[setting.vol], rate = 1;

    if (o === 'mute') return false;
    if (o) {                                           // eigener Sound für diese Taste / Maustaste
      d = up ? o.up : o.def;
      vol *= o.vol; rate = o.rate;
    } else if (kind === 'mouse' && name === 'wheel') {
      if (!s.wheelFromPack || up) return false;
      d = pk?.defs.wheel;
    } else {
      if (!pk) return false;
      d = pk.defs[up ? name + '-up' : name];
      if (!d && kind === 'controller') d = pk.defs[up ? 'south-up' : 'south'] || (!up && pk.defs[pk.fallback[0]]);
      if (!d && !up) {
        if (kind === 'keyboard') d = pk.defs[pk.fallback[(+name) % pk.fallback.length]];
        else if (['middle', 'back', 'forward'].includes(name)) d = pk.defs.left;
      }
      if (up) vol *= 0.8;
    }
    if (!d) return false;

    rate *= 1 + (Math.random() * 2 - 1) * s.pitchVar;
    if (name === 'wheel' && dir > 0) rate *= 1.05;     // Rad nach oben minimal höher
    const pan = kind === 'keyboard' ? keyPan(+name) : kind === 'controller' ? padPan(name) : 0;
    return this.playDef(d, { vol, rate, pan: s.pan ? pan * (s.panWidth ?? 1) : 0 });
  }

  preview(kind) {
    const sequences = {
      keyboard: [[30, 0], [31, 120], [57, 250]],
      mouse: [['left', 0], ['right', 300]],
      controller: [['south', 0], ['dpadLeft', 155], ['rightTrigger', 310]],
    };
    const seq = sequences[kind];
    seq.forEach(([k, ms]) => setTimeout(() => { this.play(kind, k); setTimeout(() => this.play(kind, k, true), 70); }, ms));
  }
}
