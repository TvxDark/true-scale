import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K = Kokoro("/home/user/kokoro/kokoro.onnx", "/home/user/kokoro/voices.bin")
LINES = ["Milo found a wallet on the street.", "Inside? Ten thousand dollars.", "He looked around. Nobody saw him.", "Except the man standing right behind him."]
sr = 24000; t = 0.25; audio = [np.zeros(int(0.25 * sr))]; words = []; segs = []
for i, line in enumerate(LINES):
    a, _ = K.create(line, voice="am_michael", speed=1.08, lang="en-us")
    nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - 240):nz[-1] + 480]
    d = len(a) / sr; toks = line.split(); w = np.array([len(x) + 2 for x in toks], float); w /= w.sum(); c0 = t
    for tok, f in zip(toks, w): words.append({"w": tok, "s": round(c0, 3), "e": round(c0 + f * d, 3)}); c0 += f * d
    segs.append({"s": round(t, 3), "e": round(t + d, 3)})
    gap = 0.35; audio += [a, np.zeros(int(gap * sr))]; t += d + gap
full = np.concatenate(audio + [np.zeros(int(1.0 * sr))])
sf.write("voice.wav", full, sr)
json.dump({"words": words, "segs": segs, "total": len(full) / sr}, open("timing.json", "w"), indent=1)
print(len(full) / sr, segs)
