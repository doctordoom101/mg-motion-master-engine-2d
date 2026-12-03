"""Logo -> semi-transparent watermark PNG (+ position file read by finish.sh).
usage: python3 tools/make_watermark.py logo.png [width=150] [opacity=0.25] [--opacity 0.25] [--width 150]
         [--remove-bg] [--tolerance 40] [--pos tr|tl|br|bl] [--margin 48] [--out assets/watermark.png] [--project projects/<slug>]
--remove-bg: flood-fills the (near-)white background from the four corners to transparent (for logos without alpha)."""
import sys, os
from collections import deque
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import parser, P
ap = parser(__doc__); ap.add_argument('logo'); ap.add_argument('width_pos', nargs='?', type=int); ap.add_argument('opacity_pos', nargs='?', type=float)
ap.add_argument('--width', type=int); ap.add_argument('--opacity', type=float)
ap.add_argument('--remove-bg', action='store_true'); ap.add_argument('--tolerance', type=int, default=40, help='colour distance from the corner colour (0-255)')
ap.add_argument('--pos', default='tr', choices=['tr', 'tl', 'br', 'bl']); ap.add_argument('--margin', type=int, default=48)
ap.add_argument('--out', default='assets/watermark.png')
a = ap.parse_args()
w = a.width or a.width_pos or 150; op = a.opacity if a.opacity is not None else (a.opacity_pos if a.opacity_pos is not None else 0.25)
im = Image.open(P(a, a.logo)).convert('RGBA')

if a.remove_bg:   # flood fill from each corner over pixels close to that corner's colour
    W, H = im.size; px = im.load(); seen = bytearray(W * H); tol = a.tolerance ** 2 * 3
    for sx, sy in ((0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)):
        ref = px[sx, sy][:3]; q = deque([(sx, sy)])
        while q:
            x, y = q.popleft(); i = y * W + x
            if seen[i]: continue
            c = px[x, y]
            if sum((c[k] - ref[k]) ** 2 for k in range(3)) > tol: continue
            seen[i] = 1; px[x, y] = (c[0], c[1], c[2], 0)
            if x > 0: q.append((x - 1, y))
            if x < W - 1: q.append((x + 1, y))
            if y > 0: q.append((x, y - 1))
            if y < H - 1: q.append((x, y + 1))
    print(f'background removed: {sum(seen)} px ({100 * sum(seen) / (W * H):.0f} %)')
    bb = im.getbbox()
    if bb: im = im.crop(bb)

im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
im.putalpha(im.getchannel('A').point(lambda v: int(v * op)))
out = P(a, a.out); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); im.save(out)
m = a.margin; xy = {'tr': f'W-w-{m}:{m + 16}', 'tl': f'{m}:{m + 16}', 'br': f'W-w-{m}:H-h-{m + 120}', 'bl': f'{m}:H-h-{m + 120}'}[a.pos]
open(os.path.splitext(out)[0] + '.pos', 'w').write(xy + '\n')
print(out, im.size, f'opacity {op}', f'pos {a.pos} ({xy})')
