"""Build hf3_7_earth_rings (3D HyperFrames project): Three.js scene + titles + voice + kinetic captions + SFX."""
import os, json, shutil, subprocess, random
import build_hf as B, build3d as T3, fx_upgrade as FX

HERE = os.path.dirname(os.path.abspath(__file__)); KEY = "8_moon_hits_earth"; PROJ = f"{HERE}/hf3_{KEY}"; SRC1 = f"{HERE}/hf3_1_mini_moon"
CUTS = [0, 1.62, 5.8, 7.95, 10.55, 13.5, 15.98, 19.03, 21.6, 24.45, 28.5, 29.95, 33.8]
PAY = 28.5
HIT = 16.54
Y = T3.Y
TITLES = [
    ("t1", 0.12, 1.55, "ttl", "WHAT IF THE MOON", "top:250px"),
    ("t1b", 0.25, 1.55, "ttl big", Y("HIT EARTH?"), "top:330px;font-size:112px"),
    ("t2", 1.75, 5.75, "ttl", f"THE MOON {Y('STOPS')}", ""),
    ("t2b", 2.3, 5.75, "sub", "TRUE SCALE · NO ORBIT = FREE FALL", "top:372px"),
    ("t3", 5.9, 7.9, "ttl", f"{Y('4.8 DAYS')} TO FALL", ""),
    ("t4", 8.05, 10.5, "ttl", f"BIGGER {Y('EVERY HOUR')}", ""),
    ("t5", 10.62, 13.45, "ttl", f"{Y('10×')} WIDER", ""),
    ("t5b", 11.0, 13.45, "sub", "AT 1/10 THE DISTANCE", "top:372px"),
    ("t6", 13.55, 15.92, "ttl", f"TIDES {Y('×1,000')}", ""),
    ("t6b", 13.9, 15.92, "sub", "TIDAL FORCE ∝ 1 / DISTANCE³", "top:372px"),
    ("t7", 16.5, 18.98, "ttl", Y("9.9 km/s"), "top:260px;font-size:96px"),
    ("t7b", 16.8, 18.98, "sub", "≈ 35,600 km/h", "top:385px"),
    ("t8", 19.08, 24.4, "ttl", Y("~10,000,000×"), "top:260px;font-size:92px"),
    ("t8b", 19.5, 24.4, "sub", "THE DINOSAUR ASTEROID'S ENERGY", "top:380px"),
    ("t9", 24.55, 26.1, "ttl", f"OCEANS {Y('BOIL')}", ""),
    ("t9b", 26.2, 28.45, "ttl", f"SURFACE {Y('MELTS')}", ""),
    ("t10", 28.58, 29.9, "ttl", '<span class="pill orange">THE CRAZY PART</span>', ""),
    ("t11", 30.05, 33.75, "ttl", f"THE {Y('GIANT IMPACT')}", ""),
    ("t11b", 30.4, 33.75, "sub", "4.5 BILLION YEARS AGO", "top:372px"),
    ("t12", 33.9, None, "ttl", "WHAT IF THE MOON", "top:250px"),
    ("t12b", 34.05, None, "ttl big", Y("HIT EARTH?"), "top:330px;font-size:112px"),
    ("n1", 13.55, 15.92, "note", "bulge exaggerated so you can see it", ""),
    ("n2", 16.5, 28.45, "note", "real impact speed · time-lapse after contact", ""),
    ("n3", 30.05, 33.75, "note", "leading theory of the Moon's origin · artist's impression", ""),
]

