"""Inspect overlap: save crops of junction for visual QA."""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(r"D:\Siva Sunil\Aasna")
src = ROOT / "Master" / "Aasna complete logo with font.png"
out = ROOT / "site" / "assets" / "brand"
rgb = Image.open(src).convert("RGB")
# junction zone
rgb.crop((500, 1250, 1500, 1700)).save(out / "_debug_junction.png")
# A tip zone only
rgb.crop((650, 1280, 1100, 1550)).save(out / "_debug_Atip_src.png")
print("saved junction crops")

# Also check if font-only / logo-only files exist with different content
for p in (ROOT / "Master").glob("*"):
    im = Image.open(p)
    print(p.name, im.size, im.mode)
