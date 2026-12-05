"""Generate the original sound effects the builders use (whoosh, riser, impacts, sparkle) into sfx/.

All sounds are synthesised from noise and sine waves with numpy, so they are original and MIT-licensed.
Run once: python3 sfx_synth.py   (needs numpy and ffmpeg)
"""
import os, subprocess, wave, numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "sfx")
SR = 48000
rng = np.random.default_rng(7)


def env(n, attack, release):
    t = np.linspace(0, 1, n)
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    r = np.clip((1 - t) / max(release, 1e-4), 0, 1)
    return a * r


def lowpass(x, alpha):
    """One-pole low-pass; alpha may be an array (time-varying cutoff)."""
    alpha = np.broadcast_to(alpha, x.shape)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += alpha[i] * (x[i] - acc); y[i] = acc
    return y


def whoosh(dur, peak=0.45, bright=0.25):
    n = int(SR * dur); t = np.linspace(0, 1, n)
    sweep = 0.02 + bright * np.sin(np.pi * t) ** 2          # filter opens then closes
    x = lowpass(rng.standard_normal(n), sweep)
    x *= np.sin(np.pi * t) ** 1.5
    return x / np.abs(x).max() * 0.8


def riser(dur=3.0):
    n = int(SR * dur); t = np.linspace(0, 1, n)
    noise = lowpass(rng.standard_normal(n), 0.01 + 0.3 * t ** 2)
    f = 120 + 900 * t ** 2
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35
    x = (noise / np.abs(noise).max() + tone) * t ** 1.8
    x[-int(SR * 0.03):] *= np.linspace(1, 0, int(SR * 0.03))
    return x / np.abs(x).max() * 0.8


def impact(dur=2.0, f0=55, f1=32):
    n = int(SR * dur); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 6)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6)
    click = lowpass(rng.standard_normal(n), 0.3) * np.exp(-t * 40) * 0.6
    rumble = lowpass(rng.standard_normal(n), 0.004) * np.exp(-t * 1.5) * 8
    x = np.tanh((body + click + rumble) * 1.6)
    return x / np.abs(x).max() * 0.9


def sparkle(dur=1.6):
    n = int(SR * dur); x = np.zeros(n)
    for k in range(14):
        start = int(rng.uniform(0, 0.55) * n); f = rng.uniform(2200, 6500)
        m = n - start; t = np.arange(m) / SR
        x[start:] += np.sin(2 * np.pi * f * t) * np.exp(-t * rng.uniform(5, 9)) * rng.uniform(0.3, 1)
    return x / np.abs(x).max() * 0.6


def save(name, x):
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, "_tmp.wav")
    pcm = (np.clip(np.stack([x, x], 1), -1, 1) * 32767).astype(np.int16)
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "192k", os.path.join(OUT, name)], check=True)
    os.remove(wav)


if __name__ == "__main__":
    save("whoosh.mp3", whoosh(1.2))
    save("whoosh-short.mp3", whoosh(0.55, bright=0.35))
    save("whoosh-cinematic.mp3", whoosh(2.4, bright=0.18))
    save("riser.mp3", riser())
    save("impact-bass-1.mp3", impact())
    save("impact-bass-2.mp3", impact(2.6, 48, 26))
    save("sparkle.mp3", sparkle())
    print("wrote", sorted(os.listdir(OUT)))