def skyline(seed=4):
    r = random.Random(seed); x = 0; out = []; win = []
    while x < 1080:
        bw = r.randint(34, 90); bh = r.randint(60, 200) if r.random() > 0.15 else r.randint(200, 235)
        out.append(f'<rect x="{x}" y="{260 - bh}" width="{bw + 1}" height="{bh}"/>')
        if bh > 200: out.append(f'<rect x="{x + bw // 2 - 2}" y="{260 - bh - 28}" width="4" height="30"/>')
        for wy in range(260 - bh + 12, 252, 16):
            for wx in range(x + 6, x + bw - 6, 12):
                if r.random() < 0.22: win.append(f'<rect x="{wx}" y="{wy}" width="5" height="7"/>')
        x += bw + r.randint(0, 6)
    return (f'<svg id="sk-ny" class="sk" viewBox="0 0 1080 260" width="1080" height="260"><g fill="#020308">{"".join(out)}</g>'
            f'<g fill="#ffcf7a" opacity="0.55">{"".join(win)}</g></svg>')

def palms():
    p = ['<path d="M0 260 L0 214 Q140 190 290 206 Q420 182 560 210 Q700 196 820 208 Q960 186 1080 204 L1080 260 Z"/>']
    for x, h, lean in [(120, 150, 18), (210, 110, -14), (880, 170, -20), (965, 120, 12)]:
        tx, ty = x + lean, 212 - h
        p.append(f'<path d="M{x - 5} 214 Q{x + lean * 0.4} {212 - h / 2} {tx - 2} {ty} L{tx + 3} {ty} Q{x + lean * 0.4 + 6} {212 - h / 2} {x + 5} 214 Z"/>')
        for a in (-150, -120, -60, -30, -95, 200, 160):
            import math
            ex, ey = tx + 62 * math.cos(math.radians(a)), ty - 62 * math.sin(math.radians(a)) + 26
            mx, my = tx + 34 * math.cos(math.radians(a)), ty - 34 * math.sin(math.radians(a)) - 8
            p.append(f'<path d="M{tx} {ty} Q{mx:.0f} {my - 6:.0f} {ex:.0f} {ey:.0f} Q{mx:.0f} {my + 6:.0f} {tx} {ty + 3} Z"/>')
    return f'<svg id="sk-eq" class="sk" viewBox="0 0 1080 260" width="1080" height="260"><g fill="#020308">{"".join(p)}</g></svg>'

EXTRA = """
      <div id="ground" data-layout-ignore><svg viewBox="0 0 1080 120" width="1080" height="120"><path fill="#03050b" d="M0 120 L0 92 Q90 70 180 84 Q260 60 360 80 Q420 74 470 112 L1080 112 L1080 120 Z"/></svg><div class="gfill"></div></div>
      <div id="glint" data-layout-ignore></div>
      <div id="ghost" data-layout-ignore><svg width="200" height="120" viewBox="-100 -60 200 120" style="position:absolute;left:-100px;top:-60px;overflow:visible">
        <circle id="ghostc" cx="0" cy="0" r="6" fill="none" stroke="#ffd60a" stroke-width="3" stroke-dasharray="4 3"/></svg>
        <div class="glab">TODAY'S MOON</div></div>
      <svg id="arrow" data-layout-ignore width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;left:0;top:0;opacity:0">
        <defs><marker id="ah" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#ffd60a"/></marker></defs>
        <circle id="orbit" cx="540" cy="960" r="500" fill="none" stroke="rgba(159,216,255,.55)" stroke-width="3" stroke-dasharray="10 10"/>
        <line id="arrowline" x1="540" y1="300" x2="540" y2="1500" stroke="#ffd60a" stroke-width="6" stroke-dasharray="18 12" marker-end="url(#ah)"/></svg>
      <div id="lab1" class="lab3d" data-layout-ignore>EARTH</div>
      <div id="lab2" class="lab3d y" data-layout-ignore>MOON</div>
      <div id="hud" data-layout-ignore>DAY <b id="hd">0.00</b> · <b id="hr">384,400</b> km · <b id="hv">0.00</b> km/s</div>"""

