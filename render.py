"""Render True Scale Shorts: 1080x1920 @30fps, scale animations + word-highlight captions.

    python3 render.py 1_mini_moon        # one video
    python3 render.py all
"""
import json, math, random, subprocess, sys, os
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
HERE = os.path.dirname(os.path.abspath(__file__))
FD = "/usr/share/fonts/opentype/inter/"

@lru_cache(None)
def F(size, w="Black"):
    return ImageFont.truetype(FD + ("InterDisplay-%s.otf" % w if w in ("Black", "ExtraBold", "Bold") else "Inter-%s.otf" % w), size)

# ---------- palette ----------
BG1, BG2 = (6, 8, 22), (16, 12, 40)
YEL, WHITE, CYAN, PURP, RED, GREEN = (255, 214, 10), (255, 255, 255), (80, 220, 255), (170, 70, 255), (255, 80, 70), (90, 230, 130)
KIND = {  # (dark, light)
    "earth": ((10, 40, 120), (90, 170, 255)), "moon": ((70, 70, 78), (225, 225, 230)),
    "rock": ((55, 48, 42), (170, 155, 140)), "sun": ((200, 70, 0), (255, 235, 140)),
    "neptune": ((20, 40, 140), (120, 160, 255)),
}

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def lerp(a, b, t): return a + (b - a) * t
def lerpc(c1, c2, t): return tuple(int(lerp(a, b, t)) for a, b in zip(c1, c2))
def loglerp(a, b, t): return math.exp(lerp(math.log(a), math.log(b), t))

# ---------- background ----------
def make_bg(seed):
    rnd = random.Random(seed)
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=lerpc(BG1, BG2, y / H))
    for _ in range(420):
        x, y, r = rnd.uniform(0, W), rnd.uniform(0, H), rnd.choice([0.6, 0.8, 1, 1, 1.4, 2])
        b = rnd.randint(110, 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(b, b, min(255, b + 20)))
    glow = Image.new("RGB", (W, H)); gd = ImageDraw.Draw(glow)
    gd.ellipse([-300, 1100, 900, 2300], fill=(40, 10, 70)); gd.ellipse([500, -200, 1500, 700], fill=(10, 30, 70))
    return Image.blend(img, glow.filter(ImageFilter.GaussianBlur(160)), 0.35)

# ---------- drawing helpers ----------
def sphere(d, cx, cy, r, kind="earth", n=14):
    if r < 1.2:
        d.ellipse([cx - 1.5, cy - 1.5, cx + 1.5, cy + 1.5], fill=KIND[kind][1]); return
    dark, light = KIND[kind]
    n = max(3, min(n, int(r / 2)))
    for i in range(n):
        f = i / n
        rr = r * (1 - f * 0.82)
        ox, oy = cx - r * 0.28 * f, cy - r * 0.30 * f
        d.ellipse([ox - rr, oy - rr, ox + rr, oy + rr], fill=lerpc(dark, light, f ** 0.9))
    if kind == "earth" and r > 14:  # a couple of land blobs
        for (ax, ay, s) in [(-0.35, -0.1, 0.32), (0.25, 0.25, 0.25), (0.1, -0.45, 0.18)]:
            rr = r * s
            d.ellipse([cx + ax * r - rr, cy + ay * r - rr * 0.8, cx + ax * r + rr, cy + ay * r + rr * 0.8], fill=(60, 150, 80))
    if kind == "moon" and r > 14:
        for (ax, ay, s) in [(-0.3, -0.2, 0.16), (0.3, 0.1, 0.12), (0.0, 0.4, 0.1), (0.35, -0.4, 0.08)]:
            rr = r * s
            d.ellipse([cx + ax * r - rr, cy + ay * r - rr, cx + ax * r + rr, cy + ay * r + rr], fill=(120, 120, 128))

def glow(img, cx, cy, r, color, strength=0.6):
    pad = int(r * 2.3) + 8
    g = Image.new("RGB", (2 * pad, 2 * pad)); gd = ImageDraw.Draw(g)
    gd.ellipse([pad - r, pad - r, pad + r, pad + r], fill=color)
    g = g.filter(ImageFilter.GaussianBlur(max(2, r * 0.35)))
    box = (int(cx - pad), int(cy - pad))
    region = img.crop((box[0], box[1], box[0] + 2 * pad, box[1] + 2 * pad))
    from PIL import ImageChops
    img.paste(ImageChops.add(region, Image.blend(Image.new("RGB", g.size), g, strength)), box)

def rock(d, cx, cy, r, seed=3):
    rnd = random.Random(seed)
    pts = []
    for i in range(14):
        a = i / 14 * 2 * math.pi
        rr = r * rnd.uniform(0.75, 1.1)
        pts.append((cx + rr * math.cos(a), cy + rr * 0.85 * math.sin(a)))
    d.polygon(pts, fill=KIND["rock"][0])
    pts2 = [(cx - r * 0.12 + (x - cx) * 0.8, cy - r * 0.12 + (y - cy) * 0.8) for x, y in pts]
    d.polygon(pts2, fill=KIND["rock"][1])
    for (ax, ay, s) in [(-0.3, 0, 0.15), (0.2, 0.25, 0.12), (0.15, -0.3, 0.1)]:
        rr = r * s
        d.ellipse([cx + ax * r - rr, cy + ay * r - rr, cx + ax * r + rr, cy + ay * r + rr], fill=KIND["rock"][0])

