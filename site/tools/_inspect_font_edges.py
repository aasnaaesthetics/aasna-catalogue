"""Inspect font source edges + strip white fringe from extraction."""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(r"D:\Siva Sunil\Aasna")
src = ROOT / "Master" / "Aasna font.png"
rgb = np.asarray(Image.open(src).convert("RGB"), dtype=np.float32)
bg = rgb[:20, :20].reshape(-1, 3).mean(axis=0)
dist = np.linalg.norm(rgb - bg, axis=2)
ink = dist > 12
ys, xs = np.where(ink)
print("size", rgb.shape[1], rgb.shape[0])
print("bbox", int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
print("touches left", xs.min() == 0, "top", ys.min() == 0, "right", xs.max() == rgb.shape[1]-1, "bottom", ys.max() == rgb.shape[0]-1)
print("margin L/T/R/B", int(xs.min()), int(ys.min()), int(rgb.shape[1]-1-xs.max()), int(rgb.shape[0]-1-ys.max()))

# Check top of A: first 80 rows of ink bbox — any flat cut?
y0 = int(ys.min())
row = ink[y0]
print("top row ink count", int(row.sum()), "x range", int(np.where(row)[0].min()), int(np.where(row)[0].max()))
for dy in range(0, 25):
    r = ink[y0 + dy]
    xs2 = np.where(r)[0]
    if len(xs2):
        print(f"  y+{dy}: n={len(xs2)} x={xs2.min()}-{xs2.max()}")

# Save full source with black bg for visual
a = np.clip((dist - 8) / 14, 0, 1)
out = np.zeros((rgb.shape[0], rgb.shape[1], 4), np.uint8)
out[:, :, :3] = rgb.astype(np.uint8)
out[:, :, 3] = (a * 255).astype(np.uint8)
Image.fromarray(out, "RGBA").save(ROOT / "site" / "assets" / "brand" / "_debug_font_rgba.png")
print("saved rgba preview")
