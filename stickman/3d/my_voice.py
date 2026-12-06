# Voice-over in YOUR cloned voice (Chatterbox, MIT licence = OK for monetized videos).
# Writes voice.wav + timing.json (word timings) in the same format tts.py makes,
# so shots.py / assemble.py work unchanged.
#
# setup once:  uv venv -p 3.11 cbx && . cbx/bin/activate && uv pip install chatterbox-tts faster-whisper soundfile
# usage (inside the venv):  python my_voice.py <your_reference.wav> <script.txt> [out_dir] [--speed 1.1]
#   your_reference.wav : 10-30 s of you talking, clean (no music, no echo), one take
#   script.txt         : one line per sentence/shot
import sys, os, json, re, argparse
import numpy as np, soundfile as sf, torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS

ap = argparse.ArgumentParser()
ap.add_argument('ref'); ap.add_argument('script'); ap.add_argument('out', nargs='?', default='.')
ap.add_argument('--speed', type=float, default=1.1, help='tempo factor (pitch kept), 1.1 = 10%% faster')
ap.add_argument('--exag', type=float, default=0.6, help='emotion/energy 0.25-1.0 (0.5 neutral)')
ap.add_argument('--cfg', type=float, default=0.4, help='lower = faster, punchier delivery')
ap.add_argument('--gap', type=float, default=0.18, help='seconds of silence between lines')
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
if not a.ref.lower().endswith('.wav'):   # phone recordings (m4a/mp3/ogg...) -> clean mono wav
    import subprocess
    wav_ref = os.path.join(a.out, 'ref_converted.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.ref, '-ac', '1', '-ar', '24000', '-af', 'highpass=f=70,loudnorm=I=-18', wav_ref], check=True)
    a.ref = wav_ref
torch.manual_seed(7)

lines = [l.strip() for l in open(a.script, encoding='utf-8') if l.strip()]
model = ChatterboxTTS.from_pretrained(device='cuda' if torch.cuda.is_available() else 'cpu')
SR = model.sr

def trim(x, thr=0.012):
    idx = np.where(np.abs(x) > thr)[0]
    return x[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.06 * SR)] if len(idx) else x

parts, segs, t = [], [], 0.15
parts.append(np.zeros(int(0.15 * SR), np.float32))
for i, line in enumerate(lines):
    wav = model.generate(line, audio_prompt_path=a.ref, exaggeration=a.exag, cfg_weight=a.cfg)
    x = trim(wav.squeeze(0).cpu().numpy().astype(np.float32))
    if abs(a.speed - 1) > 1e-3:   # tempo change without pitch change (ffmpeg atempo)
        import subprocess
        r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={a.speed}',
                            '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], input=x.tobytes(), capture_output=True)
        x = np.frombuffer(r.stdout, np.float32).copy()
    segs.append({'text': line, 's': round(t, 3), 'e': round(t + len(x) / SR, 3)})
    parts += [x, np.zeros(int(a.gap * SR), np.float32)]
    t += len(x) / SR + a.gap
    print(f'line {i + 1}/{len(lines)} {len(x) / SR:.2f}s', flush=True)
audio = np.concatenate(parts)
audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
vpath = os.path.join(a.out, 'voice.wav'); sf.write(vpath, audio, SR)

# word timings from Whisper, snapped to the script's own words (keeps punctuation/casing)
from faster_whisper import WhisperModel
wm = WhisperModel('small.en', device='cpu', compute_type='int8')
out_words = []
for sg in segs:
    i0, i1 = int(sg['s'] * SR), int(sg['e'] * SR)
    chunk = audio[i0:i1]
    res, _ = wm.transcribe(chunk.astype(np.float32) if SR == 16000 else ta.functional.resample(torch.from_numpy(chunk), SR, 16000).numpy(),
                           language='en', word_timestamps=True, beam_size=5)
    heard = [w for s in res for w in s.words]
    script_words = sg['text'].split()
    if len(heard) == len(script_words):      # 1:1 -> use exact timings
        for sw, hw in zip(script_words, heard):
            out_words.append({'w': sw, 's': round(sg['s'] + hw.start, 3), 'e': round(sg['s'] + hw.end, 3)})
    else:                                     # fall back: spread by character length
        n = sum(len(w) for w in script_words); tt = sg['s']; dur = sg['e'] - sg['s']
        for sw in script_words:
            d = dur * len(sw) / n; out_words.append({'w': sw, 's': round(tt, 3), 'e': round(tt + d, 3)}); tt += d
        print('  (approx timings for line:', sg['text'][:40], '... heard', len(heard), 'words)')
json.dump({'words': out_words, 'segs': segs, 'total': round(len(audio) / SR, 3)}, open(os.path.join(a.out, 'timing.json'), 'w'), indent=1)
print('wrote', vpath, 'total', round(len(audio) / SR, 2), 's')