CSS = T3.CSS + """
      .ttl.big { line-height: 1; }
      .note { top: 1400px; font: 600 28px "Inter", sans-serif; color: rgba(255,255,255,.55); text-shadow: 0 2px 8px #000; }
      #ground { position: absolute; left: 0; top: 0; width: 1080px; opacity: 0; }
      #ground svg { position: absolute; left: 0; top: 0; }
      #ground .gfill { position: absolute; left: 0; top: 111px; width: 1080px; height: 1800px; background: linear-gradient(#060a16, #020308 40%); }
      #glint { position: absolute; left: 0; top: 0; width: 120px; height: 520px; opacity: 0;
               background: radial-gradient(ellipse 50% 100% at 50% 0%, rgba(220,230,255,.55), rgba(220,230,255,0) 70%); }
      #ghost { position: absolute; left: 0; top: 0; opacity: 0; }
      #ghost .glab { position: absolute; left: 0; top: 40px; transform: translateX(-50%); white-space: nowrap; font: 800 30px "Inter", sans-serif; color: #ffd60a; text-shadow: 0 2px 8px #000; }
      #hud { position: absolute; left: 0; top: 1300px; width: 100%; text-align: center; font: 700 34px "Inter", sans-serif; color: rgba(255,255,255,.85);
             text-shadow: 0 2px 10px #000; font-variant-numeric: tabular-nums; opacity: 0; }
      #hud b { color: #9fd8ff; font-weight: 900; }
"""

