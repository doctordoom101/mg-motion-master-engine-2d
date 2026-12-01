# python3 tools/make_watermark.py logo.png [width=150] [opacity=0.25] -> assets/watermark.png
import sys
from PIL import Image
src = sys.argv[1]; w = int(sys.argv[2]) if len(sys.argv) > 2 else 150; op = float(sys.argv[3]) if len(sys.argv) > 3 else 0.25
im = Image.open(src).convert('RGBA'); im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
im.putalpha(im.getchannel('A').point(lambda v: int(v * op))); im.save('assets/watermark.png'); print('assets/watermark.png', im.size)
