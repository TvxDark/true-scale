#!/bin/bash
# Renders the v3 long video in 100 s chunks (about 1 h each on 4 CPUs), one after another.
cd /home/user/true-scale-shorts/hf_long1
exec 3< <(sleep 999999)   # keep stdin open: the renderer cancels when its input closes
for r in "1 0 100" "2 100 200" "3 200 300" "4 300 400" "5 400 486.93"; do
  set -- $r; o=/home/user/true-scale-shorts/final_long/v3_part$1.mp4
  [ -s "$o" ] && continue
  npx hyperframes render --start $2 --end $3 -o "${o%.mp4}.tmp.mp4" <&3 > /home/user/true-scale-shorts/final_long/render_v3_$1.log 2>&1 || { echo "chunk $1 failed"; exit 1; }
  mv "${o%.mp4}.tmp.mp4" "$o"
  echo "chunk $1 done $(date +%T)"
done
pkill -P $$ sleep
