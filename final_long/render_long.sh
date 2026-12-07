#!/bin/bash
# Usage: render_long.sh <name> <out.mp4>   e.g. render_long.sh long3 long3_fall.mp4
# Renders hf_<name> in ~100 s chunks one after another, then joins them with a peak limiter.
set -u
N_=$1; OUT=$2; F=/home/user/true-scale-shorts/final_long; R=/home/user/true-scale-shorts
cd $R/hf_$N_
exec 3< <(sleep 999999)   # keep stdin open: the renderer cancels when its input closes
T=$(python3 -c "import json;print(json.load(open('$R/$N_/shots.json'))['total'])")
N=$(python3 -c "import math;print(math.ceil($T/100))")
for i in $(seq 1 $N); do
  a=$(( (i-1)*100 )); b=$(python3 -c "print(min($i*100,$T))")
  o=$F/${N_}_part$i.mp4; [ -s "$o" ] && continue
  npx hyperframes render --start $a --end $b -o "${o%.mp4}.tmp.mp4" <&3 > $F/render_${N_}_$i.log 2>&1 || { echo "chunk $i failed"; exit 1; }
  mv "${o%.mp4}.tmp.mp4" "$o"; echo "chunk $i/$N done $(date +%T)"
done
pkill -P $$ sleep
cd $F; : > ${N_}parts.txt; ins=""; lab=""; pre=""
# each piece's AAC track carries a few ms of encoder padding at its end: trim every piece to its exact video length so the joins don't drift
for i in $(seq 1 $N); do echo "file '${N_}_part$i.mp4'" >> ${N_}parts.txt; ins="$ins -i ${N_}_part$i.mp4"
  d=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 ${N_}_part$i.mp4); pre="$pre[$((i-1)):a]atrim=0:$(python3 -c "print($d/30)"),asetpts=PTS-STARTPTS[t$i];"; lab="$lab[t$i]"; done
ffmpeg -v error -y -f concat -safe 0 -i ${N_}parts.txt -map 0:v -c:v copy ${N_}vid.mp4
ffmpeg -v error -y $ins -filter_complex "${pre}${lab}concat=n=$N:v=0:a=1,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000[a]" -map "[a]" -c:a aac -b:a 192k ${N_}aud.m4a
ffmpeg -v error -y -i ${N_}vid.mp4 -i ${N_}aud.m4a -map 0:v -map 1:a -c copy -movflags +faststart -shortest $OUT
rm -f ${N_}vid.mp4 ${N_}aud.m4a ${N_}parts.txt
ffprobe -v error -show_entries stream=width,height,r_frame_rate -show_entries format=duration -of compact $OUT
ffmpeg -nostats -i $OUT -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:"
echo ALL DONE
