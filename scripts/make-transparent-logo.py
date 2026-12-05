"""Détoure le logo HANVB : retire le fond blanc EXTÉRIEUR à l'écusson
(remplissage par diffusion depuis les bords) et conserve les zones blanches
INTÉRIEURES. Produit public/images/logo-hanvb.png (transparent, recadré).
Usage : python3 scripts/make-transparent-logo.py assets-src/logo-hanvb-source.png
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

src = sys.argv[1] if len(sys.argv) > 1 else "assets-src/logo-hanvb-source.png"
out = sys.argv[2] if len(sys.argv) > 2 else "public/images/logo-hanvb.png"

im = Image.open(src).convert("RGBA")
w, h = im.size
px = im.load()

def is_bg(p):
    r, g, b, a = p
    # Clair et peu saturé = fond (le vert de l'écusson est sombre / saturé)
    return a < 10 or (min(r, g, b) > 200 and max(r, g, b) - min(r, g, b) < 40)

mask = Image.new("L", (w, h), 0)  # 255 = fond extérieur
m = mask.load()
q = deque()
for x in range(w):
    q.append((x, 0)); q.append((x, h - 1))
for y in range(h):
    q.append((0, y)); q.append((w - 1, y))
while q:
    x, y = q.popleft()
    if x < 0 or y < 0 or x >= w or y >= h or m[x, y]:
        continue
    if not is_bg(px[x, y]):
        continue
    m[x, y] = 255
    q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))

# Adoucit le bord (anti-crénelage) : léger flou du masque, alpha inversé
soft = mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
alpha = Image.eval(soft, lambda v: 255 - v)
r, g, b, a = im.split()
a = Image.composite(alpha, a, Image.new("L", (w, h), 255))
from PIL import ImageChops
a = ImageChops.multiply(a, alpha)
im.putalpha(a)

bbox = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
im = im.crop(bbox)
pad = 8
canvas = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
canvas.paste(im, (pad, pad))
canvas.save(out, optimize=True)
print("logo ->", out, canvas.size)
