"""Write English subtitles (SRT) for long video #2 from the voice's word timings: one or two short lines per caption."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
W = json.load(open(f"{HERE}/words.json"))
def ts(x): h, r = divmod(x, 3600); m, s = divmod(r, 60); return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}"
cues, cur = [], []
for i, w in enumerate(W):
    cur.append(w); txt = " ".join(x["w"] for x in cur)
    nxt = W[i + 1] if i + 1 < len(W) else None
    if not nxt or len(txt) > 64 or w["w"].endswith((".", "?", "!")) or nxt["seg"] != w["seg"] or nxt["s"] - w["e"] > 0.6:
        cues.append((cur[0]["s"], w["e"], txt)); cur = []
out = []
for n, (s, e, t) in enumerate(cues, 1):
    if len(t) > 38:                                    # break long cues into two balanced lines
        ws = t.split(); best = min(range(1, len(ws)), key=lambda k: abs(len(" ".join(ws[:k])) - len(" ".join(ws[k:]))))
        t = " ".join(ws[:best]) + "\n" + " ".join(ws[best:])
    end = min(e + 0.15, cues[n][0] - 0.01) if n < len(cues) else e + 0.15
    out.append(f"{n}\n{ts(s)} --> {ts(end)}\n{t}\n")
open(f"{ROOT}/final_long/long2_rings_en.srt", "w").write("\n".join(out)); print(len(cues), "cues")
