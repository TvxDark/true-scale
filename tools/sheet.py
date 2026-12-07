import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
fs = sorted(glob.glob(d + '/*.jpg'), key=lambda f: (lambda b: (0, float(b), '') if b.replace('.', '', 1).isdigit() else (1, 0, b))(os.path.basename(f)[:-4]))
a0 = Image.open(fs[0]); W, H = a0.size; rows = (len(fs) + cols - 1) // cols
im = Image.new('RGB', (W * cols, H * rows))
for i, f in enumerate(fs):
    im.paste(Image.open(f), ((i % cols) * W, (i // cols) * H)); ImageDraw.Draw(im).text(((i % cols) * W + 6, (i // cols) * H + 6), os.path.basename(f), fill='yellow')
im.save(out, quality=88)
