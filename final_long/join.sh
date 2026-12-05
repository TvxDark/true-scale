#!/bin/bash
# Joins the chunked renders (v3_part1..5.mp4) into long1_giants.mp4, with a peak limiter on the audio.
set -e
cd /home/user/true-scale-shorts/final_long
N=5; P=v3_part
[ -s long1_giants.mp4 ] && [ ! -s long1_giants_v2.mp4 ] && cp long1_giants.mp4 long1_giants_v2.mp4   # keep the previous version
: > parts.txt; ins=""; lab=""
for i in $(seq 1 $N); do echo "file '$P$i.mp4'" >> parts.txt; ins="$ins -i $P$i.mp4"; lab="$lab[$((i-1)):a]"; done
ffmpeg -v error -y -f concat -safe 0 -i parts.txt -map 0:v -c:v copy vid.mp4
ffmpeg -v error -y $ins -filter_complex "${lab}concat=n=$N:v=0:a=1,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000[a]" -map "[a]" -c:a aac -b:a 192k aud.m4a
ffmpeg -v error -y -i vid.mp4 -i aud.m4a -map 0:v -map 1:a -c copy -movflags +faststart -shortest long1_giants.mp4
rm -f vid.mp4 aud.m4a parts.txt
ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets,width,height,r_frame_rate -show_entries format=duration -of compact long1_giants.mp4
ffmpeg -nostats -i long1_giants.mp4 -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:"
