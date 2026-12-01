# python3 sheet.py <dir> <out.jpg> [cols]  -- contact sheet with frame labels
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
fs = sorted(glob.glob(os.path.join(d, 'f_*.jpg'))); ims = [Image.open(f) for f in fs]
w, h = 270, 480; rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * (h + 24)), 'white'); D = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * w, (i // cols) * (h + 24); S.paste(im.resize((w, h)), (x, y + 24)); D.text((x + 6, y + 6), os.path.basename(f)[2:7], fill='black')
S.save(out, quality=88); print(out, S.size)
