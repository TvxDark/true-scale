"""Build hf_long1 (1920x1080 HyperFrames project): 3D scene + voice + captions + titles + chapter cards + charts + music + SFX."""
import os, sys, json, shutil, subprocess, html, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT); sys.path.insert(0, HERE)
import build_hf as B, render as R, fx_upgrade as FX
from plan import SEG
PROJ = f"{ROOT}/hf_long1"; SRC1 = f"{ROOT}/hf3_1_mini_moon"; TEX = f"{ROOT}/tex"
Y = lambda s: f'<span class="y">{s}</span>'

segs = json.load(open(f"{HERE}/segs.json")); words = json.load(open(f"{HERE}/words.json"))
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{HERE}/voice.wav"]))
TOTAL = round(dur, 2)
SI = {s["id"]: i for i, s in enumerate(segs)}
S = lambda sid: segs[SI[sid]]["s"]
# cut = segment start - 0.05 (first at 0); each shot ends at the next cut
cuts = [0.0] + [round(s["s"] - 0.05, 3) for s in segs[1:]]
SHOTS = []
for i, (seg, P) in enumerate(zip(segs, SEG)):
    e = cuts[i + 1] if i + 1 < len(segs) else TOTAL
    SHOTS.append({"id": seg["id"], "shot": P["shot"], "s": cuts[i], "e": e, "marks": []})
def seg_words(sid): return [w for w in words if w["seg"] == SI[sid]]
def marks(sid, keys):
    ws = seg_words(sid); out = []
    for k in keys:
        m = next((w["s"] for w in ws if w["w"].lower().strip(",.").startswith(k.lower())), None); out.append(m)
    return out
SHOTS[SI["h3"]]["marks"] = marks("h3", ["Jupiter", "Saturn", "Uranus", "Neptune"])
SHOTS[SI["o2"]]["marks"] = marks("o2", ["Jupiter", "Saturn", "Uranus", "Neptune"])
SHOTS[SI["o5"]]["marks"] = marks("o5", ["Mercury", "Venus", "Mars", "Sun"])

