"""Regenerate Aasna brand assets from Master/Aasna_updated logo.png."""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(r"D:\Siva Sunil\Aasna")
SRC = ROOT / "Master" / "Aasna_updated logo.png"
OUT = ROOT / "site" / "assets" / "brand"
WINE = (84, 46, 51)

# Crop bands for 2000x2000 Master lockup (from density analysis).
# WORD must start early enough to keep the tall script-A flourish (begins ~1400).
EMBLEM = (390, 1310)
WORD = (1390, 1685)
FULL = (390, 1795)


def soft_alpha(mask: np.ndarray) -> np.ndarray:
    soft = Image.fromarray((mask.astype(np.uint8) * 255))
    soft = soft.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.5))
    return np.asarray(soft).astype(np.float32)


def to_rgba(arr: np.ndarray, mask: np.ndarray) -> Image.Image:
    return Image.fromarray(
        np.dstack([arr.astype(np.float32), soft_alpha(mask)]).astype(np.uint8), "RGBA"
    )


def bbox(mask: np.ndarray, pad: int = 0) -> tuple[int, int, int, int]:
    ys, xs = np.where(mask)
    h, w = mask.shape
    return (
        max(0, int(xs.min()) - pad),
        max(0, int(ys.min()) - pad),
        min(w - 1, int(xs.max()) + pad),
        min(h - 1, int(ys.max()) + pad),
    )


def crop_tight(img: Image.Image, pad: int = 8) -> Image.Image:
    alpha = np.asarray(img)[:, :, 3] > 10
    x0, y0, x1, y1 = bbox(alpha, pad=pad)
    return img.crop((x0, y0, x1 + 1, y1 + 1))


