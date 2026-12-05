"""Assemble a realistic-3D HyperFrames project per Short: hf3_<key>/
   Three.js scene (scenes3d/<key>.js + lib3d/space.js) + titles + the voice/captions/sfx from hf_<key>/.

    python3 build3d.py 2_voyager      # or: all
"""
import os, re, shutil, sys, json
import build_hf as B

HERE = os.path.dirname(os.path.abspath(__file__))
SRC1 = f"{HERE}/hf3_1_mini_moon"

Y = lambda s: f'<span class="y">{s}</span>'
G = lambda s: f'<span class="g">{s}</span>'
C_ = lambda s: f'<span class="c">{s}</span>'

# (id, start, end, class, inner html, extra style)
TITLES = {
"2_voyager": [
    ("t1", 0.15, 3.88, "ttl big", f"VOYAGER {Y('1')}", ""),
    ("t1b", 1.95, 3.88, "sub", "IT'LL HEAR YOU… TOMORROW", "top:395px"),
    ("t2", 4.0, 6.08, "ttl", '<span class="pill">LAUNCHED 1977</span>', ""),
    ("t3", 6.12, 8.22, "ttl", f"{Y('1 LIGHT-DAY')} FROM EARTH", ""),
    ("t4", 8.3, 10.7, "ttl num", '<span id="cnt">0</span> km', ""),
    ("t4b", 8.6, 10.7, "sub", "≈ 26 BILLION KILOMETRES", "top:400px"),
    ("t5", 10.8, 19.74, "sub", "HOW LONG LIGHT TAKES FROM EARTH", "top:236px;color:#9fd8ff"),
    ("t6", 19.84, 22.95, "ttl", f"LIGHT CIRCLES EARTH {Y('<span id=cnt2>×0</span>')}", ""),
    ("t6b", 20.3, 22.95, "sub", "…IN ONE SECOND", "top:372px"),
    ("t7", 23.03, 25.58, "ttl", f"STILL A {Y('WHOLE DAY')}", ""),
    ("t8", 25.68, 28.08, "ttl", "FARTHEST HUMAN-MADE", ""),
    ("t8b", 25.9, 28.08, "ttl", Y("OBJECT EVER"), "top:360px"),
    ("t9", 28.2, 29.88, "ttl", "AND YOUR MESSAGE?", ""),
    ("t10", 29.94, 32.93, "ttl", '<span class="pill green">MESSAGE RECEIVED ✓</span>', ""),
],
"3_apophis": [
    ("t1", 0.15, 1.92, "ttl", '<span class="pill">APRIL 13, 2029</span>', ""),
    ("t2", 2.0, 5.9, "ttl", f"BELOW OUR {Y('SATELLITES')}", ""),
    ("t3", 6.0, 12.02, "ttl", '<span class="pill orange">APOPHIS</span>', ""),
    ("t3b", 7.6, 12.02, "sub", "~340 METRES WIDE", "top:395px"),
    ("t4", 12.1, 19.17, "ttl", "CLOSEST PASS", ""),
    ("t5", 19.25, 21.88, "ttl", f"INSIDE THE {Y('SATELLITE RING')}", ""),
    ("t6", 21.96, 25.4, "ttl", f"{Y('~2 BILLION')} PEOPLE", ""),
    ("t6b", 22.6, 25.4, "sub", "COULD SEE IT — NO TELESCOPE", "top:372px"),
    ("t7", 25.48, 27.7, "ttl", "WILL IT HIT US?", ""),
    ("t8", 27.3, 29.78, "ttl", '<span class="pill green">NO IMPACT</span>', "top:380px"),
    ("t8b", 27.82, 29.78, "sub", "FOR AT LEAST 100 YEARS", "top:500px"),
    ("t9", 29.86, 34.14, "ttl", '<span class="pill">APRIL 13, 2029</span>', ""),
    ("t9b", 30.6, 34.14, "sub", "MARK YOUR CALENDAR", "top:395px"),
],
"4_sunspot": [
    ("t1", 0.15, 2.12, "ttl", f"SEE THAT {Y('DARK SPOT')}?", ""),
    ("t2", 2.2, 4.25, "ttl", f"{Y('10 EARTHS')} ACROSS IT", ""),
    ("t3", 4.32, 9.38, "ttl", f"COOLER + {Y('DARKER')}", ""),
    ("t3b", 6.6, 9.38, "sub", "TWISTED MAGNETIC FIELDS", "top:372px"),
    ("t4", 9.46, 12.72, "ttl", f"{Y('100,000+ km')} WIDE", ""),
    ("t5", 12.8, 17.6, "ttl", f"{Y('SOLAR FLARES')}", ""),
    ("t5b", 14.9, 17.6, "sub", "RADIO BLACKOUTS", "top:372px"),
    ("t6", 17.66, 20.08, "ttl", f"{G('AURORAS')}", ""),
    ("t7", 20.16, 26.41, "ttl", f"EARTH FITS INSIDE IT", ""),
    ("t7b", 24.9, 26.41, "ttl", Y("× 10"), "top:362px"),
],
"5_humans_vanish": [
    ("t1", 0.15, 2.65, "ttl", f"EVERY HUMAN: {Y('GONE')}", ""),
    ("t1b", 0.5, 2.65, "sub", '<span id="pop">8,200,000,000</span>', "top:372px"),
    ("t2", 2.73, 7.75, "ttl", '<span class="stamp">+ HOURS</span>', ""),
    ("t2b", 3.6, 7.75, "sub", "POWER GRIDS FAIL", "top:395px"),
    ("t3", 7.83, 11.69, "ttl", '<span class="stamp">+ DAYS</span>', ""),
    ("t3b", 8.4, 11.69, "sub", "NEW YORK'S SUBWAYS FLOOD", "top:395px"),
    ("t4", 11.77, 16.26, "ttl", '<span class="stamp">+ YEARS</span>', ""),
    ("t4b", 12.4, 16.26, "sub", "NATURE MOVES IN", "top:395px"),
    ("t5", 16.34, 19.51, "ttl", '<span class="stamp">+ CENTURIES</span>', ""),
    ("t5b", 16.9, 19.51, "sub", "STEEL RUSTS + FALLS", "top:395px"),
    ("t6", 19.6, 22.86, "ttl", f"PLASTIC? {Y('STILL HERE')}", ""),
    ("t6b", 20.7, 22.86, "sub", "THOUSANDS OF YEARS LATER", "top:372px"),
    ("t7", 22.94, 27.62, "ttl", '<span class="stamp">T + 0</span>', ""),
],
"6_fortnite_sun": [
    ("t1", 0.15, 2.95, "ttl", f"THE STORM vs {Y('THE SUN')}", ""),
    ("t2", 3.04, 6.28, "ttl", f"MAP: {Y('A FEW km')}", ""),
    ("t3", 6.36, 9.78, "ttl", Y("1,390,000 km"), ""),
    ("t3b", 6.9, 9.78, "sub", "THE SUN'S DIAMETER", "top:372px"),
    ("t4", 9.86, 12.63, "ttl", f"{Y('<span id=cnt>0</span>')} EARTHS", ""),
    ("t5", 12.71, 16.31, "ttl", f"STORM: {Y('×100,000+')}", ""),
    ("t5b", 13.4, 16.31, "sub", "BIGGER", "top:372px"),
    ("t6", 16.39, 19.12, "ttl", Y('<span id="deg">0</span> °C'), ""),
    ("t6b", 16.9, 19.12, "sub", "AT THE CORE", "top:372px"),
    ("t7", 19.2, 22.06, "ttl", f"WHO {Y('WINS')}?", ""),
    ("t7b", 20.4, 22.06, "ttl", '<span class="pill cyan">COMMENT YOUR PICK</span>', "top:1340px"),
    ("t8", 22.14, 24.97, "ttl", f"THE STORM vs {Y('THE SUN')}", ""),
],
}