def text(d, xy, s, size=80, fill=WHITE, w="Black", anchor="mm", stroke=8, sfill=(0, 0, 0)):
    d.text(xy, s, font=F(size, w), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

def pill(d, cx, cy, s, size=56, fill=YEL, tcol=(10, 10, 20), alpha=1.0):
    f = F(size, "Black"); bb = d.textbbox((0, 0), s, font=f)
    w, h = bb[2] - bb[0] + size * 0.9, bb[3] - bb[1] + size * 0.7
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=h / 2, fill=fill)
    d.text((cx, cy), s, font=f, fill=tcol, anchor="mm")

def pop(lt, dur=0.35):  # 0..1 scale-in with overshoot
    x = clamp(lt / dur)
    return 1 + 0.15 * math.sin(x * math.pi) if x < 1 else 1.0

def scalebar(d, x, y, length, label, col=WHITE):
    d.line([(x, y), (x + length, y)], fill=col, width=5)
    d.line([(x, y - 16), (x, y + 16)], fill=col, width=5); d.line([(x + length, y - 16), (x + length, y + 16)], fill=col, width=5)
    text(d, (x + length / 2, y - 44), label, 44, col, "ExtraBold", stroke=6)

# ---------- captions ----------
def caption_chunks(words, maxw=3):
    chunks, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        end = w["w"].endswith((".", "?", "!", ",", "..."))
        if len(cur) >= maxw or end:
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    return chunks

def draw_caption(d, words, chunks, t, y=1330):
    for ch in chunks:
        s, e = words[ch[0]]["s"], words[ch[-1]]["e"] + 0.25
        if s - 0.05 <= t <= e:
            toks = [words[i]["w"].upper() for i in ch]
            f = F(84, "Black")
            widths = [d.textlength(tk, font=f) for tk in toks]
            space = 26; total = sum(widths) + space * (len(toks) - 1)
            scale_lines = total > W - 120
            if scale_lines:
                f = F(int(84 * (W - 120) / total), "Black")
                widths = [d.textlength(tk, font=f) for tk in toks]; total = sum(widths) + space * (len(toks) - 1)
            x = W / 2 - total / 2
            k = pop(t - s, 0.18)
            for i, tk, wd in zip(ch, toks, widths):
                active = words[i]["s"] - 0.03 <= t < words[i]["e"] + 0.02
                col = YEL if active else WHITE
                d.text((x, y - (6 if active else 0) * k), tk, font=f, fill=col, anchor="lm", stroke_width=10, stroke_fill=(0, 0, 0))
                x += wd + space
            return

# ---------- scene timing ----------
def norm(s): return "".join(c for c in s.lower() if c.isalnum())

def resolve(words, scenes, total):
    """scenes: [(keyword, fn)] -> [(start, end, fn)]; keyword matched to word starts in order."""
    out, idx = [], 0
    for key, fn in scenes:
        if key is None: st = 0.0
        else:
            ks = [norm(x) for x in key.split()]
            found = None
            for i in range(idx, len(words)):
                if all(i + j < len(words) and norm(words[i + j]["w"]).startswith(k) for j, k in enumerate(ks)):
                    found = i; break
            if found is None: raise SystemExit("keyword not found: %r" % key)
            idx = found + 1; st = max(0, words[found]["s"] - 0.1)
        out.append([st, None, fn])
    for i in range(len(out)): out[i][1] = out[i + 1][0] if i + 1 < len(out) else total
    return out

# =====================================================================
# VIDEO 1 — mini moon 2026 QQ8
# =====================================================================
def v1_two_moons(img, d, lt, dur):
    cx, cy = W / 2, 760
    a = lt * 0.8
    d.ellipse([cx - 330, cy - 330, cx + 330, cy + 330], outline=(60, 70, 110), width=2)
    sphere(d, cx, cy, 150, "earth")
    sphere(d, cx + 330 * math.cos(a), cy + 330 * math.sin(a), 42, "moon")
    text(d, (cx, cy + 210), "EARTH", 40, WHITE, "ExtraBold", stroke=5)
    if lt > 1.0:
        b = lt * 2.1 + 1
        x, y = cx + 230 * math.cos(b), cy + 200 * math.sin(b) * 0.9
        rr = 14 + 6 * math.sin(lt * 8)
        d.ellipse([x - rr - 18, y - rr - 18, x + rr + 18, y + rr + 18], outline=YEL, width=5)
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(220, 200, 180))
        text(d, (x, y - 70), "MOON #2?", 44, YEL, "Black", stroke=6)

def v1_name(img, d, lt, dur):
    rock(d, W / 2, 720, 220 * pop(lt, 0.4))
    pill(d, W / 2, 360, "2026 QQ8", 90)
    if lt > 1.2: text(d, (W / 2, 1020), "~2 METRES WIDE", 64, CYAN, stroke=8)

def v1_car(img, d, lt, dur):
    ground = 880; px = 135  # px per metre
    d.line([(60, ground), (W - 60, ground)], fill=(90, 90, 120), width=4)
    # car 4.5 m x 1.5 m
    cx0 = 120; L = 4.5 * px
    k = ease(lt / 0.6)
    off = (1 - k) * -800
    d.rounded_rectangle([cx0 + off, ground - 1.0 * px, cx0 + L + off, ground - 0.35 * px], radius=30, fill=(220, 60, 60))
    d.rounded_rectangle([cx0 + 1.2 * px + off, ground - 1.5 * px, cx0 + 3.3 * px + off, ground - 0.9 * px], radius=40, fill=(220, 60, 60))
    d.rectangle([cx0 + 1.45 * px + off, ground - 1.38 * px, cx0 + 3.05 * px + off, ground - 1.0 * px], fill=(150, 210, 255))
    for wx in (1.0, 3.5):
        d.ellipse([cx0 + wx * px - 45 + off, ground - 90, cx0 + wx * px + 45 + off, ground], fill=(20, 20, 25))
    text(d, (cx0 + L / 2 + off, ground + 60), "CAR ~4.5 m", 44, WHITE, "ExtraBold", stroke=6)
    # rock 2 m above
    rock(d, W / 2, ground - 2.3 * px - 1.0 * px, 1.0 * px)
    scalebar(d, W / 2 - px, ground - 1.0 * px - 2.3 * px + px + 70, 2 * px, "2 m", YEL)
    text(d, (W / 2, 210), "SMALLER THAN A CAR", 70, YEL, stroke=8)

