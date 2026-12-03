"""Align script phrases + words to the voiceover -> work/phrases.json, work/words.json.

Default method: pauses (silencedetect) + dynamic programming; word times inside a phrase are ESTIMATES.
--stt: faster-whisper word timestamps matched to the script text (exact words), falls back to pauses if unavailable.

usage: python3 tools/timing.py [voice.mp3 script.txt] [--out work] [--stt] [--model small] [--lang id] [--project projects/<slug>]"""
import re, json, subprocess, sys, os, difflib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import parser, P
ap = parser(__doc__)
ap.add_argument('voice', nargs='?', default='voice.mp3'); ap.add_argument('script', nargs='?', default='script.txt')
ap.add_argument('--out', default='work'); ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--stt', action='store_true', help='use faster-whisper word timestamps')
ap.add_argument('--model', default='small', help='faster-whisper model name or local path (default: small)')
ap.add_argument('--lang', default='id', help='language code for STT (default: id)')
ap.add_argument('--noise', default='-38dB'); ap.add_argument('--min-pause', type=float, default=0.22)
a = ap.parse_args(); FPS = a.fps
voice, script, out = P(a, a.voice), P(a, a.script), P(a, a.out)
for f in (voice, script):
    if not os.path.exists(f): sys.exit(f'timing.py: missing {f}')
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voice]))
text = open(script, encoding='utf-8').read().replace('\n', ' ')
phrases = [p.strip() for p in re.findall(r'[^,.…!?]+[,.…!?]*', text) if p.strip(' ,.…!?')]
norm = lambda w: re.sub(r'[^\w]', '', w.lower())


def by_pauses():
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', voice, '-af', f'silencedetect=noise={a.noise}:d={a.min_pause}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    ss = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]; se = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    segs, t = [], 0.0
    for s0, s1 in zip(ss, se):
        if s0 - t > 0.05: segs.append((t, s0))
        t = s1
    if dur - t > 0.05: segs.append((t, dur))
    if not segs: segs = [(0.0, dur)]
    w = lambda p: len(re.sub(r'[^\w]', '', p)) + 3          # chars + per-phrase overhead
    rate = sum(b - s for s, b in segs) / sum(w(p) for p in phrases)
    N, M = len(phrases), len(segs); INF = 1e18
    dp = [[INF] * (M + 1) for _ in range(N + 1)]; bk = [[0] * (M + 1) for _ in range(N + 1)]; dp[0][0] = 0
    for j in range(1, M + 1):
        L = segs[j - 1][1] - segs[j - 1][0]
        for i in range(1, N + 1):
            acc = 0
            for k in range(i, 0, -1):
                acc += w(phrases[k - 1]); c = dp[k - 1][j - 1] + (acc * rate - L) ** 2 + 0.15 * (i - k)
                if c < dp[i][j]: dp[i][j], bk[i][j] = c, k - 1
    if dp[N][M] >= INF:   # more speech segments than phrases: merge everything into one span per phrase count
        M = min(M, N); segs = segs[:M - 1] + [(segs[M - 1][0], segs[-1][1])]; return by_even(segs)
    groups, i = [], N
    for j in range(M, 0, -1): k = bk[i][j]; groups.append((k, i, segs[j - 1])); i = k
    groups.reverse(); words = []
    for k, i, (s0, s1) in groups:
        ws = sum(w(p) for p in phrases[k:i]); t = s0
        for p in phrases[k:i]:
            d = (s1 - s0) * w(p) / ws; tw = sum(len(x) for x in p.split()); tt = t
            for x in p.split(): dd = d * len(x) / tw; words.append({'w': x, 's': round(tt, 3), 'e': round(tt + dd, 3)}); tt += dd
            t += d
    return words


def by_even(segs):
    s0, s1 = segs[0][0], segs[-1][1]; toks = text.split(); tw = sum(len(x) for x in toks); t = s0; words = []
    for x in toks: d = (s1 - s0) * len(x) / tw; words.append({'w': x, 's': round(t, 3), 'e': round(t + d, 3)}); t += d
    return words


def by_stt():
    from faster_whisper import WhisperModel
    model = WhisperModel(a.model, device='cpu', compute_type='int8')
    segs, _ = model.transcribe(voice, language=a.lang, word_timestamps=True, vad_filter=False)
    hyp = [(norm(w.word), w.start, w.end) for s in segs for w in (s.words or []) if norm(w.word)]
    if not hyp: raise RuntimeError('STT returned no words')
    toks = text.split(); ref = [norm(x) for x in toks]
    times = [None] * len(toks)
    sm = difflib.SequenceMatcher(a=ref, b=[h[0] for h in hyp], autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal':
            for k in range(i2 - i1): times[i1 + k] = (hyp[j1 + k][1], hyp[j1 + k][2])
        elif tag == 'replace' and j2 > j1:     # spread the STT span over the script words it replaced
            s0, s1 = hyp[j1][1], hyp[j2 - 1][2]; n = i2 - i1
            for k in range(n): times[i1 + k] = (s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n)
    matched = sum(1 for k, t in enumerate(times) if t); print(f'STT: {len(hyp)} words heard, {matched}/{len(toks)} script words timed')
    # interpolate gaps (script words the STT missed)
    k = 0
    while k < len(times):
        if times[k] is None:
            j = k
            while j < len(times) and times[j] is None: j += 1
            s0 = times[k - 1][1] if k else 0.0; s1 = times[j][0] if j < len(times) else dur; n = j - k
            for m in range(n): times[k + m] = (s0 + (s1 - s0) * m / n, s0 + (s1 - s0) * (m + 1) / n)
            k = j
        else: k += 1
    return [{'w': x, 's': round(t[0], 3), 'e': round(t[1], 3)} for x, t in zip(toks, times)]


method = 'pauses'
if a.stt:
    try: words = by_stt(); method = 'stt'
    except Exception as e: print(f'STT unavailable ({type(e).__name__}: {str(e)[:120]}) -> falling back to pause alignment'); words = by_pauses()
else: words = by_pauses()

res, wi = [], 0
for p in phrases:
    n = len(p.split()); ws = words[wi:wi + n]; wi += n
    s0, s1 = ws[0]['s'], ws[-1]['e']
    res.append({'text': p, 'start': round(s0, 3), 'end': round(s1, 3), 'f0': round(s0 * FPS), 'f1': round(s1 * FPS)})
os.makedirs(out, exist_ok=True)
json.dump({'fps': FPS, 'duration': dur, 'frames': round(dur * FPS), 'method': method, 'phrases': res}, open(os.path.join(out, 'phrases.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(words, open(os.path.join(out, 'words.json'), 'w'), indent=1, ensure_ascii=False)
for r in res: print(f"{r['f0']:5d}-{r['f1']:5d}  {r['start']:6.2f}s  {r['text']}")
print(f'total frames {round(dur * FPS)}  (method: {method}{"" if method == "stt" else ", word times are estimates"})')
