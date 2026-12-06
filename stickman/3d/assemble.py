# Final assembly: upscale frames, word-by-word captions, sound design, encode.
# usage: python3 assemble.py <frames_dir> <out.mp4>
import json, math, subprocess, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.io import wavfile
from scipy.signal import butter, lfilter

BL = os.path.dirname(os.path.abspath(__file__))
FR, OUT = sys.argv[1], sys.argv[2]
SFX = os.path.join(BL, '..', '..', 'sfx')
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'LuckiestGuy-Regular.ttf')
T = json.load(open(f'{BL}/timing.json')); seg = T['segs']; TOTAL = T['total']
B = [0] + [(seg[i]['e'] + seg[i + 1]['s']) / 2 for i in range(6)] + [TOTAL]
FPS, W, H, SR = 24, 1080, 1920, 48000
N = len([f for f in os.listdir(FR) if f.endswith('.png')])
DUR = N / FPS

# ---------------- audio ----------------
def load(p, gain=1.0):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768 * gain

L = int((DUR + 0.6) * SR); mix = np.zeros(L, np.float32)
def put(x, t, gain=1.0):
    i = int(t * SR); j = min(L, i + len(x)); mix[i:j] += x[:j - i] * gain

tt = np.arange(L) / SR
def lp(x, f): b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x).astype(np.float32)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x).astype(np.float32)
rng = np.random.default_rng(7)

# night wind: band-passed noise with slow swells
wind = bp(rng.standard_normal(L).astype(np.float32), 200, 900) * (0.5 + 0.5 * np.sin(tt * 0.7) ** 2)
mix += wind * 0.05
# low drone (detuned A1) with slow tremolo
drone = (np.sin(2 * np.pi * 55 * tt) + 0.6 * np.sin(2 * np.pi * 55.7 * tt) + 0.3 * np.sin(2 * np.pi * 82.4 * tt)) * (0.8 + 0.2 * np.sin(tt * 1.3))
mix += lp(drone.astype(np.float32), 300) * 0.06

# creepy music box (A minor, slightly detuned), quiet under the voice
def pluck(f, d=0.9):
    t = np.arange(int(d * SR)) / SR; env = np.exp(-t * 5.5)
    return ((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.01 * t) + 0.15 * np.sin(2 * np.pi * f * 3.98 * t)) * env).astype(np.float32)
mel = [69, 72, 76, 74, 72, 71, 69, 64, 65, 69, 72, 71, 68, 64, 69, 0]
t0 = 0.0
while t0 < DUR:
    for k, m in enumerate(mel):
        if m and t0 < DUR: put(pluck(440 * 2 ** ((m - 69) / 12) * 1.004), t0, 0.05)
        t0 += 0.3
music_end = B[5]  # music drops out for the punchline

# synthesized safety bell (inharmonic partials)
def bell(f=1180, d=1.6):
    t = np.arange(int(d * SR)) / SR
    parts = [(1, 1.0, 3.2), (2.0, 0.5, 4.5), (2.76, 0.35, 6), (5.4, 0.2, 9), (8.9, 0.1, 13)]
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dcy) for r, a, dcy in parts)
    return (x * np.minimum(1, t * 400)).astype(np.float32)
BELL = bell()
def ring(start, end, every=0.29, g=0.22):
    t = start; k = 0
    while t < end: put(BELL, t, g * (0.85 + 0.15 * (k % 2))); t += every; k += 1

shot4_ring = B[3] + 0.4 * (B[4] - B[3])
ring(shot4_ring, B[4], g=0.20)
ring(B[4], B[5], g=0.12)             # distant, from the digger's side
ring(B[6], DUR - 0.2, every=0.29, g=0.10)

# snore for the sleeping digger (filtered noise, slow in/out)
def snore(d=1.4):
    t = np.arange(int(d * SR)) / SR; env = np.sin(np.pi * t / d) ** 2
    buzz = np.sign(np.sin(2 * np.pi * 38 * t)) * 0.5 + rng.standard_normal(len(t)) * 0.5
    return lp((buzz * env).astype(np.float32), 700)
