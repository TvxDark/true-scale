"""Build hf3_10_dart_crater (1080x1920 HyperFrames Short): Three.js scene + titles + voice + captions + music + SFX.
    python3 short10/tts.py <kokoro_dir>   # voice.wav, words.json, segs.json
    python3 short10/build.py
"""
import os, sys, json, shutil, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT)
import build_hf as B, build3d as T3, fx_upgrade as FX

KEY = "10_dart_crater"; PROJ = f"{ROOT}/hf3_{KEY}"; SRC1 = f"{ROOT}/hf3_1_mini_moon"; Y = T3.Y
segs = json.load(open(f"{HERE}/segs.json")); words = json.load(open(f"{HERE}/words.json"))
S = {s["id"]: s["s"] for s in segs}

def word(tok, after=0.0):
    for x in words:
        if x["s"] >= after and x["w"].strip(".,?!").lower() == tok: return x["s"]
    raise KeyError(tok)

HIT = word("purpose")                     # DART hits in the hook
SLAM = word("slammed")
CUTS = [0, S["back"], S["dimo"], S["didy"], S["dart"], SLAM, S["goal"], S["orbit"], S["hera"], S["mess"], S["crater"], S["tumble"], S["boulder"], S["three"], S["earth"], S["end"]]
CUTS = [round(c, 3) for c in CUTS]
PAY = CUTS[9]                             # crater reveal
HIT2 = round(CUTS[6] - 0.16, 3)           # DART's camera whites out
WORKED = word("worked"); C3 = word("crater", S["three"]); SHAPE = word("change", S["three"]); SAME = word("stay", S["three"]); ALL = word("did", S["three"])
c = CUTS
TITLES = [
    ("t1", 0.0, c[1] - 0.1, "ttl", "NASA HIT AN ASTEROID", "top:250px"),
    ("t1b", HIT, c[1] - 0.1, "ttl big", Y("ON PURPOSE."), "top:335px;font-size:104px"),
    ("t2", c[1] + 0.1, c[2] - 0.1, "ttl", f"{Y('4 YEARS')} LATER…", ""),
    ("t3", c[2] + 0.1, c[3] - 0.1, "ttl", "DIMORPHOS", ""),
    ("t4", c[3] + 0.1, c[4] - 0.1, "ttl", f"PARENT ASTEROID {Y('5×')} BIGGER", "font-size:60px"),
    ("t5", c[4] + 0.1, c[5] - 0.1, "ttl", f"NASA'S {Y('DART')}", ""),
    ("t5b", c[4] + 0.35, c[5] - 0.1, "sub", "SEPT 26, 2022 · 11 MILLION km AWAY", ""),
    ("t6", c[5] + 0.1, c[6] - 0.25, "ttl num", f'{Y("<span id=spd>0</span>")} km/h', ""),
    ("t6b", c[5] + 0.35, c[6] - 0.25, "sub", "IMPACT SPEED · NO BRAKES", ""),
    ("t7", c[6] + 0.1, WORKED - 0.1, "ttl", f"GOAL: {Y('PUSH IT')}", ""),
    ("t7b", WORKED, c[7] - 0.1, "ttl", '<span class="pill green">IT WORKED ✓</span>', ""),
    ("t8", c[7] + 0.1, c[8] - 0.1, "ttl num", f'ORBIT {Y("<span id=mins>−0 MIN</span>")}', ""),
    ("t8b", c[7] + 0.35, c[8] - 0.1, "sub", "11 h 55 m → 11 h 22 m", ""),
    ("t9", c[8] + 0.1, c[9] - 0.1, "ttl", f"ESA'S {Y('HERA')}", ""),
    ("t9b", c[8] + 0.35, c[9] - 0.1, "sub", "FIRST CLOSE-UP · NOV 2026", ""),
    ("t10", c[9] + 0.04, c[10] - 0.1, "ttl", '<span class="pill orange">IT\'S A MESS</span>', ""),
    ("t11", c[10] + 0.1, c[11] - 0.1, "ttl", f"{Y('STADIUM-SIZE')} CRATER", ""),
    ("t11b", c[10] + 0.35, c[11] - 0.1, "sub", "ACROSS THE WHOLE FACE", ""),
    ("t12", c[11] + 0.1, c[12] - 0.1, "ttl big", Y("TUMBLING"), ""),
    ("t13", c[12] + 0.1, c[13] - 0.1, "ttl", f"{Y('HUNDREDS')} OF BOULDERS", ""),
    ("t13b", c[12] + 0.35, c[13] - 0.1, "sub", "NOW ORBITING THE PAIR", ""),
    ("t14a", C3, c[14] - 0.1, "ttl chip", "✓ CRATER", "top:240px"),
    ("t14b", SHAPE, c[14] - 0.1, "ttl chip", "✓ NEW SHAPE", "top:330px"),
    ("t14c", SAME, c[14] - 0.1, "ttl chip", "✓ REST UNCHANGED", "top:420px"),
    ("t14d", ALL, c[14] - 0.1, "ttl", '<span class="pill">ALL THREE</span>', "top:530px"),
    ("t15", c[14] + 0.1, c[15] - 0.1, "ttl", f"{Y('PLANETARY')} DEFENSE", ""),
    ("t15b", c[14] + 0.35, c[15] - 0.1, "sub", "HUMANITY'S FIRST REAL TEST", ""),
    ("t16", c[15] + 0.1, None, "ttl", "WOULD IT", "top:250px"),
    ("t16b", c[15] + 0.2, None, "ttl big", Y("SAVE US?"), "top:335px;font-size:104px"),
    ("n1", c[7], c[8], "note", "orbit change exaggerated to be visible", ""),
    ("n2", c[9], c[13], "note", "illustration based on ESA Hera images (Nov 2026)", ""),
    ("n3", c[12], c[13], "note", "boulders enlarged to be visible", "top:1440px"),
]

