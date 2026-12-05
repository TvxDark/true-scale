"""Retention + quality upgrades shared by the 3D Shorts builders.
   - music(): original procedural score (pad + heartbeat pulse that builds to the payoff, a beat of silence, a boom), ducked under the voice
   - gsap(): frame-0 push-in, punch-in on every cut, camera shake on impacts
"""
import subprocess, os, numpy as np

SR = 48000
CSS = """
      #stage { position: absolute; inset: 0; transform-origin: 50% 46%; }
      #vig { position: absolute; inset: 0; pointer-events: none;
             background: radial-gradient(ellipse 75% 62% at 50% 48%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%); }
"""

def _midi(n): return 440.0 * 2 ** ((n - 69) / 12)

def _onepole(x, fc):
    """time-varying one-pole lowpass (fc array in Hz), run at full rate in a plain loop"""
    a = (np.exp(-2 * np.pi * np.asarray(fc, dtype=float) / SR) * np.ones_like(x)).tolist()
    xs = x.tolist(); y = [0.0] * len(xs); s = 0.0
    for i in range(len(xs)):
        ai = a[i]; s = (1 - ai) * xs[i] + ai * s; y[i] = s
    return np.array(y)

def _read(p):
    raw = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    return np.frombuffer(raw, np.float32).astype(float)

def music(out_wav, voice_wav, total, cuts, pay, hit=None, bpm=96, seed=7):
    rng = np.random.default_rng(seed)
    n = int(total * SR); t = np.arange(n) / SR; beat = 60 / bpm
    # --- pad: i - VI - III - VII in D minor, 8 beats per chord
    prog = [(50, 53, 57), (46, 50, 53), (53, 57, 60), (48, 52, 55)]
    pad = np.zeros(n); seg = 8 * beat
    for k in range(int(total / seg) + 2):
        a0 = k * seg; ch = prog[k % 4]
        i0, i1 = int(max(0, a0 - 0.4) * SR), min(n, int((a0 + seg + 0.4) * SR))
        if i0 >= n: break
        tt = t[i0:i1]; env = np.clip((tt - (a0 - 0.4)) / 0.8, 0, 1) * np.clip((a0 + seg + 0.4 - tt) / 0.8, 0, 1)
        s = np.zeros_like(tt)
        for m in list(ch) + [ch[0] - 12]:
            for det in (-0.06, 0.0, 0.07):
                f = _midi(m + det)
                for h in range(1, 7): s += np.sin(2 * np.pi * f * h * tt + rng.uniform(0, 6.28)) / h
        pad[i0:i1] += s * env
    # filter opens toward payoff, then fully open after it
    fc = np.interp(t, [0, pay - 3, pay - 0.4, pay, pay + 2, total], [650, 900, 2400, 3200, 1500, 900])
    pad = _onepole(_onepole(pad, fc), fc)
    pad *= 0.8 + 0.2 * np.sin(2 * np.pi * t / 7.3)                       # slow breathing
    # --- heartbeat sub pulse
    pulse = np.zeros(n)
    def kick(at, amp, f0=95, f1=42, dec=0.32):
        i = int(at * SR)
        if i >= n or i < 0: return
        L = min(n - i, int(dec * 3 * SR)); tt = np.arange(L) / SR
        ph = 2 * np.pi * (f1 * tt + (f0 - f1) * 0.045 * (1 - np.exp(-tt / 0.045)))
        pulse[i:i + L] += amp * np.sin(ph) * np.exp(-tt / dec)
    times = []
    x = 0.5
    while x < pay - 2.6: times.append((x, 0.8)); times.append((x + 0.22, 0.45)); x += beat * 2   # lub-dub every 2 beats
    x = pay - 2.6; step = beat
    while x < pay - 0.45: times.append((x, 0.55 + 0.45 * (x - (pay - 2.6)) / 2.15)); step = max(0.11, step * 0.86); x += step  # accelerating
    x = pay + 2 * beat
    while x < total - 0.3: times.append((x, 0.75)); times.append((x + 0.22, 0.4)); x += beat * 2
    for at, a in times: kick(at, a)
    kick(pay, 2.2, 120, 34, 0.9)                                          # the drop
    if hit and abs(hit - pay) > 1: kick(hit, 1.6, 110, 36, 0.7)
    # --- clock ticks (urgency), soft, from 3 s to payoff
    tick = np.zeros(n); nz = rng.standard_normal(int(0.03 * SR)) * np.exp(-np.arange(int(0.03 * SR)) / (0.006 * SR))
    nz = np.diff(np.concatenate([[0], nz]))                               # crude highpass
    x = 3.0
    while x < pay - 0.45:
        i = int(x * SR); tick[i:i + len(nz)] += nz * (0.6 if int(round(x / (beat / 2))) % 2 else 1.0); x += beat / 2
    # --- mix stems, silence gap before payoff
    mix = 0.55 * pad / (np.abs(pad).max() + 1e-9) + 0.9 * pulse / (np.abs(pulse).max() + 1e-9) + 0.08 * tick / (np.abs(tick).max() + 1e-9)
    gap = np.clip(np.interp(t, [pay - 0.5, pay - 0.38, pay - 0.01, pay], [1, 0.0, 0.0, 1]), 0, 1)
    mix *= gap
    mix *= np.clip(t / 0.05, 0, 1) * np.clip((total - t) / 0.08, 0, 1)
    # --- duck under the voice
    v = np.abs(_read(voice_wav)); v = np.pad(v, (0, max(0, n - len(v))))[:n]
    k = int(0.05 * SR); env = np.convolve(v, np.ones(k) / k, "same"); env = env / (np.percentile(env, 95) + 1e-9)
    rel = np.exp(-1 / (0.25 * SR)); sm = np.empty_like(env); s = 0
    for i in range(0, n, 480):                                            # 10 ms control rate attack/release
        e = env[i:i + 480].max(); s = e if e > s else s * rel ** 480; sm[i:i + 480] = s
    mix *= 1 - 0.5 * np.clip(sm, 0, 1)
    st = np.stack([mix, np.roll(mix, int(0.011 * SR)) * 0.96], 1)          # light stereo width
    tmp = out_wav + ".raw"; st.astype(np.float32).tofile(tmp)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", tmp, "-af", "loudnorm=I=-27:TP=-3:LRA=14", "-ar", str(SR), out_wav], check=True)
    os.remove(tmp)

