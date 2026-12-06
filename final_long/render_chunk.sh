#!/bin/bash
# Usage: render_chunk.sh <name> <i> [a|b]   renders chunk i (100 s) of hf_<name>; render_long.sh then joins (it skips finished chunks).
# With a|b only that 50 s half is rendered (for heavy scenes that would pass the 2 h job limit); once both halves exist they are joined into chunk i.
set -u
N_=$1; i=$2; h=${3:-}; F=/home/user/true-scale-shorts/final_long; R=/home/user/true-scale-shorts
cd $R/hf_$N_
exec 3< <(sleep 999999)
T=$(python3 -c "import json;print(json.load(open('$R/$N_/shots.json'))['total'])")
a=$(( (i-1)*100 )); b=$(python3 -c "print(min($i*100,$T))")
o=$F/${N_}_part$i.mp4; [ -s "$o" ] && { echo "chunk $i exists"; pkill -P $$ sleep; exit 0; }
if [ -n "$h" ]; then
  m=$(python3 -c "print(min($a+50,$b))")
  [ "$h" = a ] && b=$m || a=$m
  o=$F/${N_}_part$i$h.mp4
fi
if [ ! -s "$o" ]; then
  npx hyperframes render --start $a --end $b -o "${o%.mp4}.tmp.mp4" <&3 > $F/render_${N_}_$i$h.log 2>&1 || { echo "chunk $i$h failed"; pkill -P $$ sleep; exit 1; }
  mv "${o%.mp4}.tmp.mp4" "$o"; echo "chunk $i$h done $(date +%T)"
fi
p=$F/${N_}_part$i
if [ -n "$h" ] && [ -s ${p}a.mp4 ] && [ -s ${p}b.mp4 ]; then
  printf "file '%s'\nfile '%s'\n" ${p}a.mp4 ${p}b.mp4 > $p.lst
  ffmpeg -v error -y -f concat -safe 0 -i $p.lst -map 0:v -c copy $p.v.mp4 &&
  ffmpeg -v error -y -i ${p}a.mp4 -i ${p}b.mp4 -filter_complex "[0:a][1:a]concat=n=2:v=0:a=1[a]" -map "[a]" -c:a aac -b:a 256k $p.a.m4a &&
  ffmpeg -v error -y -i $p.v.mp4 -i $p.a.m4a -map 0:v -map 1:a -c copy $p.tmp.mp4 && mv $p.tmp.mp4 $p.mp4 && rm -f $p.lst $p.v.mp4 $p.a.m4a && echo "chunk $i joined"
fi
pkill -P $$ sleep
