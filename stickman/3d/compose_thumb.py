import os
# Composite the 1280x720 thumbnail from the two Cycles layers.
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
BL = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'LuckiestGuy-Regular.ttf')
W, H = 1280, 720
hero = Image.open(f'{BL}/th_H_hi.png').convert('RGB')
inset = Image.open(f'{BL}/th_B_hi.png').convert('RGB')

def grade(im, sat=1.35, con=1.15, bri=1.03):
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(con); return ImageEnhance.Brightness(im).enhance(bri)

# hero crop: DEX's face big, left side of frame
hx, hy, cw = 590, 600, 1000
ch = int(cw * 720 / 820)
hc = hero.crop((hx - cw // 2, hy - ch // 2 - 40, hx + cw // 2, hy + ch // 2 - 40)).resize((820, 720), Image.LANCZOS)
canvas = Image.new('RGB', (W, H)); canvas.paste(grade(hc), (-40, 0))

# right panel: digger asleep beside the ringing bell, diagonal split with white edge
ins = grade(inset.resize((610, 666), Image.LANCZOS).crop((0, 0, 610, 666)), 1.25, 1.12, 1.08)
ins = ins.resize((560, 720), Image.LANCZOS) if False else inset.resize((660, 720), Image.LANCZOS)
ins = grade(ins, 1.25, 1.12, 1.1)
X0 = 650
mask = Image.new('L', (W, H), 0); md = ImageDraw.Draw(mask)
md.polygon([(X0 + 110, 0), (W, 0), (W, H), (X0 + 30, H)], fill=255)
layer = Image.new('RGB', (W, H)); layer.paste(ins, (X0 + 20, 0))
edge = Image.new('L', (W, H), 0); ImageDraw.Draw(edge).line([(X0 + 110, -5), (X0 + 30, H + 5)], fill=255, width=16)
sh = mask.filter(ImageFilter.GaussianBlur(14))
canvas = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), canvas, ImageChops.multiply(sh, Image.new('L', (W, H), 150)))
canvas = Image.composite(layer, canvas, mask)
canvas = Image.composite(Image.new('RGB', (W, H), (255, 255, 255)), canvas, edge)

c = canvas.convert('RGBA'); d = ImageDraw.Draw(c)
# bell ringing marks (yellow arcs) around the bell
bx, by = X0 + 20 + 220, 330
for r, a0 in ((48, 0), (70, 0)):
    for side in (-1, 1):
        start = 200 if side < 0 else -20
        d.arc([bx - r, by - r, bx + r, by + r], start, start + 40, fill=(255, 220, 40), width=9)
# "Zzz" above the sleeping digger
f1 = ImageFont.truetype(FONT, 64); f2 = ImageFont.truetype(FONT, 48); f3 = ImageFont.truetype(FONT, 36)
for (txt, f, x, y) in (('Z', f1, 1135, 70), ('z', f2, 1192, 30), ('z', f3, 1232, 4)):
    d.text((x, y), txt, font=f, fill=(255, 255, 255), stroke_width=7, stroke_fill=(10, 10, 14))

# red curved arrow from the rope to the bell
def bez(p0, p1, p2, n=40): return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in [i / n for i in range(n + 1)]]
pts = bez((470, 140), (640, 20), (bx - 70, by - 40))
for w, col in ((30, (10, 10, 14)), (18, (235, 30, 40))):
    d.line(pts, fill=col, width=w, joint='curve')
ex, ey = pts[-1]; px, py = pts[-4]; ang = math.atan2(ey - py, ex - px)
def head(sz, col):
    tip = (ex + math.cos(ang) * sz * 0.9, ey + math.sin(ang) * sz * 0.9)
    l = (ex + math.cos(ang + 2.3) * sz, ey + math.sin(ang + 2.3) * sz); r = (ex + math.cos(ang - 2.3) * sz, ey + math.sin(ang - 2.3) * sz)
    d.polygon([tip, l, r], fill=col)
head(52, (10, 10, 14)); head(38, (235, 30, 40))

# headline
f = ImageFont.truetype(FONT, 132)
txt = 'NOBODY CAME'
bb = d.textbbox((0, 0), txt, font=f, stroke_width=16)
tx = (W - (bb[2] - bb[0])) // 2 - bb[0]; ty = H - (bb[3] - bb[1]) - 26 - bb[1]
shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(shadow).text((tx + 8, ty + 12), txt, font=f, fill=(0, 0, 0, 200), stroke_width=16, stroke_fill=(0, 0, 0, 200))
c.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(8)))
d = ImageDraw.Draw(c)
d.text((tx, ty), 'NOBODY', font=f, fill=(255, 255, 255), stroke_width=16, stroke_fill=(10, 10, 14))
nb = d.textbbox((tx, ty), 'NOBODY ', font=f, stroke_width=16)
d.text((nb[2] - 16, ty), 'CAME', font=f, fill=(255, 214, 0), stroke_width=16, stroke_fill=(10, 10, 14))

# vignette
v = Image.new('L', (W, H), 0); vd = ImageDraw.Draw(v); vd.ellipse([-260, -200, W + 260, H + 200], fill=255)
v = ImageChops.invert(v.filter(ImageFilter.GaussianBlur(120)))
c = Image.composite(Image.new('RGBA', (W, H), (0, 0, 0, 255)), c, v.point(lambda p: int(p * 0.55)))
c.convert('RGB').save(f'{BL}/THUMBNAIL_1280x720.jpg', quality=95)
print('ok')