def v1_moon_zoom(img, d, lt, dur):
    k = ease((lt - 0.3) / max(1, dur - 1.2))
    s = loglerp(110.0, 420.0 / 1737e3, k)  # px per metre
    cx, cy = W / 2, 760
    rm = 1737e3 * s
    mx = cx - rm - 60 if rm < 2000 else cx - rm - 60
    if rm < 5000: sphere(d, mx, cy, rm, "moon", n=18)
    rr = 1.0 * s
    if rr > 2: rock(d, cx + 0 if rm < 400 else cx + 0, cy, rr)
    else:
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=YEL)
        d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], outline=YEL, width=4)
        text(d, (cx, cy - 70), "QQ8", 40, YEL, stroke=5)
    if k > 0.6:
        text(d, (W / 2, 300), "OUR MOON: 3,474 km", 70, WHITE, stroke=8)
        text(d, (W / 2, 990), "1.7 MILLION TIMES WIDER", 54, CYAN, stroke=7)

def v1_capture(img, d, lt, dur):
    cx, cy = W / 2, 780
    sphere(d, cx, cy, 60, "earth")
    k = clamp(lt / max(1.0, dur - 0.3))
    pts = []
    for i in range(int(300 * k) + 2):
        t = i / 300 * 4.2 * math.pi
        r = 340 + 70 * math.sin(t * 1.7)
        pts.append((cx + r * math.cos(t) - 60 * math.sin(t * 0.5), cy + r * 0.8 * math.sin(t)))
    if len(pts) > 1: d.line(pts, fill=(255, 214, 10), width=4)
    x, y = pts[-1]
    d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(230, 210, 190))
    pill(d, W / 2, 330, "CAPTURED: APRIL 2026", 58)
    d.ellipse([cx - 450, cy - 450, cx + 450, cy + 450], outline=(80, 90, 140), width=2)
    text(d, (cx, cy + 480), "EARTH'S GRAVITY ZONE", 36, (150, 160, 200), "Bold", stroke=4)

def v1_leave(img, d, lt, dur):
    cx, cy = W / 2, 780
    sphere(d, cx, cy, 60, "earth")
    d.ellipse([cx - 450, cy - 450, cx + 450, cy + 450], outline=(80, 90, 140), width=2)
    k = ease(lt / max(1, dur))
    x, y = lerp(cx + 300, W + 150, k), lerp(cy - 120, cy - 600, k)
    d.line([(cx + 300, cy - 120), (x, y)], fill=(255, 214, 10), width=3)
    d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(230, 210, 190))
    pill(d, W / 2, 330, "LEAVING: DECEMBER 2026", 58, fill=RED, tcol=WHITE)

def v1_one_moon(img, d, lt, dur):
    cx, cy = W / 2, 760
    a = lt * 0.8 + 2
    d.ellipse([cx - 330, cy - 330, cx + 330, cy + 330], outline=(60, 70, 110), width=2)
    sphere(d, cx, cy, 150, "earth")
    sphere(d, cx + 330 * math.cos(a), cy + 330 * math.sin(a), 42, "moon")
    text(d, (W / 2, 330), "BACK TO 1 MOON", 80, YEL, stroke=9)

V1 = [(None, v1_two_moons), ("It's called", v1_name), ("That's smaller", v1_car), ("Our Moon", v1_moon_zoom),
      ("Earth's gravity", v1_capture), ("And right", v1_leave), ("So enjoy", v1_one_moon)]

# =====================================================================
# VIDEO 2 — Voyager 1 one light-day
# =====================================================================
def clock(d, hours, y=250, col=WHITE):
    h = int(hours); m = int((hours - h) * 60); s = int(((hours - h) * 60 - m) * 60)
    text(d, (W / 2, y), "%02d:%02d:%02d" % (h, m, s), 110, col, "Black", stroke=10)
    text(d, (W / 2, y + 85), "SIGNAL TRAVEL TIME", 34, (170, 180, 220), "Bold", stroke=4)

def probe(d, x, y, s=1.0):
    d.line([(x - 120 * s, y), (x + 120 * s, y)], fill=(200, 200, 210), width=max(2, int(6 * s)))
    d.line([(x, y), (x + 40 * s, y + 90 * s)], fill=(200, 200, 210), width=max(2, int(5 * s)))
    d.ellipse([x - 70 * s, y - 70 * s, x + 70 * s, y + 70 * s], fill=(235, 235, 240), outline=(150, 150, 160), width=max(1, int(4 * s)))
    d.ellipse([x - 18 * s, y - 18 * s, x + 18 * s, y + 18 * s], fill=(170, 170, 180))
    d.rectangle([x - 30 * s, y + 60 * s, x + 30 * s, y + 100 * s], fill=(190, 160, 90))

def v2_hi(img, d, lt, dur):
    sphere(d, 160, 800, 110, "earth")
    probe(d, 930, 800, 0.6)
    k = clamp(lt / dur)
    x = lerp(280, 820, k * 0.25)
    pill(d, x, 650, "HI!", 60, fill=CYAN)
    clock(d, k * 0.4)

