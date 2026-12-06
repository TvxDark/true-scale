# Face textures (RGBA, front projection) for the 3D stickman heads.
# Image covers object x,z in [-1,1]; centre = front of head.
from PIL import Image, ImageDraw
import math, os
S = 2048
INK = (22, 20, 24, 255)
LID = (246, 241, 232, 255)

def P(x, y):  # face coords (-1..1, +y up) -> pixels
    return (S / 2 + x * S / 2, S / 2 - y * S / 2)

def ell(d, cx, cy, rx, ry, **kw):
    a = P(cx - rx, cy + ry); b = P(cx + rx, cy - ry); d.ellipse([a, b], **kw)

def line(d, pts, w, fill=INK):
    d.line([P(*p) for p in pts], fill=fill, width=int(w * S / 2), joint="curve")
    for p in (pts[0], pts[-1]):
        r = w * S / 4; x, y = P(*p); d.ellipse([x - r, y - r, x + r, y + r], fill=fill)

def curve(a, c, b, n=24):
    return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]) for t in [i / n for i in range(n + 1)]]

E = {  # eye: open/half/wide/closed/angry  ; brows: (inner dy, outer dy) ; mouth
    'deadpan':   dict(eye='half', pup=(0, -0.01), brow=(0.0, 0.0), mouth='flat', bags=True),
    'smirk':     dict(eye='half', pup=(0.03, 0), brow=(0.035, -0.03), mouth='smirk', bags=True),
    'grin':      dict(eye='open', pup=(0, 0), brow=(-0.03, -0.02), mouth='teeth'),
    'shocked':   dict(eye='wide', pup=(0, 0), brow=(-0.07, -0.06), mouth='O'),
    'terrified': dict(eye='wide', pup=(0, 0.01), brow=(-0.08, 0.0), mouth='scream', sweat=True),
    'nervous':   dict(eye='open', pup=(-0.035, 0), brow=(-0.05, 0.0), mouth='wavy', sweat=True),
    'sleep':     dict(eye='closed', brow=(0.0, 0.01), mouth='open_small', drool=True),
    'angry':     dict(eye='angry', pup=(0, 0), brow=(0.06, -0.03), mouth='teeth'),
    'creepy':    dict(eye='wide', pup=(0, 0), pupr=0.012, brow=(0.03, -0.04), mouth='bigsmile', bags=True),
}