# extra markup per video (tracked markers, counters, ladders); positioned by the scene script
EXTRA = {
"2_voyager": """
      <div id="ladder" data-layout-ignore>
        <div class="row" id="r0"><span class="nm">MOON</span><span class="tm">1.3 s</span></div>
        <div class="row" id="r1"><span class="nm">SUN</span><span class="tm">8 min</span></div>
        <div class="row" id="r2"><span class="nm">NEPTUNE</span><span class="tm">4 h</span></div>
        <div class="row" id="r3"><span class="nm">VOYAGER 1</span><span class="tm">24 h</span></div>
      </div>
      <div id="clock" data-layout-ignore><svg viewBox="0 0 200 200" width="230" height="230"><circle cx="100" cy="100" r="86" stroke="rgba(255,255,255,.25)" stroke-width="14" fill="none"/>
        <circle id="clockarc" cx="100" cy="100" r="86" stroke="#ffd60a" stroke-width="14" fill="none" stroke-dasharray="540.4" stroke-dashoffset="540.4" transform="rotate(-90 100 100)" stroke-linecap="round"/>
        <text id="clocktxt" x="100" y="116" text-anchor="middle" font-family="Inter" font-weight="900" font-size="48" fill="#fff">0 h</text></svg></div>""",
"3_apophis": """
      <div id="eiffel" data-layout-ignore><svg viewBox="0 0 100 330" width="100" height="330" preserveAspectRatio="none" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round">
        <path d="M50 0 L50 18 M46 18 L54 18 L58 116 L42 116 Z M38 116 L62 116 L66 128 L34 128 Z M36 128 L64 128 L80 210 L20 210 Z M16 210 L84 210 L86 222 L14 222 Z M16 222 L0 330 L22 330 Q50 262 78 330 L100 330 L84 222"/>
        <path d="M44 40 L56 60 M56 40 L44 60 M43 70 L57 92 M57 70 L43 92 M40 140 L60 170 M60 140 L40 170 M30 175 L70 205 M70 175 L30 205"/></svg>
        <div class="lab">EIFFEL TOWER · 330 m</div></div>
      <div id="lab1" class="lab3d" data-layout-ignore>GEO SATELLITES · 35,786 km</div>
      <div id="lab2" class="lab3d y" data-layout-ignore>APOPHIS · 32,000 km</div>""",
"4_sunspot": """
      <div id="ruler" data-layout-ignore><div id="rline"></div><div id="rlab">100,000 km</div></div>
      <div id="cnt10" class="lab3d y" data-layout-ignore>1</div>""",
"5_humans_vanish": """
      <div id="nyc" class="lab3d" data-layout-ignore>NEW YORK</div>""",
"6_fortnite_sun": """
      <div id="maplab" class="lab3d" data-layout-ignore>THE MAP</div>""",
}