EXTRA = """
      <div id="lab1" class="lab3d" data-layout-ignore></div>
      <div id="lab2" class="lab3d" data-layout-ignore></div>
      <div id="lab3" class="lab3d" data-layout-ignore></div>
      <div id="lab4" class="lab3d" data-layout-ignore></div>
      <div id="brk" data-layout-ignore><span id="brkT"></span></div>"""

CSS = T3.CSS + """
      .ttl.big { line-height: 1; }
      .ttl.chip { font-size: 60px; }
      .note { top: 1400px; font: 600 28px "Inter", sans-serif; color: rgba(255,255,255,.55); text-shadow: 0 2px 8px #000; }
      .lab3d { font-size: 36px; background: rgba(0,0,0,.45); padding: 4px 14px; border-radius: 10px; }
      #brk { position: absolute; left: 0; top: 0; height: 22px; border: 4px solid #ffd60a; border-bottom: none; opacity: 0; }
      #brkT { position: absolute; left: 50%; top: -58px; transform: translateX(-50%); font: 900 40px "Inter", sans-serif; color: #ffd60a; text-shadow: 0 2px 10px #000; white-space: nowrap; }
"""

def build():
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{HERE}/voice.wav"]))
    total = round(dur + 0.3, 2)
    for d in ("assets/lib", "assets/sfx", "compositions"): os.makedirs(f"{PROJ}/{d}", exist_ok=True)
    for f in ("hyperframes.json", "package.json", "meta.json"): shutil.copy(f"{SRC1}/{f}", f"{PROJ}/{f}")
    m = json.load(open(f"{PROJ}/meta.json")); m["name"] = m["id"] = f"hf3_{KEY}"; json.dump(m, open(f"{PROJ}/meta.json", "w"))
    shutil.copytree(f"{SRC1}/assets/tex", f"{PROJ}/assets/tex", dirs_exist_ok=True)
    shutil.copy(f"{SRC1}/assets/lib/three.module.min.js", f"{PROJ}/assets/lib/")
    shutil.copy(f"{ROOT}/lib3d/space.js", f"{PROJ}/assets/lib/space.js")
    shutil.copy(f"{ROOT}/scenes3d/{KEY}.js", f"{PROJ}/assets/scene.js")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{HERE}/voice.wav", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000",
                    f"{PROJ}/assets/voice.wav"], check=True)
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "sparkle.mp3", "impact-bass-2.mp3", "whoosh-short.mp3"):
        shutil.copy(f"{B.SFX}/{f}", f"{PROJ}/assets/sfx/{f}")
    open(f"{PROJ}/compositions/captions.html", "w").write(B.captions_html(words, total))

    audio = [f'<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="{dur:.2f}" data-track-index="3" data-volume="1"></audio>']
    z = 10
    for i, cc in enumerate(CUTS[1:], 1):
        if abs(cc - PAY) < 0.05: continue
        if i % 2: audio.append(f'<audio id="sfx-wh{i}" class="clip" src="assets/sfx/whoosh.mp3" data-start="{max(0, cc - 0.065 + B.FRAME):.3f}" data-duration="0.57" data-track-index="{z}" data-volume="0.3"></audio>')
        else: audio.append(f'<audio id="sfx-wh{i}" class="clip" src="assets/sfx/whoosh-cinematic.mp3" data-media-start="0.2" data-start="{max(0, cc - 0.28 + B.FRAME):.3f}" data-duration="0.7" data-fade-out="0.2" data-track-index="{z}" data-volume="0.26"></audio>')
        z += 1
    audio.append(f'<audio id="sfx-riser" class="clip" src="assets/sfx/riser.mp3" data-media-start="0.4" data-start="{PAY - 2.6:.3f}" data-duration="2.6" data-fade-in="0.8" data-track-index="{z}" data-volume="0.1"></audio>')
    audio.append(f'<audio id="sfx-impact" class="clip" src="assets/sfx/impact-bass-1.mp3" data-start="{PAY - 0.045 + B.FRAME:.3f}" data-duration="2.1" data-track-index="{z + 1}" data-volume="0.26"></audio>')
    audio.append(f'<audio id="sfx-hit" class="clip" src="assets/sfx/impact-bass-2.mp3" data-start="{HIT - 0.04:.3f}" data-duration="2.5" data-track-index="{z + 2}" data-volume="0.34"></audio>')
    audio.append(f'<audio id="sfx-hit2" class="clip" src="assets/sfx/impact-bass-1.mp3" data-start="{HIT2 - 0.03:.3f}" data-duration="1.6" data-track-index="{z + 3}" data-volume="0.2"></audio>')
    audio.append(f'<audio id="sfx-spark" class="clip" src="assets/sfx/sparkle.mp3" data-start="{WORKED:.3f}" data-duration="1.2" data-track-index="{z + 4}" data-volume="0.14"></audio>')
    audio.append(f'<audio id="sfx-spark2" class="clip" src="assets/sfx/sparkle.mp3" data-start="{ALL:.3f}" data-duration="1.2" data-track-index="{z + 5}" data-volume="0.14"></audio>')

    FX.music(f"{PROJ}/assets/music.wav", f"{PROJ}/assets/voice.wav", total, CUTS + [total], PAY, HIT)
    audio.append(FX.audio_tag(total))
    titles = []
    for tid, s, e, cls, inner, style in TITLES:
        s = 0 if s < 0.3 else s; e = total if e is None else e
        titles.append(f'      <div id="{tid}" class="ov {cls} clip" data-start="{s:.3f}" data-duration="{e - s:.2f}" style="{style}"><div id="{tid}i">{inner}</div></div>')
    tl = [[f"#{t[0]}i", 0 if t[1] < 0.3 else t[1], total if t[2] is None else t[2]] for t in TITLES]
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
      window.__CUTS = {json.dumps(CUTS + [total])}; window.__HIT = {HIT}; window.__HIT2 = {HIT2};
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
      tl.fromTo("#flash", {{ opacity: 0.7 }}, {{ opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }}, {PAY});
      tl.fromTo("#flash", {{ opacity: 0.85 }}, {{ opacity: 0, duration: 0.55, ease: "power2.out", immediateRender: false }}, {HIT});
      tl.fromTo("#flash", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.14, ease: "power2.in", immediateRender: false }}, {HIT2});
      tl.to("#flash", {{ opacity: 0, duration: 0.3, ease: "power2.out" }}, {CUTS[6]});
{FX.gsap(CUTS + [total], total, PAY, HIT)}
      window.__timelines["main"] = tl;
    </script>
    <script type="module" src="assets/scene.js"></script>
  </body>
</html>
"""
    open(f"{PROJ}/index.html", "w").write(html)
    print("built", PROJ, "total", total, "cuts", CUTS)

if __name__ == "__main__": build()
