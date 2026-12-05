"""Original ground silhouettes (1920 x 320 SVG, ground line at y=300) for the sky-from-the-ground shots."""
import random

def _rects(r, x0, x1, hmin, hmax, wmin, wmax, spire=0.0):
    out, x = [], x0
    while x < x1:
        w = r.randint(wmin, wmax); h = r.randint(hmin, hmax)
        out.append(f'<rect x="{x}" y="{300 - h}" width="{w}" height="{h + 2}"/>')
        if r.random() < spire: out.append(f'<rect x="{x + w // 2 - 2}" y="{300 - h - r.randint(20, 60)}" width="4" height="{h}"/>')
        if r.random() < 0.25: out.append(f'<rect x="{x + 4}" y="{300 - h - 10}" width="{max(6, w - 8)}" height="12"/>')
        x += w + r.randint(0, 4)
    return out

def _hills(r, base, amp, n, x0=0, x1=1920, smooth=True):
    pts = [(x0, 302)]
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; pts.append((x, 300 - base - amp * r.random()))
    pts.append((x1, 302))
    return '<path d="M' + " L".join(f"{x:.0f} {y:.0f}" for x, y in pts) + ' Z"/>'

def _cone(cx, w, h, notch=0):
    return f'<path d="M{cx - w} 302 Q{cx - w * 0.35} {300 - h * 0.7} {cx - 18} {300 - h} L{cx + 18} {300 - h + notch} Q{cx + w * 0.35} {300 - h * 0.7} {cx + w} 302 Z"/>'

def svg(kind):
    r = random.Random(kind); el = []
    if kind == "ny":
        el += _rects(r, 0, 1920, 22, 70, 30, 80, 0.05)
        el += _rects(random.Random("ny2"), 760, 1180, 70, 165, 34, 64, 0.3)
    elif kind == "london":
        el += _rects(r, 0, 1920, 30, 90, 30, 90, 0.04)
        el.append('<path d="M1180 230 Q1180 170 1240 168 Q1300 170 1300 230 Z"/><rect x="1236" y="140" width="8" height="34"/>')
        el += _rects(random.Random("lon2"), 300, 520, 120, 200, 30, 50, 0.2)
    elif kind == "sydney":
        el += _rects(r, 0, 1920, 25, 80, 30, 80, 0.02)
        el += _rects(random.Random("syd2"), 1100, 1500, 90, 210, 32, 60, 0.15)
        el.append('<rect x="1640" y="120" width="10" height="180"/><path d="M1630 130 L1660 130 L1655 112 L1635 112 Z"/>')
    elif kind == "quito":
        el.append(_cone(380, 520, 230, 10)); el.append(_cone(1560, 640, 270, -6)); el.append(_hills(r, 40, 50, 24))
        el += _rects(random.Random("qui2"), 0, 1920, 10, 45, 24, 60, 0.0)
    elif kind == "arctic":
        el.append(_hills(r, 6, 22, 14)); el += [f'<path d="M{x} 300 L{x + 14} 282 L{x + 28} 300 Z"/><rect x="{x + 4}" y="290" width="20" height="12"/>' for x in (420, 1460)]
        el += [f'<path d="M{x} 302 L{x + 8} {300 - h} L{x + 16} 302 Z"/>' for x, h in ((300, 40), (316, 30), (1590, 46), (1606, 34), (1622, 28))]
    elif kind == "cairo":
        el += _rects(r, 0, 1920, 15, 60, 30, 90, 0.0)
        el += [f'<path d="M{cx - w} 302 L{cx} {300 - h} L{cx + w} 302 Z"/>' for cx, w, h in ((1240, 210, 190), (1560, 170, 150), (1760, 90, 80))]
        el += [f'<rect x="{x}" y="{300 - h}" width="9" height="{h}"/><path d="M{x - 3} {300 - h} L{x + 4.5} {300 - h - 18} L{x + 12} {300 - h} Z"/>' for x, h in ((260, 140), (620, 120), (760, 150))]
    elif kind == "obs":
        el.append(_hills(r, 60, 40, 10))
        for cx, rr in ((760, 56), (1010, 74)):
            el.append(f'<rect x="{cx - rr}" y="{240 - 70}" width="{rr * 2}" height="80"/><path d="M{cx - rr} {172} A{rr} {rr} 0 0 1 {cx + rr} 172 Z"/>')
    elif kind == "sea":
        el.append('<rect x="0" y="298" width="1920" height="4"/>')
        el.append('<path d="M1300 300 L1420 300 L1440 286 L1280 286 Z"/><rect x="1352" y="196" width="4" height="92"/>'
                  '<path d="M1358 200 L1358 276 L1420 276 Z"/><path d="M1350 206 L1350 278 L1296 278 Z"/>')
    return f'<svg id="sk-{kind}" class="sk" viewBox="0 0 1920 320" width="1920" height="320" style="opacity:0">{"".join(el)}</svg>'

def all_svgs():
    return "".join(svg(k) for k in ("ny", "quito", "london", "sydney", "arctic", "cairo", "obs", "sea"))