CSS = """
      #wm { position: absolute; top: 166px; right: 40px; z-index: 6; display: flex; align-items: center; gap: 10px;
            padding: 9px 20px 9px 14px; border-radius: 999px; background: rgba(0,0,0,0.38);
            font-family: 'Inter', sans-serif; font-weight: 800; font-size: 32px; letter-spacing: 0.5px;
            color: rgba(255,255,255,0.92); text-shadow: 0 2px 6px rgba(0,0,0,0.7); }
      #wm .wm-dot { width: 16px; height: 16px; border-radius: 50%; background: #FFD60A; box-shadow: 0 0 10px rgba(255,214,10,0.8); }

      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #gl { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
      .ov { position: absolute; left: 0; width: 100%; text-align: center; font-family: "Inter", sans-serif; font-weight: 900; color: #fff; }
      .ttl { top: 280px; font-size: 68px; letter-spacing: -1px; line-height: 1.05; text-shadow: 0 4px 24px rgba(0,0,0,.85); }
      .ttl.big { font-size: 96px; top: 260px; }
      .ttl.num { font-size: 84px; font-variant-numeric: tabular-nums; }
      .sub { top: 372px; font-size: 42px; font-weight: 700; color: #9fd8ff; text-shadow: 0 3px 16px rgba(0,0,0,.9); }
      .pill { display: inline-block; padding: 14px 36px; border-radius: 999px; background: #ffd60a; color: #0b0d1a; font-size: 64px; text-shadow: none; }
      .pill.green { background: #3ee07a; } .pill.orange { background: #ff8c3c; } .pill.cyan { background: #4cc9f0; font-size: 52px; }
      .stamp { display: inline-block; padding: 10px 34px; border: 6px solid #ffd60a; border-radius: 18px; color: #ffd60a; font-size: 76px; background: rgba(0,0,0,.35); }
      .y { color: #ffd60a; } .g { color: #5dff9a; } .c { color: #4cc9f0; }
      .lab3d { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 38px "Inter", sans-serif; color: #fff; text-shadow: 0 2px 12px #000; opacity: 0; }
      #marker { position: absolute; left: 0; top: 0; width: 84px; height: 84px; margin: -42px 0 0 -42px; border: 5px solid #ffd60a; border-radius: 50%;
                box-shadow: 0 0 18px rgba(255,214,10,.8); opacity: 0; }
      #marker-label { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 40px "Inter", sans-serif; color: #ffd60a; text-shadow: 0 2px 12px #000; opacity: 0; }
      #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
      #ladder { position: absolute; left: 150px; top: 300px; width: 780px; opacity: 0; }
      #ladder .row { display: flex; justify-content: space-between; font: 900 50px "Inter", sans-serif; color: #fff; padding: 6px 26px; margin-bottom: 8px;
                     border-radius: 16px; opacity: 0; text-shadow: 0 2px 12px #000; }
      #ladder .row .tm { color: #ffd60a; }
      #ladder .row.on { background: rgba(255,214,10,.18); box-shadow: inset 0 0 0 3px #ffd60a; }
      #clock { position: absolute; left: 425px; top: 380px; opacity: 0; }
      #eiffel { position: absolute; left: 0; top: 0; opacity: 0; transform-origin: 0 0; }
      #eiffel .lab, #ruler div#rlab { font: 900 34px "Inter", sans-serif; color: #fff; text-shadow: 0 2px 10px #000; white-space: nowrap; }
      #ruler { position: absolute; left: 0; top: 0; opacity: 0; }
      #rline { position: absolute; height: 6px; background: #ffd60a; border-radius: 3px; box-shadow: 0 0 10px #000; }
      #rlab { position: absolute; }
      #credit { position: absolute; bottom: 600px; width: 100%; text-align: center; font: 600 22px "Inter", sans-serif; color: rgba(255,255,255,.3); }
"""

