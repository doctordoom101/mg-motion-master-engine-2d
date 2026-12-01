# python3 mix.py voice.mp3 music.wav sfx.wav -> mix.wav (music -6 dB under voice gated RMS, sfx at 50 %, sfx peaks <= 0.7x voice peak)
import sys, subprocess, numpy as np, wave
SR = 48000
def load(p):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'])
    return np.frombuffer(raw, np.int16).astype(np.float64) / 32768
v, m, s = (load(p) for p in sys.argv[1:4])
N = max(len(m), len(v)); pad = lambda x: np.pad(x, (0, N - len(x)))
v, m, s = pad(v), pad(m), pad(s)
def grms(x, win=4800):  # gated RMS: windows above -50 dBFS
    w = x[: len(x) // win * win].reshape(-1, win); r = np.sqrt((w ** 2).mean(1)); r = r[r > 10 ** (-50 / 20)]
    return np.sqrt((r ** 2).mean())
vr = grms(v); vp = np.abs(v).max()
m *= (vr * 10 ** (-6 / 20)) / grms(m)
s *= (vr * 0.5) / grms(s)
if np.abs(s).max() > 0.7 * vp: s *= 0.7 * vp / np.abs(s).max()
# gentle ducking of music under voice
e = np.convolve(np.abs(v), np.ones(4800) / 4800, 'same'); duck = 1 - 0.3 * np.clip(e / (vr + 1e-9), 0, 1)
x = v + m * duck + s
print(f'voice rms {20*np.log10(vr):.1f} dB | music rms {20*np.log10(grms(m*duck)):.1f} dB | sfx rms {20*np.log10(grms(s)):.1f} dB')
x = x / max(1, np.abs(x).max() / 0.98)
with wave.open('mix.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
