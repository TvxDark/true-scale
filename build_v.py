"""Vertical (1080x1920) Shorts builder, 2026 style: shot list from <dir>/plan.py, Three.js scene scenes3d/<dir>.js,
pop-in word captions, letter-slam titles with a light sweep, light leaks on the hook reveal and payoff, speed counters, music + SFX.
    python3 build_v.py s11_speed            # needs <dir>/voice.wav, words.json, segs.json (long1/tts_cb.py <dir>)
"""
import os, sys, json, shutil, subprocess, html, importlib.util, re, numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ROOT)
import build_hf as B, render as R, fx_upgrade as FX

KEY = sys.argv[1].strip("/"); HERE = f"{ROOT}/{KEY}"; PROJ = f"{ROOT}/hf4_{KEY}"; SRC1 = f"{ROOT}/hf3_1_mini_moon"; TEX = f"{ROOT}/tex"
spec = importlib.util.spec_from_file_location("plan", f"{HERE}/plan.py"); P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
SEG = P.SEG
TD = os.environ.get("TIMING_DIR", HERE)
segs = json.load(open(f"{TD}/segs.json")); words = json.load(open(f"{TD}/words.json"))
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{TD}/voice.wav"]))
TOTAL = round(dur, 2)
SI = {s["id"]: i for i, s in enumerate(segs)}
S = lambda sid: segs[SI[sid]]["s"]
cuts = [0.0] + [round(s["s"] - 0.05, 3) for s in segs[1:]]
SHOTS = [{"id": sg["id"], "shot": p["shot"], "s": cuts[i], "e": cuts[i + 1] if i + 1 < len(segs) else TOTAL, "spd": p.get("spd")} for i, (sg, p) in enumerate(zip(segs, SEG))]
Y = lambda s: f'<span class="y">{s}</span>'

KEYW = set("""never still flying sun galaxy universe light dinosaurs mercury venus earth glitch eight nine six twice once brake falling
hottest hot split two japanese european orbit million thousand hundred kilometers minus""".split())
def is_key(w):
    c = re.sub(r"[^a-z0-9'-]", "", w.lower()); return bool(re.search(r"\d", c)) or c in KEYW