def build(key):
    words, total, cuts = B.scenes_for(key)
    pay = B.payoff_time(words, key)
    src = f"{HERE}/hf_{key}"; proj = f"{HERE}/hf3_{key}"
    os.makedirs(f"{proj}/assets/lib", exist_ok=True); os.makedirs(f"{proj}/compositions", exist_ok=True)
    for f in ("hyperframes.json", "package.json", "meta.json"): shutil.copy(f"{SRC1}/{f}", f"{proj}/{f}")
    shutil.copy(f"{src}/compositions/captions.html", f"{proj}/compositions/captions.html")
    shutil.copy(f"{src}/assets/voice.wav", f"{proj}/assets/voice.wav")
    shutil.copytree(f"{src}/assets/sfx", f"{proj}/assets/sfx", dirs_exist_ok=True)
    shutil.copytree(f"{SRC1}/assets/tex", f"{proj}/assets/tex", dirs_exist_ok=True)
    shutil.copy(f"{SRC1}/assets/lib/three.module.min.js", f"{proj}/assets/lib/three.module.min.js")
    shutil.copy(f"{HERE}/lib3d/space.js", f"{proj}/assets/lib/space.js")
    shutil.copy(f"{HERE}/scenes3d/{key}.js", f"{proj}/assets/scene.js")
    m = json.load(open(f"{proj}/meta.json")); m["name"] = m["id"] = f"hf3_{key}"; json.dump(m, open(f"{proj}/meta.json", "w"))

    hfidx = open(f"{src}/index.html").read()
    audio = re.findall(r"<audio [^>]*></audio>", hfidx)

    titles, anim = [], []
    for tid, s, e, cls, inner, style in TITLES[key]:
        titles.append(f'      <div id="{tid}" class="ov {cls} clip" data-start="{s}" data-duration="{e - s:.2f}" style="{style}"><div id="{tid}i">{inner}</div></div>')
    anim.append("      const T = " + json.dumps([[f"#{t[0]}i", t[1], t[2]] for t in TITLES[key]]) + ";")
    anim.append(f"""      T.forEach(([sel, s, e], i) => {{
        tl.fromTo(sel, {{ opacity: 0, filter: "blur(10px)", scale: i % 2 ? 1.12 : 0.9 }},
                       {{ opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.32, ease: "expo.out" }}, s);
        if (e < {total - 0.05}) tl.to(sel, {{ opacity: 0, filter: "blur(8px)", duration: 0.16, ease: "power3.in" }}, e - 0.18);
      }});
      tl.fromTo("#flash", {{ opacity: 0.6 }}, {{ opacity: 0, duration: 0.4, ease: "power2.out", immediateRender: false }}, {pay:.3f});""")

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
      window.__CUTS = {json.dumps([round(c, 2) for c in cuts] + [total])}; window.__PAY = {pay:.3f};
    </script>
    <style>{CSS}    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1080" data-height="1920">
      <canvas id="gl" width="1080" height="1920"></canvas>
      <div id="marker" data-layout-ignore></div>
      <div id="marker-label" data-layout-ignore></div>{EXTRA.get(key, "")}

{chr(10).join(titles)}

      <div id="flash" data-layout-ignore></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{total}"
           data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index: 5"></div>

      {(chr(10) + '      ').join(audio)}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join(anim)}
      window.__timelines["main"] = tl;
    </script>
    <script type="module" src="assets/scene.js"></script>
  </body>
</html>
"""
    open(f"{proj}/index.html", "w").write(html)
    print(key, "total", total, "cuts", [round(c, 2) for c in cuts], "pay", round(pay, 2))

if __name__ == "__main__":
    for k in (list(TITLES) if sys.argv[1] == "all" else sys.argv[1:]): build(k)
