import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = Kokoro("/home/user/kokoro/kokoro.onnx", "/home/user/kokoro/voices.bin")
LINES = ["In the 1800s, people had one huge fear.", "Being buried alive.", "So inventors built coffins with a bell on top.",
         "Wake up underground? Just pull the string.", "Someone hears the bell, and digs you out.", "There was just one problem.",
         "There's no record it ever saved anyone."]
sr = 24000; t = 0.15; audio = [np.zeros(int(0.15 * sr))]; words = []; segs = []
for i, line in enumerate(LINES):
    a, _ = K.create(line, voice="am_puck", speed=1.12, lang="en-us")
    nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 200):nz[-1] + 400]
    d = len(a) / sr; toks = line.split(); w = np.array([len(x) + 2 for x in toks], float); w /= w.sum(); c0 = t
    for tok, f in zip(toks, w): words.append({"w": tok, "s": round(c0, 3), "e": round(c0 + f * d, 3)}); c0 += f * d
    segs.append({"s": round(t, 3), "e": round(t + d, 3)})
    gap = 0.5 if i == 5 else 0.18; audio += [a, np.zeros(int(gap * sr))]; t += d + gap
full = np.concatenate(audio + [np.zeros(int(1.2 * sr))])
sf.write("voice.wav", full, sr)
json.dump({"words": words, "segs": segs, "total": len(full) / sr}, open("timing.json", "w"), indent=1)
print(round(len(full) / sr, 2), [ (s['s'], s['e']) for s in segs])
