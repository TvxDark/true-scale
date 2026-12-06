#!/bin/bash
# Usage: render_chunk.sh <name> <i>   renders only chunk i (100 s) of hf_<name>; render_long.sh then joins (it skips finished chunks).
set -u
N_=$1; i=$2; F=/home/user/true-scale-shorts/final_long; R=/home/user/true-scale-shorts
cd $R/hf_$N_
exec 3< <(sleep 999999)
T=$(python3 -c "import json;print(json.load(open('$R/$N_/shots.json'))['total'])")
a=$(( (i-1)*100 )); b=$(python3 -c "print(min($i*100,$T))")
o=$F/${N_}_part$i.mp4; [ -s "$o" ] && { echo "chunk $i exists"; exit 0; }
npx hyperframes render --start $a --end $b -o "${o%.mp4}.tmp.mp4" <&3 > $F/render_${N_}_$i.log 2>&1 || { echo "chunk $i failed"; pkill -P $$ sleep; exit 1; }
mv "${o%.mp4}.tmp.mp4" "$o"; echo "chunk $i done $(date +%T)"; pkill -P $$ sleep
