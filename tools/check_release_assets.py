#!/usr/bin/env python3
"""Check the media shipped by the public Windows installer."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKS = ROOT / "packs"
ALLOWED_LICENSES = {"MIT", "CC0", "CC0-1.0"}
EXPECTED_PACKS = {"keyboard": 250, "mouse": 80, "controller": 50, "scroll": 1}


def main():
    catalog = json.loads((PACKS / "index.json").read_text(encoding="utf-8"))
    for kind, count in EXPECTED_PACKS.items():
        rows = catalog[kind]
        ids = {row["id"] for row in rows}
        if len(ids) != len(rows) or len(rows) != count:
            raise SystemExit(f"Unexpected number of unique {kind} packs")
        folders = {entry.name for entry in (PACKS / kind).iterdir() if entry.is_dir()}
        if folders != ids:
            raise SystemExit(f"Unlisted or missing {kind} packs: {sorted(folders.symmetric_difference(ids))}")
        for row in rows:
            if row.get("license") not in ALLOWED_LICENSES or not row.get("source"):
                raise SystemExit(f"Review license and source for {kind}/{row['id']}")
    models = {file.name for file in (ROOT / "renderer/assets/models").glob("*.glb")}
    if models != {"mouse.glb", "ps.glb"}:
        raise SystemExit(f"Review the licenses of the bundled models: {sorted(models)}")
    print("Release media inventory and source labels verified.")


if __name__ == "__main__":
    main()
