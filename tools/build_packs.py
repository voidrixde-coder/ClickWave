#!/usr/bin/env python3
"""Baut die komplette Sound-Bibliothek (80 Keyboard + 20 Maus) im Mechvibes-Sprite-Format.
Quellen: Mechvibes-Repo, KeySounds, Mechvibes++, MechKeys, wayclick_soundpacks, eigene ZIPs.
Zusätzlich werden DSP-Varianten und rein synthetische Packs erzeugt (als solche markiert)."""
import json, os, re, math, shutil, subprocess
import numpy as np
from scipy import signal
from scipy.io import wavfile
from fractions import Fraction
from pathlib import Path

SR = 44100
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'packs'))
S = dict(KS='/tmp/src/KeySounds/src/assets/packs', PP='/tmp/src/MechVibesPlusPlus/src/sounds',
         MK='/tmp/src/MechKeys/sounds', WC='/tmp/src/wayclick_soundpacks', MV='/tmp/mv/soundpacks', USER='/tmp/z')
rng = np.random.default_rng(75)

ALL_CODES = [*range(1, 84), 86, 87, 88, 3612, 3613, 3637, 3639, 3640, 3653, 3655, 3657, 3663, 3665, 3666, 3667,
             3675, 3676, 3677, 57416, 57419, 57421, 57424, 60999, 61000, 61001, 61003, 61005, 61007,
             61008, 61009, 61010, 61011]
EVDEV = {96: 3612, 97: 3613, 98: 3637, 100: 3640, 102: 3655, 103: 57416, 104: 3657, 105: 57419, 106: 57421,
         107: 3663, 108: 57424, 109: 3665, 110: 3666, 111: 3667, 125: 3675, 126: 3676, 127: 3677}


# ---------------------------------------------------------------- Audio-Helfer
def decode(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                       capture_output=True)
    if r.returncode or not r.stdout:
        raise RuntimeError(f'decode failed: {path} {r.stderr[:200]}')
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def find_file(base, name):
    p = os.path.join(base, name)
    if os.path.isfile(p):
        return p
    d = os.path.dirname(p)
    stem = os.path.splitext(os.path.basename(name))[0].lower()
    if os.path.isdir(d):
        for f in os.listdir(d):
            if os.path.splitext(f)[0].lower() == stem and os.path.isfile(os.path.join(d, f)):
                return os.path.join(d, f)
    return None


def clean(x, maxlen=0.55, thresh=0.012):
    """Anfangsstille kürzen, Länge begrenzen, Fade-out."""
    loud = np.abs(x) > thresh
    idx = int(np.argmax(loud)) if loud.any() else 0
    x = x[max(0, idx - int(0.002 * SR)):][:int(maxlen * SR)].copy()
    if len(x) < 64:
        x = np.pad(x, (0, 64 - len(x)))
    n = min(len(x), int(0.01 * SR))
    x[-n:] *= np.linspace(1, 0, n)
    return x.astype(np.float32)


def sl(x, s_ms, d_ms):
    return x[int(s_ms * SR / 1000): int((s_ms + d_ms) * SR / 1000)].copy()


# ---------------------------------------------------------------- Pack-Modell
class Pack:
    def __init__(s, pid, name, kind, origin, source, lic='', tags=()):
        s.id, s.name, s.kind, s.origin, s.source, s.lic, s.tags = pid, name, kind, origin, source, lic, list(tags)
        s.samples, s.map, s._k = [], {}, {}

    def add(s, key, x, tag=None):
        tag = tag if tag is not None else key
        if tag not in s._k:
            s._k[tag] = len(s.samples)
            s.samples.append(x)
        s.map[key] = s._k[tag]

    def copy(s, pid, name, origin, source, lic, tags):
        p = Pack(pid, name, s.kind, origin, source, lic, tags)
        p.samples = [x.copy() for x in s.samples]
        p.map = dict(s.map)
        p._k = dict(s._k)
        return p


def slug(t):
    t = t.lower().replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def readcfg(d):
    return json.load(open(os.path.join(d, 'config.json'), encoding='utf-8-sig'))


# ---------------------------------------------------------------- Loader
def load_v1_single(d, pid, name, origin, source, lic='', tags=()):
    cfg = readcfg(d)
    audio = decode(os.path.join(d, cfg['sound']))
    p = Pack(pid, name, 'keyboard', origin, source, lic, tags)
    for k, v in cfg['defines'].items():
        if v and len(v) == 2:
            p.add(k, clean(sl(audio, v[0], v[1])), tag=(v[0], v[1]))
    return p


