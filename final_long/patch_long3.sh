#!/bin/bash
# Re-render two short ranges of Long #3 and overlay them onto the finished video (video only; audio copied).
R=/home/user/true-scale-shorts; F=$R/final_long; cd $R/hf_long3
exec 3< <(sleep 999999)
npx hyperframes render --start 4.7 --end 7.4 -o $F/long3_patchA.mp4 <&3 > $F/render_long3_patchA.log 2>&1 || { echo "A failed"; exit 1; }
npx hyperframes render --start 274.0 --end 280.2 -o $F/long3_patchB.mp4 <&3 > $F/render_long3_patchB.log 2>&1 || { echo "B failed"; exit 1; }
cd $F
ffmpeg -v error -y -i long3_fall.mp4 -i long3_patchA.mp4 -i long3_patchB.mp4 -filter_complex \
 "[1:v]setpts=PTS-STARTPTS+4.7/TB[a];[2:v]setpts=PTS-STARTPTS+274.0/TB[b];[0:v][a]overlay=enable='between(t,4.793,7.249)':eof_action=pass[v1];[v1][b]overlay=enable='between(t,274.117,280.037)':eof_action=pass[v]" \
 -map "[v]" -map 0:a -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -c:a copy -movflags +faststart long3_fall.patched.mp4 && mv long3_fall.mp4 long3_fall.orig.mp4 && mv long3_fall.patched.mp4 long3_fall.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 long3_fall.mp4; echo PATCH DONE