def v2_launch(img, d, lt, dur):
    probe(d, W / 2, 780, 1.6 * pop(lt, 0.5))
    pill(d, W / 2, 330, "LAUNCHED 1977", 64)
    if lt > 1.0: text(d, (W / 2, 990), "VOYAGER 1", 80, WHITE, stroke=9)

def v2_lightday(img, d, lt, dur):
    k = ease(lt / max(0.8, dur * 0.6))
    n = int(25.9e9 * k)
    text(d, (W / 2, 640), "{:,}".format(n), 92, YEL, stroke=10)
    text(d, (W / 2, 760), "KILOMETRES", 56, WHITE, "ExtraBold", stroke=6)
    pill(d, W / 2, 330, "1 LIGHT-DAY", 70, fill=CYAN)

LT = [("MOON", 1.3, "1.3 s"), ("SUN", 8.3 * 60, "8 min"), ("NEPTUNE", 4.1 * 3600, "4 h"), ("VOYAGER 1", 86400, "24 h")]
def v2_ladder_factory(words, t0):
    def fn(img, d, lt, dur):
        # vertical log ladder: Earth at top, Voyager at bottom
        x0, y0, y1 = 220, 380, 980
        lo, hi = math.log(0.3), math.log(86400)
        d.line([(x0, y0), (x0, y1)], fill=(90, 100, 150), width=6)
        sphere(d, x0, y0 - 10, 40, "earth")
        text(d, (x0 + 80, y0 - 10), "EARTH", 46, WHITE, "ExtraBold", anchor="lm", stroke=6)
        cues = [lt >= 0, lt >= dur * 0.28, lt >= dur * 0.55, lt >= dur * 0.8]
        reached = 0
        for (name, sec, lab), on in zip(LT, cues):
            y = lerp(y0, y1, (math.log(sec) - lo) / (hi - lo))
            if on:
                reached = y
                kind = {"MOON": "moon", "SUN": "sun", "NEPTUNE": "neptune"}.get(name)
                if kind: sphere(d, x0, y, 30, kind)
                else: probe(d, x0, y, 0.3)
                text(d, (x0 + 80, y), name, 50, WHITE, "ExtraBold", anchor="lm", stroke=6)
                text(d, (W - 80, y), lab, 56, YEL, "Black", anchor="rm", stroke=7)
        if reached:
            d.line([(x0, y0), (x0, reached)], fill=YEL, width=6)
        text(d, (W / 2, 250), "HOW LONG LIGHT TAKES", 58, CYAN, stroke=7)
    return fn

def v2_circle(img, d, lt, dur):
    cx, cy = W / 2, 760
    sphere(d, cx, cy, 200, "earth")
    laps = min(7.5, lt / max(0.5, dur - 0.5) * 7.5)
    a0 = laps * 2 * math.pi
    pts = [(cx + 260 * math.cos(a0 - i * 0.05), cy + 260 * math.sin(a0 - i * 0.05)) for i in range(40)]
    d.line(pts, fill=YEL, width=10)
    text(d, (W / 2, 300), "x%.1f LAPS / SECOND" % laps, 70, YEL, stroke=8)

def v2_whole_day(img, d, lt, dur):
    clock(d, min(24, lt / max(0.5, dur - 0.3) * 24), y=700, col=YEL)

def v2_farthest(img, d, lt, dur):
    s = loglerp(1.0, 0.08, ease(lt / dur))
    probe(d, W / 2, 760, s)
    text(d, (W / 2, 330), "FARTHEST HUMAN-MADE", 70, WHITE, stroke=8)
    text(d, (W / 2, 420), "OBJECT EVER", 70, YEL, stroke=8)

def v2_arrive(img, d, lt, dur):
    sphere(d, 160, 800, 110, "earth")
    probe(d, 930, 800, 0.6)
    k = ease(lt / max(0.5, dur * 0.5))
    pill(d, lerp(380, 820, k), 650, "HI!", 60, fill=CYAN)
    clock(d, 24.0, col=YEL if k >= 1 else WHITE)
    if k >= 1: text(d, (W / 2, 980), "MESSAGE RECEIVED", 64, GREEN, stroke=8)

def V2(words):
    return [(None, v2_hi), ("Launched", v2_launch), ("That's about", v2_lightday), ("Light reaches", v2_ladder_factory(words, 0)),
            ("Light could", v2_circle), ("and it STILL", v2_whole_day), ("It's the farthest", v2_farthest), ("And your message", v2_arrive)]

# =====================================================================
# VIDEO 3 — Apophis 2029
# =====================================================================
def calendar(d, cx, cy, s=1.0):
    w, h = 460 * s, 480 * s
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=40 * s, fill=WHITE)
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2 + 140 * s], radius=40 * s, fill=RED)
    d.rectangle([cx - w / 2, cy - h / 2 + 100 * s, cx + w / 2, cy - h / 2 + 140 * s], fill=RED)
    d.text((cx, cy - h / 2 + 72 * s), "APRIL 2029", font=F(int(58 * s)), fill=WHITE, anchor="mm")
    d.text((cx, cy + 70 * s), "13", font=F(int(230 * s)), fill=(20, 20, 30), anchor="mm")

