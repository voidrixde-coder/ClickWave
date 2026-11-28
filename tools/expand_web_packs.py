#!/usr/bin/env python3
"""Add offline ClickWave packs from the credited CC0 archives in SOURCE_DIR.

Dependencies: numpy, scipy and soundfile. See SOUNDLISTE.md for source archives.
"""
import argparse
import io
import json
import math
import re
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parents[1]
RATE = 32000
LIMITS = {'keyboard': 250, 'mouse': 80, 'controller': 50}
SOURCES = {
    'office': ('unicaegames', 'https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes'),
    'tactile': ('StavSounds via Clatterbox', 'https://freesound.org/people/StavSounds/'),
    'typing': ('j1987', 'https://freesound.org/people/j1987/sounds/79388/'),
    'mouse': ('OwlStorm', 'https://freesound.org/people/OwlStorm/sounds/320146/'),
    'pad': ('FOSSarts', 'https://freesound.org/people/FOSSarts/sounds/740413/'),
    'ui': ('Kenney', 'https://kenney.nl/assets/ui-audio'),
    'interface': ('Kenney', 'https://kenney.nl/assets/interface-sounds'),
}

# speed, low-pass, high-pass, transient gain, resonator frequency, resonance mix
FINISHES = [
    ('Direct', 'click', 1.0, 13500, 70, 1.0, 0, 0),
    ('Walnut', 'thock', .80, 4200, 62, .78, 430, .28),
    ('Felt', 'soft', .91, 2750, 95, .57, 0, 0),
    ('Carbon', 'click', 1.19, 11000, 410, 1.23, 1100, .08),
    ('Brass', 'metal', .94, 9200, 120, .9, 2250, .19),
    ('Ceramic', 'clack', 1.09, 10500, 260, 1.03, 1400, .18),
    ('Low Profile', 'clack', 1.26, 6300, 225, .97, 490, .09),
    ('Resonant', 'thock', .74, 4800, 53, .98, 285, .27),
    ('Glass', 'metal', 1.15, 13000, 770, .65, 3200, .24),
    ('Arcade', 'retro', 1.07, 7700, 305, .83, 820, .33),
]
NAMES = {'office': 'Office', 'tactile': 'Tactile', 'typing': 'Desk',
         'mouse': 'Logitech Click', 'pad': 'F310 Press',
         'ui': 'Switch', 'interface': 'Interface'}


@dataclass
class Clip:
    group: str
    name: str
    filename: str
    samples: np.ndarray


