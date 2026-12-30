"""Encode upscaled artwork into the responsive files the site serves.

usage: python scripts/encode-art.py <dir-with-<theme-id>.png>
"""
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
themes = re.findall(r"theme\('([\w-]+)', '[^']+', '(\w+)'", (ROOT / "src/config/themes.ts").read_text())


def encode(item):
    theme, category = item
    source = SRC / f"{theme}.png"
    if not source.exists():
        return f"missing: {source.name}"
    image = Image.open(source).convert("RGB")
    folder = ROOT / "public/themes" / category
    folder.mkdir(parents=True, exist_ok=True)
    for width in (1600, 800):
        resized = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        resized.save(folder / f"{theme}-{width}.avif", quality=56, speed=6)
        resized.save(folder / f"{theme}-{width}.webp", quality=76, method=4)
    w, h = image.size
    crop_h = min(h, w * 10 // 16)
    top = (h - crop_h) // 4
    thumb = image.crop((w - crop_h * 16 // 10, top, w, top + crop_h)).resize((480, 300), Image.LANCZOS)
    thumb.save(ROOT / "public/thumbnails" / f"{theme}.webp", quality=74, method=5)
    return None


with ThreadPoolExecutor(3) as pool:
    problems = [p for p in pool.map(encode, themes) if p]
print("\n".join(problems) or f"encoded {len(themes)} themes")
