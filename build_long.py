"""Shared builder for 16:9 long videos: python3 build_long.py long3  (optional TIMING_DIR=long3/_fake for previews).
Reads DIR/plan.py: SEG plus PROJ_NAME, SCENE, CHAPTERS, PAY, HIT, NOTES, REVEAL, KEYW_EXTRA, SPARK, RUMB.
3D scene + voice + pop-in captions + slam titles + chapter cards + counters + light leaks + original music + SFX."""
import re, os, sys, json, shutil, subprocess, html, importlib.util, numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ROOT)
import build_hf as B, render as R, fx_upgrade as FX
DIR = os.path.join(ROOT, sys.argv[1].rstrip("/"))
_sp = importlib.util.spec_from_file_location("lplan", f"{DIR}/plan.py"); P_ = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(P_)
SEG = P_.SEG; CHAPTERS = P_.CHAPTERS; PAY = P_.PAY; HIT = P_.HIT; NOTES = P_.NOTES
PROJ = f"{ROOT}/{P_.PROJ_NAME}"; SRC1 = f"{ROOT}/hf3_1_mini_moon"; TEX = f"{ROOT}/tex"
Y = lambda s: f'<span class="y">{s}</span>'
TD = os.environ.get("TIMING_DIR", DIR)
segs = json.load(open(f"{TD}/segs.json")); words = json.load(open(f"{TD}/words.json"))
for _i in range(len(words) - 2, -1, -1):   # the voice timings split "1.3" into "1." + "3": glue them back for the captions
    if re.fullmatch(r"\d+\.", words[_i]["w"]) and re.match(r"\d", words[_i + 1]["w"]):
        words[_i] = dict(words[_i], w=words[_i]["w"] + words[_i + 1]["w"], e=words[_i + 1]["e"]); del words[_i + 1]
TOTAL = round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{TD}/voice.wav"])), 2)
SI = {s["id"]: i for i, s in enumerate(segs)}
S = lambda sid: segs[SI[sid]]["s"]
cuts = [0.0] + [round(s["s"] - 0.05, 3) for s in segs[1:]]
SHOTS = []
for i, (seg, P) in enumerate(zip(segs, SEG)):
    e = cuts[i + 1] if i + 1 < len(segs) else TOTAL
    SHOTS.append({"id": seg["id"], "shot": P["shot"], "s": cuts[i], "e": e, "marks": []})
def seg_words(sid): return [w for w in words if w["seg"] == SI[sid]]
def marks(sid, keys):
    ws = seg_words(sid); return [next((w["s"] for w in ws if w["w"].lower().strip(",.").startswith(k.lower())), None) for k in keys]
for P in SEG:
    if P.get("marks"): SHOTS[SI[P["id"]]]["marks"] = marks(P["id"], P["marks"])
NCH = len([c for c in CHAPTERS if c[1]])
LAST = SEG[SI[CHAPTERS[-1][0]] - 1]["id"]   # last segment before the outro

