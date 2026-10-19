"""Footer lockup: updated emblem + wordmark that includes the tagline."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(r"D:\Siva Sunil\Aasna")
OUT = ROOT / "site" / "assets" / "brand" / "footer-lockup.png"
WORD = ROOT / "Master" / "Aasna font with tagline transparent.png"
MARK = ROOT / "site" / "assets" / "brand" / "mark.png"


def rgba_from(path: Path) -> Image.Image:
    img = Image.open(path)
    if img.mode == "RGBA":
        arr = np.asarray(img)
        if arr[:, :, 3].max() > 10 and arr[:, :, 3].min() < 250:
            return img
    rgb = np.asarray(img.convert("RGB"), dtype=np.float32)
    corners = np.concatenate(
        [
            rgb[:24, :24].reshape(-1, 3),
            rgb[:24, -24:].reshape(-1, 3),
            rgb[-24:, :24].reshape(-1, 3),
            rgb[-24:, -24:].reshape(-1, 3),
        ]
    )
    bg = corners.mean(axis=0)
    dist = np.linalg.norm(rgb - bg, axis=2)
    soft = np.clip((dist - 8.0) / 18.0, 0.0, 1.0)
    mask = Image.fromarray((soft * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.35))
    a = np.asarray(mask).astype(np.float32) / 255.0
    color = rgb.copy()
    for c in range(3):
        color[:, :, c] = np.clip((rgb[:, :, c] - bg[c] * (1.0 - a)) / np.maximum(a, 1e-3), 0, 255)
    return Image.fromarray(np.dstack([color, a * 255]).astype(np.uint8), "RGBA")


def crop(img: Image.Image, pad: int = 12) -> Image.Image:
    a = np.asarray(img)[:, :, 3] > 12
    ys, xs = np.where(a)
    box = (
        max(0, int(xs.min()) - pad),
        max(0, int(ys.min()) - pad),
        min(img.width, int(xs.max()) + pad + 1),
        min(img.height, int(ys.max()) + pad + 1),
    )
    return img.crop(box)


def main() -> None:
    word = crop(rgba_from(WORD), 8)
    mark = crop(rgba_from(MARK), 8)
    target_w = int(word.width * 0.42)
    mark = mark.resize(
        (target_w, max(1, int(mark.height * target_w / mark.width))),
        Image.Resampling.LANCZOS,
    )
    gap = int(word.height * 0.08)
    width = max(mark.width, word.width)
    height = mark.height + gap + word.height
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    canvas.paste(mark, ((width - mark.width) // 2, 0), mark)
    canvas.paste(word, ((width - word.width) // 2, mark.height + gap), word)
    canvas.save(OUT, "PNG")
    print(canvas.size)


if __name__ == "__main__":
    main()
