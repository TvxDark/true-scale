#!/bin/bash
# Swap a re-voiced window (361.0-367.0 s) into Long #3's final audio. Video stream is copied untouched.
set -e; F=/home/user/true-scale-shorts/final_long; cd $F; PY=/tmp/claude-0/-home-user/66d63a43-3317-5292-add4-9c86db567841/scratchpad/cbx/bin/python
ffmpeg -v error -y -i long3_fall.mp4 -vn -ac 2 -ar 48000 -c:a pcm_f32le /tmp/_main.wav
ffmpeg -v error -y -i long3_apatch.mp4 -vn -ac 2 -ar 48000 -af "aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000" -c:a pcm_f32le /tmp/_patch.wav
$PY - <<'PYEOF'
import numpy as np, soundfile as sf
m, sr = sf.read("/tmp/_main.wav", dtype="float32"); p, _ = sf.read("/tmp/_patch.wav", dtype="float32")
P0 = 360.0; a, b = 361.0, 367.0; f = int(0.05 * sr); ia, ib = int(a * sr), int(b * sr)
w = np.zeros(len(m), np.float32); w[ia:ib] = 1; w[ia - f:ia] = np.linspace(0, 1, f); w[ib:ib + f] = np.linspace(1, 0, f)
pp = np.zeros_like(m); s0 = int(P0 * sr); n = min(len(p), len(m) - s0); pp[s0:s0 + n] = p[:n]
out = m * (1 - w[:, None]) + pp * w[:, None]; sf.write("/tmp/_out.wav", out, sr, subtype="FLOAT"); print("peak", float(np.abs(out).max()))
PYEOF
ffmpeg -v error -y -i long3_fall.mp4 -i /tmp/_out.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart long3_fall.fixed.mp4
mv long3_fall.fixed.mp4 long3_fall.mp4; rm -f /tmp/_main.wav /tmp/_patch.wav /tmp/_out.wav; echo APATCH DONE
