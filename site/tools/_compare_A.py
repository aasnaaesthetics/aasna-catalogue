"""Compare A tip across Master sources."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(r"D:\Siva Sunil\Aasna")
OUT = ROOT / "site" / "assets" / "brand"
MASTER = ROOT / "Master"


def rgba(path):
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    bg = rgb[:40, :40].reshape(-1, 3).mean(axis=0)
    dist = np.linalg.norm(rgb - bg, axis=2)
    soft = np.clip((dist - 8.0) / 12.0, 0.0, 1.0)
    return soft, rgb


for name in ["Aasna font.png", "Aasna font with tagline.png", "Aasna complete logo with font.png"]:
    soft, rgb = rgba(MASTER / name)
    ink = soft > 0.2
    ys, xs = np.where(ink)
    print(name, "bbox", xs.min(), ys.min(), xs.max(), ys.max(), "ink", int(ink.sum()))
    # crop around A (left portion of ink bbox)
    x0, y0 = int(xs.min()), int(ys.min())
    x1 = min(int(xs.max()), x0 + 420)
    y1 = min(int(ys.max()), y0 + 360)
    # make transparent peach on black for QA
    a = (soft * 255).astype(np.uint8)
    rgba_img = np.dstack([rgb.astype(np.uint8), a])
    Image.fromarray(rgba_img, "RGBA").crop((x0 - 20, y0 - 20, x1, y1)).save(
        OUT / f"_debug_src_{name.replace(' ', '_').replace('.png','')}_A.png"
    )
print("saved")
