#!/usr/bin/env python3
"""Package only project-owned code, original UI resources and third-party licensed decoder."""
from pathlib import Path
import hashlib
import json
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / "companion.json").read_text(encoding="utf-8"))
version = manifest["version"]
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?", version):
    raise SystemExit("Invalid release version")
if manifest["id"] != "prob-nest-tr-probe" or manifest["games"] != [{"steam": 2478970}]:
    raise SystemExit("Unexpected companion identity or game")
paths = [
    "companion.json",
    "THIRD_PARTY_NOTICES.md",
    "game/probnest-tr-probe.exe",
    "page/bc7.wasm", "page/dds.js", "page/i18n.js", "page/index.html",
    "page/items.js", "page/probe.js", "page/render.js", "page/stone.png",
    "page/style.css", "page/trm.js",
]
paths += ["source/" + p.name for p in (ROOT / "source").iterdir()
          if p.is_file() and p.suffix in {".c", ".h", ".cjs"}]
if (ROOT / "LICENSE").is_file():
    paths.append("LICENSE")
out = ROOT / "dist" / f"TombRaider-I-III-Companion-v{version}.ddcompanion"
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name in sorted(paths):
        file = ROOT / name
        info = zipfile.ZipInfo(name, date_time=(2027, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, file.read_bytes(), compresslevel=9)
with zipfile.ZipFile(out) as archive:
    if archive.testzip() is not None:
        raise SystemExit("Archive failed integrity check")
print(out.name)
print(f"size: {out.stat().st_size} bytes")
print(f"sha256: {hashlib.sha256(out.read_bytes()).hexdigest()}")
