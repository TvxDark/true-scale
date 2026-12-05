#!/bin/bash
# Renders long video #2 (hf_long2) in ~100 s chunks, one after another, then joins them into long2_rings.mp4.
F=/home/user/true-scale-shorts/final_long
cd /home/user/true-scale-shorts/hf_long2
exec 3< <(sleep 999999)   # keep stdin open: the renderer cancels when its input closes
T=$(python3 -c "import json;print(json.load(open('/home/user/true-scale-shorts/long2/shots.json'))['total'])")
N=$(python3 -c "import math;print(math.ceil($T/100))")
for i in $(seq 1 $N); do
  a=$(( (i-1)*100 )); b=$(python3 -c "print(min($i*100,$T))")
  o=$F/l2_part$i.mp4; [ -s "$o" ] && continue
  npx hyperframes render --start $a --end $b -o "${o%.mp4}.tmp.mp4" <&3 > $F/render_l2_$i.log 2>&1 || { echo "chunk $i failed"; exit 1; }
  mv "${o%.mp4}.tmp.mp4" "$o"; echo "chunk $i/$N done $(date +%T)"
done
pkill -P $$ sleep
cd $F; : > l2parts.txt; ins=""; lab=""
for i in $(seq 1 $N); do echo "file 'l2_part$i.mp4'" >> l2parts.txt; ins="$ins -i l2_part$i.mp4"; lab="$lab[$((i-1)):a]"; done
ffmpeg -v error -y -f concat -safe 0 -i l2parts.txt -map 0:v -c:v copy l2vid.mp4
ffmpeg -v error -y $ins -filter_complex "${lab}concat=n=$N:v=0:a=1,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000[a]" -map "[a]" -c:a aac -b:a 192k l2aud.m4a
ffmpeg -v error -y -i l2vid.mp4 -i l2aud.m4a -map 0:v -map 1:a -c copy -movflags +faststart -shortest long2_rings.mp4
rm -f l2vid.mp4 l2aud.m4a l2parts.txt
ffprobe -v error -show_entries stream=width,height,r_frame_rate -show_entries format=duration -of compact long2_rings.mp4
ffmpeg -nostats -i long2_rings.mp4 -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:"
echo ALL DONE