def orbit_scene(d, lt, dur, labels=True, progress=None):
    cx, cy = W / 2, 800
    s = 400 / 42164  # px per km (centre distance)
    re = 6371 * s
    d.ellipse([cx - 42164 * s, cy - 42164 * s, cx + 42164 * s, cy + 42164 * s], outline=(90, 160, 255), width=3)
    for i in range(16):
        a = i / 16 * 2 * math.pi + lt * 0.05
        x, y = cx + 42164 * s * math.cos(a), cy + 42164 * s * math.sin(a)
        d.rectangle([x - 7, y - 4, x + 7, y + 4], fill=(200, 220, 255))
    sphere(d, cx, cy, re, "earth")
    k = progress if progress is not None else clamp(lt / max(1, dur))
    dist = (6371 + 32000) * s
    ax, ay = lerp(-150, W + 150, k), cy - dist  # passes above
    d.line([(-150, cy - dist), (ax, ay)], fill=(255, 140, 60), width=3)
    rock(d, ax, ay, 16)
    if labels:
        text(d, (cx, cy - 42164 * s - 52), "GEO SATELLITES: 35,786 km", 38, (150, 200, 255), "ExtraBold", stroke=5)
    return cx, cy, re, dist, ax, ay

def v3_date(img, d, lt, dur):
    calendar(d, W / 2, 760, pop(lt, 0.4))

def v3_below(img, d, lt, dur):
    orbit_scene(d, lt, dur)
    text(d, (W / 2, 250), "BELOW OUR SATELLITES", 70, YEL, stroke=8)

def v3_size(img, d, lt, dur):
    ground, px = 960, 1.4  # px per metre
    d.line([(40, ground), (W - 40, ground)], fill=(90, 90, 120), width=4)
    # Eiffel tower 330 m
    ex = 300; hgt = 330 * px
    d.polygon([(ex - 110, ground), (ex - 18, ground - hgt * 0.72), (ex, ground - hgt), (ex + 18, ground - hgt * 0.72), (ex + 110, ground)], fill=(150, 110, 70))
    d.polygon([(ex - 55, ground), (ex, ground - 90), (ex + 55, ground)], fill=BG1)
    d.line([(ex - 75, ground - hgt * 0.3), (ex + 75, ground - hgt * 0.3)], fill=(150, 110, 70), width=10)
    text(d, (ex, ground + 50), "EIFFEL TOWER 330 m", 38, WHITE, "ExtraBold", stroke=5)
    k = pop(lt, 0.5)
    rock(d, 750, ground - 170 * px, 170 * px * k, seed=7)
    text(d, (750, ground + 50), "APOPHIS ~340 m", 38, YEL, "ExtraBold", stroke=5)
    pill(d, W / 2, 260, "APOPHIS", 80, fill=(255, 140, 60))

def v3_distance(img, d, lt, dur):
    cx, cy, re, dist, ax, ay = orbit_scene(d, lt, dur, progress=0.5)
    d.line([(cx, cy - re), (cx, cy - dist)], fill=YEL, width=6)
    text(d, (cx + 30, cy - (re + dist) / 2), "32,000 km", 56, YEL, anchor="lm", stroke=7)
    text(d, (W / 2, 250), "CLOSEST PASS", 70, WHITE, stroke=8)

def v3_inside(img, d, lt, dur):
    orbit_scene(d, lt, dur, progress=0.5 + 0.5 * ease(lt / max(1, dur)))
    text(d, (W / 2, 250), "INSIDE THE SATELLITE RING", 60, YEL, stroke=8)

