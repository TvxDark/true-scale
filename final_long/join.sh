#!/bin/bash
set -e
cd /home/user/true-scale-shorts/final_long
printf "file 'partA.mp4'\nfile 'partB.mp4'\nfile 'partC.mp4'\n" > parts.txt
ffmpeg -v error -y -f concat -safe 0 -i parts.txt -map 0:v -c:v copy vid.mp4
ffmpeg -v error -y -i partA.mp4 -i partB.mp4 -i partC.mp4 -filter_complex "[0:a][1:a][2:a]concat=n=3:v=0:a=1[a]" -map "[a]" -c:a aac -b:a 192k aud.m4a
ffmpeg -v error -y -i vid.mp4 -i aud.m4a -map 0:v -map 1:a -c copy -movflags +faststart -shortest long1_giants.mp4
rm -f vid.mp4 aud.m4a
ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets,width,height,r_frame_rate -show_entries format=duration -of compact long1_giants.mp4
