#!/bin/bash
# Final encode: frames + mix.wav [+ assets/watermark.png] [+ subs.ass] -> out/<slug>.mp4, then QA.
# usage: bash finish.sh "Judul Video" [frames_dir] [mix.wav]
set -e
TITLE="${1:-video}"; FR="${2:-frames}"; MIX="${3:-mix.wav}"
SLUG=$(echo "$TITLE" | tr 'A-Z ' 'a-z-' | tr -cd 'a-z0-9-'); OUT="out/$SLUG.mp4"; mkdir -p out
IN=(-framerate 30 -i "$FR/f_%05d.jpg" -i "$MIX"); FC="[0:v]null"
if [ -f assets/watermark.png ]; then IN+=(-i assets/watermark.png); FC="[0:v][2:v]overlay=W-w-48:64"; fi
if [ -f subs.ass ]; then FC="$FC,ass=subs.ass"; fi
ffmpeg -v error -y "${IN[@]}" -filter_complex "$FC[v]" -map "[v]" -map 1:a \
  -af "loudnorm=I=-12.6:TP=-1:LRA=11,alimiter=limit=0.79:level=false" \
  -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  -metadata title="$TITLE" "$OUT"
echo "== $OUT  ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
ffmpeg -i "$OUT" -vf "freezedetect=n=0.002:d=0.4,blackdetect=d=0.1:pix_th=0.06" -af ebur128=peak=true -f null - 2>&1 \
  | grep -E "freeze_start|black_start|^\s+(I|Peak):" || true