def read_audio(source):
    samples, rate = sf.read(source, dtype='float32', always_2d=True)
    samples = samples.mean(axis=1)
    if rate != RATE:
        divisor = math.gcd(rate, RATE)
        samples = signal.resample_poly(samples, RATE // divisor, rate // divisor)
    return samples


def trim(samples, limit=.24):
    peak = float(np.max(np.abs(samples), initial=0))
    onset = np.flatnonzero(np.abs(samples) >= peak * .045)
    if peak < .001 or not len(onset):
        return None
    first = max(0, onset[0] - RATE // 900)
    last = min(len(samples), first + round(limit * RATE), onset[-1] + RATE // 105)
    audio = samples[first:last].copy()
    audio = np.pad(audio, (0, max(0, 900 - len(audio))))
    fade = min(240, len(audio) // 4)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return audio.astype('float32')


def hits(samples):
    high = signal.sosfilt(signal.butter(2, 180, fs=RATE, btype='highpass', output='sos'), samples)
    width = RATE // 250
    energy = np.sqrt((np.pad(high, (0, (-len(high)) % width)).reshape(-1, width) ** 2).mean(axis=1))
    peaks, _ = signal.find_peaks(energy, distance=14, prominence=max(.0008, energy.max() * .025),
                                 height=max(.0015, energy.max() * .045))
    for i, peak in enumerate(peaks):
        left = max(0, (peak - 3) * width)
        right = min(len(samples), (peak + 21) * width,
                    (peaks[i + 1] - 3) * width if i + 1 < len(peaks) else len(samples))
        take = trim(samples[left:right], .086)
        if take is not None:
            yield take


def load_sources(directory):
    banks = defaultdict(list)
    with ZipFile(directory / 'clatterbox.zip') as archive:
        for name in sorted(archive.namelist()):
            match = re.search(r'/resources/packs/(classic|tactile)/(down-\d+\.(?:wav|mp3))$', name)
            if match:
                group = 'office' if match[1] == 'classic' else 'tactile'
                take = trim(read_audio(io.BytesIO(archive.read(name))))
                if take is not None:
                    banks[group].append(Clip(group, NAMES[group], match[2], take))
    with ZipFile(directory / 'sfx-ui.zip') as archive:
        for name in sorted(archive.namelist()):
            match = re.search(r'/kenney/(interface-sounds|ui-audio)/(.+)\.(?:ogg|wav)$', name)
            if not match:
                continue
            asset = PurePosixPath(name)
            stem = re.sub(r'[_\d]+$', '', asset.stem).lower()
            if stem not in {'switch', 'click', 'mouseclick', 'toggle', 'tick', 'select', 'back', 'open',
                            'drop', 'close', 'mouserelease', 'glass', 'pluck', 'rollover', 'scroll',
                            'confirmation', 'glitch', 'scratch', 'maximize', 'minimize'}:
                continue
            group = 'interface' if match[1] == 'interface-sounds' else 'ui'
            take = trim(read_audio(io.BytesIO(archive.read(name))), .24)
            if take is not None:
                banks[group].append(Clip(group, stem.capitalize(), asset.name, take))
        license_dir = ROOT / 'assets' / 'licenses'
        for name in archive.namelist():
            if '/LICENSES/' in name and name.endswith('.txt'):
                (license_dir / PurePosixPath(name).name).write_bytes(archive.read(name))

    for group, name in [('typing', '79388-keyboard.mp3'), ('mouse', '320146-mouse.mp3'),
                        ('pad', '740413-gamepad.mp3')]:
        for i, take in enumerate(hits(read_audio(directory / name)), 1):
            banks[group].append(Clip(group, NAMES[group], f'{name} / {i}', take))
    return banks


def finish(samples, preset, rate=1, length=1, gain=1):
    _, _, speed, low, high, attack, frequency, amount = preset
    count = max(320, round(len(samples) * length / (speed * rate)))
    audio = np.interp(np.arange(count) * (speed * rate), np.arange(len(samples)), samples, right=0)
    for freq, kind in [(low, 'lowpass'), (high, 'highpass')]:
        audio = signal.sosfilt(signal.butter(2, freq, fs=RATE, btype=kind, output='sos'), audio)
    time = np.arange(count) / RATE
    audio *= 1 + (attack - 1) * np.exp(-time * 220)
    if frequency:
        envelope = np.exp(-time * (35 if frequency < 800 else 76))
        tonal = (np.sin(2 * np.pi * frequency * time) + .24 * np.sin(2 * np.pi * frequency * 1.51 * time))
        audio += tonal * envelope * amount * np.max(np.abs(audio))
    normalized = audio / max(1e-7, np.max(np.abs(audio)))
    normalized[:24] *= np.linspace(0, 1, 24)
    normalized[-160:] *= np.linspace(1, 0, 160)
    return (normalized * gain).astype('float32')


def balanced(*groups):
    for index in range(max(map(len, groups))):
        for group in groups:
            if index < len(group):
                yield group[index]


def source_urls(clips):
    return list(dict.fromkeys(SOURCES[clip.group][1] for clip in clips))


def create_pack(kind, clip, companion, preset, index, keyboard):
    source, url = SOURCES[clip.group]
    title = f'{clip.name} {index:02d} · {preset[0]}'
    config = {'name': title, 'key_define_type': 'single', 'sound': 'sound.ogg', 'defines': {}}
    pid = f'web-{kind}-{index:03d}'
    dest = ROOT / 'packs' / kind / pid
    dest.mkdir(parents=True, exist_ok=True)
    recipes = {
        'tap': (clip, 1, 1, .64), 'alternate': (companion, 1.04, 1, .61),
        'heavy': (clip, .81, 1.06, .68), 'sharp': (clip, 1.16, .79, .57),
        'up': (companion, 1.18, .60, .33), 'deep-up': (clip, .98, .68, .35),
        'scroll': (companion, 1.33, .47, .36),
    }
    track, starts, offset = [], {}, 0
    for name, (sample, speed, length, level) in recipes.items():
        audio = finish(sample.samples, preset, speed, length, level)
        padded = math.ceil(len(audio) * 1000 / RATE)
        pause = 14
        starts[name] = [offset, padded]
        track.append(np.pad(audio, (0, (padded + pause) * (RATE // 1000) - len(audio))))
        offset += padded + pause

    if kind == 'keyboard':
        keys = {str(key): 'heavy' if key in {28, 57, 3612} else 'sharp' if key in {1, 14, 15, 58, 86}
                else 'alternate' if key % 3 == 0 else 'tap' for key in keyboard}
    elif kind == 'mouse':
        keys = dict(left='tap', right='alternate', middle='heavy', back='sharp', forward='alternate', wheel='scroll')
    else:
        keys = {key: ('heavy' if key.endswith('Trigger') else 'sharp' if key.startswith('dpad') else
                      'alternate' if key in {'east', 'north'} else 'tap') for key in
                ['south', 'east', 'west', 'north', 'leftShoulder', 'rightShoulder',
                 'leftTrigger', 'rightTrigger', 'back', 'start', 'leftStick', 'rightStick',
                 'dpadUp', 'dpadDown', 'dpadLeft', 'dpadRight', 'guide', 'paddle1', 'paddle2', 'paddle3', 'paddle4']}
        keys.update({side + 'Stick' + direction: 'scroll' for side in ['left', 'right']
                     for direction in ['Up', 'Down', 'Left', 'Right']})
    config['defines'].update({key: starts[sample] for key, sample in keys.items()})
    config['defines'].update({key + '-up': starts['deep-up' if tone == 'heavy' else 'up']
                              for key, tone in keys.items() if key != 'wheel'})
    audio_path = dest / 'sound.ogg'
    sf.write(audio_path, np.concatenate(track), RATE, format='OGG', subtype='VORBIS')
    (dest / 'config.json').write_text(json.dumps(config, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    envelope = np.array([np.max(np.abs(w)) for w in np.array_split(track[0], 36)])
    wave = np.rint((envelope / envelope.max()) ** .6 * 100).astype(int).tolist()
    return {'id': pid, 'name': title, 'origin': 'variant', 'source': source, 'sourceUrl': url,
            'sources': source_urls([clip, companion]), 'sourceClip': clip.filename,
            'license': 'CC0-1.0', 'tags': ['Web', preset[1], preset[0], clip.group],
            'keys': len(keys), 'kb': math.ceil(audio_path.stat().st_size / 1024), 'wave': wave}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source_dir', type=Path)
    args = parser.parse_args()
    banks = load_sources(args.source_dir)
    print('Source clips', {key: len(bank) for key, bank in banks.items()})
    ui = banks['ui'] + banks['interface']
    switch = [clip for clip in ui if clip.name in {'Switch', 'Click', 'Toggle', 'Tick', 'Mouseclick'}]
    effects = [clip for clip in ui if clip.name not in {'Switch', 'Click', 'Toggle', 'Tick', 'Mouseclick'}]
    pools = {
        'keyboard': list(balanced(banks['office'], banks['tactile'], banks['typing'], switch[::2], effects[::3])),
        'mouse': list(balanced(banks['mouse'], switch[1::2], [c for c in effects if c.name in {'Mouserelease', 'Scratch', 'Rollover', 'Scroll', 'Select'}])),
        'controller': list(balanced(banks['pad'], switch[::3], effects[1::2])),
    }
    pack_index = ROOT / 'packs' / 'index.json'
    library = json.loads(pack_index.read_text(encoding='utf-8'))
    keyboard = json.loads((ROOT / 'packs/keyboard/cherrymx-red-abs/config.json').read_text(encoding='utf-8'))
    keys = [int(key) for key in keyboard['defines'] if key.isdigit()]
    for kind, target in LIMITS.items():
        previous = [pack for pack in library[kind] if not pack['id'].startswith('web-' + kind + '-')]
        pool = pools[kind]
        assert len(pool) >= 20
        for index in range(target - len(previous)):
            source = pool[index % len(pool)]
            companions = banks[source.group]
            mate = companions[(index * 11 + 7) % len(companions)]
            preset = FINISHES[(index % len(pool) * 3 + index // len(pool)) % len(FINISHES)]
            previous.append(create_pack(kind, source, mate, preset, index + 1, keys))
        library[kind] = previous
        print(kind, len(library[kind]), 'packs', len(pool), 'different main web clips')
    pack_index.write_text(json.dumps(library, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
