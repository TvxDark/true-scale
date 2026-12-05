"""Cut vertical Shorts (1080x1920) out of the finished long video.
   The 16:9 footage sits in the middle (4:3 centre crop, so the burned-in captions stay), over a blurred copy of itself,
   with a hook title on top and a pointer to the full video below. Text is drawn by Chromium (Playwright) as a PNG.

    python3 long1/shorts_from_long.py            # all three
    python3 long1/shorts_from_long.py rings      # one
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = f"{ROOT}/final_long/long1_giants.mp4"; OUT = f"{ROOT}/final_long/shorts"; os.makedirs(OUT, exist_ok=True)
SEG = {s["id"]: s for s in json.load(open(f"{HERE}/segs.json"))}
IDS = [s["id"] for s in json.load(open(f"{HERE}/segs.json"))]


def span(a, b):
    """from the start of segment a to the start of the segment after b (keeps b's trailing pause)"""
    i = IDS.index(b); e = SEG[IDS[i + 1]]["s"] if i + 1 < len(IDS) else SEG[b]["e"]
    return SEG[a]["s"] - 0.06, e


Y = lambda s: f'<span class="y">{s}</span>'
SHORTS = {
    "rings": dict(clips=[span("s2", "s5c")], top=["SATURN'S RINGS", Y("ARE DYING")]),
    "diamonds": dict(clips=[span("u9", "u12"), span("n10", "n11")], top=[f"IT RAINS {Y('DIAMONDS')}", "ON 2 PLANETS"]),
    "worst": dict(clips=[span("o1", "o3")], top=["WHICH PLANET", f"KILLS YOU {Y('WORST?')}"], cw=1920),
}

PANEL_C = 1005  # vertical centre of the footage panel (1080 wide; height from the crop width)

HTML = """<html><head><style>
body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Inter,'Arial Black',sans-serif;overflow:hidden}
.top{position:absolute;left:0;right:0;top:250px;text-align:center;color:#fff;font-weight:900;font-size:104px;line-height:1.02;letter-spacing:-2px;
  -webkit-text-stroke:10px #000;paint-order:stroke fill;text-shadow:0 8px 30px #000c}
.y{color:#FFD60A}
.panel{position:absolute;left:0;top:%(py)dpx;width:1080px;height:%(ph)dpx;box-shadow:0 0 0 4px #ffffff22,0 30px 80px #000}
.bot{position:absolute;left:0;right:0;top:%(by)dpx;text-align:center}
.pill{display:inline-block;padding:18px 36px;border-radius:60px;background:#ff2d20;color:#fff;font-weight:900;font-size:46px;letter-spacing:-.5px;
  box-shadow:0 8px 0 #9e130a,0 12px 40px #000b}
.wm{position:absolute;top:166px;right:40px;padding:8px 20px;border-radius:40px;background:#0008;color:#ffffffeb;font-weight:800;font-size:32px}
.wm i{display:inline-block;width:12px;height:12px;border-radius:50%%;background:#FFD60A;margin-right:10px;vertical-align:middle}
</style></head><body>
<div class="wm"><i></i>@TrueScale-HQ</div>
<div class="top">%(top)s</div><div class="panel"></div>
<div class="bot"><div class="pill">FULL 8-MIN VIDEO ON MY CHANNEL</div></div>
</body></html>"""

SHOOT = """const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(fs.readFileSync(process.argv[2], 'utf8')); await p.waitForTimeout(300);
  await p.screenshot({ path: process.argv[3], omitBackground: true }); await b.close(); })();"""


def run(cmd): subprocess.run(cmd, check=True)


def make(key):
    S = SHORTS[key]; tmp = f"{OUT}/_{key}"; os.makedirs(tmp, exist_ok=True)
    cw = S.get("cw", 1440); ph = round(1080 * 1080 / cw / 2) * 2; py = PANEL_C - ph // 2
    open(f"{tmp}/o.html", "w").write(HTML % dict(py=py, ph=ph, by=max(py + ph + 70, 1480), top="<br>".join(S["top"])))
    open(f"{tmp}/shoot.js", "w").write(SHOOT)
    run(["node", f"{tmp}/shoot.js", f"{tmp}/o.html", f"{tmp}/o.png"])
    # cut the clips (frame-accurate re-encode), short audio fades so the joins don't click
    parts = []
    for i, (a, b) in enumerate(S["clips"]):
        d = b - a; f = f"{tmp}/c{i}.mkv"; parts.append(f)
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-i", SRC, "-t", f"{d:.3f}",
             "-af", f"afade=t=in:d=0.04,afade=t=out:st={d - 0.06:.3f}:d=0.06", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "pcm_s16le", f])
    open(f"{tmp}/list.txt", "w").write("".join(f"file '{p}'\n" for p in parts))
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{tmp}/list.txt", "-c", "copy", f"{tmp}/joined.mkv"])
    fc = ("[0:v]split[a][b];"
          "[a]scale=-2:480,crop=270:480,boxblur=18:2,eq=brightness=-0.18:saturation=1.2,scale=1080:1920[bg];"
          f"[b]crop={cw}:1080:{(1920 - cw) // 2}:0,scale=1080:{ph}:flags=lanczos[fg];"
          f"[bg][fg]overlay=0:{py}[v1];[v1][1:v]overlay=0:0,format=yuv420p[v]")
    out = f"{OUT}/short_{key}.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", f"{tmp}/joined.mkv", "-i", f"{tmp}/o.png", "-filter_complex", fc,
         "-map", "[v]", "-map", "0:a", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000",
         "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-r", "30", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])
    print(key, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True).stdout.strip())


for k in (sys.argv[1:] or SHORTS): make(k)
