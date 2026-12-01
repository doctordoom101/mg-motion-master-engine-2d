# work/words.json -> subs.ass : Shorts-style captions, 1-3 words per card, active word highlighted
import json, re
W = json.load(open('work/words.json'))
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
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Black,88,&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,7,3,2,80,80,560,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
open('subs.ass', 'w').write(head + '\n'.join(ev) + '\n'); print(len(chunks), 'cards,', len(ev), 'events')
