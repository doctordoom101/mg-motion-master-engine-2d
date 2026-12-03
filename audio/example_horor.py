# Sound design for the horror demo (web/scenes/horor.html, 180 frames): drone, heartbeat, creak, sting, jump scare.
# usage: python3 audio/example_horor.py [--project projects/<slug>] [--frames 180]   -> <project>/work/horror.wav
import sys, os, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

ap = argparse.ArgumentParser(); ap.add_argument('--project', default='.'); ap.add_argument('--frames', type=int, default=180)
a = ap.parse_args(); seed(3)
N = buf_len(a.frames); t = secs(N); x = silence(N)
x += drone(N)                                                   # low drone
x += lpf(noise(N), 180) * 0.6 * np.minimum(1, t / 2)            # room rumble
x += heartbeat(N, 0.3, 5.0, period=0.85, period_end=0.55)       # heartbeat, speeding up
add(x, 60, creak(), 0.12)                                       # wardrobe creak
add(x, 112, sum(tone(f, 1.5, a=0.002, d=0.5) for f in (880, 932, 1245)) / 3, 0.3)   # eyes open: sting
add(x, 150, scare())                                            # jump scare
os.makedirs(os.path.join(a.project, 'work'), exist_ok=True)
save(os.path.join(a.project, 'work', 'horror.wav'), normalize(x))