CSS = """
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      #gl { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
      .ov { position: absolute; left: 0; width: 100%; text-align: center; font-family: "Inter", sans-serif; font-weight: 900; color: #fff; }
      .ttl { top: 46px; font-size: 74px; letter-spacing: -1px; line-height: 1.05; text-shadow: 0 4px 24px rgba(0,0,0,.85); }
      .big { top: 124px; font-size: 118px; letter-spacing: -2px; line-height: 1; text-shadow: 0 6px 30px rgba(0,0,0,.9); color: #ffd60a; }
      .sub { top: 134px; font-size: 38px; font-weight: 800; color: #9fd8ff; letter-spacing: 1px; text-shadow: 0 3px 16px rgba(0,0,0,.9); }
      .ttl2 { top: 150px; }
      .pill { display: inline-block; padding: 12px 34px; border-radius: 999px; background: #ff8c3c; color: #0b0d1a; font-size: 60px; text-shadow: none; }
      .y { color: #ffd60a; }
      .note { top: 1036px; font: 600 20px "Inter", sans-serif; color: rgba(255,255,255,.45); text-shadow: 0 2px 8px #000; text-align: right; padding-right: 40px; }
      #ground { position: absolute; left: 0; top: 0; width: 1920px; opacity: 0; --gc: #020308; }
      #ground .sk { position: absolute; left: 0; top: 0; } #ground .sk * { fill: var(--gc); }
      #ground .gfill { position: absolute; left: 0; top: 299px; width: 1920px; height: 1500px; background: var(--gc); }
      #mk { position: absolute; left: 0; top: 0; width: 84px; height: 84px; border: 5px solid #ffd60a; border-radius: 50%; opacity: 0; box-shadow: 0 0 18px rgba(0,0,0,.6); }
      #lat { position: absolute; left: 44px; top: 330px; padding: 14px 24px; border-radius: 16px; background: rgba(0,0,0,.45); font: 800 30px "Inter", sans-serif;
             color: rgba(255,255,255,.8); opacity: 0; font-variant-numeric: tabular-nums; text-shadow: 0 2px 8px #000; }
      #lat b { color: #ffd60a; font-weight: 900; font-size: 40px; }
      #tally { position: absolute; left: 0; width: 100%; top: 780px; display: flex; justify-content: center; gap: 12px; opacity: 0; }
      #tally i { width: 26px; height: 26px; border-radius: 50%; border: 3px solid rgba(255,255,255,.5); background: rgba(0,0,0,.4); }
      #tally i.on { background: #ff4a2a; border-color: #ffd60a; box-shadow: 0 0 12px #ff4a2a; }
      #cnt { position: absolute; left: 0; width: 100%; top: 760px; text-align: center; font: 900 64px "Inter", sans-serif; color: #ffd60a; opacity: 0;
             font-variant-numeric: tabular-nums; text-shadow: 0 4px 24px #000; }
      .lab3d { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 34px "Inter", sans-serif; color: #fff; text-shadow: 0 2px 12px #000, 0 0 3px #000; opacity: 0; }
      #lab1, #lab2 { color: #ffd60a; }
      #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
      #leak { position: absolute; inset: -10%; opacity: 0; pointer-events: none; mix-blend-mode: screen;
        background: radial-gradient(ellipse 38% 60% at 30% 40%, rgba(255,150,60,.85), rgba(255,90,40,0) 70%),
                    radial-gradient(ellipse 30% 50% at 62% 55%, rgba(255,70,140,.55), rgba(255,70,140,0) 70%),
                    radial-gradient(ellipse 22% 80% at 48% 50%, rgba(255,230,180,.6), rgba(255,230,180,0) 70%); }
      .big .ch { display: inline-block; }
      .big > div { position: relative; display: inline-block; overflow: hidden; padding: 70px 40px; margin: -70px -40px; }
      .big .shine { position: absolute; left: 40px; top: 70px; white-space: pre; color: transparent; text-shadow: none; -webkit-text-stroke: 0;
        background: linear-gradient(100deg, rgba(255,255,255,0) 42%, rgba(255,255,255,.95) 50%, rgba(255,255,255,0) 58%) no-repeat;
        background-size: 300% 100%; background-position: 150% 0; -webkit-background-clip: text; background-clip: text; }
      #wm { position: absolute; top: 34px; right: 36px; z-index: 6; display: flex; align-items: center; gap: 9px; padding: 7px 17px 7px 12px; border-radius: 999px;
            background: rgba(0,0,0,0.38); font: 800 24px 'Inter', sans-serif; color: rgba(255,255,255,0.9); text-shadow: 0 2px 6px rgba(0,0,0,0.7); }
      #wm .wm-dot { width: 13px; height: 13px; border-radius: 50%; background: #FFD60A; box-shadow: 0 0 10px rgba(255,214,10,0.8); }
      .card { position: absolute; left: 110px; top: 300px; width: 900px; opacity: 0; font-family: "Inter", sans-serif; color: #fff; text-shadow: 0 6px 30px rgba(0,0,0,.9); }
      .card .k { font: 800 34px "Inter", sans-serif; letter-spacing: 6px; color: #9fd8ff; }
      .card.long { width: 1150px; } .card.long .n { font-size: 150px; letter-spacing: -5px; }
      .card .n { font: 900 190px "Inter", sans-serif; letter-spacing: -6px; line-height: 0.95; margin: 6px 0 18px; }
      .card .tg { display: inline-block; padding: 10px 28px; border-radius: 999px; background: #ffd60a; color: #0b0d1a; font: 900 44px "Inter", sans-serif; text-shadow: none; }
      .card .bar { width: 0; height: 8px; background: #ffd60a; border-radius: 4px; margin-top: 26px; }
      #prog { position: absolute; left: 40px; top: 1022px; display: flex; gap: 10px; font: 900 24px "Inter", sans-serif; letter-spacing: 1px; opacity: 0; }
      #prog span { padding: 5px 12px; border-radius: 999px; color: rgba(255,255,255,.45); background: rgba(0,0,0,.35); }
      .chart { position: absolute; left: 1130px; top: 300px; width: 720px; padding: 26px 30px; border-radius: 22px; background: rgba(4,8,18,.62); opacity: 0;
               font-family: "Inter", sans-serif; color: #fff; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
      .chart.left { left: 70px; }
      .chart h3 { font: 900 30px "Inter", sans-serif; letter-spacing: 2px; color: #9fd8ff; margin-bottom: 16px; }
      .chart .row { margin: 12px 0 14px; }
      .chart .lb { display: flex; justify-content: space-between; font: 800 28px "Inter", sans-serif; color: rgba(255,255,255,.85); margin-bottom: 7px; }
      .chart .lb b { font-weight: 900; color: #fff; font-variant-numeric: tabular-nums; }
      .chart .tr { height: 26px; border-radius: 13px; background: rgba(255,255,255,.08); overflow: hidden; }
      .chart .fl { height: 100%; width: 0; border-radius: 13px; background: #9fb4c8; }
      .chart .row.hi .fl { background: #ffd60a; } .chart .row.hi .lb { color: #ffd60a; }
"""

