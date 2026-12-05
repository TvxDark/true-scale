# Natural voice for the long video with Chatterbox TTS (free, MIT, runs on CPU), checked word-by-word with Whisper.
# Writes voice.wav, words.json, segs.json (same format as tts.py / Kokoro) and say.json (the text of every segment).
# Per segment: ex / cfg = Chatterbox emotion (exaggeration, cfg_weight), pause = extra silence after it (s).
# Usage: python long1/tts_cb.py long1 [OLD_DIR]   (needs: pip install chatterbox-tts faster-whisper "setuptools<81")
# With OLD_DIR (a copy of an earlier voice.wav, words.json, segs.json, say.json), segments whose text did not change
# are copied from the old voice, so only new or edited lines are spoken again.
import sys, re, json, zlib, difflib, numpy as np, torch, soundfile as sf
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel

out = sys.argv[1]; sys.path.insert(0, out); from plan import SEG
old = sys.argv[2] if len(sys.argv) > 2 else None
torch.set_num_threads(4)
TTS = ChatterboxTTS.from_pretrained(device="cpu"); SR = TTS.sr
ASR = WhisperModel("base.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " ")).split()

OV = OS = OW = OSAY = None
if old:
    OV, osr = sf.read(f"{old}/voice.wav", dtype="float32"); assert osr == SR
    OS = {s["id"]: (i, s) for i, s in enumerate(json.load(open(f"{old}/segs.json")))}
    OW = json.load(open(f"{old}/words.json")); OSAY = json.load(open(f"{old}/say.json"))


def say(text, seed, ex=0.55, cfg=0.5):
    torch.manual_seed(seed)
    a = TTS.generate(text, exaggeration=ex, cfg_weight=cfg).squeeze(0).numpy()
    nz = np.where(np.abs(a) > 0.012)[0]
    return a[max(0, nz[0] - int(0.01 * SR)):nz[-1] + int(0.06 * SR)] if len(nz) else a


def check(a, text):
    sf.write("/tmp/_cb.wav", a, SR)
    segs, _ = ASR.transcribe("/tmp/_cb.wav", word_timestamps=True, language="en")
    ws = [w for s in segs for w in s.words]
    score = difflib.SequenceMatcher(None, norm(text), norm(" ".join(w.word for w in ws))).ratio()
    return score, ws


def voiced_rms(a):
    v = a[np.abs(a) > 0.02]
    return float(np.sqrt(np.mean(v ** 2))) if len(v) else 0.0


audio = [np.zeros(int(0.35 * SR), np.float32)]; t = 0.35; words = []; segs = []; worst = []; fresh = []
for si, s in enumerate(SEG):
    if s.get("card") and si: audio.append(np.zeros(int(0.45 * SR), np.float32)); t += 0.45
    s0 = t
    if old and s["id"] in OS and OSAY.get(s["id"]) == s["say"]:          # unchanged: reuse the old take
        oi, os_ = OS[s["id"]]; piece = OV[int(round(os_["s"] * SR)):int(round(os_["e"] * SR))]
        for w_ in OW:
            if w_["seg"] == oi: words.append({"w": w_["w"], "s": round(w_["s"] - os_["s"] + s0, 3), "e": round(w_["e"] - os_["s"] + s0, 3), "seg": si})
        audio.append(piece); t += len(piece) / SR
        segs.append({"id": s["id"], "s": round(s0, 3), "e": round(t, 3)}); print(f"{s['id']:5s} reused {len(piece) / SR:5.2f}s", flush=True)
        continue
    sents = [c.strip() for c in re.findall(r"[^.?!]+[.?!]?", s["say"]) if c.strip()]
    for ci, c in enumerate(sents):
        best = None
        base = 1000 * si + 10 * ci if not old else zlib.crc32(f"{s['id']}|{c}".encode()) % 1000000
        for tryn in range(4):
            a = say(c, base + tryn, s.get("ex", 0.55), s.get("cfg", 0.5)); sc, ws = check(a, c)
            if best is None or sc > best[0]: best = (sc, a, ws)
            if sc >= 0.93 and len(a) / SR < 0.7 * len(c.split()) + 1.5: break
        sc, a, ws = best; d = len(a) / SR
        if sc < 0.93: worst.append((s["id"], round(sc, 2), c))
        toks = c.split()
        # word times: Whisper's when the word count lines up, otherwise spread by word length
        if len(ws) == len(toks):
            for tok, w in zip(toks, ws): words.append({"w": tok, "s": round(t + max(0, w.start), 3), "e": round(t + min(d, w.end), 3), "seg": si})
        else:
            wl = np.array([len(x) + 2 for x in toks], float); wl /= wl.sum(); c0 = t
            for tok, f in zip(toks, wl): words.append({"w": tok, "s": round(c0, 3), "e": round(c0 + f * d, 3), "seg": si}); c0 += f * d
        gap = 0.0 if ci == len(sents) - 1 else 0.28
        fresh.append(len(audio)); audio += [a.astype(np.float32), np.zeros(int(gap * SR), np.float32)]; t += d + gap
        print(f"{s['id']:5s} {sc:.2f} {d:5.2f}s  {c[:60]}", flush=True)
    gap = (0.38 if s["say"].endswith((".", "?", "!")) else 0.14) + s.get("pause", 0)
    audio.append(np.zeros(int(gap * SR), np.float32)); t += gap
    segs.append({"id": s["id"], "s": round(s0, 3), "e": round(t, 3)})
if old and fresh:                                                      # match new takes to the old, already-normalised level
    ref = voiced_rms(OV); cur = voiced_rms(np.concatenate([audio[i] for i in fresh])); g = ref / max(cur, 1e-6)
    for i in fresh: audio[i] = audio[i] * g
    print(f"level match gain {g:.3f}")
full = np.concatenate(audio + [np.zeros(int(0.8 * SR), np.float32)]).astype(np.float32)
full /= max(1e-6, np.abs(full).max() / 0.89)
sf.write(f"{out}/voice.wav", full, SR)
json.dump(words, open(f"{out}/words.json", "w")); json.dump(segs, open(f"{out}/segs.json", "w"), indent=0)
json.dump({s["id"]: s["say"] for s in SEG}, open(f"{out}/say.json", "w"), indent=0)
print("total %.1f s, %d words, %d segs" % (len(full) / SR, len(words), len(segs)))
print("LOW SCORES:", worst)