put(snore(), B[6] + 0.25, 0.32); put(snore(1.2), B[6] + 1.9, 0.28)

# transitions + hits
for b in B[1:6]: put(load(f'{SFX}/whoosh-short.mp3'), max(0, b - 0.18), 0.35)
put(load(f'{SFX}/impact-bass-1.mp3'), seg[1]['s'] - 0.02, 0.55)          # "Being buried alive."
put(load(f'{SFX}/whoosh-cinematic.mp3'), B[3] - 0.5, 0.25)               # drop underground
put(load(f'{SFX}/riser.mp3')[: int((seg[6]['s'] - B[5] + 0.1) * SR)], B[5] - 0.2, 0.3)
put(load(f'{SFX}/impact-bass-2.mp3'), seg[6]['s'] - 0.03, 0.6)           # "no record it ever saved anyone"

# duck ambience/music under the punchline
duck = np.ones(L, np.float32); i0 = int(music_end * SR); duck[i0:] = 0.55
mix *= duck
voice = load(f'{BL}/voice.wav', 1.0)
put(voice, 0.0, 1.05)
mix = np.tanh(mix * 1.1) * 0.92
wavfile.write(f'{BL}/mix.wav', SR, (mix * 32767).astype(np.int16))

# ---------------- captions ----------------
words = T['words']
HL = {'buried', 'alive', 'bell', 'string', 'digs', 'one', 'problem', 'no', 'record', 'anyone', 'fear', '1800s'}
font = ImageFont.truetype(FONT, 118)
def caption_img(word, age):
    key = ''.join(c for c in word.lower() if c.isalnum())
    txt = word.upper().strip(',.?!')
    col = (255, 214, 0) if key in HL else (255, 255, 255)
    s = 1.0 + 0.18 * math.exp(-age * 22) * math.cos(age * 30)   # pop
    f = ImageFont.truetype(FONT, int(150 * s))
    im = Image.new('RGBA', (W, 340), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    bb = d.textbbox((0, 0), txt, font=f, stroke_width=17)
    x = (W - (bb[2] - bb[0])) / 2 - bb[0]; y = (340 - (bb[3] - bb[1])) / 2 - bb[1]
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x + 6, y + 10), txt, font=f, fill=(0, 0, 0, 160), stroke_width=17, stroke_fill=(0, 0, 0, 160))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d.text((x, y), txt, font=f, fill=col, stroke_width=17, stroke_fill=(10, 10, 12))
    return im

vign = Image.new('L', (W, H), 0)
vy, vx = np.mgrid[0:H, 0:W]; r = np.sqrt(((vx - W / 2) / (W / 2)) ** 2 + ((vy - H / 2) / (H / 2)) ** 2)
vign = Image.fromarray((np.clip((r - 0.75) / 0.7, 0, 1) ** 1.5 * 150).astype(np.uint8))
dark = Image.new('RGBA', (W, H), (0, 0, 0, 255))

enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-i', f'{BL}/mix.wav', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
                        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for n in range(N):
    t = n / FPS
    fr = Image.open(f'{FR}/f{n:04d}.png').convert('RGB').resize((W, H), Image.LANCZOS)
    fr = fr.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2)).convert('RGBA')
    fr.alpha_composite(Image.composite(dark, Image.new('RGBA', (W, H), (0, 0, 0, 0)), vign))
    cur = [w for w in words if w['s'] - 0.03 <= t < w['e'] + 0.12]
    if cur:
        w = cur[-1]; fr.alpha_composite(caption_img(w['w'], t - w['s']), (0, int(H * 0.665)))
    # film grain
    g = Image.effect_noise((W // 2, H // 2), 18).resize((W, H)).convert('RGBA'); g.putalpha(14)
    fr.alpha_composite(g)
    enc.stdin.write(fr.convert('RGB').tobytes())
enc.stdin.close(); enc.wait()
print('done', OUT, N, 'frames')
