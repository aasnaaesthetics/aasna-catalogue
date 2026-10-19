from pathlib import Path
import numpy as np
from PIL import Image

p = Path(r"D:\Siva Sunil\Aasna\site\assets\brand\wordmark.png")
arr = np.asarray(Image.open(p))
a = arr[:, :, 3] > 15
ys, xs = np.where(a)
h, w = a.shape
print("wordmark", w, h)
print("ink bbox", xs.min(), ys.min(), xs.max(), ys.max())
print("pad L/T/R/B", int(xs.min()), int(ys.min()), int(w-1-xs.max()), int(h-1-ys.max()))
# tip shape
y0 = int(ys.min())
for dy in range(0, 20):
    xs2 = np.where(a[y0+dy])[0]
    print(f"tip y+{dy}: n={len(xs2)} x={xs2.min()}-{xs2.max()} span={xs2.max()-xs2.min()+1}")

# also save tip zoom with extra canvas so viewer doesn't crop
tip = Image.open(p).crop((int(xs.min())-5, y0-5, int(xs.min())+220, y0+200))
canvas = Image.new("RGBA", (tip.width+40, tip.height+40), (20, 10, 12, 255))
canvas.paste(tip, (20, 20), tip)
canvas.save(Path(r"D:\Siva Sunil\Aasna\site\assets\brand\_debug_Atip_padded.png"))
print("saved padded tip")
