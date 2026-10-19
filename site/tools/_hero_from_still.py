"""Seven-second landing clip from one still. Camera only — the photo is not redrawn."""
from pathlib import Path

import cv2
import numpy as np

SRC = Path(
    r"C:\Users\HP\.cursor\projects\d-Siva-Sunil-Aasna\assets"
    r"\c__Users_HP_AppData_Roaming_Cursor_User_workspaceStorage_8e44f1e16d0615ac19971b033a424ea7_images_"
    r"Sunlit_Mediterranean_Floral_Elegance-86568e1f-becc-4344-9beb-9d143b924a4c.jpg"
)
OUT_DIR = Path(r"D:\Siva Sunil\Aasna\site\assets\hero")
OUT = OUT_DIR / "landing.mp4"
POSTER = OUT_DIR / "landing.jpg"

W, H = 1600, 900
FPS = 30
SECONDS = 7
# Dress sits on the right. Keep the left wall in frame for the words.
FOCUS = (0.58, 0.46)


def ease(t: float) -> float:
    return t * t * (3 - 2 * t)


def zoom_at(t: float) -> float:
    if t < 0.7:
        return 1 + 0.045 * ease(t / 0.7)
    return 1.045 - 0.03 * ease((t - 0.7) / 0.3)


def frame_at(img: np.ndarray, t: float) -> np.ndarray:
    h, w = img.shape[:2]
    zoom = zoom_at(t)
    cover = max(W / w, H / h) * zoom
    cw, ch = W / cover, H / cover
    fx, fy = FOCUS
    cx = w * (0.5 + (fx - 0.5) * ease(min(t / 0.7, 1)))
    cy = h * (0.5 + (fy - 0.5) * ease(min(t / 0.7, 1)))
    x0 = int(round(np.clip(cx - cw / 2, 0, w - cw)))
    y0 = int(round(np.clip(cy - ch / 2, 0, h - ch)))
    crop = img[y0 : y0 + int(round(ch)), x0 : x0 + int(round(cw))]
    return cv2.resize(crop, (W, H), interpolation=cv2.INTER_LANCZOS4)


def main() -> None:
    img = cv2.imread(str(SRC), cv2.IMREAD_COLOR)
    if img is None:
        raise SystemExit(f"could not read {SRC}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(POSTER), frame_at(img, 0), [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    writer = None
    for fourcc in ("avc1", "H264", "X264", "mp4v"):
        candidate = cv2.VideoWriter(str(OUT), cv2.VideoWriter_fourcc(*fourcc), FPS, (W, H))
        if candidate.isOpened():
            writer = candidate
            print("codec", fourcc)
            break
        candidate.release()
    if writer is None:
        raise SystemExit("no video codec")
    n = FPS * SECONDS
    for i in range(n):
        writer.write(frame_at(img, i / (n - 1)))
    writer.release()
    print("wrote", OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
