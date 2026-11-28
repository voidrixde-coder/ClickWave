#!/usr/bin/env python3
"""Prüft alle Packs: Config lesbar, Sprite dekodierbar, jede Definition liegt im Audio, kein Clipping, nicht stumm."""
import json, os, subprocess, sys
import numpy as np
SR = 44100
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'packs')
bad = 0
man = json.load(open(os.path.join(root, 'index.json'), encoding='utf-8'))
for kind in ('keyboard', 'mouse', 'controller', 'scroll'):
    print(f'--- {kind}: {len(man[kind])} Packs')
    for e in man[kind]:
        d = os.path.join(root, kind, e['id'])
        cfg = json.load(open(os.path.join(d, 'config.json'), encoding='utf-8'))
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(d, cfg['sound']), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
        a = np.frombuffer(r.stdout, np.float32)
        probs = []
        if len(a) == 0: probs.append('Audio leer')
        for k, (s, du) in cfg['defines'].items():
            seg = a[int(s * SR / 1000): int((s + du) * SR / 1000)]
            if du < 5 or len(seg) < int(du * SR / 1000) - 50: probs.append(f'{k}: außerhalb/zu kurz')
            elif np.abs(seg).max() < 0.02: probs.append(f'{k}: stumm')
        if np.abs(a).max() > 0.995: probs.append('Clipping')
        if kind == 'keyboard' and len([k for k in cfg['defines'] if not k.endswith('-up')]) < 50: probs.append('wenige Tasten')
        if kind == 'mouse' and 'left' not in cfg['defines']: probs.append('kein left')
        if probs: bad += 1
        print(f"{'FEHLER' if probs else 'ok    '} {e['id']:42s} {e['origin']:8s} keys={e['keys']:3d} {e['kb']:5d}KB peak={np.abs(a).max():.2f} {'; '.join(probs[:3])}")
print('\nProbleme in', bad, 'Packs'); sys.exit(1 if bad else 0)
