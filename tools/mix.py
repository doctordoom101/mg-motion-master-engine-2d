"""Mix voice + music + sfx -> mix.wav: music -6 dB under the voice (gated RMS), sfx at 50 %, sfx peaks <= 0.7x voice peak,
gentle ducking of the music under the voice.
usage: python3 tools/mix.py [voice.mp3 music.wav sfx.wav] [--out mix.wav] [--project projects/<slug>]"""
import subprocess, wave, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import parser, P
SR = 48000
ap = parser(__doc__)
ap.add_argument('files', nargs='*', help='voice music sfx (default: voice.mp3 music.wav sfx.wav)')
ap.add_argument('--out', default='mix.wav'); ap.add_argument('--music-db', type=float, default=-6); ap.add_argument('--sfx', type=float, default=0.5)
a = ap.parse_args()
files = a.files or ['voice.mp3', 'music.wav', 'sfx.wav']
if len(files) != 3: ap.error('give voice, music and sfx (or none for the defaults)')


def load(p):
    p = P(a, p)
    if not os.path.exists(p): sys.exit(f'mix.py: missing {p}')
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'])
    return np.frombuffer(raw, np.int16).astype(np.float64) / 32768


def movavg(x, win):  # centred moving average, O(N) via cumsum
    c = np.cumsum(np.concatenate([[0.0], x])); lo = np.clip(np.arange(len(x)) - win // 2, 0, len(x)); hi = np.clip(lo + win, 0, len(x))
    return (c[hi] - c[lo]) / np.maximum(1, hi - lo)


def grms(x, win=4800):  # gated RMS: 100 ms windows above -50 dBFS
    w = x[: len(x) // win * win].reshape(-1, win); r = np.sqrt((w ** 2).mean(1)); r = r[r > 10 ** (-50 / 20)]
    return np.sqrt((r ** 2).mean()) if len(r) else 1e-9


v, m, s = (load(p) for p in files)
N = max(len(m), len(v)); pad = lambda x: np.pad(x, (0, max(0, N - len(x))))[:N]
v, m, s = pad(v), pad(m), pad(s)
vr = grms(v); vp = np.abs(v).max()
m *= (vr * 10 ** (a.music_db / 20)) / grms(m)
s *= (vr * a.sfx) / grms(s)
if np.abs(s).max() > 0.7 * vp: s *= 0.7 * vp / np.abs(s).max()
duck = 1 - 0.3 * np.clip(movavg(np.abs(v), 4800) / (vr + 1e-9), 0, 1)
x = v + m * duck + s
print(f'voice rms {20*np.log10(vr):.1f} dB | music rms {20*np.log10(grms(m*duck)):.1f} dB | sfx rms {20*np.log10(grms(s)):.1f} dB | {N/SR:.2f} s')
x = x / max(1, np.abs(x).max() / 0.98)
out = P(a, a.out)
with wave.open(out, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
print(out)
