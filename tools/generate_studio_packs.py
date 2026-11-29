#!/usr/bin/env python3
"""Generate the original Studio keyboard packs with only the Python standard library."""

import array
import json
import math
from pathlib import Path
import random
import sys
import wave

ROOT = Path(__file__).resolve().parents[1]
RATE = 32000
RECIPES = [
    ("Maple", "thock", 190, .057), ("Birch", "thock", 245, .047),
    ("Paper", "soft", 530, .038), ("Linen", "soft", 355, .032),
    ("Graphite", "clack", 820, .045), ("Quartz", "metal", 1120, .062),
    ("Coral", "click", 1330, .042), ("Copper", "metal", 1580, .072),
    ("Fog", "soft", 290, .051), ("Drift", "thock", 215, .073),
    ("Spruce", "clack", 635, .042), ("Chalk", "click", 1060, .034),
    ("Ceramic", "click", 1220, .060), ("Rivet", "metal", 1720, .059),
    ("Amber", "retro", 750, .075), ("Static", "retro", 980, .049),
    ("Haze", "soft", 425, .056), ("Rubber", "thock", 175, .045),
    ("Brass", "metal", 1920, .067), ("Slate", "clack", 615, .059),
    ("Springs", "retro", 840, .089), ("Ink", "soft", 310, .067),
]


def clip(rng, tone, pitch, duration, strength):
    pcm = array.array("h")
    noise = 0
    body = .63 if tone in {"thock", "soft"} else .45
    noise_weight = .14 if tone == "soft" else .29 if tone == "thock" else .47
    for i in range(round(duration * RATE)):
        t = i / RATE
        envelope = min(1, i / 18, (duration - t) * 140) * math.exp(-t * (70 if tone != "metal" else 46))
        noise = .62 * noise + .38 * rng.uniform(-1, 1)
        resonance = math.sin(math.tau * pitch * t)
        overtone = math.sin(math.tau * pitch * (2.76 if tone == "metal" else 1.66) * t)
        value = (resonance * body + overtone * .20 + noise * noise_weight) * envelope * strength
        pcm.append(round(value * 27000))
    return pcm


def build(packs, key_codes, number, recipe):
    label, tone, pitch, duration = recipe
    key = f"studio-{number:02d}"
    name = "Studio " + label
    rng = random.Random(1129 + number)
    lengths = [duration, duration * .91, duration * .72, duration * .62, duration * .43]
    ratios = [1, 1.12, .82, 1.27, 1.05]
    segments = [clip(rng, tone, pitch * ratio, length, gain)
                for ratio, length, gain in zip(ratios, lengths, [.71, .69, .73, .54, .41])]
    pcm = array.array("h")
    offsets = []
    for audio in segments:
        offsets.append([round(len(pcm) / RATE * 1000, 3), round(len(audio) / RATE * 1000, 3)])
        pcm.extend(audio)
        pcm.extend([0] * (RATE // 100))
    folder = packs / "keyboard" / key
    folder.mkdir(parents=True, exist_ok=True)
    with wave.open(str(folder / "sound.wav"), "wb") as output:
        output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        if sys.byteorder == "big":
            pcm.byteswap()
        output.writeframes(pcm.tobytes())
    defines = {code: offsets[i % 4] for i, code in enumerate(key_codes)}
    defines.update({f"{code}-up": offsets[4] for code in key_codes})
    config = {"name": name, "key_define_type": "single", "sound": "sound.wav", "defines": defines}
    (folder / "config.json").write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    chunk = max(1, len(segments[0]) // 36)
    peak = max(abs(x) for x in segments[0])
    waveform = [round(100 * max(abs(v) for v in segments[0][i * chunk:(i + 1) * chunk]) / peak) for i in range(36)]
    return {"id": key, "name": name, "origin": "synth", "source": "ClickWave", "license": "CC0-1.0",
            "tags": ["Studio", "Synth", tone], "keys": len(defines),
            "kb": round((folder / "sound.wav").stat().st_size / 1024), "wave": waveform}


def main():
    packs = ROOT / "packs"
    index = packs / "index.json"
    catalog = json.loads(index.read_text(encoding="utf-8"))
    config = json.loads((packs / "keyboard/synth-thock/config.json").read_text(encoding="utf-8"))
    key_codes = [code for code in config["defines"] if not code.endswith("-up")]
    keyboard = [row for row in catalog["keyboard"] if not row["id"].startswith("studio-")]
    insert = next((i for i, row in enumerate(keyboard) if row.get("sourceUrl")), len(keyboard))
    studio = [build(packs, key_codes, i, data) for i, data in enumerate(RECIPES, 1)]
    keyboard[insert:insert] = studio
    catalog["keyboard"] = keyboard
    index.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {len(studio)} original keyboard packs.")


if __name__ == "__main__":
    main()
