"""Build a HyperFrames project per Short: plate video (scale animation, no captions) + voice +
kinetic captions + sound design. Then `npx hyperframes check/render` in each hf_<key>/ dir.

    python3 build_hf.py 1_mini_moon      # or: all
"""
import json, os, shutil, subprocess, sys, glob, html
import render as R

HERE = os.path.dirname(os.path.abspath(__file__))
SFX = os.environ.get("TRUESCALE_SFX") or os.path.join(HERE, "sfx")
if not os.path.exists(os.path.join(SFX, "whoosh.mp3")):  # first run: synthesise the original SFX set
    import subprocess as _sp; _sp.run([sys.executable, os.path.join(HERE, "sfx_synth.py")], check=True)
PAYOFF = {"1_mini_moon": "So enjoy", "2_voyager": "And your message", "3_apophis": "Will it",
          "4_sunspot": "So next", "5_humans_vanish": "But plastic", "6_fortnite_sun": "So who"}
FRAME = 1 / 30

def scenes_for(key):
    words = json.load(open(f"{HERE}/audio/{key}.words.json"))
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{HERE}/audio/{key}.wav"]))
    total = round(dur + 0.4, 2)
    sc = R.resolve(words, R.VIDEOS[key](words), total)
    return words, total, [s for s, e, fn in sc]

def payoff_time(words, key):
    k = [R.norm(x) for x in PAYOFF[key].split()]
    for i in range(len(words)):
        if all(i + j < len(words) and R.norm(words[i + j]["w"]).startswith(x) for j, x in enumerate(k)):
            return max(0, words[i]["s"] - 0.1)