def build():
    words = json.load(open(f"{HERE}/audio/{KEY}.words.json"))
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{HERE}/audio/{KEY}.wav"]))
    total = round(dur + 0.4, 2)
    for d in ("assets/lib", "assets/sfx", "compositions"): os.makedirs(f"{PROJ}/{d}", exist_ok=True)
    for f in ("hyperframes.json", "package.json", "meta.json"): shutil.copy(f"{SRC1}/{f}", f"{PROJ}/{f}")
    m = json.load(open(f"{PROJ}/meta.json")); m["name"] = m["id"] = f"hf3_{KEY}"; json.dump(m, open(f"{PROJ}/meta.json", "w"))
    shutil.copytree(f"{SRC1}/assets/tex", f"{PROJ}/assets/tex", dirs_exist_ok=True)
    shutil.copy(f"{SRC1}/assets/lib/three.module.min.js", f"{PROJ}/assets/lib/")
    shutil.copy(f"{HERE}/lib3d/space.js", f"{PROJ}/assets/lib/space.js")
    shutil.copy(f"{HERE}/scenes3d/{KEY}.js", f"{PROJ}/assets/scene.js")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{HERE}/audio/{KEY}.wav", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000",
                    f"{PROJ}/assets/voice.wav"], check=True)
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "sparkle.mp3", "impact-bass-2.mp3"): shutil.copy(f"{B.SFX}/{f}", f"{PROJ}/assets/sfx/{f}")
    open(f"{PROJ}/compositions/captions.html", "w").write(B.captions_html(words, total))

    audio = [f'<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="{dur:.2f}" data-track-index="3" data-volume="1"></audio>']
    z = 10
    for i, c in enumerate(CUTS[1:], 1):
        if abs(c - PAY) < 0.05: continue
        if i % 2: audio.append(f'<audio id="sfx-wh{i}" class="clip" src="assets/sfx/whoosh.mp3" data-start="{max(0, c - 0.065 + B.FRAME):.3f}" data-duration="0.57" data-track-index="{z}" data-volume="0.33"></audio>')
        else: audio.append(f'<audio id="sfx-wh{i}" class="clip" src="assets/sfx/whoosh-cinematic.mp3" data-media-start="0.2" data-start="{max(0, c - 0.28 + B.FRAME):.3f}" data-duration="0.7" data-fade-out="0.2" data-track-index="{z}" data-volume="0.28"></audio>')
        z += 1
    rs = PAY - 2.6
    audio.append(f'<audio id="sfx-riser" class="clip" src="assets/sfx/riser.mp3" data-media-start="1.05" data-start="{rs:.3f}" data-duration="2.6" data-fade-in="0.8" data-track-index="{z}" data-volume="0.08"></audio>')
    audio.append(f'<audio id="sfx-impact" class="clip" src="assets/sfx/impact-bass-1.mp3" data-start="{PAY - 0.045 + B.FRAME:.3f}" data-duration="2.1" data-track-index="{z + 1}" data-volume="0.22"></audio>')
    audio.append(f'<audio id="sfx-hit" class="clip" src="assets/sfx/impact-bass-2.mp3" data-start="{HIT - 0.04:.3f}" data-duration="2.5" data-track-index="{z + 2}" data-volume="0.4"></audio>')
    audio.append(f'<audio id="sfx-spark" class="clip" src="assets/sfx/sparkle.mp3" data-start="19.1" data-duration="1.2" data-track-index="{z + 3}" data-volume="0.16"></audio>')

    FX.music(f"{PROJ}/assets/music.wav", f"{PROJ}/assets/voice.wav", total, CUTS + [total], PAY, globals().get("HIT"))
    audio.append(FX.audio_tag(total))
    titles = []
    for tid, s, e, cls, inner, style in TITLES:
        s = 0 if s < 0.3 else s
        e = total if e is None else e
        titles.append(f'      <div id="{tid}" class="ov {cls} clip" data-start="{s}" data-duration="{e - s:.2f}" style="{style}"><div id="{tid}i">{inner}</div></div>')
    tl = [[f"#{t[0]}i", t[1], total if t[2] is None else t[2]] for t in TITLES]
    html = f"""<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script>
      window.__hf = window.__hf || {{}};
      window.__hf.buildReady = window.__hf.buildReady || {{}};
      window.__hf.buildReady["three"] = new Promise((r) => (window.__threeReady = r));
      window.__CUTS = {json.dumps(CUTS + [total])};
    </script>
    <style>{CSS}{FX.CSS}    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1080" data-height="1920">
      <div id="stage">
      <canvas id="gl" width="1080" height="1920"></canvas>{EXTRA}
      <div id="marker" data-layout-ignore></div>
      <div id="marker-label" data-layout-ignore></div>
      </div>
      <div id="vig" data-layout-ignore></div>

{chr(10).join(titles)}

      <div id="wm" data-layout-ignore><span class="wm-dot"></span>@TrueScale-HQ</div>
      <div id="flash" data-layout-ignore></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{total}"
           data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index: 5"></div>

      {(chr(10) + '      ').join(audio)}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      const T = {json.dumps(tl)};
      T.forEach(([sel, s, e], i) => {{
        if (s < 0.3) tl.fromTo(sel, {{ scale: 1.08 }}, {{ scale: 1, duration: 0.7, ease: "power2.out" }}, 0); else
        tl.fromTo(sel, {{ opacity: 0, filter: "blur(10px)", scale: i % 2 ? 1.12 : 0.9 }},
                       {{ opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.32, ease: "expo.out" }}, s);
        if (e < {total - 0.05}) tl.to(sel, {{ opacity: 0, filter: "blur(8px)", duration: 0.16, ease: "power3.in" }}, e - 0.18);
      }});
      tl.fromTo("#flash", {{ opacity: 0.6 }}, {{ opacity: 0, duration: 0.4, ease: "power2.out", immediateRender: false }}, {PAY});
      tl.fromTo("#flash", {{ opacity: 0.85 }}, {{ opacity: 0, duration: 0.7, ease: "power2.out", immediateRender: false }}, {HIT});
{FX.gsap(CUTS + [total], total, PAY, globals().get("HIT"))}
      window.__timelines["main"] = tl;
    </script>
    <script type="module" src="assets/scene.js"></script>
  </body>
</html>
"""
    open(f"{PROJ}/index.html", "w").write(html)
    print("built", PROJ, "total", total)

if __name__ == "__main__": build()