def load_v1_multi(d, pid, name, origin, source, lic='', tags=()):
    cfg = readcfg(d)
    p = Pack(pid, name, 'keyboard', origin, source, lic, tags)
    cache = {}

    def get(rel):
        f = find_file(d, rel)
        if not f:
            return None, None
        if f not in cache:
            cache[f] = clean(decode(f))
        return cache[f], f

    for k, rel in cfg['defines'].items():
        if not isinstance(rel, str):
            continue
        x, f = get(rel)
        if x is not None:
            p.add(k, x, tag=f)
    snd = cfg.get('sound', '')
    pool = []
    m = re.search(r'\{(\d+)-(\d+)\}', snd)
    if m:
        for i in range(int(m.group(1)), int(m.group(2)) + 1):
            x, f = get(snd.replace(m.group(0), str(i)))
            if x is not None:
                pool.append((x, f))
    up, upf = get(cfg['soundup']) if cfg.get('soundup') else (None, None)
    if pool:
        for c in ALL_CODES:
            if str(c) not in p.map:
                x, f = pool[c % len(pool)]
                p.add(str(c), x, tag=f)
            if up is not None and f'{c}-up' not in p.map:
                p.add(f'{c}-up', up, tag=upf)
    return p


def load_wayclick(d, pid, name, origin, source, lic='', tags=()):
    cfg = readcfg(d)
    p = Pack(pid, name, 'keyboard', origin, source, lic, tags)
    cache = {}

    def get(fn):
        f = find_file(d, fn)
        if not f:
            return None, None
        if f not in cache:
            cache[f] = clean(decode(f))
        return cache[f], f

    for k, fn in cfg['mappings'].items():
        c = int(k)
        c = EVDEV.get(c, c if c < 100 else None)
        if c is None:
            continue
        x, f = get(fn)
        if x is not None:
            p.add(str(c), x, tag=f)
    dfl = [g for g in (get(f) for f in cfg.get('defaults', [])) if g[0] is not None]
    for c in ALL_CODES:
        if str(c) not in p.map and dfl:
            x, f = dfl[c % len(dfl)]
            p.add(str(c), x, tag=f)
    return p


def load_mouse_mv2(d, pid, name):
    cfg = readcfg(d)
    audio = decode(os.path.join(d, cfg['audio_file']))
    p = Pack(pid, name, 'mouse', 'real', 'Mechvibes (MIT)', 'MIT', ['Mechvibes'])
    for key, short in (('MouseLeft', 'left'), ('MouseRight', 'right'), ('MouseMiddle', 'middle')):
        t = cfg['definitions'].get(key, {}).get('timing', [])
        for i, (a, b) in enumerate(t[:2]):
            p.add(short if i == 0 else short + '-up', clean(sl(audio, a, b - a), 0.45))
    return p


def load_mouse_pp(d, pid, name):
    p = Pack(pid, name, 'mouse', 'real', 'Mechvibes++ (MIT)', 'MIT', ['Mechvibes++'])
    for fn, key in (('left-down', 'left'), ('left-up', 'left-up'), ('right-down', 'right'),
                    ('right-up', 'right-up'), ('scroll-down', 'wheel')):
        f = find_file(d, fn)
        if not f:
            continue
        try:
            p.add(key, clean(decode(f), 0.45))
        except RuntimeError:
            print('  übersprungen (defekt/leer):', f)
    return p


# ---------------------------------------------------------------- DSP-Varianten
def pitch(x, st):
    fr = Fraction(2 ** (-st / 12)).limit_denominator(200)  # >1 = tiefer/länger
    return signal.resample_poly(x, fr.numerator, fr.denominator).astype(np.float32)


def lp(x, fc):
    return signal.sosfilt(signal.butter(2, fc, 'low', fs=SR, output='sos'), x).astype(np.float32)


def hp(x, fc):
    return signal.sosfilt(signal.butter(2, fc, 'high', fs=SR, output='sos'), x).astype(np.float32)


def room(x, wet=0.3):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / 0.022)
    ir[0] = 0
    ir = lp(ir.astype(np.float32), 5000)
    ir /= np.abs(ir).max()
    y = np.convolve(x, ir * wet * 0.35)
    return (np.pad(x, (0, len(y) - len(x))) + y).astype(np.float32)


