#!/bin/bash
# Waits for the long2 voice, re-voices only the edited lines (new emotional hook, outro), builds with real timing + music,
# checks, then starts the chunked render. Run detached: setsid nohup final_long/after_tts_long2.sh > final_long/after_tts_long2.out 2>&1 &
set -e
R=/home/user/true-scale-shorts; PY=/tmp/claude-0/-home-user/66d63a43-3317-5292-add4-9c86db567841/scratchpad/cbx/bin/python
cd $R
while pgrep -f "tts_cb.py long2$" >/dev/null; do sleep 30; done
echo "first voice pass done $(date +%T)"
rm -rf long2/_v1 && mkdir long2/_v1 && cp long2/voice.wav long2/words.json long2/segs.json long2/say.json long2/_v1/
$PY long1/tts_cb.py long2 long2/_v1 > long2/tts_cb2.log 2>&1
echo "edited lines re-voiced $(date +%T)"; tr '\r' '\n' < long2/tts_cb2.log | grep -v Sampling | tail -12
python3 long2/build.py > long2/build_final.log 2>&1; tail -2 long2/build_final.log
(cd hf_long2 && npx hyperframes check < /dev/null 2>&1 | grep -E "error\(s\)|passed|failed") || true
echo "render start $(date +%T)"
bash final_long/render_long2.sh
