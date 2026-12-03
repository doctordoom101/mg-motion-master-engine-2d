"""Shared sound-design helpers (numpy only). Every signal is length-safe: add() clips to the buffer, so a cue near
the end, or a buffer of a different length, never raises a broadcast error.

    import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'audio'))  # or put audio/ on PYTHONPATH
    from lib import *
    N = buf_len(total_frames); music, sfx = silence(N), silence(N)
    add(sfx, 120, thunk()); add(sfx, 200, whoosh(0.5), center=True)
    save('sfx.wav', sfx)
"""
import wave
import numpy as np

SR, FPS = 48000, 30
_rng = np.random.default_rng(7)


def seed(s):
    """Re-seed the noise generator (deterministic sound design)."""
    global _rng
    _rng = np.random.default_rng(s)


def fr(frame, fps=None):
    """Video frame -> sample index."""
    return int(round(frame / (fps or FPS) * SR))


def buf_len(total_frames, fps=None):
    return fr(total_frames, fps)


def silence(n):
    return np.zeros(int(n))


def secs(n):
    return np.arange(int(n)) / SR


mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)


# ---------- filters ----------
def lpf(x, cut):
    """FFT low-pass with a soft knee above `cut` Hz."""
    if len(x) < 2: return x
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); k = f > cut
    X[k] *= np.exp(-(f[k] - cut) / (cut * 0.3)); return np.fft.irfft(X, len(x))


def hpf(x, cut):
    if len(x) < 2: return x
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); k = f < cut
    X[k] *= (f[k] / cut) ** 2; return np.fft.irfft(X, len(x))


