#!/bin/bash
# Speed up a voiceover with raised pitch ("chipmunk"): bash tools/sped_voice.sh in.mp3 1.35 voice.mp3
SR=$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "$1")
ffmpeg -v error -y -i "$1" -af "asetrate=$SR*$2,aresample=$SR" -c:a libmp3lame -q:a 2 "${3:-voice.mp3}"
ffprobe -v error -show_entries format=duration -of csv=p=0 "${3:-voice.mp3}"
