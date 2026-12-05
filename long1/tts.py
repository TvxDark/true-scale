# per-clause Kokoro TTS for the long video: writes voice.wav, words.json, segs.json
import sys, re, json, numpy as np, soundfile as sf
sys.path.insert(0, sys.argv[1]); from plan import SEG
from kokoro_onnx import Kokoro
K = Kokoro(sys.argv[2] + "/kokoro.onnx", sys.argv[2] + "/voices.bin")
out = sys.argv[1]; sr = 24000; SPEED = 1.05
audio = [np.zeros(int(0.35 * sr))]; t = 0.35; words = []; segs = []
for si, s in enumerate(SEG):
    if s.get("card") and si: audio.append(np.zeros(int(0.45 * sr))); t += 0.45
    s0 = t
    clauses = [c.strip() for c in re.findall(r'[^.,?!]+[.,?!]?', s["say"]) if c.strip()]
    for ci, c in enumerate(clauses):
        a, _ = K.create(c, voice="af_heart", speed=SPEED, lang="en-us")
        nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240):nz[-1] + 480]
        d = len(a) / sr; toks = c.split(); w = np.array([len(x) + 2 for x in toks], float); w /= w.sum(); c0 = t
        for tok, f in zip(toks, w): words.append({"w": tok, "s": round(c0, 3), "e": round(c0 + f * d, 3), "seg": si}); c0 += f * d
        gap = 0.0 if ci == len(clauses) - 1 else (0.3 if c.endswith(('.', '?', '!')) else 0.12)
        audio += [a, np.zeros(int(gap * sr))]; t += d + gap
    gap = 0.38 if s["say"].endswith(('.', '?', '!')) else 0.14
    audio.append(np.zeros(int(gap * sr))); t += gap
    segs.append({"id": s["id"], "s": round(s0, 3), "e": round(t, 3)})
full = np.concatenate(audio + [np.zeros(int(0.8 * sr))])
sf.write(f"{out}/voice.wav", full, sr)
json.dump(words, open(f"{out}/words.json", "w")); json.dump(segs, open(f"{out}/segs.json", "w"), indent=0)
print("total %.1f s, %d words, %d segs" % (len(full) / sr, len(words), len(segs)))
