"""Slice the reference sheets into per-theme art and remove the baked-in lettering.

usage: python scripts/extract-art.py <out-dir> [theme-id ...]   (all themes when none are named)
Needs numpy, pillow, opencv-python-headless. Output is native resolution PNG;
upscaling and encoding happen in later steps (see docs/ARTWORK.md).
"""
import sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
ONLY = set(sys.argv[2:])

SHEETS = {
    "image copy 2.png": (2, 5, ["limitless", "rumbling", "humanitys-strongest", "heavenly-restriction", "sharingan",
                                "hollow", "sun-god", "solo", "eclipse", "moonfall"]),
    "image.png": (2, 4, ["arc-reactor", "webslinger", "symbiote", "asgard", "wakanda", "mystic-arts", "multiverse",
                         "god-of-mischief"]),
    "image copy.png": (2, 4, ["gryffindor", "slytherin", "ravenclaw", "hufflepuff", "hogwarts-winter",
                              "forbidden-forest", "patronus", "dark-arts"]),
    "image copy 3.png": (2, 3, ["tokyo-midnight", "rainy-seoul", "cyberpunk", "japanese-sakura", "cosmic-space",
                                "nordic-mountains"]),
    "image copy 4.png": (2, 3, ["retro-terminal", "coffee-house", "pure-oled-black", "minimal-ivory", "matcha-green",
                                "vintage-newspaper"]),
}
# Second set: 2 x 4 sheets. Each number is where that tile's lettering ends, as a share of its width.
TITLED = {
    "image copy 6.png": {"yellow-flash": .31, "straw-hat": .27, "three-blades": .31, "water-breathing": .43,
                         "white-fang": .27, "blue-flame": .27, "alchemy": .35, "space-cowboy": .31},
    "image copy 7.png": {"red-scarf": .41, "thorn-rose": .45, "butterfly": .41, "blue-bloom": .45,
                         "pirate-queen": .52, "evergreen": .41, "violet-letters": .33, "starlight": .41},
    "image copy 8.png": {"lo-fi-library": .40, "peach-soda": .31, "night-drive": .31, "matcha-break": .36,
                         "vinyl-dreams": .35, "sakura-train": .35, "rain-check": .31, "last-chord": .32},
    "image copy 9.png": {"cristiano-ronaldo": .45, "virat-kohli": .28, "lionel-messi": .32, "ms-dhoni": .28,
                         "kobe-bryant": .32, "serena-williams": .40, "lewis-hamilton": .41, "usain-bolt": .28},
    "image copy 10.png": {"porsche-911-gt3-rs": .41, "nissan-gt-r-r34": .34, "ferrari-f40": .32,
                          "lamborghini-revuelto": .44, "toyota-supra-mk4": .37, "bmw-m4": .21,
                          "ford-mustang": .32, "mclaren-p1": .31},
}
# Subjects standing far left in their tile: start the crop here instead of at CROP, at the same width.
START = {"ms-dhoni": .05, "usain-bolt": 0}
LIGHT = {"minimal-ivory", "vintage-newspaper"}
LABEL_RIGHT = {"multiverse": .465, "sun-god": .285}  # where the lettering ends, as a share of tile width
CROP = .28  # the empty left share that the page background replaces


def strip_label(tile, theme):
    light = theme in LIGHT
    h, w = tile.shape[:2]
    hsv = cv2.cvtColor(tile, cv2.COLOR_BGR2HSV)
    val, sat = hsv[..., 2].astype(int), hsv[..., 1].astype(int)
    zone = np.zeros((h, w), bool)
    zone[int(h * .24):int(h * .68), int(w * .03):int(w * LABEL_RIGHT.get(theme, .43))] = True
    bar = np.zeros((h, w), bool)
    bar[int(h * .30):int(h * .46), int(w * .04):int(w * .20)] = True
    if light:
        mask = zone & (val < 130)
        mask |= bar & (sat > 80)
    else:
        mask = zone & (val > 105) & (sat < 70)
        mask |= bar & (val > 60)
    mask = cv2.dilate(mask.astype(np.uint8) * 255, np.ones((9, 9), np.uint8))
    return cv2.inpaint(tile, mask, 5, cv2.INPAINT_TELEA)


