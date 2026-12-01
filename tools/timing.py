"""Align script phrases to voice by pauses (no STT available).
Usage: python3 timing.py voice.mp3 script.txt --out work"""
import re, json, subprocess, sys, os
voice, script = sys.argv[1], sys.argv[2]
out = sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else 'work'
FPS = 30
dur = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',voice]))
log = subprocess.run(['ffmpeg','-hide_banner','-i',voice,'-af','silencedetect=noise=-38dB:d=0.22','-f','null','-'],capture_output=True,text=True).stderr
ss = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
se = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
# speech segments between silences
segs, t = [], 0.0
for a, b in zip(ss, se):
    if a - t > 0.05: segs.append((t, a))
    t = b
if dur - t > 0.05: segs.append((t, dur))
text = open(script).read().replace('\n', ' ')
phrases = [p.strip() for p in re.findall(r'[^,.…]+[,.…]*', text) if p.strip(' ,.…')]
def w(p): return len(re.sub(r'[^\w]', '', p)) + 3   # chars + per-phrase overhead
total_w = sum(w(p) for p in phrases); total_s = sum(b-a for a, b in segs)
rate = total_s / total_w
N, M = len(phrases), len(segs)
INF = 1e18
# dp[i][j]: first i phrases into first j segments, each segment >=1 phrase
dp = [[INF]*(M+1) for _ in range(N+1)]; bk = [[0]*(M+1) for _ in range(N+1)]
dp[0][0] = 0
for j in range(1, M+1):
    L = segs[j-1][1]-segs[j-1][0]
    for i in range(1, N+1):
        acc = 0
        for k in range(i, 0, -1):
            acc += w(phrases[k-1])
            c = dp[k-1][j-1] + (acc*rate - L)**2 + 0.15*(i-k)
            if c < dp[i][j]: dp[i][j], bk[i][j] = c, k-1
groups, i = [], N
for j in range(M, 0, -1):
    k = bk[i][j]; groups.append((k, i, segs[j-1])); i = k
groups.reverse()
res, words = [], []
for k, i, (a, b) in groups:
    ws = sum(w(p) for p in phrases[k:i]); t = a
    for p in phrases[k:i]:
        d = (b-a) * w(p)/ws
        res.append({'text': p, 'start': round(t, 3), 'end': round(t+d, 3), 'f0': round(t*FPS), 'f1': round((t+d)*FPS)})
        tw = sum(len(x) for x in p.split()); tt = t
        for x in p.split():
            dd = d*len(x)/tw; words.append({'w': x, 's': round(tt, 3), 'e': round(tt+dd, 3)}); tt += dd
        t += d
os.makedirs(out, exist_ok=True)
json.dump({'fps': FPS, 'duration': dur, 'frames': round(dur*FPS), 'phrases': res}, open(f'{out}/phrases.json','w'), indent=1, ensure_ascii=False)
json.dump(words, open(f'{out}/words.json','w'), indent=1, ensure_ascii=False)
for r in res: print(f"{r['f0']:5d}-{r['f1']:5d}  {r['start']:6.2f}s  {r['text']}")
print('total frames', round(dur*FPS))
