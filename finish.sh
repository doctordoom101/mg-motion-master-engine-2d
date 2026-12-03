#!/bin/bash
# Final encode: frames (or a video from `render.mjs --pipe`) + mix.wav [+ assets/watermark.png] [+ subs.ass] -> out/<slug>.mp4, then QA.
# Loudness: two-pass measure + gain + limiter to -14 LUFS / -1 dBTP. QA prints PASS/FAIL and the script exits 1 on FAIL.
# usage: bash finish.sh "Judul Video" [frames_dir | video.mp4] [mix.wav] [--project projects/<slug>] [--no-qa]
#        bash finish.sh --qa out/video.mp4 [--project projects/<slug>]        (QA only)
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJ="."; QA=1; ARGS=()
while [ $# -gt 0 ]; do case "$1" in
  --project) PROJ="$2"; shift 2;; --no-qa) QA=0; shift;; --qa) QAONLY="$2"; shift 2;; *) ARGS+=("$1"); shift;; esac; done
if [ -n "${QAONLY:-}" ]; then exec python3 "$HERE/tools/qa.py" "$QAONLY" --project "$PROJ"; fi
cd "$PROJ"
TITLE="${ARGS[0]:-video}"; SRC="${ARGS[1]:-frames}"; MIX="${ARGS[2]:-mix.wav}"
SLUG=$(echo "$TITLE" | tr 'A-Z ' 'a-z-' | tr -cd 'a-z0-9-'); OUT="out/$SLUG.mp4"; mkdir -p out
[ -f "$MIX" ] || { echo "finish.sh: missing $MIX (run tools/mix.py)"; exit 1; }
if [ -f "$SRC" ]; then VIN=(-i "$SRC")
elif ls "$SRC"/f_*.jpg >/dev/null 2>&1; then VIN=(-framerate 30 -start_number "$(ls "$SRC" | grep -m1 -o '[0-9]\+' | sed 's/^0*//;s/^$/0/')" -i "$SRC/f_%05d.jpg")
elif ls "$SRC"/f_*.png >/dev/null 2>&1; then VIN=(-framerate 30 -i "$SRC/f_%05d.png")
else echo "finish.sh: no frames or video at $SRC"; exit 1; fi

# loudness (two-pass): measure -> gain + true-peak-safe limiter -> measure again -> corrected gain. Target -14 LUFS / -1 dBTP.
LIM="aresample=192000,alimiter=limit=0.8:level=false:attack=5:release=60,aresample=48000"
meas() { ffmpeg -hide_banner -nostats -i "$MIX" -af "${1}loudnorm=print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p' | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'], d['input_tp'])"; }
read I0 TP0 < <(meas "")
G1=$(python3 -c "print(round(-14 - $I0, 2))")
read I1 TP1 < <(meas "volume=${G1}dB,$LIM,")
G=$(python3 -c "print(round($G1 + (-14 - $I1), 2))")
AF="volume=${G}dB,$LIM"
echo "== loudness in: $I0 LUFS / $TP0 dBTP -> gain ${G} dB + limiter"
IN=("${VIN[@]}" -i "$MIX"); FC="[0:v]null"
WM="assets/watermark.png"; [ -f "$WM" ] || WM="$HERE/assets/watermark.png"
if [ -f "$WM" ]; then POS="W-w-48:64"; [ -f "${WM%.png}.pos" ] && POS=$(cat "${WM%.png}.pos"); IN+=(-i "$WM"); FC="[0:v][2:v]overlay=$POS"; fi
if [ -f subs.ass ]; then FC="$FC,ass=subs.ass"; fi
ffmpeg -v error -y "${IN[@]}" -filter_complex "$FC[v]" -map "[v]" -map 1:a \
  -af "$AF" \
  -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  -metadata title="$TITLE" "$OUT"
echo "== $OUT  ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
[ "$QA" = 1 ] && python3 "$HERE/tools/qa.py" "$OUT"
exit 0