def v3_people(img, d, lt, dur):
    n = int(ease(lt / max(1, dur * 0.7)) * 240)
    for i in range(n):
        x, y = 140 + (i % 20) * 42, 520 + (i // 20) * 42
        d.ellipse([x - 9, y - 22, x + 9, y - 4], fill=CYAN); d.rounded_rectangle([x - 13, y - 2, x + 13, y + 22], radius=8, fill=CYAN)
    text(d, (W / 2, 330), "~2 BILLION PEOPLE", 80, YEL, stroke=9)
    text(d, (W / 2, 1420 - 80), "", 10)

def v3_nasa(img, d, lt, dur):
    k = pop(lt, 0.4)
    pill(d, W / 2, 700, "NO IMPACT", int(110 * k), fill=GREEN)
    text(d, (W / 2, 880), "FOR AT LEAST 100 YEARS", 60, WHITE, stroke=8)
    text(d, (W / 2, 300), "WILL IT HIT US?", 80, WHITE, stroke=9)

V3 = [(None, v3_date), ("an asteroid", v3_below), ("It's called", v3_size), ("It will pass", v3_distance), ("So Apophis", v3_inside),
      ("Around two", v3_people), ("Will it", v3_nasa), ("So mark", v3_date)]

# =====================================================================
# VIDEO 4 — sunspot vs 10 Earths
# =====================================================================
def sunspot(d, cx, cy, wpx):
    d.ellipse([cx - wpx / 2, cy - wpx * 0.36, cx + wpx / 2, cy + wpx * 0.36], fill=(150, 60, 10))
    d.ellipse([cx - wpx * 0.3, cy - wpx * 0.2, cx + wpx * 0.3, cy + wpx * 0.2], fill=(40, 10, 0))

def sun_disk(img, d, cx, cy, r, spot_rel=(0.25, -0.1), spot_w=0.06):
    glow(img, cx, cy, r * 1.05, (255, 140, 30), 0.5) if r < 900 else None
    sphere(d, cx, cy, r, "sun", n=10)
    sunspot(d, cx + spot_rel[0] * r, cy + spot_rel[1] * r, spot_w * 2 * r)

def v4_spot(img, d, lt, dur):
    k = ease((lt - 0.8) / max(0.5, dur - 0.8))
    r = loglerp(420, 420 / (0.06 * 2) * 0.9, k * 0.0 + 0)  # keep full disk here
    sun_disk(img, d, W / 2, 780, 420)
    sx, sy = W / 2 + 0.25 * 420, 780 - 0.1 * 420
    rr = 70 + 10 * math.sin(lt * 6)
    d.ellipse([sx - rr, sy - rr, sx + rr, sy + rr], outline=YEL, width=6)
    text(d, (W / 2, 260), "SEE THAT DARK SPOT?", 70, YEL, stroke=8)

def v4_ten(img, d, lt, dur):
    cx, cy = W / 2, 780
    wpx = 960  # sunspot width = 130,000 km -> 10 Earths
    d.rectangle([0, cy - 440, W, cy + 440], fill=(235, 120, 20))
    sunspot(d, cx, cy, wpx)
    n = min(10, int(lt / max(0.3, dur * 0.8) * 10) + 1)
    er = wpx / 10 / 2
    for i in range(n):
        sphere(d, cx - wpx / 2 + er + i * 2 * er, cy, er * 0.98, "earth")
    text(d, (W / 2, 220), "%d EARTH%s" % (n, "" if n == 1 else "S"), 96, YEL, stroke=10)

def v4_cool(img, d, lt, dur):
    cx, cy = W / 2, 820
    d.rectangle([0, cy - 120, W, cy + 440], fill=(235, 120, 20))
    sunspot(d, cx, cy, 700)
    for i, w in enumerate([260, 380, 500]):
        k = clamp(lt * 1.2 - i * 0.3)
        if k > 0: d.arc([cx - w / 2, cy - w * 0.9, cx + w / 2, cy + w * 0.5], 180, 180 + 180 * k, fill=(255, 220, 120), width=8)
    text(d, (W / 2, 260), "COOLER + DARKER", 76, YEL, stroke=8)
    text(d, (W / 2, 360), "TWISTED MAGNETIC FIELDS", 46, WHITE, "ExtraBold", stroke=6)

def v4_width(img, d, lt, dur):
    cx, cy = W / 2, 780
    d.rectangle([0, cy - 440, W, cy + 440], fill=(235, 120, 20))
    sunspot(d, cx, cy, 960)
    scalebar(d, cx - 480 * 0.77, cy - 300, 960 * 0.77, "100,000+ km", WHITE)
    text(d, (W / 2, 220), "OVER 100,000 km", 84, YEL, stroke=9)

def v4_flare(img, d, lt, dur):
    sun_disk(img, d, -150, 780, 520, spot_rel=(0.85, -0.05), spot_w=0.05)
    sx, sy = -150 + 0.85 * 520, 780 - 0.05 * 520
    k = clamp(lt / max(0.5, dur))
    glow(img, sx, sy, 60 + 120 * math.sin(min(1, lt * 2) * math.pi / 2), (255, 255, 200), 0.9)
    ex, ey = 880, 780
    for i in range(30):
        f = (k * 1.6 - i * 0.03)
        if 0 < f < 1:
            x, y = lerp(sx, ex, f), sy + math.sin(i * 1.7) * 60 * (1 - f)
            d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(255, 230, 150))
    sphere(d, ex, ey, 60, "earth")
    if k > 0.55:
        for j in range(3):
            d.arc([ex - 90 - j * 12, ey - 90 - j * 12, ex + 90 + j * 12, ey + 90 + j * 12], 200, 340, fill=(80, 255, 160), width=6)
    text(d, (W / 2, 260), "SOLAR FLARES", 84, YEL, stroke=9)
    if k > 0.55: text(d, (ex - 40, ey + 140), "AURORAS", 50, GREEN, stroke=6)

def v4_end(img, d, lt, dur):
    sun_disk(img, d, W / 2, 780, 420)
    sx, sy = W / 2 + 0.25 * 420, 780 - 0.1 * 420
    d.ellipse([sx - 70, sy - 70, sx + 70, sy + 70], outline=YEL, width=6)
    text(d, (W / 2, 260), "= 10 EARTHS WIDE", 76, YEL, stroke=8)

V4 = [(None, v4_spot), ("You could", v4_ten), ("Sunspots are", v4_cool), ("The big", v4_width), ("And they're", v4_flare), ("So next", v4_end)]

# =====================================================================
# VIDEO 5 — every human vanishes
# =====================================================================
_rnd = random.Random(11)
BUILD = []
x = 40
while x < W - 40:
    w = _rnd.randint(90, 170); h = _rnd.randint(300, 760)
    BUILD.append((x, w, h, [(_rnd.random(), _rnd.random()) for _ in range(60)]))
    x += w + _rnd.randint(8, 24)
GROUND = 1050