def wind_sfx(path, secs=14, seed=3):
    """original synthetic wind (filtered noise with gusts)"""
    sr = 48000; n = secs * sr; r = np.random.default_rng(seed); x = r.standard_normal(n)
    # simple FFT band-pass (no scipy)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / sr); X *= np.exp(-((np.log(np.maximum(f, 1)) - np.log(420)) ** 2) / 0.9); y = np.fft.irfft(X, n)
    t = np.arange(n) / sr; env = 0.55 + 0.3 * np.sin(2 * np.pi * t / 3.1) + 0.15 * np.sin(2 * np.pi * t / 1.3 + 1)
    X2 = np.fft.rfft(r.standard_normal(n)); X2 *= np.exp(-((np.log(np.maximum(f, 1)) - np.log(1600)) ** 2) / 0.4); hiss = np.fft.irfft(X2, n)
    y = y / np.abs(y).max() * env + 0.25 * hiss / np.abs(hiss).max() * env
    y *= np.clip(t / 0.6, 0, 1) * np.clip((secs - t) / 0.8, 0, 1)
    st = np.stack([y, np.roll(y, 311)], 1) * 0.7
    tmp = path + ".raw"; st.astype(np.float32).tofile(tmp)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", tmp, path], check=True); os.remove(tmp)

def rumble_sfx(path, secs=6, seed=8):
    """original synthetic plasma-burn rumble: low noise swelling up"""
    sr = 48000; n = secs * sr; r = np.random.default_rng(seed); x = r.standard_normal(n); f = np.fft.rfftfreq(n, 1 / sr)
    X = np.fft.rfft(x); X *= 1 / (1 + (f / 90) ** 2) + 0.15 / (1 + (f / 700) ** 4); y = np.fft.irfft(X, n); t = np.arange(n) / sr
    y = y / np.abs(y).max() * np.clip(t / 2.5, 0, 1) ** 1.5 * np.clip((secs - t) / 1.0, 0, 1) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t))
    st = np.stack([y, np.roll(y, 200)], 1) * 0.9
    tmp = path + ".raw"; st.astype(np.float32).tofile(tmp)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", tmp, path], check=True); os.remove(tmp)

