# Synthesized score + SFX for "Sebelas Hari Tanpa Tidur" -> music.wav, sfx.wav (48 kHz, exact length)
# usage: python3 audio/example_sebelas_hari.py [--project projects/<slug>]  -> music.wav, sfx.wav, work/cues.json
import sys, os, json, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
ap = argparse.ArgumentParser(); ap.add_argument('--project', default='.'); A = ap.parse_args(); P = lambda *p: os.path.join(A.project, *p)
seed(7); rng = lib._rng
TOTAL = 1305; N = buf_len(TOTAL)
t_all = secs(N)
def place(buf, x, f, g=1.0): add(buf, f, x, g)

# ---------------- music ----------------
music = np.zeros(N)
STOP = 1258; stop_i = fr(STOP)
# drone pad: A minor-ish, detuned saws, slow filter breathing
for m, g in [(45, 0.5), (52, 0.3), (57, 0.22), (60, 0.16)]:
    for det in (-0.12, 0.12):
        ph = 2 * np.pi * mtof(m + det) * t_all
        saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
        music += saw * g * 0.12
music = lpf(music, 700) * (0.75 + 0.25 * np.sin(2 * np.pi * t_all / 5.7))
# music box melody (minor, sparse), 100 bpm eighths
beat = 60 / 100 / 2
mel = [69, 72, 76, 74, 72, 71, 69, None, 64, 67, 71, 69, 68, None, 64, None]
k = 0; t = 0.6
while t < STOP / FPS - 0.5:
    m = mel[k % len(mel)]
    if m is not None:
        n = int(1.2 * SR); tt = np.arange(n) / SR
        note = (np.sin(2 * np.pi * mtof(m) * tt) + 0.35 * np.sin(2 * np.pi * mtof(m) * 3.01 * tt) + 0.15 * np.sin(2 * np.pi * mtof(m) * 5.4 * tt)) * env(n, 0.003, 0.35)
        # warble when reality slips (after frame 445)
        if t * FPS > 445: note *= 1 + 0.0 * tt
        i = int(t * SR); j = min(N, i + n); music[i:j] += note[:j - i] * 0.16
    k += 1; t += beat * (1.0 if t * FPS < 851 or t * FPS > 1009 else 1.0)
# soft clock-tick pulse on quarter notes
for q in np.arange(0.6, STOP / FPS, beat * 2):
    n = int(0.03 * SR); click = hpf(rng.standard_normal(n), 2500) * env(n, 0.0005, 0.006) * 0.25
    i = int(q * SR); music[i:i + n] += click[:N - i] if i + n > N else click
# brain-room section: bubbly pitched blips on top
for q in np.arange(851 / FPS, 1009 / FPS, beat):
    n = int(0.12 * SR); tt = np.arange(n) / SR; f0 = mtof(rng.choice([76, 79, 81, 84]))
    b = np.sin(2 * np.pi * (f0 + 300 * tt) * tt) * env(n, 0.002, 0.04) * 0.08; i = int(q * SR); music[i:i + n] += b
# dread: dissonant cluster rising 1009-1110
i0, i1 = fr(1009), fr(1110); tt = np.arange(i1 - i0) / SR
cl = sum(np.sin(2 * np.pi * mtof(m) * tt) for m in (46, 47, 53)) * np.linspace(0, 0.18, len(tt))
music[i0:i1] += lpf(cl, 900)
# music stops at the twist line (short fade), low drone continues
fade = np.ones(N); fl = int(0.08 * SR); fade[stop_i:stop_i + fl] = np.linspace(1, 0, fl); fade[stop_i + fl:] = 0
music *= fade
tt = t_all[stop_i:] - t_all[stop_i]
music[stop_i:] += lpf(np.sin(2 * np.pi * 41.2 * tt) + 0.5 * np.sin(2 * np.pi * 55 * tt), 200) * 0.25 * np.minimum(1, tt / 0.3)
# global fade in
music[:int(0.4 * SR)] *= np.linspace(0, 1, int(0.4 * SR))

# ---------------- sfx ----------------
sfx = np.zeros(N); cues = []
def cue(f, name): cues.append((f, name))
def thunk_(f, g=1.0, pitch=70): place(sfx, thunk(pitch), f, g); cue(f, 'thunk')
def whoosh_(f, dur=0.5, g=0.6): add(sfx, f, whoosh(dur), g, center=True); cue(f, 'whoosh')
def ting_(f, g=0.5, m=88): place(sfx, ting(m), f, g); cue(f, 'ting')
def paper(f, dur=0.25, g=0.5): place(sfx, flutter(dur), f, g); cue(f, 'paper')
def tick_(f, g=0.5): place(sfx, tick(), f, g); cue(f, 'tick')
def clink(f, g=0.5):
    n = int(0.6 * SR); tt = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * fq * tt) for fq in (2100, 3350, 5200)) * env(n, 0.001, 0.12) / 3
    place(sfx, x, f, g); cue(f, 'clink')