def captions_html(words, total):
    groups = R.caption_chunks(words, maxw=3); out, js = [], []
    for gi, g in enumerate(groups):
        s = max(0.1, words[g[0]]["s"] - 0.04)
        nxt = words[groups[gi + 1][0]]["s"] - 0.04 if gi + 1 < len(groups) else total
        e = min(words[g[-1]]["e"] + 0.35, nxt)
        spans = [f'<span class="w{" k" if is_key(words[i]["w"]) else ""}" id="cap-w{i}"><span class="t">{html.escape(words[i]["w"].upper())}</span></span>' for i in g]
        out.append(f'    <div class="grp clip" id="cap-g{gi}" data-start="{s:.3f}" data-duration="{e - s:.3f}"><div class="in" id="cap-in{gi}">{" ".join(spans)}</div></div>')
        for i in g:
            ws, we = words[i]["s"], words[i]["e"]; k = is_key(words[i]["w"]); rot = (-4 if i % 2 else 3) if k else 0
            js.append(f'  tl.fromTo("#cap-w{i}", {{opacity: 0, y: 40, scale: 0.55, rotation: {rot * 2}, filter: "blur(8px)"}}, {{opacity: 1, y: 0, scale: {1.14 if k else 1.08}, rotation: {rot}, filter: "blur(0px)", duration: 0.16, ease: "back.out(2.6)"}}, {max(s, ws - 0.06):.3f});')
            js.append(f'  tl.to("#cap-w{i} .t", {{color: "#ffd60a", duration: 0.04, ease: "none"}}, {ws:.3f});')
            js.append(f'  tl.to("#cap-w{i}", {{scale: 1, duration: 0.22, ease: "power2.out"}}, {max(ws + 0.12, we - 0.05):.3f});')
            if not k: js.append(f'  tl.to("#cap-w{i} .t", {{color: "#ffffff", duration: 0.08, ease: "none"}}, {we:.3f});')
        js.append(f'  tl.to("#cap-in{gi}", {{opacity: 0, scale: 0.9, y: -10, duration: 0.09, ease: "power2.in"}}, {e - 0.09:.3f});')
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .grp {{ position: absolute; left: 0; width: 100%; top: 1180px; height: 240px; display: flex; align-items: center; justify-content: center; overflow: visible; }}
    .in {{ text-align: center; width: 960px; line-height: 1.05; }}
    .w {{ position: relative; display: inline-block; margin: 0 10px; opacity: 0; transform-origin: 50% 80%; }}
    .t {{ position: relative; font-family: "Inter", sans-serif; font-weight: 900; font-size: 84px; letter-spacing: -1px; color: #ffffff;
          -webkit-text-stroke: 13px #000; paint-order: stroke fill; text-shadow: 0 8px 0 #000, 0 12px 26px rgba(0,0,0,.75); }}
    .w.k .t {{ font-size: 100px; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(out)}
  </div>
  <script>
  const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
  window.__timelines["captions"] = tl;
  </script>
</template>
"""

CSS = """
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #gl { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
      .ov { position: absolute; left: 0; width: 100%; text-align: center; font-family: "Inter", sans-serif; font-weight: 900; color: #fff; }
      .ttl { top: 270px; font-size: 70px; letter-spacing: -1px; line-height: 1.05; text-shadow: 0 4px 24px rgba(0,0,0,.85); -webkit-text-stroke: 3px #000; paint-order: stroke fill; }
      .big { top: 350px; font-size: 124px; letter-spacing: -3px; line-height: 1; color: #ffd60a; text-shadow: 0 6px 30px rgba(0,0,0,.9); -webkit-text-stroke: 4px #000; paint-order: stroke fill; }
      .sub { top: 362px; font-size: 42px; font-weight: 800; color: #9fd8ff; letter-spacing: 1px; text-shadow: 0 3px 16px rgba(0,0,0,.9); }
      .y { color: #ffd60a; }
      .note { top: 1560px; font: 600 26px "Inter", sans-serif; color: rgba(255,255,255,.5); text-shadow: 0 2px 8px #000; }
      .big .ch { display: inline-block; }
      .big > div { position: relative; display: inline-block; overflow: hidden; padding: 70px 40px; margin: -70px -40px; }
      .big .shine { position: absolute; left: 40px; top: 70px; white-space: pre; color: transparent; text-shadow: none; -webkit-text-stroke: 0;
        background: linear-gradient(100deg, rgba(255,255,255,0) 42%, rgba(255,255,255,.95) 50%, rgba(255,255,255,0) 58%) no-repeat;
        background-size: 300% 100%; background-position: 150% 0; -webkit-background-clip: text; background-clip: text; }
      .spd { top: 980px; font-size: 118px; letter-spacing: -2px; color: #ffd60a; font-variant-numeric: tabular-nums; text-shadow: 0 6px 30px rgba(0,0,0,.95); -webkit-text-stroke: 4px #000; paint-order: stroke fill; }
      .spd small { font-size: 52px; color: #fff; letter-spacing: 0; }
      .lab3d { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 40px "Inter", sans-serif; color: #fff; text-shadow: 0 2px 12px #000, 0 0 3px #000; opacity: 0; }
      #lab1 { color: #ffd60a; }
      #mk { position: absolute; left: 0; top: 0; width: 70px; height: 70px; border: 5px solid #ffd60a; border-radius: 50%; opacity: 0; box-shadow: 0 0 18px rgba(255,214,10,.7); }
      #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
      #leak { position: absolute; inset: -10%; opacity: 0; pointer-events: none; mix-blend-mode: screen;
        background: radial-gradient(ellipse 60% 38% at 30% 40%, rgba(255,150,60,.85), rgba(255,90,40,0) 70%),
                    radial-gradient(ellipse 50% 30% at 62% 55%, rgba(255,70,140,.55), rgba(255,70,140,0) 70%),
                    radial-gradient(ellipse 80% 22% at 48% 50%, rgba(255,230,180,.6), rgba(255,230,180,0) 70%); }
      #wm { position: absolute; top: 166px; right: 40px; z-index: 6; display: flex; align-items: center; gap: 10px; padding: 9px 20px 9px 14px; border-radius: 999px;
            background: rgba(0,0,0,0.38); font: 800 32px 'Inter', sans-serif; color: rgba(255,255,255,0.92); text-shadow: 0 2px 6px rgba(0,0,0,0.7); }
      #wm .wm-dot { width: 16px; height: 16px; border-radius: 50%; background: #FFD60A; box-shadow: 0 0 10px rgba(255,214,10,0.8); }
"""

def build():
    for d in ("assets/lib", "assets/sfx", "assets/tex", "compositions"): os.makedirs(f"{PROJ}/{d}", exist_ok=True)
    for f in ("hyperframes.json", "package.json"): shutil.copy(f"{SRC1}/{f}", f"{PROJ}/{f}")
    json.dump({"id": f"hf4_{KEY}", "name": f"hf4_{KEY}", "createdAt": "2026-12-06T00:00:00.000Z"}, open(f"{PROJ}/meta.json", "w"))
    TX = {"mercury.jpg": "2k_mercury.jpg", "venus.jpg": "2k_venus_atmosphere.jpg", "mars.jpg": "2k_mars.jpg", "jupiter.jpg": "8k_jupiter.jpg"}
    for f in ["milkyway.jpg"] + list(P.TEX):
        if f in TX: shutil.copy(f"{TEX}/{TX[f]}", f"{PROJ}/assets/tex/{f}")
        elif os.path.exists(f"{TEX}/{f}"): shutil.copy(f"{TEX}/{f}", f"{PROJ}/assets/tex/{f}")
        else: shutil.copy(f"{ROOT}/hf3_9_fall_into_jupiter/assets/tex/{f}", f"{PROJ}/assets/tex/{f}")
    shutil.copy(f"{SRC1}/assets/lib/three.module.min.js", f"{PROJ}/assets/lib/")
    shutil.copy(f"{ROOT}/lib3d/space.js", f"{PROJ}/assets/lib/space.js")
    shutil.copy(f"{ROOT}/scenes3d/{KEY}.js", f"{PROJ}/assets/scene.js")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{TD}/voice.wav", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000", f"{PROJ}/assets/voice.wav"], check=True)
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "impact-bass-2.mp3", "sparkle.mp3"): shutil.copy(f"{B.SFX}/{f}", f"{PROJ}/assets/sfx/{f}")
    open(f"{PROJ}/compositions/captions.html", "w").write(captions_html(words, TOTAL))
    PAY, HIT = S(P.PAY), S(P.HIT)
    FX.music(f"{PROJ}/assets/music.wav", f"{PROJ}/assets/voice.wav", TOTAL, cuts + [TOTAL], PAY, HIT, bpm=getattr(P, "BPM", 96), seed=getattr(P, "SEED", 21))

    A = ['<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="%.2f" data-track-index="3" data-volume="1"></audio>' % TOTAL, FX.audio_tag(TOTAL)]
    z = [10]
    def clip(cid, src, start, d, vol, extra=""):
        A.append(f'<audio id="{cid}" class="clip" src="assets/sfx/{src}" data-start="{max(0, start):.3f}" data-duration="{d:.2f}" data-track-index="{z[0]}" data-volume="{vol}"{extra}></audio>'); z[0] += 1
    for i, c in enumerate(cuts[1:], 1):
        if abs(c + 0.05 - PAY) < 0.06: continue
        if i % 2: clip(f"wh{i}", "whoosh.mp3", c - 0.065, 0.57, 0.26)
        else: clip(f"wc{i}", "whoosh-cinematic.mp3", c - 0.28, 0.7, 0.24, ' data-media-start="0.2" data-fade-out="0.2"')
    clip("rs_pay", "riser.mp3", PAY - 2.6, 2.6, 0.1, ' data-media-start="0.4" data-fade-in="0.8"'); clip("im_pay", "impact-bass-1.mp3", PAY - 0.045, 2.1, 0.26)
    clip("im_hit", "impact-bass-2.mp3", HIT - 0.04, 2.5, 0.3)
    rv = S(SEG[1]["id"]); clip("im_rev", "impact-bass-2.mp3", rv + 0.2, 2.2, 0.22); clip("sp_rev", "sparkle.mp3", rv + 0.5, 1.2, 0.14)
    clip("sp_end", "sparkle.mp3", S(SEG[-2]["id"]) + 0.4, 1.2, 0.14)

    OV, TW = [], []
    def add(eid, cls, s, e, inner, style="", anim="pop"):
        OV.append(f'      <div id="{eid}" class="{cls} clip"{" data-layout-allow-overlap data-layout-allow-overflow" if anim == "slam" else ""} data-start="{max(0, s):.3f}" data-duration="{e - max(0, s):.3f}" style="{style}"><div id="{eid}i">{inner}</div></div>')
        TW.append((f"#{eid}i", max(0, s), e, anim))
    for i, (sg, p) in enumerate(zip(segs, SEG)):
        s0, e0 = SHOTS[i]["s"] + 0.08, SHOTS[i]["e"] - 0.02
        if i == 0: s0 = 0
        if p.get("ttl"): add(f"t_{sg['id']}", "ov ttl", s0, e0, p["ttl"])
        if p.get("big"):
            chs = "".join(f'<span class="ch" data-layout-allow-overlap>{"&nbsp;" if c == " " else html.escape(c)}</span>' for c in p["big"])
            add(f"b_{sg['id']}", "ov big", s0 + 0.25, e0, chs + f'<span class="shine" data-layout-ignore>{html.escape(p["big"])}</span>', "", "slam")
        if p.get("sub"): add(f"s_{sg['id']}", "ov sub", s0 + 0.35, e0, p["sub"])
        if p.get("spd"): add(f"v_{sg['id']}", "ov spd", s0 + 0.2, e0, f'<span id="n_{sg["id"]}">0</span> <small>km/h</small>', "", f"count:{p['spd']}")
        if sg["id"] in P.NOTES:
            nt = P.NOTES[sg["id"]]; nt, ntop = (nt if isinstance(nt, tuple) else (nt, None))
            add(f"no_{sg['id']}", "ov note", s0, e0, nt, f"top:{ntop}px" if ntop else "", "fade")

    js = []
    for sel, s, e, anim in TW:
        if anim in ("pop",) or anim.startswith("count"):
            if s < 0.05: js.append(f'      tl.fromTo("{sel}", {{ scale: 1.08 }}, {{ scale: 1, duration: 0.7, ease: "power2.out" }}, 0);')
            else: js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, filter: "blur(10px)", scale: 0.9 }}, {{ opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.3, ease: "expo.out" }}, {s:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, filter: "blur(8px)", duration: 0.15, ease: "power3.in" }}, {e - 0.17:.3f});')
            if anim.startswith("count"):
                v = int(anim.split(":")[1]); nid = sel.replace("#v_", "#n_")[:-1]
                js.append(f'      (() => {{ const o = {{ v: 0 }}; tl.to(o, {{ v: {v}, duration: 1.3, ease: "power2.out", onUpdate: () => {{ document.querySelector("{nid}").textContent = Math.round(o.v).toLocaleString("en-US"); }} }}, {s + 0.1:.3f}); }})();')
        elif anim == "slam":
            js.append(f'      tl.fromTo("{sel} .ch", {{ opacity: 0, scale: 1.9, y: -26, filter: "blur(6px)" }}, {{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", duration: 0.32, ease: "back.out(2.2)", stagger: 0.035 }}, {s:.3f});')
            js.append(f'      tl.fromTo("{sel} .shine", {{ backgroundPosition: "150% 0%" }}, {{ backgroundPosition: "-50% 0%", duration: 0.8, ease: "power2.inOut" }}, {s + 0.45:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, filter: "blur(8px)", duration: 0.15, ease: "power3.in" }}, {e - 0.17:.3f});')
        elif anim == "fade":
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.4 }}, {s:.3f}); tl.to("{sel}", {{ opacity: 0, duration: 0.2 }}, {e - 0.22:.3f});')
    js.append(FX.gsap(cuts + [TOTAL], TOTAL, PAY, HIT))
    for at in (S(SEG[1]["id"]), PAY):
        js.append(f'      tl.fromTo("#leak", {{ opacity: 0, y: -500 }}, {{ opacity: 0.75, y: -80, duration: 0.45, ease: "power2.out", immediateRender: false }}, {at - 0.3:.3f});')
        js.append(f'      tl.to("#leak", {{ opacity: 0, y: 420, duration: 0.9, ease: "power2.in" }}, {at + 0.15:.3f});')
    js.append(f'      tl.fromTo("#flash", {{ opacity: 0.6 }}, {{ opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }}, {PAY:.3f});')
    js.append(f'      tl.fromTo("#flash", {{ opacity: 0.45 }}, {{ opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }}, {HIT:.3f});')

    EXTRA = "".join(f'<div id="lab{j}" class="lab3d" data-layout-ignore></div>' for j in range(1, 7)) + '<div id="mk" data-layout-ignore></div>'
    page = f"""<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script>
      window.__hf = window.__hf || {{}};
      window.__hf.buildReady = window.__hf.buildReady || {{}};
      window.__hf.buildReady["three"] = new Promise((r) => (window.__threeReady = r));
      window.__SHOTS = {json.dumps(SHOTS)};
    </script>
    <style>{CSS}{FX.CSS}    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
      <div id="stage">
      <canvas id="gl" width="1080" height="1920"></canvas>{EXTRA}
      </div>
      <div id="vig" data-layout-ignore></div>

{chr(10).join(OV)}

      <div id="wm" data-layout-ignore><span class="wm-dot"></span>@TrueScale-HQ</div>
      <div id="flash" data-layout-ignore></div><div id="leak" data-layout-ignore></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{TOTAL}"
           data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index: 5"></div>

      {(chr(10) + '      ').join(A)}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
      window.__timelines["main"] = tl;
    </script>
    <script type="module" src="assets/scene.js"></script>
  </body>
</html>
"""
    open(f"{PROJ}/index.html", "w").write(page)
    print("built", PROJ, "total", TOTAL, "shots", len(SHOTS))

if __name__ == "__main__": build()