def pad_img(
    img: Image.Image,
    px: int,
    py: int,
    square: bool = False,
    top: int | None = None,
    bottom: int | None = None,
) -> Image.Image:
    """Pad with transparent margin. Prefer extra top padding for script flourishes."""
    w, h = img.size
    pt = py if top is None else top
    pb = py if bottom is None else bottom
    if square:
        side = max(w + 2 * px, h + pt + pb)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(img, ((side - w) // 2, (side - h) // 2), img)
        return canvas
    canvas = Image.new("RGBA", (w + 2 * px, h + pt + pb), (0, 0, 0, 0))
    canvas.paste(img, (px, pt), img)
    return canvas


def recolor(img: Image.Image, color: tuple[int, int, int]) -> Image.Image:
    arr = np.asarray(img).astype(np.float32)
    out = np.zeros_like(arr)
    out[:, :, 0] = color[0]
    out[:, :, 1] = color[1]
    out[:, :, 2] = color[2]
    out[:, :, 3] = arr[:, :, 3]
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def clean_bird_box(rgb: np.ndarray, bg: np.ndarray) -> np.ndarray:
    """Neutralize the pasted bird patch fill toward true background."""
    out = rgb.copy()
    diff = np.linalg.norm(out.astype(np.float32) - bg, axis=2)
    y0, y1, x0, x1 = 420, 820, 1000, 1500
    sub = diff[y0:y1, x0:x1]
    fill = (sub > 2.5) & (sub < 22)
    stroke = sub > 45
    fill_img = Image.fromarray((fill.astype(np.uint8) * 255))
    fill_img = fill_img.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(7))
    fill2 = (np.asarray(fill_img) > 127) & (~stroke)
    if not fill2.any():
        return out
    ys, xs = np.where(fill2)
    bx0, by0 = max(0, xs.min() - 4), max(0, ys.min() - 4)
    bx1 = min(sub.shape[1] - 1, xs.max() + 4)
    by1 = min(sub.shape[0] - 1, ys.max() + 4)
    ay0, ax0 = y0 + by0, x0 + bx0
    ay1, ax1 = y0 + by1, x0 + bx1
    box = out[ay0 : ay1 + 1, ax0 : ax1 + 1]
    box_diff = diff[ay0 : ay1 + 1, ax0 : ax1 + 1]
    keep = box_diff > 40
    cleaned = box.copy()
    cleaned[~keep] = bg.astype(np.uint8)
    out[ay0 : ay1 + 1, ax0 : ax1 + 1] = cleaned
    return out


def make_mask(arr: np.ndarray, bg: np.ndarray) -> np.ndarray:
    d = np.linalg.norm(arr.astype(np.float32) - bg, axis=2)
    lum = arr.astype(np.float32).mean(axis=2)
    # Slightly softer thresholds so thin circle strokes / script tips survive
    return ((d > 34) & (lum > 92)) | ((d > 26) & (lum > 100))


def extract(rgb: np.ndarray, bg: np.ndarray, y0: int, y1: int, xpad: int = 32):
    band = rgb[y0 : y1 + 1]
    m = make_mask(band, bg)
    x0, _, x1, _ = bbox(m, pad=xpad)
    crop = band[:, x0 : x1 + 1]
    return crop, make_mask(crop, bg)


def scrub_ur_dark(img: Image.Image) -> Image.Image:
    arr = np.asarray(img).copy()
    h, w = arr.shape[:2]
    # Scale scrub region to current size (legacy coords assumed ~640)
    sy, sx = h / 640.0, w / 640.0
    y0, y1 = int(30 * sy), int(250 * sy)
    x0, x1 = int(350 * sx), int(610 * sx)
    ur = arr[y0:y1, x0:x1]
    clear = (ur[:, :, 0].astype(np.float32) < 135) & (ur[:, :, 3] > 0)
    ur[:, :, 3][clear] = 0
    arr[y0:y1, x0:x1] = ur
    # stray bottom sliver (wordmark tip leaking into emblem band)
    cut = int(h * 0.90)
    if (arr[cut:, :, 3] > 20).sum() < 2000:
        arr[cut:, :, 3] = 0
    return Image.fromarray(arr, "RGBA")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    rgb = np.asarray(Image.open(SRC).convert("RGB"))
    bg = rgb[20, 20].astype(np.float32)
    rgb = clean_bird_box(rgb, bg)

    frgb, fmask = extract(rgb, bg, *FULL, xpad=30)
    logo = pad_img(crop_tight(to_rgba(frgb, fmask), 10), 56, 56, square=True)
    if max(logo.size) > 1600:
        s = 1600 / max(logo.size)
        logo = logo.resize((int(logo.width * s), int(logo.height * s)), Image.Resampling.LANCZOS)
    logo.save(OUT / "logo.png", optimize=True)

    mrgb, mmask = extract(rgb, bg, *EMBLEM, xpad=36)
    mark = pad_img(crop_tight(to_rgba(mrgb, mmask), 18), 56, 56, square=True)
    mark = mark.resize((560, 560), Image.Resampling.LANCZOS)
    mark = scrub_ur_dark(mark)
    # Pad after resize so safe margin survives the 640 canvas
    mark = pad_img(mark, 40, 40, square=True)
    mark.save(OUT / "mark.png", optimize=True)
    recolor(mark, WINE).save(OUT / "mark-dark.png", optimize=True)

    wrgb, wmask = extract(rgb, bg, *WORD, xpad=56)
    word = crop_tight(to_rgba(wrgb, wmask), 24)
    # Extra top padding so script-A / ascender flourishes never kiss the canvas edge
    top_pad = max(96, int(word.height * 0.42))
    side_pad = max(80, int(word.width * 0.16))
    bot_pad = max(64, int(word.height * 0.28))
    word = pad_img(word, side_pad, 0, top=top_pad, bottom=bot_pad)
    word = word.resize((1400, int(word.height * (1400 / word.width))), Image.Resampling.LANCZOS)
    word = pad_img(word, 48, 0, top=40, bottom=32)
    word.save(OUT / "wordmark.png", optimize=True)
    recolor(word, WINE).save(OUT / "wordmark-dark.png", optimize=True)

    print("source:", SRC)
    print("logo", logo.size, "mark", mark.size, "wordmark", word.size)


if __name__ == "__main__":
    main()
