"""Rebuild brand assets. Wordmark from Master/Aasna font.png (user-supplied)."""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(r"D:\Siva Sunil\Aasna")
MASTER = ROOT / "Master"
OUT = ROOT / "site" / "assets" / "brand"

FONT = MASTER / "Aasna font.png"
EMBLEM = MASTER / "Aasna logo.png"
WINE = np.array([87, 45, 50], dtype=np.float32)


def rgba_from(path: Path) -> Image.Image:
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    corners = np.concatenate(
        [
            rgb[:30, :30].reshape(-1, 3),
            rgb[:30, -30:].reshape(-1, 3),
            rgb[-30:, :30].reshape(-1, 3),
            rgb[-30:, -30:].reshape(-1, 3),
        ],
        axis=0,
    )
    bg = corners.mean(axis=0)
    dist = np.linalg.norm(rgb - bg, axis=2)
    soft = np.clip((dist - 6.0) / 16.0, 0.0, 1.0)
    mask = Image.fromarray((soft * 255).astype(np.uint8), "L")
    mask = mask.filter(ImageFilter.GaussianBlur(0.4))
    a = np.asarray(mask).astype(np.float32) / 255.0
    # Despill white/light background from fringe so no halo on dark heroes
    color = rgb.copy()
    for c in range(3):
        color[:, :, c] = np.clip(
            (rgb[:, :, c] - bg[c] * (1.0 - a)) / np.maximum(a, 1e-3), 0, 255
        )
    out = np.dstack([color, a * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def crop_alpha(img: Image.Image, pad: int = 48) -> Image.Image:
    a = np.asarray(img)[:, :, 3] > 10
    ys, xs = np.where(a)
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(img.width, int(xs.max()) + pad + 1)
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(img.height, int(ys.max()) + pad + 1)
    cropped = img.crop((x0, y0, x1, y1))
    m = 40
    canvas = Image.new(
        "RGBA", (cropped.width + 2 * m, cropped.height + 2 * m), (0, 0, 0, 0)
    )
    canvas.paste(cropped, (m, m), cropped)
    return canvas


def as_wine(img: Image.Image) -> Image.Image:
    arr = np.asarray(img).astype(np.float32)
    out = np.zeros_like(arr)
    out[:, :, :3] = WINE
    out[:, :, 3] = arr[:, :, 3]
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def save(img: Image.Image, name: str) -> None:
    img.save(OUT / name, "PNG")
    print(f"wrote {name:28} {img.size[0]}x{img.size[1]}")


def stack_lockup(mark: Image.Image, word: Image.Image, gap: int = 36) -> Image.Image:
    """Compose emblem + clean wordmark (avoids clipped A in complete lockup)."""
    # Scale mark to ~55% of word width
    target_w = max(120, int(word.width * 0.55))
    scale = target_w / mark.width
    mh = max(1, int(mark.height * scale))
    mark_r = mark.resize((target_w, mh), Image.Resampling.LANCZOS)
    width = max(mark_r.width, word.width) + 80
    height = mark_r.height + gap + word.height + 80
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    canvas.paste(mark_r, ((width - mark_r.width) // 2, 40), mark_r)
    canvas.paste(word, ((width - word.width) // 2, 40 + mark_r.height + gap), word)
    return canvas


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for p in list(OUT.glob("*.png")):
        p.unlink()

    # Hero wordmark: always from the clean font file the user supplied.
    word = crop_alpha(rgba_from(FONT), pad=56)
    word_tag = word

    emblem = crop_alpha(rgba_from(EMBLEM), pad=40)
    side = max(emblem.size)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(emblem, ((side - emblem.width) // 2, (side - emblem.height) // 2), emblem)

    # Full lockup rebuilt from emblem + intact wordmark (not the clipped complete PNG)
    complete = stack_lockup(sq, word)

    save(word, "wordmark.png")
    save(as_wine(word), "wordmark-dark.png")
    save(word_tag, "wordmark-tagline.png")
    save(as_wine(word_tag), "wordmark-tagline-dark.png")
    save(sq, "mark.png")
    save(as_wine(sq), "mark-dark.png")
    save(complete, "logo.png")
    save(as_wine(complete), "logo-dark.png")
    save(sq.resize((64, 64), Image.Resampling.LANCZOS), "favicon.png")
    print("done — wordmark from", FONT.name)


if __name__ == "__main__":
    main()