def movavg(x, win):
    """Centred moving average in O(N) via cumsum (replaces np.convolve(x, ones(win)) which is O(N*win))."""
    win = max(1, int(win)); c = np.cumsum(np.concatenate([[0.0], x]))
    lo = np.clip(np.arange(len(x)) - win // 2, 0, len(x)); hi = np.clip(lo + win, 0, len(x))
    return (c[hi] - c[lo]) / np.maximum(1, hi - lo)


# ---------- envelopes ----------
def env(n, a, d, sus=0.0):
    """Attack `a` s (linear), exponential decay with time constant `d` s toward `sus`."""
    n = int(n); e = np.full(n, float(sus)); na = min(n, max(1, int(a * SR)))
    e[:na] = np.linspace(0, 1, na); nd = n - na
    if nd > 0: e[na:] = sus + (1 - sus) * np.exp(-np.arange(nd) / (d * SR))
    return e


def ramp(n_total, f0, f1, fade=0.08, fps=None):
    """Gate 0..1 over a whole buffer: on between frames f0 and f1, with `fade` s ramps (cumsum smoothing, O(N))."""
    g = np.zeros(int(n_total)); g[max(0, fr(f0, fps)):min(int(n_total), fr(f1, fps))] = 1.0
    return movavg(g, fade * SR) if fade > 0 else g


# ---------- placement ----------
def add(buf, frame, sig, gain=1.0, center=False, fps=None):
    """Mix `sig` into `buf` starting at video `frame` (center=True: sig is centred on the frame). Clips safely."""
    i = fr(frame, fps) - (len(sig) // 2 if center else 0); j = i + len(sig)
    a, b = max(0, i), min(len(buf), j)
    if b > a: buf[a:b] += sig[a - i:b - i] * gain
    return buf


# ---------- sources ----------
def tone(f, dur, kind='sin', a=0.003, d=None, sus=0.0):
    """Pitched note: kind 'sin' | 'bell' (inharmonic partials) | 'saw' | 'square'. f in Hz."""
    n = int(dur * SR); t = secs(n); ph = 2 * np.pi * f * t
    if kind == 'bell': x = sum(np.sin(ph * h) / (i + 1) for i, h in enumerate((1, 2.76, 5.4, 8.93)))
    elif kind == 'saw': x = 2 * ((f * t) % 1) - 1
    elif kind == 'square': x = np.sign(np.sin(ph))
    else: x = np.sin(ph)
    return x * env(n, a, d or dur / 3, sus)


def noise(n):
    return _rng.standard_normal(int(n))


def drone(n, freqs=(55, 58.3, 82.4), cut=300, fade_in=1.5, gain=0.12):
    t = secs(n); x = lpf(sum(np.sin(2 * np.pi * f * t) for f in freqs), cut)
    return x * gain * np.minimum(1, t / max(1e-3, fade_in))


# ---------- SFX ----------
def whoosh(dur=0.5, cut=2500):
    n = int(dur * SR); return lpf(noise(n), cut) * np.sin(np.linspace(0, np.pi, n)) ** 2


def thunk(pitch=70, dur=0.4):
    n = int(dur * SR); t = secs(n)
    return np.sin(2 * np.pi * (pitch + 80 * np.exp(-t * 30)) * t) * env(n, 0.001, 0.09) + lpf(noise(n), 600) * env(n, 0.001, 0.02) * 0.6


def ting(m=88, dur=1.5):
    return tone(mtof(m), dur, 'bell', 0.001, 0.4)


def sting(low=True, dur=1.6):
    n = int(dur * SR); t = secs(n); ms = (37, 38, 44) if low else (61, 62, 68)
    return lpf(sum(np.sign(np.sin(2 * np.pi * mtof(m) * t)) for m in ms) / 3, 1800) * env(n, 0.002, 0.45)


def tick(dur=0.05):
    n = int(dur * SR); t = secs(n)
    return (np.sin(2 * np.pi * 3200 * t) + hpf(noise(n), 3000) * 0.5) * env(n, 0.0003, 0.008)


def heart(dur=0.25, pitch=50):
    """One heartbeat thump (use two, ~0.16 s apart, for lub-dub)."""
    n = int(dur * SR); t = secs(n); return np.sin(2 * np.pi * pitch * t) * env(n, 0.005, 0.06)


def heartbeat(n_total, start_s, end_s, period=0.85, period_end=None, gain=0.5):
    """Lub-dub heartbeat track from start_s to end_s, optionally speeding up to period_end."""
    out = silence(n_total); bt = start_s
    while bt < end_s:
        for o, g in ((0, 1), (0.16, 0.7)):
            s = heart() * g * gain; i = int((bt + o) * SR); j = min(len(out), i + len(s))
            if j > i: out[i:j] += s[:j - i]
        k = (bt - start_s) / max(1e-6, end_s - start_s); bt += period + ((period_end or period) - period) * k
    return out


def shimmer(dur=1.2, base=84):
    n = int(dur * SR); t = secs(n)
    return sum(np.sin(2 * np.pi * mtof(base + m) * t + i) * (0.5 + 0.5 * np.sin(2 * np.pi * (6 + i) * t)) for i, m in enumerate((0, 7, 12, 16))) / 4 * env(n, 0.15, dur / 2.5)


def creak(dur=0.9):
    n = int(dur * SR); t = secs(n)
    return lpf(np.sign(np.sin(2 * np.pi * (180 + 60 * np.sin(t * 9)) * t)) * env(n, 0.05, 0.4), 1200)


def flutter(dur=0.4, rate=22):
    """Paper / wings flutter."""
    n = int(dur * SR); t = secs(n)
    return hpf(noise(n), 1200) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * t))) * env(n, 0.01, dur / 3)


def scare(dur=1.6):
    """Jump scare: low hit + noise burst + dissonant screech."""
    n = int(dur * SR); t = secs(n)
    return (np.sin(2 * np.pi * (45 + 120 * np.exp(-t * 20)) * t) * env(n, 0.001, 0.25) * 0.9
            + lpf(noise(n), 3000) * env(n, 0.001, 0.3) * 0.5
            + sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (622, 659, 740)) / 3 * env(n, 0.01, 0.5) * 0.25)


# ---------- output ----------
def normalize(x, peak=0.85):
    m = np.abs(x).max(); return x / m * peak if m > 0 else x


def save(path, x, sr=SR):
    """Mono 16-bit WAV, clipped to [-1, 1]."""
    d = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(d.tobytes())
    print(f'{path}: {len(x) / sr:.2f} s')