def boing(f, g=0.35):
    n = int(0.35 * SR); tt = np.arange(n) / SR; x = np.sin(2 * np.pi * (220 + 260 * tt / 0.35) * tt) * env(n, 0.005, 0.12) * (1 + 0.3 * np.sin(2 * np.pi * 18 * tt))
    place(sfx, x, f, g); cue(f, 'boing')
def sting_(f, g=0.7, low=True): place(sfx, sting(low), f, g); cue(f, 'sting')
def womp(f, g=0.6):
    n = int(0.7 * SR); tt = np.arange(n) / SR; x = np.sin(2 * np.pi * (160 * np.exp(-tt * 3)) * tt) * env(n, 0.01, 0.25)
    place(sfx, x, f, g); cue(f, 'womp')
def swish(f, g=0.3):
    n = int(0.22 * SR); x = hpf(rng.standard_normal(n), 900) * np.sin(np.linspace(0, np.pi, n)) ** 2
    place(sfx, x, f, g); cue(f, 'swish')
def rumble(f0, f1, g0, g1):
    i0, i1 = fr(f0), fr(f1); x = lpf(rng.standard_normal(i1 - i0), 120) * np.linspace(g0, g1, i1 - i0) * 4
    sfx[i0:i1] += x; cue(f0, 'rumble')

# room tone (quiet hum + hiss), bedroom only
rt = lpf(rng.standard_normal(N), 300) * 0.25 + np.sin(2 * np.pi * 60 * t_all) * 0.02
sfx += rt * 0.15
# shot cuts with camera moves
for f in (43, 172, 198, 225, 356, 534, 604, 684, 807, 851, 906, 963, 1009, 1065, 1175): whoosh_(f, 0.45, 0.35)
# time jumps: flash ting + calendar flip
for f in (113, 277, 445, 735, 1110): ting_(f, 0.45); paper(f + 2, 0.2, 0.6)
thunk_(96, 0.9)                          # head snaps up
clink(181, 0.6)                         # third mug
for k in range(4): tick_(225 + 14 * k + 4, 0.7)   # slow, stuttering clock
womp(330, 0.7)                          # microsleep
thunk_(372, 1.0, 60); boing(374, 0.3)    # startle
rumble(445, 534, 0.0, 0.25)             # shadow creeping
for f in (470, 500, 525): swish(f, 0.12)
i0, i1 = fr(534), fr(604); tt = np.arange(i1 - i0) / SR   # floor breathing (period 2.86 s)
br = lpf(rng.standard_normal(i1 - i0), 500) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 2.856 - np.pi / 2)) ** 2 * np.minimum(1, tt / 0.4)
sfx[i0:i1] += br * 1.4; cue(534, 'breath')
sting_(690, 0.8, low=False)              # friend's face
for i in range(3): boing(735 + i * 22 + 20, 0.3)   # sheep hops
sting_(813, 0.6); tick_(822, 0.5); tick_(830, 0.5); tick_(838, 0.5)  # sheep counts back
for f in range(906, 963, 13): swish(f, 0.35)       # broom
rumble(1009, 1065, 0.05, 0.4)
for f in range(1012, 1062, 6): paper(f, 0.12, 0.35)
thunk_(1068, 0.9, 55)
for f in range(1066, 1108, 4):          # trash chatter: formant blips
    n = int(0.07 * SR); tt = np.arange(n) / SR; f0 = rng.uniform(180, 420)
    x = np.sign(np.sin(2 * np.pi * f0 * tt)) * env(n, 0.003, 0.02); place(sfx, lpf(x, 1500), f, 0.2)
for f in range(1222, 1250, 3): tick_(f, 0.4)   # calendar flicker glitches
thunk_(1258, 1.0, 45); sting_(1258, 0.8)       # twist
save(P('music.wav'), music); save(P('sfx.wav'), sfx)
os.makedirs(P('work'), exist_ok=True); json.dump(cues, open(P('work', 'cues.json'), 'w'))
print('music/sfx written', N / SR, 's,', len(cues), 'cues')