def strip_title(tile, right, bar):
    """White lettering, plus the dark halo around it."""
    h, w = tile.shape[:2]
    hsv = cv2.cvtColor(tile, cv2.COLOR_BGR2HSV)
    zone = np.zeros((h, w), bool)
    zone[int(h * .30):int(h * .64), :int(w * right)] = True
    core = (zone & (hsv[..., 2] > 170) & (hsv[..., 1] < 60)).astype(np.uint8)
    # Specks are part of the picture; letters are bigger.
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core, connectivity=8)
    keep = np.isin(labels, [i for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] >= 14])
    mask = cv2.dilate(keep.astype(np.uint8) * 255, np.ones((9, 9), np.uint8))
    if bar:
        mask[int(h * .31):int(h * .38), int(w * .03):int(w * .24)] = 255
    return cv2.inpaint(tile, mask, 5, cv2.INPAINT_TELEA)


for sheet, titles in TITLED.items():
    img = cv2.imread(str(ROOT / sheet))
    H, W = img.shape[:2]
    for i, (theme, right) in enumerate(titles.items()):
        if ONLY and theme not in ONLY:
            continue
        c, r = i % 2, i // 2
        x0, x1 = round(W * c / 2) + 3, round(W * (c + 1) / 2) - 3
        y0, y1 = round(H * r / 4) + 3, round(H * (r + 1) / 4) - 3
        clean = strip_title(img[y0:y1, x0:x1], right, theme in START)
        left = int(clean.shape[1] * START.get(theme, CROP))
        cv2.imwrite(str(OUT / f"{theme}.png"), clean[:, left:left + clean.shape[1] - int(clean.shape[1] * CROP)])

for sheet, (cols, rows, ids) in SHEETS.items():
    img = cv2.imread(str(ROOT / sheet))
    H, W = img.shape[:2]
    for i, theme in enumerate(ids):
        if ONLY and theme not in ONLY:
            continue
        c, r = i % cols, i // cols
        x0, x1 = round(W * c / cols) + 3, round(W * (c + 1) / cols) - 3
        y0, y1 = round(H * r / rows) + 3, round(H * (r + 1) / rows) - 3
        clean = strip_label(img[y0:y1, x0:x1], theme)
        cv2.imwrite(str(OUT / f"{theme}.png"), clean[:, int(clean.shape[1] * CROP):])

# The homepage mock-ups hold larger renderings of two scenes; take those instead.
mock = cv2.imread(str(ROOT / "image copy 5.png"))
for theme, y0, y1, label in [("moonfall", 0, 506, (905, 460, 1012, 486)),
                             ("hogwarts-winter", 1028, 1532, (890, 1484 - 1028, 1012, 1510 - 1028))]:
    if ONLY and theme not in ONLY:
        continue
    p = mock[y0:y1].copy()
    h, w = p.shape[:2]
    hsv = cv2.cvtColor(p, cv2.COLOR_BGR2HSV)
    mask = np.zeros((h, w), np.uint8)
    lx0, ly0, lx1, ly1 = label
    white = (hsv[..., 2] > 120) & (hsv[..., 1] < 90)
    mask[ly0:ly1, lx0:lx1] = white[ly0:ly1, lx0:lx1] * 255
    for cx, cy in [(945, 34), (991, 34)]:
        cv2.circle(mask, (cx, cy), 13, 255, -1)
    text = np.zeros((h, w), bool)
    text[228:360, 440:616] = True
    mask[text & (hsv[..., 2] > 62) & (hsv[..., 1] < 110)] = 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
    p = cv2.inpaint(p, mask, 4, cv2.INPAINT_TELEA)
    bg = np.median(p[380:500, 100:400].reshape(-1, 3), axis=0)
    ramp = np.clip((np.arange(w) - 455) / 45, 0, 1)[None, :, None]
    cv2.imwrite(str(OUT / f"{theme}.png"), (p * ramp + bg * (1 - ramp)).astype(np.uint8)[:, 455:])
