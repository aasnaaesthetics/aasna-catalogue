from pathlib import Path
import numpy as np
from PIL import Image

src = Path(r"D:\Siva Sunil\Aasna\Master\Aasna complete logo with font.png")
rgb = np.asarray(Image.open(src).convert("RGB"), dtype=np.float32)
bg = rgb[:50, :50].reshape(-1, 3).mean(axis=0)
dist = np.linalg.norm(rgb - bg, axis=2)
ink = dist > 18
h, w = ink.shape
print("size", w, h)

for y in range(0, h, 20):
    xs = np.where(ink[y])[0]
    if len(xs) == 0:
        continue
    print(f"y={y:4d} count={len(xs):5d} x={xs.min():4d}-{xs.max():4d} span={xs.max()-xs.min()+1:4d}")

print("\n--- fine 1200-1600 ---")
for y in range(1200, 1600):
    xs = np.where(ink[y])[0]
    if len(xs) == 0:
        continue
    gaps = np.where(np.diff(xs) > 40)[0]
    clusters = []
    start = 0
    for g in gaps:
        clusters.append((int(xs[start]), int(xs[g]), int(xs[g] - xs[start] + 1)))
        start = g + 1
    clusters.append((int(xs[start]), int(xs[-1]), int(xs[-1] - xs[start] + 1)))
    cl = " | ".join(f"{a}-{b}({c})" for a, b, c in clusters)
    print(f"y={y} n={len(xs)} {cl}")