def city(d, lit=1.0, green=0.0, rust=0.0, people=0.0, sky=None):
    if sky: d.rectangle([0, 0, W, GROUND], fill=sky)
    for (x, w, h, wins) in BUILD:
        d.rectangle([x, GROUND - h, x + w, GROUND], fill=lerpc((40, 45, 70), (60, 70, 55), green))
        for i, (a, b) in enumerate(wins):
            cols = max(2, w // 34); row, col = divmod(i, cols)
            wx, wy = x + 12 + col * 32, GROUND - h + 20 + row * 44
            if wy > GROUND - 30 or wx > x + w - 24: continue
            on = a < lit
            d.rectangle([wx, wy, wx + 18, wy + 26], fill=(255, 220, 120) if on else (25, 28, 45))
        if green > 0:
            vh = h * green
            for vx in range(int(x), int(x + w), 22):
                d.line([(vx, GROUND), (vx + 6 * math.sin(vx), GROUND - vh * (0.5 + 0.5 * math.sin(vx * 0.7) ** 2))], fill=(60, 170, 70), width=9)
    d.rectangle([0, GROUND, W, GROUND + 40], fill=(50, 50, 60))
    if green > 0.3:
        for i in range(0, W, 140):
            d.line([(i + 30, GROUND + 5), (i + 70, GROUND + 35)], fill=(20, 20, 25), width=4)
            d.ellipse([i + 60, GROUND - 12, i + 90, GROUND + 8], fill=(60, 170, 70))
    for i in range(int(people * 26)):
        px = 30 + i * 40
        d.ellipse([px - 6, GROUND - 40, px + 6, GROUND - 28], fill=WHITE); d.rectangle([px - 6, GROUND - 27, px + 6, GROUND - 6], fill=WHITE)

def stamp(d, s, sub=None):
    text(d, (W / 2, 250), s, 96, YEL, stroke=10)
    if sub: text(d, (W / 2, 345), sub, 44, WHITE, "ExtraBold", stroke=6)

def v5_vanish(img, d, lt, dur):
    city(d, lit=1.0, people=1 - ease((lt - 0.6) / 0.8))
    stamp(d, "T + 0")

def v5_hours(img, d, lt, dur):
    city(d, lit=1 - ease(lt / max(0.5, dur * 0.8)))
    stamp(d, "HOURS", "POWER GRIDS FAIL")

def v5_days(img, d, lt, dur):
    city(d, lit=0)
    top, bot = GROUND + 40, GROUND + 230
    d.rectangle([0, top, W, bot + 10], fill=(45, 35, 30))
    d.rounded_rectangle([60, top + 60, W - 60, bot], radius=60, fill=(20, 20, 26))
    lvl = ease(lt / max(0.5, dur * 0.8))
    if lvl > 0.02: d.rectangle([62, bot - 2 - (bot - top - 64) * lvl, W - 62, bot - 2], fill=(40, 110, 200))
    stamp(d, "DAYS", "TUNNELS FLOOD")

def v5_years(img, d, lt, dur):
    city(d, lit=0, green=0.15 + 0.6 * ease(lt / max(0.5, dur)))
    stamp(d, "YEARS", "NATURE MOVES IN")

def v5_centuries(img, d, lt, dur):
    k = ease(lt / max(0.5, dur))
    col = lerpc((140, 150, 170), (150, 70, 30), k)
    y = 900
    d.rectangle([0, 1100, W, 1270], fill=(20, 50, 90))
    for px in (180, 900):
        d.rectangle([px - 20, y - 260, px + 20, 1100], fill=col)
    d.line([(180, y - 260), (540, y + 10)], fill=col, width=6); d.line([(900, y - 260), (540, y + 10)], fill=col, width=6)
    sag = 140 * clamp((k - 0.5) * 2)
    d.line([(0, y), (540 - 60, y + sag), ], fill=col, width=22)
    d.line([(540 + 60, y + sag), (W, y)], fill=col, width=22)
    stamp(d, "CENTURIES", "STEEL RUSTS + FALLS")

def v5_plastic(img, d, lt, dur):
    cx, cy = W / 2, 760
    s = pop(lt, 0.4)
    glow(img, cx, cy, 220, (40, 120, 200), 0.6)
    d.rounded_rectangle([cx - 90 * s, cy - 180 * s, cx + 90 * s, cy + 240 * s], radius=60 * s, fill=(140, 200, 255))
    d.rectangle([cx - 40 * s, cy - 260 * s, cx + 40 * s, cy - 170 * s], fill=(140, 200, 255))
    d.rectangle([cx - 46 * s, cy - 290 * s, cx + 46 * s, cy - 250 * s], fill=(30, 110, 220))
    d.rectangle([cx - 90 * s, cy - 20 * s, cx + 90 * s, cy + 70 * s], fill=(230, 60, 60))
    stamp(d, "PLASTIC?", "STILL HERE")

def v5_end(img, d, lt, dur):
    city(d, lit=1.0, people=1.0)
    stamp(d, "T + 0")

V5 = [(None, v5_vanish), ("Within hours", v5_hours), ("Within days", v5_days), ("After a few", v5_years),
      ("After centuries", v5_centuries), ("But plastic", v5_plastic), ("And it all", v5_end)]

# =====================================================================
# VIDEO 6 — storm vs Sun
# =====================================================================
def island(d, cx, cy, r):
    rnd = random.Random(5); pts = []
    for i in range(24):
        a = i / 24 * 2 * math.pi; rr = r * rnd.uniform(0.8, 1.05)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon([(cx + (x - cx) * 1.08, cy + (y - cy) * 1.08) for x, y in pts], fill=(230, 210, 150))
    d.polygon(pts, fill=(70, 170, 80))

def storm(img, cx, cy, r, alpha=0.45):
    ov = Image.new("RGB", (W, H), (120, 40, 200)); m = Image.new("L", (W, H), int(255 * alpha))
    ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=0)
    img.paste(ov, (0, 0), m)
    ImageDraw.Draw(img).ellipse([cx - r, cy - r, cx + r, cy + r], outline=(240, 220, 255), width=6)

def v6_storm(img, d, lt, dur):
    island(d, W / 2, 780, 360)
    storm(img, W / 2 + 40, 760, lerp(560, 300, ease(lt / max(1, dur))))
    text(d, (W / 2, 250), "THE STORM vs THE SUN", 72, (220, 170, 255), stroke=8)

def v6_map(img, d, lt, dur):
    island(d, W / 2, 780, 360)
    storm(img, W / 2 + 40, 760, 300)
    scalebar(d, W / 2 - 360, 330, 720, "A FEW km", WHITE)

