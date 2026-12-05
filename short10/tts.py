# per-clause Kokoro TTS for a Short: writes voice.wav, words.json, segs.json next to plan.py
import sys, os, re, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from plan import SEG
from kokoro_onnx import Kokoro
K = Kokoro(sys.argv[1] + "/kokoro.onnx", sys.argv[1] + "/voices.bin")
VOICE, SPEED, sr = "af_heart", 1.1, 24000
audio = [np.zeros(int(0.1 * sr))]; t = 0.1; words = []; segs = []
for si, s in enumerate(SEG):
    s0 = t
    clauses = [c.strip() for c in re.findall(r'[^.,?!]+[.,?!]?', s["say"]) if c.strip()]
    for ci, c in enumerate(clauses):
        a, _ = K.create(c, voice=VOICE, speed=SPEED, lang="en-us")
        nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240):nz[-1] + 480]
        d = len(a) / sr; toks = c.split(); w = np.array([len(x) + 2 for x in toks], float); w /= w.sum(); c0 = t
        for tok, f in zip(toks, w): words.append({"w": tok, "s": round(c0, 3), "e": round(c0 + f * d, 3), "seg": si}); c0 += f * d
        gap = 0.0 if ci == len(clauses) - 1 else (0.22 if c.endswith(('.', '?', '!')) else 0.08)
        audio += [a, np.zeros(int(gap * sr))]; t += d + gap
    gap = 0.26 if s["say"].endswith(('.', '?', '!')) else 0.08
    audio.append(np.zeros(int(gap * sr))); t += gap
    segs.append({"id": s["id"], "s": round(s0, 3), "e": round(t, 3)})
full = np.concatenate(audio + [np.zeros(int(0.6 * sr))])
sf.write(f"{HERE}/voice.wav", full, sr)
json.dump(words, open(f"{HERE}/words.json", "w")); json.dump(segs, open(f"{HERE}/segs.json", "w"), indent=0)
print("total %.1f s, %d words, %d segs" % (len(full) / sr, len(words), len(segs)))
