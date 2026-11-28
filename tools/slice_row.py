"""
Режет картинку с несколькими крупными позами в один ряд (белый фон, без наклеек):
    python tools/slice_row.py картинка.webp куда_папка duck idle happy sad
Масштаб — чтобы тело было как у прежней позы idle; ноги на общей линии пола (см. IMG_CANVAS в js/pets.js).
Запускать ПОСЛЕ slice_sheets.py.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SIDE, FLOOR, BODY_H = 837, 819, 714        # холст, линия пола, высота сидящего утёнка на холсте
src, out, pet, *poses = sys.argv[1:]

im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(int)
light = (a.mean(axis=2) >= 190) & (a.max(axis=2) - a.min(axis=2) <= 30)
lab, _ = ndimage.label(light)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
obj = ndimage.binary_fill_holes(ndimage.binary_opening(~bg, iterations=1))

if os.environ.get("ROW_HOLES"):            # просветы (дужка наушников, ноты) — прозрачные, а не белые
    hl, hn = ndimage.label(light & ~bg)
    for i in range(1, hn + 1):
        h = hl == i
        if h.sum() > 60 and a[h].mean() > 240 and np.ptp(a[h].mean(axis=0)) < 12:
            obj &= ~h
parts, n = ndimage.label(obj)
area = ndimage.sum(obj, parts, range(1, n + 1))
boxes = ndimage.find_objects(parts)
big = sorted([i for i in range(n) if area[i] > 25000], key=lambda i: boxes[i][1].start)
assert len(big) == len(poses), f"нашлось персонажей: {len(big)}, а поз: {len(poses)}"
groups = {b: [b] for b in big}
for i in range(n):
    if i in big or area[i] < 60:
        continue
    cx = (boxes[i][1].start + boxes[i][1].stop) / 2
    near = min(big, key=lambda b: max(boxes[b][1].start - cx, cx - boxes[b][1].stop, 0))
    groups[near].append(i)

k = BODY_H / (boxes[big[0]][0].stop - boxes[big[0]][0].start) if not os.environ.get("ROW_K") else float(os.environ["ROW_K"])
print("масштаб", round(k, 3))
for b, pose in zip(big, poses):
    m = np.isin(parts, [i + 1 for i in groups[b]])
    soft = ndimage.gaussian_filter(ndimage.binary_erosion(m).astype(float), 1.0)
    alpha = (np.clip((soft - 0.25) / 0.5, 0, 1) * 255).astype("uint8")
    core = ndimage.binary_erosion(m, iterations=3)          # у края цвет берём изнутри контура — без светлой каймы
    idx = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
    img = Image.fromarray(np.dstack([a[idx[0], idx[1]].astype("uint8"), alpha]))
    x0, y0, x1, y1 = Image.fromarray(alpha).getbbox()
    img = img.crop((x0, y0, x1, y1))
    img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    cx = ((boxes[b][1].start + boxes[b][1].stop) / 2 - x0) * k        # центрируем по телу, а не по сердечкам
    feet = (boxes[b][0].stop - y0) * k
    canvas = Image.new("RGBA", (SIDE, SIDE), (0, 0, 0, 0))
    X, Y = round(SIDE / 2 - cx), round(FLOOR - feet)
    canvas.paste(img, (X, Y), img)
    canvas.save(os.path.join(out, f"{pet}-{pose}.webp"), quality=90, method=6)
    cut = X < 0 or Y < 0 or X + img.width > SIDE
    print(pose, img.size, "ОБРЕЗАЕТСЯ краем холста" if cut else "ok", "деталей:", len(groups[b]) - 1)