KEYW = set("""rings ring shadow moon ice age never empty real really chills apart torn monster dark darker darkened plunge crash
craters crater asteroid twenty-one hundred thousand million billion roche saturn mars phobos quaoar uranus jupiter fantasy
arch sky impossible wild crazy die dies dying fell fall falling rain earth's earth sun""".split())

def is_key(w):
    c = re.sub(r"[^a-z0-9'-]", "", w.lower())
    return bool(re.search(r"\d", c)) or c in KEYW

def captions_html(words, total):
    """2026 creator style: up to 3 words a line, each word pops in as it is spoken (blur-to-sharp rise with overshoot),
       the spoken word glows yellow and swells; key words (numbers, names, big ideas) are bigger and stay yellow."""
    groups = R.caption_chunks(words, maxw=3)
    out, js = [], []
    for gi, g in enumerate(groups):
        s = max(0.1, words[g[0]]["s"] - 0.04)
        nxt = words[groups[gi + 1][0]]["s"] - 0.04 if gi + 1 < len(groups) else total
        e = min(words[g[-1]]["e"] + 0.35, nxt)
        spans = [f'<span class="w{" k" if is_key(words[i]["w"]) else ""}" id="cap-w{i}"><span class="t">{html.escape(words[i]["w"].upper())}</span></span>' for i in g]
        out.append(f'    <div class="grp clip" id="cap-g{gi}" data-start="{s:.3f}" data-duration="{e - s:.3f}"><div class="in" id="cap-in{gi}">{" ".join(spans)}</div></div>')
        for i in g:
            ws, we = words[i]["s"], words[i]["e"]; k = is_key(words[i]["w"])
            rot = (-4 if i % 2 else 3) if k else 0
            js.append(f'  tl.fromTo("#cap-w{i}", {{opacity: 0, y: 34, scale: 0.55, rotation: {rot * 2}, filter: "blur(8px)"}}, {{opacity: 1, y: 0, scale: {1.14 if k else 1.08}, rotation: {rot}, filter: "blur(0px)", duration: 0.16, ease: "back.out(2.6)"}}, {max(s, ws - 0.06):.3f});')
            js.append(f'  tl.to("#cap-w{i} .t", {{color: "#ffd60a", duration: 0.04, ease: "none"}}, {ws:.3f});')
            js.append(f'  tl.to("#cap-w{i}", {{scale: 1, duration: 0.22, ease: "power2.out"}}, {max(ws + 0.12, we - 0.05):.3f});')
            if not k: js.append(f'  tl.to("#cap-w{i} .t", {{color: "#ffffff", duration: 0.08, ease: "none"}}, {we:.3f});')
        js.append(f'  tl.to("#cap-in{gi}", {{opacity: 0, scale: 0.9, y: -10, duration: 0.09, ease: "power2.in"}}, {e - 0.09:.3f});')
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .grp {{ position: absolute; left: 0; width: 100%; top: 852px; height: 140px; display: flex; align-items: center; justify-content: center; overflow: visible; }}
    .in {{ text-align: center; width: 1600px; line-height: 1.0; }}
    .w {{ position: relative; display: inline-block; margin: 0 9px; opacity: 0; transform-origin: 50% 80%; }}
    .t {{ position: relative; font-family: "Inter", sans-serif; font-weight: 900; font-size: 74px; letter-spacing: -1px; color: #ffffff;
          -webkit-text-stroke: 12px #000; paint-order: stroke fill; text-shadow: 0 7px 0 #000, 0 12px 26px rgba(0,0,0,.75); }}
    .w.k .t {{ font-size: 88px; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
{chr(10).join(out)}
  </div>
  <script>
  const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
  window.__timelines["captions"] = tl;
  </script>
</template>
"""

def music_track(out):
    """original score per chapter (different seed/tempo each), each with its own build-up -> silence -> drop at the chapter's twist"""
    sr = 48000; parts = []; tmpdir = f"{PROJ}/assets/_mus"; os.makedirs(tmpdir, exist_ok=True)
    bounds = [S(c) if i else 0.0 for i, (c, _) in enumerate(CHAPTERS)] + [TOTAL]
    bpms = [90, 96, 88, 84, 98, 92, 90]
    for i, (c, _) in enumerate(CHAPTERS):
        a, b = bounds[i], bounds[i + 1]; L = b - a
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a:.3f}", "-t", f"{L:.3f}", "-i", f"{PROJ}/assets/voice.wav", f"{tmpdir}/v{i}.wav"], check=True)
        pay = S(PAY[c]) - a; hit = S(HIT[c]) - a if c in HIT else None
        loc_cuts = [0] + [x - a for x in cuts if a < x < b] + [L]
        FX.music(f"{tmpdir}/m{i}.wav", f"{tmpdir}/v{i}.wav", L, loc_cuts, pay, hit, bpm=bpms[i], seed=11 + i)
        parts.append(FX._read(f"{tmpdir}/m{i}.wav"))
    y = np.concatenate(parts)
    tmp = out + ".raw"; np.stack([y, y], 1).astype(np.float32).tofile(tmp)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", tmp, "-af", "loudnorm=I=-27:TP=-3:LRA=14", "-ar", str(sr), out], check=True)
    os.remove(tmp); shutil.rmtree(tmpdir)


KEYW |= set(getattr(P_, "KEYW_EXTRA", "").split())
CSS += """
      .spd { top: 128px; font-size: 104px; letter-spacing: -2px; color: #ffd60a; font-variant-numeric: tabular-nums; text-shadow: 0 6px 30px rgba(0,0,0,.95); -webkit-text-stroke: 3px #000; paint-order: stroke fill; }
      .spd small { font-size: 46px; color: #fff; letter-spacing: 0; }
"""

def build(skip_music=False):
    for d in ("assets/lib", "assets/sfx", "assets/tex", "compositions"): os.makedirs(f"{PROJ}/{d}", exist_ok=True)
    for f in ("hyperframes.json", "package.json"): shutil.copy(f"{SRC1}/{f}", f"{PROJ}/{f}")
    json.dump({"id": P_.PROJ_NAME, "name": P_.PROJ_NAME, "createdAt": "2026-12-05T23:00:00.000Z"}, open(f"{PROJ}/meta.json", "w"))
    TX = {"jupiter.jpg": "8k_jupiter.jpg", "saturn.jpg": "8k_saturn.jpg", "uranus.jpg": "2k_uranus.jpg", "neptune.jpg": "2k_neptune.jpg", "mercury.jpg": "2k_mercury.jpg",
          "venus.jpg": "2k_venus_atmosphere.jpg", "mars.jpg": "2k_mars.jpg", "saturn_ring.png": "8k_saturn_ring_alpha.png"}
    for dst, src in TX.items(): shutil.copy(f"{TEX}/{src}", f"{PROJ}/assets/tex/{dst}")
    for f in ("earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "milkyway.jpg", "sun.jpg", "moon.jpg"):
        shutil.copy(f"{ROOT}/hf3_9_fall_into_jupiter/assets/tex/{f}", f"{PROJ}/assets/tex/{f}")
    shutil.copy(f"{SRC1}/assets/lib/three.module.min.js", f"{PROJ}/assets/lib/")
    shutil.copy(f"{ROOT}/lib3d/space_wide.js", f"{PROJ}/assets/lib/space.js")
    for f in ("surface.js", "astro.js", "landers.js", "sun.js"): shutil.copy(f"{ROOT}/lib3d/{f}", f"{PROJ}/assets/lib/{f}")   # realism libraries (never copy lib3d/space.js: it is the portrait version)
    shutil.copy(f"{ROOT}/scenes3d/{P_.SCENE}.js", f"{PROJ}/assets/scene.js")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{TD}/voice.wav", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000", f"{PROJ}/assets/voice.wav"], check=True)
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "impact-bass-2.mp3", "sparkle.mp3", "whoosh-short.mp3"): shutil.copy(f"{B.SFX}/{f}", f"{PROJ}/assets/sfx/{f}")
    if not os.path.exists(f"{PROJ}/assets/sfx/rumble.wav"): rumble_sfx(f"{PROJ}/assets/sfx/rumble.wav")
    open(f"{PROJ}/compositions/captions.html", "w").write(captions_html(words, TOTAL))
    if not skip_music or not os.path.exists(f"{PROJ}/assets/music.wav"): music_track(f"{PROJ}/assets/music.wav")

    A = ['<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="%.2f" data-track-index="3" data-volume="1"></audio>' % TOTAL, FX.audio_tag(TOTAL)]
    z = [10]
    def clip(cid, src, start, d, vol, extra=""):
        A.append(f'<audio id="{cid}" class="clip" src="assets/sfx/{src}" data-start="{max(0, start):.3f}" data-duration="{d:.2f}" data-track-index="{z[0]}" data-volume="{vol}"{extra}></audio>'); z[0] += 1
    paytimes = {S(p) for p in PAY.values()}
    for i, c in enumerate(cuts[1:], 1):
        if any(abs(c + 0.05 - p) < 0.06 for p in paytimes): continue
        if SEG[i].get("card"): clip(f"wc{i}", "whoosh-cinematic.mp3", c - 0.28, 0.75, 0.32, ' data-media-start="0.2" data-fade-out="0.2"'); clip(f"ib{i}", "impact-bass-2.mp3", c + 0.02, 2.2, 0.2)
        elif i % 2: clip(f"wh{i}", "whoosh.mp3", c - 0.06, 0.57, 0.16)
    for c, p in PAY.items():
        pt = S(p); clip(f"rs_{p}", "riser.mp3", pt - 2.6, 2.6, 0.07, ' data-media-start="1.05" data-fade-in="0.8"'); clip(f"im_{p}", "impact-bass-1.mp3", pt - 0.045, 2.1, 0.2)
    for c, h in HIT.items(): clip(f"ru_{h}", "rumble.wav", S(h) - 1.2, 5.0, 0.35)
    for sid in getattr(P_, "SPARK", []): clip(f"sp_{sid}", "sparkle.mp3", S(sid) + 0.3, 1.2, 0.14)
    for sid, off, vol in getattr(P_, "RUMB", []): clip(f"rb_{sid}", "rumble.wav", S(sid) + off, 5.0, vol)
    RV = P_.REVEAL
    clip("rs_rev", "riser.mp3", S(RV) - 1.6, 2.0, 0.09, ' data-media-start="1.6" data-fade-in="0.6"'); clip("im_rev", "impact-bass-2.mp3", S(RV) + 0.2, 2.2, 0.24); clip("sp_rev", "sparkle.mp3", S(RV) + 0.5, 1.2, 0.16)

    OV, TW = [], []
    def add(eid, cls, s, e, inner, style="", anim="pop"):
        OV.append(f'      <div id="{eid}" class="{cls} clip"{" data-layout-allow-overlap data-layout-allow-overflow" if anim == "slam" else ""} data-start="{max(0, s):.3f}" data-duration="{e - max(0, s):.3f}" style="{style}"><div id="{eid}i">{inner}</div></div>')
        TW.append((f"#{eid}i", max(0, s), e, anim))
    for i, (seg, P) in enumerate(zip(segs, SEG)):
        s0, e0 = SHOTS[i]["s"] + 0.08, SHOTS[i]["e"] - 0.02
        if P.get("ttl"): add(f"t_{seg['id']}", "ov ttl", s0, e0, html.escape(P["ttl"]).replace("→", Y("→")))
        if P.get("big"):
            chs = "".join(f'<span class="ch" data-layout-allow-overlap>{"&nbsp;" if c == " " else html.escape(c)}</span>' for c in P["big"])
            add(f"b_{seg['id']}", "ov big", s0 + 0.25, e0, chs + f'<span class="shine" data-layout-ignore>{html.escape(P["big"])}</span>', "", "slam")
        if P.get("spd"): add(f"v_{seg['id']}", "ov spd", s0 + 0.2, e0, f'<span id="n_{seg["id"]}">0</span> <small>km/h</small>', "", f"count:{P['spd']}")
        if P.get("sub"): add(f"s_{seg['id']}", "ov sub", s0 + 0.35, e0, html.escape(P["sub"]), "top:252px" if (P.get("big") or P.get("spd")) else "top:136px")
        if P.get("sub2"): add(f"s2_{seg['id']}", "ov sub", s0 + 1.2, e0, html.escape(P["sub2"]), "top:252px")
        if P.get("pill"): add(f"p_{seg['id']}", "ov ttl", s0, e0, f'<span class="pill">{html.escape(P["pill"])}</span>')
        if P.get("ttl2"): add(f"t2_{seg['id']}", "ov ttl ttl2", s0 + 1.1, e0, Y(html.escape(P["ttl2"])), "font-size:82px")
        if seg["id"] in NOTES: add(f"n_{seg['id']}", "ov note", s0, e0, NOTES[seg["id"]], "", "fade")
        if P.get("card"):
            num, name, tag = P["card"]; cid = re.sub(r"[^A-Za-z0-9]", "_", name)
            OV.append(f'      <div id="card_{cid}" class="card clip{" long" if len(name) > 12 else ""}" data-start="{s0:.3f}" data-duration="{e0 + 0.15 - s0:.3f}"><div class="k">CHAPTER {num} OF {NCH}</div>'
                      f'<div class="n">{html.escape(name)}</div><div class="tg">{html.escape(tag)}</div><div class="bar" id="bar_{cid}"></div></div>')
            TW.append((f"#card_{cid}", s0, e0 + 0.15, "card"))
    p0, p1 = S(CHAPTERS[1][0]) - 0.05, segs[SI[LAST]]["e"]
    prog = "".join(f'<span id="pg{j}">{n}</span>' for j, (c, n) in enumerate(CHAPTERS[1:-1]))
    OV.append(f'      <div id="prog" class="clip" data-start="{p0:.3f}" data-duration="{p1 - p0:.3f}">{prog}</div>')

    js = []
    for sel, s, e, anim in TW:
        if anim == "pop" or anim.startswith("count"):
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, filter: "blur(10px)", scale: 0.92 }}, {{ opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.3, ease: "expo.out" }}, {s:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, filter: "blur(8px)", duration: 0.15, ease: "power3.in" }}, {e - 0.17:.3f});')
            if anim.startswith("count"):
                v = int(anim.split(":")[1]); nid = sel.replace("#v_", "#n_")[:-1]
                js.append(f'      (() => {{ const o = {{ v: 0 }}; tl.to(o, {{ v: {v}, duration: 1.4, ease: "power2.out", onUpdate: () => {{ document.querySelector("{nid}").textContent = Math.round(o.v).toLocaleString("en-US"); }} }}, {s + 0.1:.3f}); }})();')
        elif anim == "slam":
            js.append(f'      tl.fromTo("{sel} .ch", {{ opacity: 0, scale: 1.9, y: -26, filter: "blur(6px)" }}, {{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", duration: 0.32, ease: "back.out(2.2)", stagger: 0.035 }}, {s:.3f});')
            js.append(f'      tl.fromTo("{sel} .shine", {{ backgroundPosition: "150% 0%" }}, {{ backgroundPosition: "-50% 0%", duration: 0.8, ease: "power2.inOut" }}, {s + 0.45:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, filter: "blur(8px)", duration: 0.15, ease: "power3.in" }}, {e - 0.17:.3f});')
        elif anim == "fade":
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.4 }}, {s:.3f}); tl.to("{sel}", {{ opacity: 0, duration: 0.2 }}, {e - 0.22:.3f});')
        elif anim == "card":
            n = sel.split("_", 1)[1]
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, x: -80 }}, {{ opacity: 1, x: 0, duration: 0.45, ease: "expo.out" }}, {s:.3f});')
            js.append(f'      tl.fromTo("#bar_{n}", {{ width: 0 }}, {{ width: 420, duration: 0.9, ease: "power3.out" }}, {s + 0.15:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, x: -40, duration: 0.25, ease: "power2.in" }}, {e - 0.27:.3f});')
    js.append(f'      tl.fromTo("#prog", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.5 }}, {p0 + 1.5:.3f});')
    for j, (c, n) in enumerate(CHAPTERS[1:-1]):
        a = S(c) - 0.05; b = S(CHAPTERS[j + 2][0]) - 0.05
        js.append(f'      tl.to("#pg{j}", {{ color: "#0b0d1a", backgroundColor: "#ffd60a", duration: 0.2 }}, {a:.3f}); tl.to("#pg{j}", {{ color: "rgba(255,255,255,.75)", backgroundColor: "rgba(0,0,0,.35)", duration: 0.2 }}, {b:.3f});')
    js.append('      tl.fromTo("#stage", { scale: 1.08 }, { scale: 1, duration: 1.4, ease: "power2.out" }, 0);')
    CALM = getattr(P_, "CALM", False)  # gentler flashes/leaks/shakes (motion-sensitive viewers; used by long4)
    big = {round(S(p) - 0.05, 3) for p in PAY.values()}
    for c in cuts[1:]:
        b = round(c, 3) in big
        js.append(f'      tl.fromTo("#stage", {{ scale: {(1.025 if CALM else 1.06) if b else (1.01 if CALM else 1.022)} }}, {{ scale: 1, duration: {0.7 if b else 0.4}, ease: "power3.out", immediateRender: false }}, {c:.3f});')
    for at in [S(RV)] + [S(c) for c, n in CHAPTERS[1:-1]] + [S(CHAPTERS[-1][0])]:
        js.append(f'      tl.fromTo("#leak", {{ opacity: 0, x: -420 }}, {{ opacity: {0.22 if CALM else 0.75}, x: -60, duration: 0.45, ease: "power2.out", immediateRender: false }}, {at - 0.3:.3f});')
        js.append(f'      tl.to("#leak", {{ opacity: 0, x: 380, duration: 0.9, ease: "power2.in" }}, {at + 0.15:.3f});')
    js.append(f'      tl.fromTo("#flash", {{ opacity: {0.15 if CALM else 0.6} }}, {{ opacity: 0, duration: 0.6, ease: "power2.out", immediateRender: false }}, {S(RV) + 0.25:.3f});')
    for p in PAY.values(): js.append(f'      tl.fromTo("#flash", {{ opacity: {0.15 if CALM else 0.5} }}, {{ opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }}, {S(p):.3f});')
    for at, amp in [(S(p), 4 if CALM else 18) for p in PAY.values()] + [(S(h) + 0.4, 3 if CALM else 14) for h in HIT.values()]:
        rng = np.random.default_rng(int(at * 100)); x = at; a = amp
        for _ in range(10):
            dx, dy = rng.uniform(-1, 1, 2) * a
            js.append(f'      tl.to("#stage", {{ x: {dx:.1f}, y: {dy:.1f}, scale: {1.01 if CALM else 1.05}, duration: 0.045, ease: "none", immediateRender: false }}, {x:.3f});'); x += 0.045; a *= 0.78
        js.append(f'      tl.to("#stage", {{ x: 0, y: 0, scale: 1, duration: 0.3, ease: "power2.out", immediateRender: false }}, {x:.3f});')

    EXTRA = "".join(f'<div id="lab{j}" class="lab3d" data-layout-ignore></div>' for j in range(1, 9))
    page = f"""<!doctype html>
<html lang="en" data-resolution="landscape">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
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
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1920" data-height="1080">
      <div id="stage">
      <canvas id="gl" width="1920" height="1080"></canvas>{EXTRA}
      </div>
      <div id="vig" data-layout-ignore></div>

{chr(10).join(OV)}

      <div id="wm" data-layout-ignore><span class="wm-dot"></span>@TrueScale-HQ</div>
      <div id="flash" data-layout-ignore></div><div id="leak" data-layout-ignore></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{TOTAL}"
           data-track-index="2" data-track-kind="captions" data-width="1920" data-height="1080" style="z-index: 5"></div>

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
    json.dump({"cuts": cuts, "shots": SHOTS, "total": TOTAL}, open(f"{TD}/shots.json", "w"), indent=0)
    print("built", PROJ, "total", TOTAL, "shots", len(SHOTS))

if __name__ == "__main__": build(skip_music="--skip-music" in sys.argv)
