"""Placeholder timing for previewing a scene before the voice exists: python3 fake_timing.py DIR  ->  DIR/_fake/{voice.wav,segs.json,words.json}"""
import sys, os, json, importlib.util, wave
d = sys.argv[1].strip("/"); out = f"{d}/_fake"; os.makedirs(out, exist_ok=True)
sp = importlib.util.spec_from_file_location("plan", f"{d}/plan.py"); P = importlib.util.module_from_spec(sp); sp.loader.exec_module(P)
t = 0.35; segs = []; words = []
for si, s in enumerate(P.SEG):
    if s.get("card") and si: t += 0.45
    s0 = t; toks = s["say"].split()
    for tok in toks: dd = 0.12 + 0.045 * len(tok); words.append({"w": tok, "s": round(t, 3), "e": round(t + dd, 3), "seg": si}); t += dd + 0.03
    t += 0.38 + s.get("pause", 0); segs.append({"id": s["id"], "s": round(s0, 3), "e": round(t, 3)})
wf = wave.open(f"{out}/voice.wav", "wb"); wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(24000); wf.writeframes(b"\0\0" * int((t + 0.8) * 24000)); wf.close()
json.dump(segs, open(f"{out}/segs.json", "w")); json.dump(words, open(f"{out}/words.json", "w")); print(out, round(t, 1), "s")
