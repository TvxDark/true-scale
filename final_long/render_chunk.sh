#!/bin/bash
# Usage: render_chunk.sh <name> <i> [piece]   renders chunk i (100 s) of hf_<name>; render_long.sh then joins (it skips finished chunks).
# piece a|b renders one 50 s half, q1..q4 one 25 s quarter (heavy scenes that would pass the 2 h job limit).
# Once every piece of that kind exists they are joined into chunk i.
set -u
N_=$1; i=$2; h=${3:-}; F=/home/user/true-scale-shorts/final_long; R=/home/user/true-scale-shorts
cd $R/hf_$N_
exec 3< <(sleep 999999)
T=$(python3 -c "import json;print(json.load(open('$R/$N_/shots.json'))['total'])")
a=$(( (i-1)*100 )); b=$(python3 -c "print(min($i*100,$T))")
o=$F/${N_}_part$i.mp4; [ -s "$o" ] && { echo "chunk $i exists"; pkill -P $$ sleep; exit 0; }
case "$h" in a) k=0; n=2;; b) k=1; n=2;; q1) k=0; n=4;; q2) k=1; n=4;; q3) k=2; n=4;; q4) k=3; n=4;; *) k=0; n=1;; esac
if [ $n -gt 1 ]; then
  read a b <<< $(python3 -c "L=100/$n; s=$a+$k*L; print(min(s,$b), min(s+L,$b))")
  o=$F/${N_}_part$i$h.mp4
fi
if [ ! -s "$o" ]; then
  npx hyperframes render --start $a --end $b -o "${o%.mp4}.tmp.mp4" <&3 > $F/render_${N_}_$i$h.log 2>&1 || { echo "chunk $i$h failed"; pkill -P $$ sleep; exit 1; }
  mv "${o%.mp4}.tmp.mp4" "$o"; echo "chunk $i$h done $(date +%T)"
fi
p=$F/${N_}_part$i
[ $n -eq 2 ] && L="a b"; [ $n -eq 4 ] && L="q1 q2 q3 q4"
if [ $n -gt 1 ]; then
  ok=1; : > $p.lst; ins=""; lab=""; pre=""; j=0
  for x in $L; do [ -s $p$x.mp4 ] || ok=0; echo "file '$p$x.mp4'" >> $p.lst; ins="$ins -i $p$x.mp4"
    d=$([ -s $p$x.mp4 ] && ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 $p$x.mp4 || echo 0); pre="$pre[$j:a]atrim=0:$(python3 -c "print($d/30)"),asetpts=PTS-STARTPTS[t$j];"; lab="$lab[t$j]"; j=$((j+1)); done   # trim AAC end padding so joins don't drift
  if [ $ok = 1 ]; then
    ffmpeg -v error -y -f concat -safe 0 -i $p.lst -map 0:v -c copy $p.v.mp4 &&
    ffmpeg -v error -y $ins -filter_complex "${pre}${lab}concat=n=$n:v=0:a=1[a]" -map "[a]" -c:a aac -b:a 256k $p.a.m4a &&
    ffmpeg -v error -y -i $p.v.mp4 -i $p.a.m4a -map 0:v -map 1:a -c copy $p.tmp.mp4 && mv $p.tmp.mp4 $p.mp4 && rm -f $p.v.mp4 $p.a.m4a && echo "chunk $i joined"
  fi
  rm -f $p.lst
fi
pkill -P $$ sleep
