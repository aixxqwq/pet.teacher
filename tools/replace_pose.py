"""
Заменяет одну позу отдельной крупной картинкой (белый фон, тёмный контур):
    python tools/replace_pose.py картинка.jpg duck boba
Размер и «пол» берёт у прежней картинки, поэтому питомец не «прыгает» при смене позы.
Запускать ПОСЛЕ slice_sheets.py (он перезаписывает все позы из листов).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, pet, pose = sys.argv[1:4]
out = os.path.join(ROOT, "img", "pets", f"{pet}-{pose}.webp")

old = Image.open(out).convert("RGBA")
ob = old.getchannel("A").point(lambda v: 255 if v > 128 else 0).getbbox()

im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(int)
light = (a.mean(axis=2) >= 175) & (a.max(axis=2) - a.min(axis=2) <= 40)      # белое и серое
lab, _ = ndimage.label(light)
bg = lab == lab[0, 0]
# белая «наклейка» отделена от фона серым ободком — она тоже фон: светлые области, касающиеся его
ring = ndimage.binary_dilation(bg, iterations=4)
for i in set(np.unique(lab[ring])) - {0}:
    if not (lab == i)[ndimage.binary_erosion(ring)].sum() == 0 and (lab == i).sum() > 3000:
        bg |= lab == i
obj = ~bg
obj = ndimage.binary_opening(obj, iterations=2)
lab2, n = ndimage.label(obj)
sizes = ndimage.sum(obj, lab2, range(1, n + 1))
obj = lab2 == (1 + int(np.argmax(sizes)))
obj = ndimage.binary_fill_holes(obj)

soft = ndimage.gaussian_filter(ndimage.binary_erosion(obj, iterations=1).astype(float), 1.1)
alpha = np.clip((soft - 0.25) / 0.5, 0, 1)
# у самого края цвет берём изнутри контура, чтобы не было светлой каймы
core = ndimage.binary_erosion(obj, iterations=3)
idx = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
rgb = a[idx[0], idx[1]].astype("uint8")
img = Image.fromarray(np.dstack([rgb, (alpha * 255).astype("uint8")]), "RGBA")
img = img.crop(Image.fromarray((alpha * 255).astype("uint8")).getbbox())

k = (ob[3] - ob[1]) / img.height
img = img.resize((round(img.width * k), ob[3] - ob[1]), Image.LANCZOS)
canvas = Image.new("RGBA", old.size, (0, 0, 0, 0))
canvas.paste(img, (round((ob[0] + ob[2]) / 2 - img.width / 2), ob[1]), img)
canvas.save(out, quality=90, method=6)
print("ok", out, "old box", ob, "new size", img.size, "holes/parts", n)