def sat(x, a=2.2):
    return (np.tanh(x * a) / np.tanh(a)).astype(np.float32)


def mix(a, b):
    n = max(len(a), len(b))
    return (np.pad(a, (0, n - len(a))) + np.pad(b, (0, n - len(b)))).astype(np.float32)


VARIANTS = {
    'Tief': lambda x: lp(pitch(x, -3.5), 7500),
    'Hell': lambda x: mix(x, 0.5 * hp(pitch(x, 3), 2500)),
    'Gedämpft': lambda x: lp(x, 2300) * 1.5,
    'Raum': lambda x: room(x, 0.9),
    'Dumpf': lambda x: lp(pitch(x, -6), 3600) * 1.6,
    'Knackig': lambda x: sat(hp(pitch(x, 1.5), 250) * 1.8),
}


def make_variant(base, vname, new_id, new_name):
    p = base.copy(new_id, new_name, 'variant', f'DSP-Variante „{vname}“ von {base.name}',
                  base.lic if base.lic else 'siehe Original', list(dict.fromkeys(base.tags + [vname])))
    p.samples = [clean(VARIANTS[vname](x), 0.7) for x in p.samples]
    return p


# ---------------------------------------------------------------- Synthese
def env(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


def bandnoise(n, fc, q=1.2):
    x = rng.standard_normal(n)
    sos = signal.butter(2, [fc / q ** .5, min(fc * q ** .5, SR / 2 - 100)], 'band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def hit(f, tb, fc, tn, na, drop=0.15, dur=0.18, click=0.5, f2=None, mix2=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    fr = f * (1 - drop * (1 - np.exp(-t / 0.02)))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.sin(ph) * env(n, tb)
    if f2:
        y += mix2 * np.sin(2 * np.pi * f2 * t) * env(n, tb * .6)
    y += na * bandnoise(n, fc) * env(n, tn)
    k = int(.0012 * SR)
    y[:k] += click * rng.standard_normal(k)
    return clean(y.astype(np.float32), dur)


SYNTH_KB = [  # name, f, tb, fc, tn, na, extra
    ('Synth Thock', 150, .045, 900, .012, .5, {}),
    ('Synth Marmor', 520, .030, 3500, .006, .35, dict(f2=1330, mix2=.4)),
    ('Synth Holzblock', 380, .035, 1500, .008, .25, dict(f2=760, mix2=.35)),
    ('Synth Membran', 210, .060, 600, .020, .6, dict(click=.2)),
    ('Synth Blase', 330, .040, 1200, .008, .1, dict(drop=-.5, click=.1)),
    ('Synth Schreibmaschine', 700, .020, 5000, .010, .8, dict(f2=2100, mix2=.3, click=1.0)),
    ('Synth Retro Klick', 1100, .012, 6500, .004, .5, dict(click=.8)),
    ('Synth Soft Tap', 260, .030, 1800, .006, .22, dict(click=.15)),
    ('Synth Glas', 1800, .050, 7000, .008, .3, dict(f2=3900, mix2=.3)),
    ('Synth Cream Thock', 190, .055, 1000, .014, .45, dict(f2=380, mix2=.3, click=.3)),
]


def synth_keyboard(name, f, tb, fc, tn, na, ex):
    p = Pack(slug(name), name, 'keyboard', 'synth', 'Synthetisch erzeugt (Python/NumPy)', 'CC0', ['Synth'])
    gen = [hit(f * (1 + .05 * i - .1), tb, fc * (1 + .04 * i), tn, na, **ex) for i in range(5)]
    exu = {k: v for k, v in ex.items() if k != 'click'}
    up = hit(f * 1.5, tb * .5, fc * 1.2, tn * .6, na * .4, dur=.08, click=.2, **exu) * .35
    spec = {57: .6, 28: .75, 14: .85, 15: .85, 42: .8, 54: .8, 29: .8, 58: .8, 56: .8}
    special = {r: hit(f * r, tb * 1.4, fc * .8, tn * 1.3, na, dur=.22, **ex) for r in set(spec.values())}
    for c in ALL_CODES:
        r = spec.get(c)
        if r:
            p.add(str(c), special[r], tag=('s', r))
        else:
            p.add(str(c), gen[c % 5], tag=('g', c % 5))
        p.add(f'{c}-up', up, tag='up')
    return p


SYNTH_MOUSE = [
    ('Synth Optischer Klick', dict(f=900, tb=.012, fc=4000, tn=.006, na=.5, click=.9)),
    ('Synth Leiser Klick', dict(f=420, tb=.015, fc=1500, tn=.006, na=.2, click=.15)),
    ('Synth Arcade', dict(f=1500, tb=.030, fc=6000, tn=.008, na=.2, f2=2250, mix2=.5, click=.3)),
    ('Synth Blubb', dict(f=300, tb=.040, fc=1000, tn=.008, na=.1, drop=-.6, click=.1)),
]


def synth_mouse(name, kw):
    p = Pack(slug(name), name, 'mouse', 'synth', 'Synthetisch erzeugt (Python/NumPy)', 'CC0', ['Synth'])
    k = dict(kw)
    k.setdefault('dur', .14)
    for key, r in (('left', 1), ('right', .85), ('middle', .7)):
        kk = dict(k)
        kk['f'] = k['f'] * r
        p.add(key, hit(**kk))
        ku = dict(kk, f=kk['f'] * 1.3, tb=kk['tb'] * .5, dur=.07)
        p.add(key + '-up', hit(**ku) * .4)
    p.add('wheel', hit(**dict(k, f=k['f'] * .6, dur=.05, tb=k['tb'] * .4)) * .6)
    return p


SCROLL_TICKS = [  # Name, Parameter
    ('Soft Tick', dict(f=900, tb=.008, fc=3000, tn=.004, na=.3, click=.4, dur=.05)),
    ('Notch', dict(f=520, tb=.012, fc=2200, tn=.005, na=.25, click=.7, dur=.06)),
    ('Wood', dict(f=380, tb=.020, fc=1500, tn=.006, na=.2, f2=760, mix2=.4, click=.3, dur=.07)),
    ('Rubber', dict(f=240, tb=.022, fc=900, tn=.008, na=.3, click=.15, dur=.07)),
    ('Ratchet', dict(f=1300, tb=.006, fc=5500, tn=.003, na=.5, click=1.0, dur=.04)),
    ('Bubble', dict(f=420, tb=.025, fc=1100, tn=.006, na=.08, drop=-.6, click=.1, dur=.08)),
    ('Paper', dict(f=2000, tb=.004, fc=7500, tn=.012, na=.7, click=.2, dur=.06)),
    ('Click', dict(f=1700, tb=.008, fc=4500, tn=.004, na=.35, f2=3400, mix2=.3, click=.8, dur=.05)),
]


def synth_scroll():
    p = Pack('scroll-ticks', 'Scroll Ticks', 'scroll', 'synth', 'Synthetisch erzeugt (Python/NumPy)', 'CC0', ['Synth', 'Scroll'])
    for name, kw in SCROLL_TICKS:
        p.add(slug(name), hit(**kw))
    return p


# ---------------------------------------------------------------- Ausgabe
def fix_silent(p):
    """Stumme Einzelsamples (Fehler in manchen Quell-Packs) durch häufigstes hörbares Sample ersetzen."""
    pk = [float(np.abs(x).max()) for x in p.samples]
    top = max(pk)
    good = [i for i, v in enumerate(pk) if v > 0.08 * top]
    if len(good) == len(pk):
        return
    cnt = {i: 0 for i in good}
    for i in p.map.values():
        if i in cnt:
            cnt[i] += 1
    best = max(cnt, key=cnt.get)
    p.map = {k: (i if i in cnt else best) for k, i in p.map.items()}


def normalize(p):
    fix_silent(p)
    peaks = [float(np.abs(x).max()) for x in p.samples if len(x)]
    g = 0.62 / max(float(np.mean(peaks)), 1e-6)
    g = min(g, 0.78 / max(peaks))   # Reserve für Vorbis-Überschwinger
    p.samples = [(x * g).astype(np.float32) for x in p.samples]


def wave(p, n=36):
    """Grobe Hüllkurve (0-100) des Hauptsounds für die Vorschau in der Oberfläche."""
    key = '30' if '30' in p.map else ('left' if 'left' in p.map else next(iter(p.map)))
    x = np.abs(p.samples[p.map[key]][:int(.16 * SR)])
    v = np.array([b.max() if len(b) else 0 for b in np.array_split(x, n)])
    v = (v / max(float(v.max()), 1e-6)) ** 0.6
    return [int(round(a * 100)) for a in v]


def write(p):
    normalize(p)
    gap = np.zeros(int(.03 * SR), np.float32)
    pos, offs, parts = 0, [], []
    for x in p.samples:
        offs.append([int(pos * 1000 // SR), int(math.ceil(len(x) * 1000 / SR))])
        parts += [x, gap]
        pos += len(x) + len(gap)
    audio = np.concatenate(parts)
    d = os.path.join(OUT, p.kind, p.id)
    os.makedirs(d, exist_ok=True)
    tmp = os.path.join(d, '_t.wav')
    wavfile.write(tmp, SR, (np.clip(audio, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-c:a', 'libvorbis', '-q:a', '3',
                    os.path.join(d, 'sound.ogg')], check=True)
    os.remove(tmp)
    defines = {k: offs[i] for k, i in sorted(p.map.items(), key=lambda kv: (len(kv[0]), kv[0]))}
    cfg = dict(id=p.id, name=p.name, key_define_type='single', includes_numpad=True, sound='sound.ogg',
               defines=defines, type=p.kind, origin=p.origin, source=p.source, license=p.lic, tags=p.tags)
    json.dump(cfg, open(os.path.join(d, 'config.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return dict(id=p.id, name=p.name, origin=p.origin, source=p.source, license=p.lic, tags=p.tags,
                keys=len(defines), kb=os.path.getsize(os.path.join(d, 'sound.ogg')) // 1024, wave=wave(p))


# ---------------------------------------------------------------- Hauptprogramm
def controller_entries():
    for config_path in sorted((Path(OUT) / 'controller').glob('*/config.json')):
        cfg = json.loads(config_path.read_text(encoding='utf-8'))
        audio = config_path.parent / cfg['sound']
        yield dict(id=cfg['id'], name=cfg['name'], origin=cfg['origin'], source=cfg['source'],
                   license=cfg['license'], tags=cfg['tags'],
                   keys=sum(not key.endswith('-up') for key in cfg['defines']),
                   kb=round(audio.stat().st_size / 1024))


def main():
    for kind in ('keyboard', 'mouse', 'scroll'):
        shutil.rmtree(os.path.join(OUT, kind), ignore_errors=True)
    os.makedirs(OUT, exist_ok=True)
    kb, ms = [], []
    ksn = 'Mechvibes (MIT, via KeySounds)'
    ks = [('cherrymx-red-abs', 'single'), ('cherrymx-red-pbt', 'single'), ('cherrymx-blue-abs', 'single'),
          ('cherrymx-blue-pbt', 'single'), ('cherrymx-brown-abs', 'single'), ('cherrymx-brown-pbt', 'single'),
          ('cherrymx-black-abs', 'single'), ('cherrymx-black-pbt', 'single'), ('topre-purple-hybrid-pbt', 'single'),
          ('eg-oreo', 'single'), ('eg-crystal-purple', 'single'), ('nk-cream', 'multi'), ('holy-pandas', 'multi'),
          ('mxblack-travel', 'multi'), ('mxbrown-travel', 'multi'), ('mxblue-travel', 'multi'),
          ('cream-travel', 'multi'), ('turquoise', 'multi')]
    for pid, kind in ks:
        d = os.path.join(S['KS'], pid)
        nm = readcfg(d)['name'].replace(' - ', ' · ').replace('(original by Ryan)', '').strip()
        f = load_v1_single if kind == 'single' else load_v1_multi
        src = 'kbsim von Thomas Lai (MIT, via KeySounds)' if pid == 'holy-pandas' else ksn
        kb.append(f(d, pid, nm, 'real', src, 'MIT', ['Mechvibes']))
    for pid in ('synth-thock', 'synth-bubble', 'synth-laptop', 'synth-arcade', 'synth-typewriter'):
        d = os.path.join(S['MK'], pid)
        nm = readcfg(d)['name'].replace('(synth)', '(Synth)')
        kb.append(load_v1_multi(d, 'mk-' + pid, nm, 'synth', 'MechKeys (MIT)', 'MIT', ['Synth']))
    wc = {'audio_pack_1': 'Audio Pack 1', 'rosenclick': 'Rosenclick', 'tealios_v2': 'Tealios V2',
          'glorious_panda': 'Glorious Panda', 'minimal_tick': 'Minimal Tick',
          'steelseries_apex_pro_v2': 'SteelSeries Apex Pro V2', 'sine_bumps': 'Sine Bumps',
          'unicomp_classic': 'Unicomp Classic', 'kailh_box_white': 'Kailh Box White'}
    for pid, nm in wc.items():
        lic = 'GPL-3.0' if pid == 'tealios_v2' else 'Community'
        kb.append(load_wayclick(os.path.join(S['WC'], pid), pid.replace('_', '-'), nm, 'real',
                                'wayclick_soundpacks (Community)', lic, ['Community']))
    for pid, nm in (('zoom75-real', 'Zoom75 Real'), ('zoom75-real2', 'Zoom75 Real 2 (clean)')):
        kb.append(load_v1_single(os.path.join(S['USER'], pid), pid, nm, 'real', 'Eigene Aufnahme (Upload)',
                                 'Eigen', ['Zoom75', 'Eigene']))
    n_real = len(kb)
    print('Keyboard-Packs aus echten Quellen:', n_real)

    for pid, nm in (('ping', 'Ping'), ('wooden', 'Holz'), ('vibrate', 'Vibration'), ('chat', 'Chat')):
        ms.append(load_mouse_mv2(os.path.join(S['MV'], 'mouse', pid), 'mouse-' + pid, nm))
    mp = {'logi-g502': 'Logitech G502', 'mamba-elite': 'Razer Mamba Elite', 'corsair-m65-elite': 'Corsair M65 Elite',
          'harpoon-rgb': 'Corsair Harpoon RGB', 'apple-magic-mouse': 'Apple Magic Mouse',
          'amazon-gaming': 'Amazon Gaming Mouse', 'logi-trackball': 'Logitech M570 Trackball'}
    for pid, nm in mp.items():
        ms.append(load_mouse_pp(os.path.join(S['PP'], 'mouse', pid), pid, nm))
    ms_real = len(ms)

    synth = [synth_keyboard(*a) for a in SYNTH_KB]
    need = 80 - n_real - len(synth)
    byid = {p.id: p for p in kb if p.origin == 'real'}
    order = ['cherrymx-blue-abs', 'cherrymx-brown-pbt', 'cherrymx-red-abs', 'cherrymx-black-pbt',
             'topre-purple-hybrid-pbt', 'eg-oreo', 'eg-crystal-purple', 'nk-cream', 'kailh-box-white', 'tealios-v2',
             'steelseries-apex-pro-v2', 'unicomp-classic', 'mxblue-travel', 'turquoise', 'holy-pandas',
             'zoom75-real', 'zoom75-real2', 'cherrymx-blue-pbt', 'cherrymx-brown-abs', 'cherrymx-red-pbt',
             'cherrymx-black-abs', 'cream-travel', 'mxblack-travel', 'mxbrown-travel', 'rosenclick',
             'glorious-panda', 'sine-bumps', 'minimal-tick', 'audio-pack-1']
    vn = list(VARIANTS)
    variants, seen, i = [], set(), 0
    while len(variants) < need:
        b = byid[order[i % len(order)]]
        v = vn[(i * 5 + i // len(order)) % len(vn)]
        pid = f'{b.id}-{slug(v)}'
        if pid not in seen:
            seen.add(pid)
            variants.append(make_variant(b, v, pid, f'{b.name} · {v}'))
        i += 1
    kb += synth + variants

    for pid, v in (('logi-g502', 'Tief'), ('mamba-elite', 'Hell'), ('corsair-m65-elite', 'Gedämpft'),
                   ('apple-magic-mouse', 'Raum'), ('amazon-gaming', 'Knackig')):
        b = next(p for p in ms if p.id == pid)
        ms.append(make_variant(b, v, f'{pid}-{slug(v)}', f'{b.name} · {v}'))
    ms += [synth_mouse(n, k) for n, k in SYNTH_MOUSE]

    assert len(kb) == 80, len(kb)
    assert len(ms) == 20, len(ms)
    man = {'keyboard': [write(p) for p in kb], 'mouse': [write(p) for p in ms], 'scroll': [write(synth_scroll())],
           'controller': list(controller_entries())}
    print('Mäuse mit echtem Mausrad-Sound:', [e['id'] for e in man['mouse'] if 'wheel' in json.load(open(os.path.join(OUT, 'mouse', e['id'], 'config.json')))['defines']])
    json.dump(man, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('fertig:', len(man['keyboard']), 'Keyboard,', len(man['mouse']), 'Maus | echt KB', n_real, '| echt Maus', ms_real)


if __name__ == '__main__':
    main()
