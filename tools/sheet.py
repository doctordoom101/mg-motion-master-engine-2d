"""Contact sheet with frame labels.
usage: python3 tools/sheet.py <frames dir> <out.jpg> [cols] [--project projects/<slug>]"""
import glob, os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import parser, P
ap = parser(__doc__); ap.add_argument('dir'); ap.add_argument('out'); ap.add_argument('cols', nargs='?', type=int, default=6)
ap.add_argument('--thumb', type=int, default=270, help='thumbnail width (px)')
a = ap.parse_args(); d = P(a, a.dir)
fs = sorted(glob.glob(os.path.join(d, 'f_*.jpg')) + glob.glob(os.path.join(d, 'f_*.png')))
if not fs: sys.exit(f'sheet.py: no frames (f_*.jpg / f_*.png) in {d} - render some first, e.g. node render.mjs <scene> {a.dir} "0,30,60"')
first = Image.open(fs[0]); w = a.thumb; h = round(w * first.height / first.width); cols = max(1, min(a.cols, len(fs)))
rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * (h + 24)), 'white'); D = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % cols) * w, (i // cols) * (h + 24)
    S.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y + 24)); D.text((x + 6, y + 6), os.path.basename(f)[2:7], fill='black')
out = P(a, a.out); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); S.save(out, quality=88); print(out, S.size, len(fs), 'frames')