def face(name, mustache=False, stubble=False, out=None):
    e = E[name]
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    ex, ey = 0.24, 0.12
    for s in (-1, 1):
        x = s * ex
        if e['eye'] == 'closed':
            line(d, curve((x - 0.1, ey), (x, ey - 0.07), (x + 0.1, ey)), 0.028)
            continue
        rx, ry = (0.11, 0.13) if e['eye'] == 'wide' else (0.095, 0.11)
        ell(d, x, ey, rx + 0.02, ry + 0.02, fill=INK)
        ell(d, x, ey, rx, ry, fill=(255, 255, 255, 255))
        px, py = e.get('pup', (0, 0)); pr = e.get('pupr', 0.032 if e['eye'] != 'wide' else 0.022)
        ell(d, x + px, ey + py, pr, pr, fill=INK)
        if e['eye'] in ('half', 'angry'):
            # eyelid: skin-coloured cover drawn as transparent hole -> use lid colour later; here dark lid line + lid fill
            lid = LID
            if e['eye'] == 'half':
                d.rectangle([P(x - rx - 0.03, ey + ry + 0.05), P(x + rx + 0.03, ey + 0.005)], fill=lid)
                line(d, [(x - rx - 0.01, ey + 0.005), (x + rx + 0.01, ey + 0.005)], 0.03)
            else:
                inner = -s
                pts = [(x - rx - 0.03, ey + ry + 0.06), (x + rx + 0.03, ey + ry + 0.06), (x + rx + 0.03, ey + (0.02 if inner > 0 else 0.09)), (x - rx - 0.03, ey + (0.09 if inner > 0 else 0.02))]
                d.polygon([P(*p) for p in pts], fill=lid)
                line(d, [(x - rx, ey + (0.085 if inner > 0 else 0.025)), (x + rx, ey + (0.025 if inner > 0 else 0.085))], 0.03)
        if e.get('bags'):
            line(d, curve((x - 0.07, ey - ry - 0.035), (x, ey - ry - 0.07), (x + 0.07, ey - ry - 0.035)), 0.012, fill=(120, 100, 120, 200))
    bi, bo = e['brow']
    for s in (-1, 1):
        x = s * ex
        line(d, [(x - s * 0.02 * -1 - s * 0.0, 0.31 - bi), (x + s * 0.11, 0.31 - bo)][::1] if False else [(s * 0.13, 0.30 - bi), (s * 0.35, 0.30 - bo)], 0.045)
    my = -0.24
    m = e['mouth']
    if m == 'flat': line(d, [(-0.1, my), (0.1, my)], 0.03)
    elif m == 'smirk': line(d, curve((-0.12, my + 0.005), (0.04, my - 0.04), (0.15, my + 0.06)), 0.03)
    elif m == 'wavy': line(d, [(-0.13 + 0.26 * i / 30, my + 0.02 * math.sin(i / 30 * math.pi * 4)) for i in range(31)], 0.026)
    elif m == 'O':
        ell(d, 0, my - 0.02, 0.085, 0.12, fill=INK); ell(d, 0, my - 0.02, 0.065, 0.1, fill=(70, 18, 24, 255)); ell(d, 0, my - 0.09, 0.045, 0.03, fill=(220, 90, 100, 255))
    elif m == 'open_small': ell(d, 0.02, my, 0.05, 0.035, fill=INK)
    elif m == 'scream':  # tall open scream: oval, top teeth, tongue
        cy = my - 0.1
        ell(d, 0, cy, 0.13, 0.17, fill=INK); ell(d, 0, cy, 0.105, 0.145, fill=(70, 18, 24, 255))
        ell(d, 0, cy - 0.1, 0.07, 0.045, fill=(214, 86, 98, 255))
        d.chord([P(-0.105, cy + 0.145), P(0.105, cy + 0.02)], 180, 360, fill=(250, 248, 240, 255))
        for xx in (-0.05, 0, 0.05): line(d, [(xx, cy + 0.14), (xx, cy + 0.09)], 0.007, fill=(150, 140, 130, 255))
    elif m in ('teeth', 'bigsmile'):
        if m == 'teeth': top, bot, w = my + 0.06, my - 0.08, 0.17
        elif m == 'scream': top, bot, w = my + 0.07, my - 0.22, 0.13
        else: top, bot, w = my + 0.07, my - 0.1, 0.24
        poly = [(-w, top)] + curve((-w, top), (0, bot - (0.06 if m != 'scream' else 0)), (w, top))[1:]
        d.polygon([P(*p) for p in poly], fill=INK)
        inner = [(-w + 0.02, top - 0.012)] + curve((-w + 0.02, top - 0.012), (0, bot - (0.03 if m != 'scream' else -0.02)), (w - 0.02, top - 0.012))[1:]
        d.polygon([P(*p) for p in inner], fill=(70, 18, 24, 255))
        # teeth row
        tb = top - (0.06 if m != 'scream' else 0.04)
        d.polygon([P(-w + 0.03, top - 0.015), P(w - 0.03, top - 0.015), P(w - 0.06, tb), P(-w + 0.06, tb)], fill=(250, 248, 240, 255))
        n = 6 if m != 'scream' else 4
        for i in range(1, n):
            xx = -w + 0.03 + (2 * w - 0.06) * i / n
            line(d, [(xx, top - 0.02), (xx, tb + 0.005)], 0.008, fill=(150, 140, 130, 255))
        if m == 'bigsmile':  # missing tooth
            d.rectangle([P(0.02, top - 0.016), P(0.07, tb)], fill=(70, 18, 24, 255))
    if e.get('sweat'):
        cx, cy = 0.42, 0.36
        d.polygon([P(cx, cy + 0.1), P(cx + 0.05, cy - 0.01), P(cx - 0.05, cy - 0.01)], fill=(130, 200, 255, 255)); ell(d, cx, cy - 0.02, 0.05, 0.05, fill=(130, 200, 255, 255))
    if e.get('drool'):
        d.polygon([P(0.05, my - 0.02), P(0.09, my - 0.02), P(0.08, my - 0.16), P(0.06, my - 0.16)], fill=(160, 210, 255, 230))
    if mustache:
        for s in (-1, 1):
            d.polygon([P(*p) for p in [(0, my + 0.08), (s * 0.08, my + 0.12), (s * 0.2, my + 0.07), (s * 0.26, my + 0.11), (s * 0.22, my + 0.02), (s * 0.1, my + 0.03)]], fill=(60, 44, 36, 255))
    if stubble:
        import random; r = random.Random(3)
        for i in range(260):
            a = r.uniform(-1.0, 1.0); rad = r.uniform(0.33, 0.48)
            x = math.sin(a) * rad; y = -0.1 - abs(math.cos(a)) * r.uniform(0.15, 0.36)
            if abs(x) < 0.2 and -0.33 < y < -0.15: continue
            ell(d, x, y, 0.005, 0.005, fill=(110, 105, 100, 170))
    if out: im.save(out)
    return im

if __name__ == '__main__':
    os.makedirs('faces', exist_ok=True)
    for n in E:
        face(n, stubble=True, out=f'faces/dex_{n}.png')
        face(n, mustache=True, out=f'faces/mus_{n}.png')
    g = Image.new('RGBA', (9 * 256, 512), (238, 232, 222, 255))
    for i, n in enumerate(E):
        g.alpha_composite(Image.open(f'faces/dex_{n}.png').resize((256, 256)), (i * 256, 0))
        g.alpha_composite(Image.open(f'faces/mus_{n}.png').resize((256, 256)), (i * 256, 256))
    g.save('faces/_preview.png')
