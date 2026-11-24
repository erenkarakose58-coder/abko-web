# Generates light WebP copies of every site photo in images/t/ (used wherever a photo is shown
# small) plus black-and-white copies for the collage, then refreshes src/sizes.json.
# Run:  python src/thumbs.py   (needs Pillow)
import json, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
IMAGES = os.path.join(HERE, "..", "images")
OUT = os.path.join(IMAGES, "t")
MAX_W = 900
BW = ["kolaj/seminer", "kolaj/orgu"]

for rel in BW:
    src = os.path.join(IMAGES, rel + ".jpg")
    Image.open(src).convert("L").convert("RGB").save(os.path.join(IMAGES, rel + "-bw.jpg"), quality=84)

n = 0
for root, dirs, files in os.walk(IMAGES):
    if os.path.abspath(root).startswith(os.path.abspath(OUT)):
        continue
    for f in files:
        if not f.lower().endswith((".jpg", ".jpeg")):
            continue
        src = os.path.join(root, f)
        rel = os.path.relpath(src, IMAGES)
        dst = os.path.join(OUT, os.path.splitext(rel)[0] + ".webp")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            continue
        im = Image.open(src).convert("RGB")
        if im.size[0] > MAX_W:
            im = im.resize((MAX_W, round(im.size[1] * MAX_W / im.size[0])), Image.LANCZOS)
        im.save(dst, "WEBP", quality=80, method=5)
        n += 1

sizes = {}
total_t = 0
for root, _, files in os.walk(IMAGES):
    for f in files:
        if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            p = os.path.join(root, f)
            rel = os.path.relpath(p, IMAGES).replace(os.sep, "/")
            try:
                sizes[rel] = Image.open(p).size
            except Exception:
                pass
            if rel.startswith("t/"):
                total_t += os.path.getsize(p)
json.dump(sizes, open(os.path.join(HERE, "sizes.json"), "w"), indent=0)
print("thumbs written:", n, "| indexed:", len(sizes), "| t/ folder:", total_t // 1024, "KB")
