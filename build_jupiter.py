"""Build hf3_7_earth_rings (3D HyperFrames project): Three.js scene + titles + voice + kinetic captions + SFX."""
import os, json, shutil, subprocess, random
import build_hf as B, build3d as T3, fx_upgrade as FX

HERE = os.path.dirname(os.path.abspath(__file__)); KEY = "9_fall_into_jupiter"; PROJ = f"{HERE}/hf3_{KEY}"; SRC1 = f"{HERE}/hf3_1_mini_moon"
CUTS = [0, 1.75, 5.45, 9.6, 12.55, 15.85, 18.05, 21.15, 25.7, 29.65, 31.15, 34.55, 39.2]
PAY = 29.65
HIT = 2.19
Y = T3.Y
TITLES = [
    ("t1", 0.12, 1.7, "ttl", "WHAT IF YOU FELL", "top:250px"),
    ("t1b", 0.25, 1.7, "ttl big", Y("INTO JUPITER?"), "top:330px;font-size:104px"),
    ("t2", 1.85, 5.4, "ttl", Y("~60 km/s"), "top:260px;font-size:96px"),
    ("t2b", 2.2, 5.4, "sub", "ENTRY SPEED · NO BRAKES", "top:385px"),
    ("t3", 5.55, 9.55, "ttl", f'LA → NY IN {Y('<span id="clk">0 s</span>')}', ""),
    ("t3b", 5.9, 9.55, "sub", "3,940 km AT 60 km/s", "top:372px"),
    ("t4", 9.7, 12.5, "ttl", f"{Y('AMMONIA')} ICE CLOUDS", ""),
    ("t5", 12.6, 15.8, "ttl", f"GRAVITY {Y('×2.5')}", ""),
    ("t5b", 12.9, 15.8, "sub", "COMPARED TO EARTH", "top:372px"),
    ("t6", 15.95, 18.0, "ttl", f"{Y('< 1,000 km')} DOWN", ""),
    ("t6b", 18.1, 21.1, "ttl", f"WORSE THAN OUR {Y('DEEPEST OCEAN')}", "font-size:56px"),
    ("t7", 21.25, 25.65, "ttl", f"A HOT {Y('LIQUID')} SEA", ""),
    ("t7b", 21.6, 25.65, "sub", "OF HYDROGEN · NO CLEAR BOUNDARY", "top:372px"),
    ("t8", 25.8, 29.6, "ttl", f"{Y('METALLIC')} HYDROGEN", ""),
    ("t9", 29.75, 31.1, "ttl", '<span class="pill orange">THE CRAZY PART</span>', ""),
    ("t10", 31.25, 34.5, "ttl", f"{Y('NO')} GROUND", ""),
    ("t10b", 31.6, 34.5, "sub", "NO SURFACE TO LAND ON · ANYWHERE", "top:372px"),
    ("t11", 34.65, 39.15, "ttl", f"NASA {Y('DID THIS')}", ""),
    ("t11b", 35.0, 36.85, "sub", "GALILEO PROBE · DEC 7, 1995", "top:372px"),
    ("t11c", 36.9, 39.15, "sub", 'DATA SENT FOR <span id="clk2" style="color:#ffd60a">0 min</span>', "top:372px;color:#fff"),
    ("t12", 39.3, None, "ttl", "WHAT IF YOU FELL", "top:250px"),
    ("t12b", 39.45, None, "ttl big", Y("INTO JUPITER?"), "top:330px;font-size:104px"),
    ("n1", 15.95, 25.65, "note", "depth · pressure · temperature: standard Jupiter atmosphere model", ""),
    ("n2", 25.8, 34.5, "note", "interior layers approximate (NASA Juno) · cutaway illustration", ""),
    ("n3", 34.65, 39.15, "note", "Galileo probe entered at 47.6 km/s · real NASA mission", ""),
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
      <svg id="path" data-layout-ignore width="1080" height="1920" viewBox="0 0 1080 1920" style="position:absolute;left:0;top:0;opacity:0">
        <line id="pl" x1="0" y1="0" x2="0" y2="0" stroke="#ffd60a" stroke-width="5" stroke-dasharray="14 10"/></svg>
      <div id="lab1" class="lab3d y" data-layout-ignore>YOU</div>
      <div id="lab2" class="lab3d" data-layout-ignore></div>
      <div id="lab3" class="lab3d" data-layout-ignore></div>
      <div id="lab4" class="lab3d" data-layout-ignore></div>
      <div id="trench" data-layout-ignore>MARIANA TRENCH ≈ 1,086 bar</div>
      <div id="hud" data-layout-ignore>DEPTH <b id="hz">0</b> km · <b id="hp">1</b> bar · <b id="ht">−108</b> °C</div>"""


CSS = T3.CSS + """
      .ttl.big { line-height: 1; }
      .note { top: 1400px; font: 600 28px "Inter", sans-serif; color: rgba(255,255,255,.55); text-shadow: 0 2px 8px #000; }
      #ground { position: absolute; left: 0; top: 0; width: 1080px; opacity: 0; }
      #hud, #trench { background: rgba(0,0,0,.5); border-radius: 14px; padding: 6px 18px; left: 50% !important; width: auto !important; transform: translateX(-50%); white-space: nowrap; }
      #trench { position: absolute; top: 1236px; text-align: center; font: 800 32px "Inter", sans-serif; color: #9fd8ff; opacity: 0; text-shadow: 0 2px 10px #000; }
      #trench.hit { color: #ff5d5d; }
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
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "sparkle.mp3", "impact-bass-2.mp3", "whoosh-short.mp3"): shutil.copy(f"{B.SFX}/{f}", f"{PROJ}/assets/sfx/{f}")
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
    audio.append(f'<audio id="sfx-hit" class="clip" src="assets/sfx/impact-bass-2.mp3" data-start="{HIT - 0.04:.3f}" data-duration="2.5" data-track-index="{z + 2}" data-volume="0.3"></audio>')
    audio.append(f'<audio id="sfx-spark" class="clip" src="assets/sfx/sparkle.mp3" data-start="36.9" data-duration="1.2" data-track-index="{z + 3}" data-volume="0.16"></audio>')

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
      tl.fromTo("#flash", {{ opacity: 0.45 }}, {{ opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }}, {HIT});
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