def captions_html(words, total):
    groups = R.caption_chunks(words)
    out, js = [], []
    for gi, g in enumerate(groups):
        s = max(0.15, words[g[0]]["s"] - 0.05)
        nxt = words[groups[gi + 1][0]]["s"] - 0.05 if gi + 1 < len(groups) else total
        e = min(words[g[-1]]["e"] + 0.35, nxt)
        spans = []
        for i in g:
            spans.append(f'<span class="w" id="cap-w{i}"><span class="hl"></span><span class="t">{html.escape(words[i]["w"].upper())}</span></span>')
        out.append(f'    <div class="grp clip" id="cap-g{gi}" data-start="{s:.3f}" data-duration="{e - s:.3f}"><div class="in" id="cap-in{gi}">{" ".join(spans)}</div></div>')
        js.append(f'  tl.fromTo("#cap-in{gi}", {{scale: 0.82, y: 26}}, {{scale: 1, y: 0, duration: 0.32, ease: "back.out(1.7)"}}, {s:.3f});')
        js.append(f'  tl.fromTo("#cap-in{gi}", {{opacity: 0}}, {{opacity: 1, duration: 0.08, ease: "none"}}, {s:.3f});')
        for i in g:
            ws, we = words[i]["s"], words[i]["e"]
            js.append(f'  tl.fromTo("#cap-w{i} .hl", {{scaleX: 0}}, {{scaleX: 1, duration: 0.12, ease: "power3.out"}}, {ws:.3f});')
            js.append(f'  tl.to("#cap-w{i} .t", {{color: "#0b0d1a", "--sk": "#ffd60a", duration: 0.06, ease: "none"}}, {ws:.3f});')
            js.append(f'  tl.to("#cap-w{i} .hl", {{opacity: 0, duration: 0.1, ease: "power2.in"}}, {we:.3f});')
            js.append(f'  tl.to("#cap-w{i} .t", {{color: "#ffffff", "--sk": "#000000", duration: 0.08, ease: "none"}}, {we:.3f});')
        js.append(f'  tl.to("#cap-in{gi}", {{opacity: 0, duration: 0.1, ease: "power2.in"}}, {e - 0.1:.3f});')
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .grp {{ position: absolute; left: 0; width: 100%; top: 1040px; height: 170px; display: flex; align-items: center; justify-content: center; overflow: visible; }}
    .in {{ text-align: center; width: 940px; line-height: 1.05; }}
    .w {{ position: relative; display: inline-block; margin: 0 6px; padding: 4px 14px; }}
    .hl {{ position: absolute; inset: 0; background: #ffd60a; border-radius: 18px; transform-origin: left center; }}
    .t {{ position: relative; font-family: "Inter", sans-serif; font-weight: 900; font-size: 78px; letter-spacing: -1px;
          color: #ffffff; --sk: #000000; -webkit-text-stroke: 12px var(--sk); paint-order: stroke fill; }}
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

def build(key):
    words, total, cuts = scenes_for(key)
    pay = payoff_time(words, key)
    proj = f"{HERE}/hf_{key}"
    if not os.path.exists(f"{proj}/hyperframes.json"):
        subprocess.run(["npx", "hyperframes", "init", f"hf_{key}", "--example", "blank", "--resolution", "portrait", "--skip-transcribe",
                        "--non-interactive", "--skip-skills", "--skill=hyperframes"], cwd=HERE, check=True, capture_output=True)
    for f in glob.glob(f"{proj}/*.wav") + glob.glob(f"{proj}/transcript.json"): os.remove(f)
    os.makedirs(f"{proj}/assets/sfx", exist_ok=True); os.makedirs(f"{proj}/compositions", exist_ok=True)
    # plate without captions
    env = dict(os.environ, NOCAP="1", OUTDIR=f"{proj}/assets")
    if not os.path.exists(f"{proj}/assets/plate.mp4"):
        subprocess.run([sys.executable, f"{HERE}/render.py", key], env=env, check=True)
    os.replace(f"{proj}/assets/{key}.mp4", f"{proj}/assets/plate.mp4") if os.path.exists(f"{proj}/assets/{key}.mp4") else None
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{HERE}/audio/{key}.wav", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000", f"{proj}/assets/voice.wav"], check=True)
    for f in ("whoosh.mp3", "whoosh-cinematic.mp3", "riser.mp3", "impact-bass-1.mp3", "pop.mp3"):
        shutil.copy(f"{SFX}/{f}", f"{proj}/assets/sfx/{f}")
    open(f"{proj}/compositions/captions.html", "w").write(captions_html(words, total))

    audio, cam = [], []
    z = 10
    for i, c in enumerate(cuts[1:], 1):
        if abs(c - pay) < 0.05: continue  # payoff gets the impact instead
        if i % 2:
            audio.append(f'<audio id="sfx-wh{i}" class="clip" src="assets/sfx/whoosh.mp3" data-start="{max(0, c - 0.065 + FRAME):.3f}" data-duration="0.57" data-track-index="{z}" data-volume="0.35"></audio>')
        else:  # second take: the opening of the cinematic whoosh
            audio.append(f'<audio id="sfx-wh{i}" class="clip" src="assets/sfx/whoosh-cinematic.mp3" data-media-start="0.2" data-start="{max(0, c - 0.28 + FRAME):.3f}" data-duration="0.7" data-fade-out="0.2" data-track-index="{z}" data-volume="0.3"></audio>')
        z += 1
    for c in [c for c in cuts[1:] if abs(c - pay) >= 0.05]:  # punch-in on every cut: arrives slightly large, settles
        cam.append(f'  tl.fromTo("#cam", {{scale: 1.07}}, {{scale: 1, duration: 0.55, ease: "expo.out", immediateRender: false}}, {c:.3f});')
    rs = max(0, pay - 2.6)
    audio.append(f'<audio id="sfx-riser" class="clip" src="assets/sfx/riser.mp3" data-media-start="{3.65 - (pay - rs):.2f}" data-start="{rs:.3f}" data-duration="{pay - rs:.3f}" data-fade-in="0.8" data-track-index="{z}" data-volume="0.08"></audio>')
    audio.append(f'<audio id="sfx-impact" class="clip" src="assets/sfx/impact-bass-1.mp3" data-start="{max(0, pay - 0.045 + FRAME):.3f}" data-duration="2.1" data-track-index="{z + 1}" data-volume="0.22"></audio>')
    cam.append(f'  tl.fromTo("#cam", {{scale: 1.14}}, {{scale: 1, duration: 0.8, ease: "expo.out", immediateRender: false}}, {pay:.3f});')
    cam.append(f'  tl.fromTo("#flash", {{opacity: 0.55}}, {{opacity: 0, duration: 0.35, ease: "power2.out", immediateRender: false}}, {pay:.3f});')

    index = f"""<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #06081a; }}
      #cam {{ position: absolute; inset: 0; transform-origin: 50% 40%; }}
      #plate {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: contain; }}
      #flash {{ position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1080" data-height="1920">
      <div id="cam">
        <video id="plate" class="clip" src="assets/plate.mp4" data-start="0" data-duration="{total}" data-track-index="1" muted playsinline></video>
      </div>
      <div id="flash" data-layout-ignore></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{total}"
           data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index: 5"></div>
      <audio id="voice" class="clip" src="assets/voice.wav" data-start="0" data-duration="{total - 0.4:.2f}" data-track-index="3" data-volume="1"></audio>
      {chr(10) + '      '.join(audio)}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join(cam)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
"""
    open(f"{proj}/index.html", "w").write(index)
    print(key, "built", total, "s; cuts", [round(c, 2) for c in cuts], "payoff", round(pay, 2))

if __name__ == "__main__":
    for k in (list(R.VIDEOS) if sys.argv[1] == "all" else [sys.argv[1]]): build(k)
