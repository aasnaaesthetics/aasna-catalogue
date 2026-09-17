"""Diagnose vertical structure of Aasna updated logo."""
from pathlib import Path
import numpy as np
from PIL import Image

SRC = Path(r"D:\Siva Sunil\Aasna\Master\Aasna_updated logo.png")
rgb = np.asarray(Image.open(SRC).convert("RGB"))
bg = rgb[12, 12].astype(np.float32)
diff = np.linalg.norm(rgb.astype(np.float32) - bg, axis=2)
mask = diff > 26
row = mask.mean(axis=1)

# Print density every 40 rows
for y in range(0, len(row), 40):
    print(f"y={y:4d} dens={row[y]:.4f} max40={row[y:y+40].max():.4f}")

# Find valleys in the main content region
content_ys = np.where(row > 0.005)[0]
print("content y range", content_ys.min(), content_ys.max())

# Look for local minima in density between 50th and 95th percentile of content height
y0, y1 = content_ys.min(), content_ys.max()
segment = row[y0:y1+1]
# smooth
kernel = np.ones(15) / 15
smooth = np.convolve(segment, kernel, mode="same")
# find valleys below threshold
thresh = 0.04
valleys = []
for i in range(1, len(smooth) - 1):
    if smooth[i] < thresh and smooth[i] <= smooth[i-1] and smooth[i] <= smooth[i+1]:
        valleys.append((y0 + i, float(smooth[i])))
print("valleys", valleys[:30], "count", len(valleys))

# Also save debug crops of suspected regions
out = Path(r"D:\Siva Sunil\Aasna\site\assets\brand\_debug")
out.mkdir(exist_ok=True)
# Split by finding the last major valley before bottom text
# Emblem typically ends where circle bottom is; then gap; then wordmark
# Find rows where density drops near zero inside content
gaps = np.where((row[y0:y1+1] < 0.002))[0]
print("near-zero gaps inside content", gaps[:20], "...", gaps[-20:] if len(gaps) else None)

# Better: use column-wise for lower portion to locate wordmark
lower = mask[int(0.65*2000):, :]
print("lower content bbox", np.where(lower))
ys, xs = np.where(lower)
if len(ys):
    print("lower absolute y", ys.min()+int(0.65*2000), ys.max()+int(0.65*2000), "x", xs.min(), xs.max())

# Save preview slices
for name, box in {
    "full": (0,0,2000,2000),
    "top": (300,350,1700,1400),
    "mid": (400,1300,1600,1700),
    "bot": (400,1600,1600,1950),
}.items():
    Image.fromarray(rgb[box[1]:box[3], box[0]:box[2]]).save(out / f"{name}.png")
    print("saved", name)