def v6_zoom(img, d, lt, dur):
    k = ease(lt / max(0.8, dur * 0.85))
    s = loglerp(720 / 5.0, 760 / 1.39e6, k)  # px per km
    cx, cy = W / 2, 780
    rsun, rearth, risl = 0.695e6 * s, 6371 * s, 2.5 * s
    if rsun > 3:
        if rsun < 3000: sun_disk(img, d, cx + rsun - 0 - rsun, cy, rsun, spot_w=0.0001)
    if rearth > 1.2 and rearth < 3000: sphere(d, cx, cy, rearth, "earth")
    if risl > 1: island(d, cx, cy, risl)
    storm(img, cx, cy, max(risl * 1.6, rsun * 1.02 if k > 0.9 else risl * 1.6), 0.35)
    text(d, (W / 2, 250), "THE SUN: 1,390,000 km", 66, YEL, stroke=8)

def v6_109(img, d, lt, dur):
    cx, cy, R = W / 2, 780, 470
    sun_disk(img, d, cx, cy, R, spot_w=0.0001)
    n = min(109, int(lt / max(0.4, dur * 0.8) * 109) + 1)
    er = R / 109
    for i in range(n):
        sphere(d, cx - R + er + i * 2 * er, cy, max(1.6, er), "earth")
    text(d, (W / 2, 220), "%d EARTHS" % n, 96, YEL, stroke=10)

def v6_bigger(img, d, lt, dur):
    sun_disk(img, d, W / 2, 780, 470, spot_w=0.0001)
    storm(img, W / 2, 780, 485, 0.3)
    k = pop(lt, 0.4)
    text(d, (W / 2, 250), "100,000x BIGGER", int(92 * k), (220, 170, 255), stroke=10)

def v6_hot(img, d, lt, dur):
    sun_disk(img, d, W / 2, 780, 470, spot_w=0.0001)
    glow(img, W / 2, 780, 160 + 20 * math.sin(lt * 5), (255, 255, 230), 0.9)
    text(d, (W / 2, 250), "15,000,000 °C", 96, YEL, stroke=10)
    text(d, (W / 2, 345), "AT THE CORE", 50, WHITE, "ExtraBold", stroke=6)

def v6_who(img, d, lt, dur):
    sun_disk(img, d, W / 2 + 230, 800, 210, spot_w=0.0001)
    island(d, W / 2 - 250, 800, 120); storm(img, W / 2 - 250, 800, 180, 0.4)
    text(d, (W / 2, 800), "VS", 110, WHITE, stroke=10)
    text(d, (W / 2, 250), "WHO WINS?", 100, YEL, stroke=10)
    if lt > 1.2: pill(d, W / 2, 1100, "COMMENT YOUR PICK", 56, fill=CYAN)

V6 = [(None, v6_storm), ("A Fortnite", v6_map), ("The Sun", v6_zoom), ("You could", v6_109), ("The storm would", v6_bigger),
      ("And inside", v6_hot), ("So who", v6_who), ("What if the storm had", v6_storm)]

# =====================================================================
VIDEOS = {"1_mini_moon": lambda w: V1, "2_voyager": V2, "3_apophis": lambda w: V3, "4_sunspot": lambda w: V4,
          "5_humans_vanish": lambda w: V5, "6_fortnite_sun": lambda w: V6}

def render(key, preview_times=None):
    words = json.load(open(f"{HERE}/audio/{key}.words.json"))
    dur_audio = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{HERE}/audio/{key}.wav"]))
    total = dur_audio + 0.4
    scenes = resolve(words, VIDEOS[key](words), total)
    chunks = caption_chunks(words)
    bg = make_bg(hash(key) % 1000)

    def frame(t):
        img = bg.copy(); d = ImageDraw.Draw(img)
        for st, en, fn in scenes:
            if st <= t < en:
                fn(img, d, t - st, en - st); d = ImageDraw.Draw(img)
                # quick flash on cut
                if t - st < 0.06 and st > 0: img = Image.blend(img, Image.new("RGB", (W, H), WHITE), 0.25); d = ImageDraw.Draw(img)
                break
        d.text((W / 2, 1560), "TRUE SCALE", font=F(30, "ExtraBold"), fill=(150, 160, 200), anchor="mm")
        if os.environ.get("NOCAP") != "1": draw_caption(d, words, chunks, t)
        return img

    if preview_times:
        os.makedirs(f"{HERE}/preview", exist_ok=True)
        for t in preview_times: frame(t).save(f"{HERE}/preview/{key}_{t:05.1f}.jpg", quality=80)
        return [(round(s, 2), fn.__name__) for s, e, fn in scenes]
    od = os.environ.get("OUTDIR", f"{HERE}/out"); os.makedirs(od, exist_ok=True)
    out = f"{od}/{key}.mp4"
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-i", f"{HERE}/audio/{key}.wav", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-t", f"{total:.2f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for i in range(int(total * FPS)):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close(); p.wait()
    print("wrote", out, round(total, 1), "s")

if __name__ == "__main__":
    keys = list(VIDEOS) if sys.argv[1] == "all" else [sys.argv[1]]
    if len(sys.argv) > 2 and sys.argv[2] == "preview":
        for k in keys:
            words = json.load(open(f"{HERE}/audio/{k}.words.json")); T = words[-1]["e"]
            print(k, render(k, [round(T * f, 1) for f in (0.03, 0.15, 0.28, 0.4, 0.52, 0.64, 0.76, 0.9)]))
    else:
        for k in keys: render(k)
