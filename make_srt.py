"""Write English subtitles (SRT) for a long video from the voice's word timings: one or two short lines per caption.
   usage: python3 make_srt.py long3 long3_fall_en.srt"""
import re
import json, os
import sys
ROOT = os.path.dirname(os.path.abspath(__file__)); NAME, OUTF = sys.argv[1], sys.argv[2]; HERE = f"{ROOT}/{NAME}"
W = json.load(open(f"{HERE}/words.json"))
for i in range(len(W) - 2, -1, -1):                   # glue "1." + "3" back into "1.3"
    if re.fullmatch(r"\d+\.", W[i]["w"]) and re.match(r"\d", W[i + 1]["w"]):
        W[i] = dict(W[i], w=W[i]["w"] + W[i + 1]["w"], e=W[i + 1]["e"]); del W[i + 1]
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
    t = re.sub(r"(\d)\. (\d)", r"\1.\2", t)  # "1. 3 million" -> "1.3 million"
    out.append(f"{n}\n{ts(s)} --> {ts(end)}\n{t}\n")
open(f"{ROOT}/final_long/{OUTF}", "w").write("\n".join(out)); print(len(cues), "cues")