def audio_tag(total):
    return f'<audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="{total:.2f}" data-track-index="40" data-volume="1"></audio>'

def gsap(cuts, total, pay, hit=None):
    js = ['      tl.fromTo("#stage", { scale: 1.12 }, { scale: 1, duration: 1.4, ease: "power2.out" }, 0);']
    for c in cuts[1:]:
        if c >= total - 0.1: continue
        big = abs(c - pay) < 0.05
        js.append(f'      tl.fromTo("#stage", {{ scale: {1.09 if big else 1.045} }}, {{ scale: 1, duration: {0.7 if big else 0.42}, ease: "power3.out", immediateRender: false }}, {c:.3f});')
    for at, amp in [(pay, 22)] + ([(hit, 30)] if hit is not None else []):
        rng = np.random.default_rng(int(at * 100)); x = at; a = amp
        for i in range(10):
            dx, dy = rng.uniform(-1, 1, 2) * a
            js.append(f'      tl.to("#stage", {{ x: {dx:.1f}, y: {dy:.1f}, scale: 1.07, duration: 0.045, ease: "none", immediateRender: false }}, {x:.3f});')
            x += 0.045; a *= 0.78
        js.append(f'      tl.to("#stage", {{ x: 0, y: 0, scale: 1, duration: 0.3, ease: "power2.out", immediateRender: false }}, {x:.3f});')
    return "\n".join(js)
