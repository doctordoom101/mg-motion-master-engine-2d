# Music + SFX for this project -> music.wav, sfx.wav (exactly as long as the video).
# run: python3 audio.py   (from the project folder)  or  python3 projects/<slug>/audio.py
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'audio'))
from lib import *
P = lambda *p: os.path.join(HERE, *p)
TOTAL = json.load(open(P('work', 'phrases.json')))['frames'] if os.path.exists(P('work', 'phrases.json')) else 180
N = buf_len(TOTAL); seed(1)
music, sfx = silence(N), silence(N)
music += drone(N, freqs=(110, 164.8, 220), cut=900, gain=0.15)          # replace with your score
for f in range(0, TOTAL, 45): add(music, f, tone(mtof(72), 0.8, 'bell'), 0.12)
add(sfx, 90, whoosh(0.5), 0.6, center=True); add(sfx, 90, ting(), 0.4)   # cue SFX by frame
save(P('music.wav'), music); save(P('sfx.wav'), sfx)