CHAPTERS = [("h1", None), ("j1", "JUPITER"), ("s1", "SATURN"), ("u1", "URANUS"), ("n1", "NEPTUNE"), ("o1", None)]
PAY = {"h1": "h6", "j1": "j15", "s1": "s13", "u1": "u11", "n1": "n8", "o1": "o4"}
HIT = {"j1": "j5", "s1": "s6", "u1": "u4", "n1": "n4"}
CHARTS = {  # seg -> (until seg, title, rows[(label, value, text)], max, highlight row)
    "s2": ("s2", "DENSITY · g/cm³", [("SATURN", 0.69, "0.69"), ("WATER", 1.0, "1.00"), ("EARTH", 5.51, "5.51")], 5.6, 0),
    "s8": ("s9", "WIND SPEED · km/h", [("EARTH'S WORST HURRICANES", 400, "~400"), ("SATURN", 1800, "1,800")], 2150, 1),
    "n5": ("n5", "WIND SPEED · km/h", [("EARTH'S WORST HURRICANES", 400, "~400"), ("SATURN", 1800, "1,800"), ("NEPTUNE", 2000, "2,000+")], 2150, 2),
    "n6": ("n6", "WIND SPEED · km/h", [("EARTH'S WORST HURRICANES", 400, "~400"), ("SPEED OF SOUND", 1235, "1,235"), ("SATURN", 1800, "1,800"), ("NEPTUNE", 2000, "2,000+")], 2150, 3),
    "n8": ("n8", "ENERGY", [("NEPTUNE GETS FROM THE SUN", 1.0, "1×"), ("NEPTUNE GIVES OFF", 2.6, "2.6×")], 2.8, 1),
}
NOTES = {"j10": "depth · pressure · temperature: standard Jupiter atmosphere model", "j13": "interior layers approximate (NASA Juno) · cutaway illustration",
         "s14": "helium rain is a leading hypothesis · cutaway illustration", "s16": "Mankovich & Fuller 2021 (Cassini ring seismology)",
         "u9": "interior layers approximate · cutaway illustration", "u12": "Kraus et al. 2017, SLAC National Accelerator Laboratory",
         "n11": "hypothesis · cutaway illustration", "u2": "diagram · not to scale", "j2": "true relative scale", "h1": "true relative scale"}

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
      .lab3d { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 34px "Inter", sans-serif; color: #fff; text-shadow: 0 2px 12px #000, 0 0 3px #000; opacity: 0; }
      #lab1, #lab5 { color: #ffd60a; }
      #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
      #wm { position: absolute; top: 34px; right: 36px; z-index: 6; display: flex; align-items: center; gap: 9px; padding: 7px 17px 7px 12px; border-radius: 999px;
            background: rgba(0,0,0,0.38); font: 800 24px 'Inter', sans-serif; color: rgba(255,255,255,0.9); text-shadow: 0 2px 6px rgba(0,0,0,0.7); }
      #wm .wm-dot { width: 13px; height: 13px; border-radius: 50%; background: #FFD60A; box-shadow: 0 0 10px rgba(255,214,10,0.8); }
      #hud { position: absolute; left: 44px; top: 330px; padding: 16px 24px; border-radius: 16px; background: rgba(0,0,0,.45); font: 800 30px "Inter", sans-serif;
             color: rgba(255,255,255,.75); line-height: 1.45; opacity: 0; font-variant-numeric: tabular-nums; text-shadow: 0 2px 8px #000; }
      #hud b { color: #9fd8ff; font-weight: 900; font-size: 40px; }
      #trench { position: absolute; left: 44px; top: 560px; padding: 8px 18px; border-radius: 12px; background: rgba(0,0,0,.5); font: 800 26px "Inter", sans-serif; color: #9fd8ff; opacity: 0; }
      #trench.hit { color: #ff5d5d; }
      #visor { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
      #visor .vg { position: absolute; inset: 0; background: radial-gradient(ellipse 78% 74% at 50% 48%, rgba(0,0,0,0) 70%, rgba(110,170,255,.10) 84%, rgba(0,0,0,.6) 100%); }
      #visor .c { position: absolute; width: 70px; height: 70px; border: 0 solid rgba(159,216,255,.55); }
      #visor .c1 { left: 30px; top: 30px; border-left-width: 3px; border-top-width: 3px; border-top-left-radius: 18px; }
      #visor .c2 { right: 30px; top: 30px; border-right-width: 3px; border-top-width: 3px; border-top-right-radius: 18px; }
      #visor .c3 { left: 30px; bottom: 30px; border-left-width: 3px; border-bottom-width: 3px; border-bottom-left-radius: 18px; }
      #visor .c4 { right: 30px; bottom: 30px; border-right-width: 3px; border-bottom-width: 3px; border-bottom-right-radius: 18px; }
      #visor .vs { position: absolute; left: 44px; top: 238px; padding: 10px 20px; border-radius: 12px; background: rgba(0,0,0,.45); font: 800 26px "Inter", sans-serif;
                   letter-spacing: 1px; color: rgba(255,255,255,.75); font-variant-numeric: tabular-nums; text-shadow: 0 2px 8px #000; }
      #visor .vs b { color: #7dffb0; font-size: 34px; font-weight: 900; }
      #visor.low .vs b { color: #ff5d5d; }
      .card { position: absolute; left: 110px; top: 300px; width: 900px; opacity: 0; font-family: "Inter", sans-serif; color: #fff; text-shadow: 0 6px 30px rgba(0,0,0,.9); }
      .card .k { font: 800 34px "Inter", sans-serif; letter-spacing: 6px; color: #9fd8ff; }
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
      #spec { position: absolute; left: 90px; top: 330px; width: 640px; opacity: 0; font-family: "Inter", sans-serif; color: #fff; }
      #spec .strip { height: 46px; border-radius: 12px; background: linear-gradient(90deg, #7b2cff, #2c5bff, #18c6ff, #22e07a, #e8f02a, #ff9a1a, #ff2a2a); position: relative; overflow: hidden; }
      #spec .eat { position: absolute; right: 0; top: 0; bottom: 0; width: 0; background: rgba(0,0,0,.86); }
      #spec .lb { display: flex; justify-content: space-between; font: 800 26px "Inter", sans-serif; color: rgba(255,255,255,.8); margin-top: 10px; }
      #spec .lb .r { color: #ff6b6b; }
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

def captions_html(words, total):
    groups = R.caption_chunks(words, maxw=4)
    out, js = [], []
    for gi, g in enumerate(groups):
        s = max(0.1, words[g[0]]["s"] - 0.05)
        nxt = words[groups[gi + 1][0]]["s"] - 0.05 if gi + 1 < len(groups) else total
        e = min(words[g[-1]]["e"] + 0.3, nxt)
        spans = [f'<span class="w" id="cap-w{i}"><span class="hl"></span><span class="t">{html.escape(words[i]["w"].upper())}</span></span>' for i in g]
        out.append(f'    <div class="grp clip" id="cap-g{gi}" data-start="{s:.3f}" data-duration="{e - s:.3f}"><div class="in" id="cap-in{gi}">{" ".join(spans)}</div></div>')
        js.append(f'  tl.fromTo("#cap-in{gi}", {{scale: 0.86, y: 18, opacity: 0}}, {{scale: 1, y: 0, opacity: 1, duration: 0.26, ease: "back.out(1.7)"}}, {s:.3f});')
        for i in g:
            ws, we = words[i]["s"], words[i]["e"]
            js.append(f'  tl.fromTo("#cap-w{i} .hl", {{scaleX: 0}}, {{scaleX: 1, duration: 0.1, ease: "power3.out"}}, {ws:.3f});')
            js.append(f'  tl.to("#cap-w{i} .t", {{color: "#0b0d1a", "--sk": "#ffd60a", duration: 0.05, ease: "none"}}, {ws:.3f});')
            js.append(f'  tl.to("#cap-w{i} .hl", {{opacity: 0, duration: 0.08, ease: "power2.in"}}, {we:.3f});')
            js.append(f'  tl.to("#cap-w{i} .t", {{color: "#ffffff", "--sk": "#000000", duration: 0.06, ease: "none"}}, {we:.3f});')
        js.append(f'  tl.to("#cap-in{gi}", {{opacity: 0, duration: 0.08, ease: "power2.in"}}, {e - 0.08:.3f});')
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .grp {{ position: absolute; left: 0; width: 100%; top: 872px; height: 120px; display: flex; align-items: center; justify-content: center; overflow: visible; }}
    .in {{ text-align: center; width: 1500px; line-height: 1.05; }}
    .w {{ position: relative; display: inline-block; margin: 0 5px; padding: 3px 12px; }}
    .hl {{ position: absolute; inset: 0; background: #ffd60a; border-radius: 14px; transform-origin: left center; }}
    .t {{ position: relative; font-family: "Inter", sans-serif; font-weight: 900; font-size: 62px; letter-spacing: -0.5px;
          color: #ffffff; --sk: #000000; -webkit-text-stroke: 10px var(--sk); paint-order: stroke fill; }}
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
    bpms = [92, 96, 88, 84, 100, 92]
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

def build(skip_music=False):
    for d in ("assets/lib", "assets/sfx", "assets/tex", "compositions"): os.makedirs(f"{PROJ}/{d}", exist_ok=True)
    for f in ("hyperframes.json", "package.json"): shutil.copy(f"{SRC1}/{f}", f"{PROJ}/{f}")
    json.dump({"id": "hf_long1", "name": "hf_long1", "createdAt": "2026-12-04T12:00:00.000Z"}, open(f"{PROJ}/meta.json", "w"))
    TX = {"jupiter.jpg": "8k_jupiter.jpg", "saturn.jpg": "8k_saturn.jpg", "uranus.jpg": "2k_uranus.jpg", "neptune.jpg": "2k_neptune.jpg", "mercury.jpg": "2k_mercury.jpg",
          "venus.jpg": "2k_venus_atmosphere.jpg", "mars.jpg": "2k_mars.jpg", "saturn_ring.png": "8k_saturn_ring_alpha.png"}
    for dst, src in TX.items(): shutil.copy(f"{TEX}/{src}", f"{PROJ}/assets/tex/{dst}")
    for f in ("earth_day.jpg", "earth_night.jpg", "earth_clouds.jpg", "earth_spec.jpg", "milkyway.jpg", "sun.jpg", "moon.jpg"):
        shutil.copy(f"{ROOT}/hf3_9_fall_into_jupiter/assets/tex/{f}", f"{PROJ}/assets/tex/{f}")
    shutil.copy(f"{SRC1}/assets/lib/three.module.min.js", f"{PROJ}/assets/lib/")
    shutil.copy(f"{ROOT}/lib3d/space_wide.js", f"{PROJ}/assets/lib/space.js")
    shutil.copy(f"{ROOT}/scenes3d/long1_giants.js", f"{PROJ}/assets/scene.js")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{HERE}/voice.wav", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000", f"{PROJ}/assets/voice.wav"], check=True)
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "impact-bass-2.mp3", "sparkle.mp3", "whoosh-short.mp3"): shutil.copy(f"{B.SFX}/{f}", f"{PROJ}/assets/sfx/{f}")
    if not os.path.exists(f"{PROJ}/assets/sfx/wind.wav"): wind_sfx(f"{PROJ}/assets/sfx/wind.wav")
    if not os.path.exists(f"{PROJ}/assets/sfx/rumble.wav"): rumble_sfx(f"{PROJ}/assets/sfx/rumble.wav")
    open(f"{PROJ}/compositions/captions.html", "w").write(captions_html(words, TOTAL))
    if not skip_music or not os.path.exists(f"{PROJ}/assets/music.wav"): music_track(f"{PROJ}/assets/music.wav")

    # ---------------- audio clips
    A = ['<audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="%.2f" data-track-index="3" data-volume="1"></audio>' % TOTAL,
         FX.audio_tag(TOTAL)]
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
    for sid in ("h6", "u11", "n10", "n11"): clip(f"sp_{sid}", "sparkle.mp3", S(sid) + 0.2, 1.2, 0.14)
    clip("sp_lab", "sparkle.mp3", S("u12") + 3.1, 1.2, 0.16); clip("ib_lab1", "impact-bass-2.mp3", S("u12") + 1.35, 1.5, 0.12); clip("ib_lab2", "impact-bass-2.mp3", S("u12") + 2.15, 1.5, 0.12)
    for a, b in (("h5", "h6"), ("s7", "s10"), ("n4", "n8")):
        clip(f"wind_{a}", "wind.wav", S(a) - 0.1, min(14, S(b) - S(a) + 0.4), 0.22 if a != "h5" else 0.16, ' data-fade-out="0.5"')
    clip("ru_cas", "rumble.wav", S("s17") + 1.0, 5.0, 0.3); clip("ru_sl9", "rumble.wav", S("j2f") + 1.4, 7.0, 0.24); clip("im_sl9", "impact-bass-2.mp3", S("j2g") + 0.1, 2.0, 0.14); clip("im_cas", "impact-bass-2.mp3", segs[SI["s18"]]["e"] - 0.6, 2.0, 0.18)

    # ---------------- overlays
    OV, TW = [], []
    def add(eid, cls, s, e, inner, style="", anim="pop"):
        OV.append(f'      <div id="{eid}" class="{cls} clip" data-start="{max(0, s):.3f}" data-duration="{e - max(0, s):.3f}" style="{style}"><div id="{eid}i">{inner}</div></div>')
        TW.append((f"#{eid}i", max(0, s), e, anim))
    for i, (seg, P) in enumerate(zip(segs, SEG)):
        s0, e0 = SHOTS[i]["s"] + 0.08, SHOTS[i]["e"] - 0.02
        if P.get("ttl"):
            inner = P["ttl"].replace("→", Y("→"))
            if P.get("clock"): inner = f'{P["ttl"]} {Y("<span id=clk>0 s</span>")}'
            if P.get("clock2"): inner = f'{P["ttl"]} {Y("<span id=clk2>0 min</span>")}'
            if P.get("clock3"): inner = f'{P["ttl"]} {Y("<span id=clk3>0 min</span>")}'
            add(f"t_{seg['id']}", "ov ttl", s0, e0, inner)
        if P.get("big"): add(f"b_{seg['id']}", "ov big", s0 + 0.25, e0, P["big"])
        if P.get("sub"): add(f"s_{seg['id']}", "ov sub", s0 + 0.35, e0, P["sub"], "top:136px" if not P.get("big") else "top:252px")
        if P.get("pill"): add(f"p_{seg['id']}", "ov ttl", s0, e0, f'<span class="pill">{P["pill"]}</span>')
        if P.get("ttl2"): add(f"t2_{seg['id']}", "ov ttl ttl2", s0 + 1.1, e0, Y(P["ttl2"]), "font-size:82px")
        if seg["id"] in NOTES: add(f"n_{seg['id']}", "ov note", s0, e0, NOTES[seg["id"]], "", "fade")
        if P.get("card"):
            num, name, tag = P["card"]
            OV.append(f'      <div id="card_{name}" class="card clip" data-start="{s0:.3f}" data-duration="{e0 + 0.15 - s0:.3f}"><div class="k">PLANET {num} OF 4</div>'
                      f'<div class="n">{name}</div><div class="tg">{tag}</div><div class="bar" id="bar_{name}"></div></div>')
            TW.append((f"#card_{name}", s0, e0 + 0.15, "card"))
    for sid, (until, title, rows, mx, hi) in CHARTS.items():
        s0, e0 = SHOTS[SI[sid]]["s"] + 0.3, SHOTS[SI[until]]["e"] - 0.05
        rh = "".join(f'<div class="row{" hi" if j == hi else ""}"><div class="lb"><span>{lb}</span><b>{tx}</b></div><div class="tr"><div class="fl" id="fl_{sid}_{j}"></div></div></div>'
                     for j, (lb, v, tx) in enumerate(rows))
        OV.append(f'      <div id="ch_{sid}" class="chart clip" data-start="{s0:.3f}" data-duration="{e0 - s0:.3f}"><h3>{title}</h3>{rh}</div>')
        TW.append((f"#ch_{sid}", s0, e0, "chart:" + json.dumps([[f"#fl_{sid}_{j}", v / mx * 100] for j, (lb, v, tx) in enumerate(rows)])))
    s0, e0 = SHOTS[SI["u8"]]["s"] + 0.4, SHOTS[SI["u8"]]["e"] - 0.05
    OV.append(f'      <div id="spec" class="clip" data-start="{s0:.3f}" data-duration="{e0 - s0:.3f}"><div class="strip"><div class="eat" id="eat"></div></div>'
              f'<div class="lb"><span>SUNLIGHT IN</span><span class="r">RED ABSORBED BY METHANE</span></div></div>')
    TW.append(("#spec", s0, e0, "spec"))
    p0, p1 = S("j1") - 0.05, segs[SI["n13"]]["e"]
    prog = "".join(f'<span id="pg{j}">{n}</span>' for j, (c, n) in enumerate(CHAPTERS[1:5]))
    OV.append(f'      <div id="prog" class="clip" data-start="{p0:.3f}" data-duration="{p1 - p0:.3f}">{prog}</div>')

    js = []
    for sel, s, e, anim in TW:
        if anim == "pop":
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, filter: "blur(10px)", scale: 0.92 }}, {{ opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.3, ease: "expo.out" }}, {s:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, filter: "blur(8px)", duration: 0.15, ease: "power3.in" }}, {e - 0.17:.3f});')
        elif anim == "fade":
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.4 }}, {s:.3f}); tl.to("{sel}", {{ opacity: 0, duration: 0.2 }}, {e - 0.22:.3f});')
        elif anim == "card":
            n = sel.split("_")[1]
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, x: -80 }}, {{ opacity: 1, x: 0, duration: 0.45, ease: "expo.out" }}, {s:.3f});')
            js.append(f'      tl.fromTo("#bar_{n}", {{ width: 0 }}, {{ width: 420, duration: 0.9, ease: "power3.out" }}, {s + 0.15:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, x: -40, duration: 0.25, ease: "power2.in" }}, {e - 0.27:.3f});')
        elif anim.startswith("chart:"):
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "expo.out" }}, {s:.3f});')
            for j, (fs, pct) in enumerate(json.loads(anim[6:])):
                js.append(f'      tl.fromTo("{fs}", {{ width: "0%" }}, {{ width: "{pct:.1f}%", duration: 0.9, ease: "power3.out" }}, {s + 0.2 + 0.35 * j:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, duration: 0.2 }}, {e - 0.22:.3f});')
        elif anim == "spec":
            js.append(f'      tl.fromTo("{sel}", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "expo.out" }}, {s:.3f});')
            js.append(f'      tl.fromTo("#eat", {{ width: 0 }}, {{ width: 230, duration: 1.0, ease: "power2.inOut" }}, {s + 1.6:.3f});')
            js.append(f'      tl.to("{sel}", {{ opacity: 0, duration: 0.2 }}, {e - 0.22:.3f});')
    js.append(f'      tl.fromTo("#prog", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.5 }}, {p0 + 1.5:.3f});')
    for j, (c, n) in enumerate(CHAPTERS[1:5]):
        a = S(c) - 0.05; b = S(CHAPTERS[j + 2][0]) - 0.05
        js.append(f'      tl.to("#pg{j}", {{ color: "#0b0d1a", backgroundColor: "#ffd60a", duration: 0.2 }}, {a:.3f}); tl.to("#pg{j}", {{ color: "rgba(255,255,255,.75)", backgroundColor: "rgba(0,0,0,.35)", duration: 0.2 }}, {b:.3f});')
    # camera feel: gentle push on every cut, punch + flash + shake on the twists and the entry hits
    js.append('      tl.fromTo("#stage", { scale: 1.08 }, { scale: 1, duration: 1.4, ease: "power2.out" }, 0);')
    big = {round(S(p) - 0.05, 3) for p in PAY.values()}
    for c in cuts[1:]:
        b = round(c, 3) in big
        js.append(f'      tl.fromTo("#stage", {{ scale: {1.06 if b else 1.022} }}, {{ scale: 1, duration: {0.7 if b else 0.4}, ease: "power3.out", immediateRender: false }}, {c:.3f});')
    for p in PAY.values(): js.append(f'      tl.fromTo("#flash", {{ opacity: 0.5 }}, {{ opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }}, {S(p):.3f});')
    for at, amp in [(S(p), 18) for p in PAY.values()] + [(S(h) + 0.4, 14) for h in HIT.values()] + [(segs[SI["s18"]]["e"] - 0.6, 20)]:
        rng = np.random.default_rng(int(at * 100)); x = at; a = amp
        for _ in range(10):
            dx, dy = rng.uniform(-1, 1, 2) * a
            js.append(f'      tl.to("#stage", {{ x: {dx:.1f}, y: {dy:.1f}, scale: 1.05, duration: 0.045, ease: "none", immediateRender: false }}, {x:.3f});'); x += 0.045; a *= 0.78
        js.append(f'      tl.to("#stage", {{ x: 0, y: 0, scale: 1, duration: 0.3, ease: "power2.out", immediateRender: false }}, {x:.3f});')

    EXTRA = """
      <svg id="path" data-layout-ignore width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;opacity:0">
        <line id="pl" x1="0" y1="0" x2="0" y2="0" stroke="#ffd60a" stroke-width="5" stroke-dasharray="14 10"/></svg>
      """ + "".join(f'<div id="lab{j}" class="lab3d" data-layout-ignore></div>' for j in range(1, 7)) + """
      <div id="hud" data-layout-ignore>DEPTH <b id="hz">0</b> km<br>PRESSURE <b id="hp">1</b> bar<br>TEMP <b id="ht">−108</b> °C</div>
      <div id="trench" data-layout-ignore>MARIANA TRENCH ≈ 1,086 bar</div>
      <div id="visor" data-layout-ignore><div class="vg"></div><div class="c c1"></div><div class="c c2"></div><div class="c c3"></div><div class="c c4"></div>
        <div class="vs">SUIT INTEGRITY <b id="vi">100</b>%</div></div>"""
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
      <div id="flash" data-layout-ignore></div>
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
    json.dump({"cuts": cuts, "shots": SHOTS, "total": TOTAL}, open(f"{HERE}/shots.json", "w"), indent=0)
    print("built", PROJ, "total", TOTAL, "shots", len(SHOTS))

if __name__ == "__main__": build(skip_music="--skip-music" in sys.argv)
