"""Détoure les photos de tenues (fond studio gris uniforme) pour les poser sur
les dégradés du club. Entrée : assets-src/tenue-*.jpg → sortie : assets-src/kit-*.png
Usage : python3 scripts/make-transparent-kits.py"""
from collections import deque
from PIL import Image, ImageChops, ImageFilter

PAIRS = [("assets-src/tenue-noire-hommes.jpg", "assets-src/kit-tenue-noire-hommes.png"),
         ("assets-src/tenue-blanche-femmes.jpg", "assets-src/kit-tenue-blanche-femmes.png")]

for src, out in PAIRS:
    im = Image.open(src).convert("RGBA")
    w, h = im.size
    px = im.load()
    ref = px[2, 2][:3]
    def bg(p):
        r, g, b, _ = p
        return max(abs(r - ref[0]), abs(g - ref[1]), abs(b - ref[2])) <= 16 and max(r, g, b) - min(r, g, b) < 12
    mask = Image.new("L", (w, h), 0); m = mask.load()
    q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while q:
        x, y = q.popleft()
        if 0 <= x < w and 0 <= y < h and not m[x, y] and bg(px[x, y]):
            m[x, y] = 255
            q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    alpha = Image.eval(mask.filter(ImageFilter.GaussianBlur(1.0)), lambda v: 255 - v)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), alpha))
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 10 else 0).getbbox())
    im.save(out, optimize=True)
    print(out, im.size)
