"""work/words.json -> subs.ass : Shorts-style captions, 1-3 words per card, active word highlighted.
usage: python3 tools/subs.py [--words work/words.json] [--out subs.ass] [--res 1080x1920] [--margin 560] [--font "Inter Black"] [--project projects/<slug>]"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import parser, P
ap = parser(__doc__); ap.add_argument('--words', default='work/words.json'); ap.add_argument('--out', default='subs.ass')
ap.add_argument('--res', default='1080x1920'); ap.add_argument('--margin', type=int, default=None, help='distance from the bottom (px)')
ap.add_argument('--font', default='Inter Black'); ap.add_argument('--size', type=int, default=88)
A = ap.parse_args(); RW, RH = map(int, A.res.lower().split('x')); MV = A.margin if A.margin is not None else round(RH * 560 / 1920)
wf = P(A, A.words)
if not os.path.exists(wf): sys.exit(f'subs.py: missing {wf} (run tools/timing.py first)')
W = json.load(open(wf, encoding='utf-8'))
def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f"{h}:{m:02d}:{s:05.2f}"
chunks, cur = [], []
for w in W:
    cur.append(w)
    if len(cur) == 3 or re.search(r'[,.…]$', w['w']): chunks.append(cur); cur = []
if cur: chunks.append(cur)
clean = lambda s: re.sub(r'[,.…]+$', '', s)
ev = []
for ci, ch in enumerate(chunks):
    end_chunk = chunks[ci + 1][0]['s'] if ci + 1 < len(chunks) and chunks[ci + 1][0]['s'] - ch[-1]['e'] < 0.35 else ch[-1]['e'] + 0.15
    for i, w in enumerate(ch):
        a = w['s']; b = ch[i + 1]['s'] if i + 1 < len(ch) else end_chunk
        txt = ' '.join(('{\\c&H24C1FB&}' + clean(x['w']) + '{\\c&HFFFFFF&}') if j == i else clean(x['w']) for j, x in enumerate(ch))
        pop = '{\\fscx108\\fscy108\\t(0,80,\\fscx100\\fscy100)}' if i == 0 else ''
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{pop}{txt}")
head = """[Script Info]
ScriptType: v4.00+
PlayResX: {RW}
PlayResY: {RH}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{FONT},{SIZE},&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,7,3,2,80,80,{MV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
head = head.replace('{RW}', str(RW)).replace('{RH}', str(RH)).replace('{FONT}', A.font).replace('{SIZE}', str(A.size)).replace('{MV}', str(MV))
out = P(A, A.out); open(out, 'w', encoding='utf-8').write(head + '\n'.join(ev) + '\n'); print(out, len(chunks), 'cards,', len(ev), 'events')
