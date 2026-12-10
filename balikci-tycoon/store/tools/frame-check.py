"""v2.27 — video karelerinin otomatik kontrolü (görsel inceleme olmayan ortam için):
   her saniyeden bir kare: ortalama parlaklık, kontrast, bir önceki örneğe göre değişim; boş/donmuş kare uyarısı.
   python3 store/tools/frame-check.py <kare klasörü> <fps>"""
import sys, os
from PIL import Image, ImageStat, ImageChops
d, fps = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 30
fr = sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
prev, warn = None, 0
print('kare sayısı', len(fr), 'süre', round(len(fr) / fps, 1), 'sn')
for i in range(0, len(fr), fps):
    im = Image.open(os.path.join(d, fr[i])).convert('L').resize((108, 192))
    st = ImageStat.Stat(im); mean, sd = st.mean[0], st.stddev[0]
    top = ImageStat.Stat(im.crop((0, 15, 108, 40))).stddev[0]          # üst yazı bandı
    diff = ImageStat.Stat(ImageChops.difference(im, prev)).mean[0] if prev is not None else 0
    flag = ''
    if sd < 8: flag += ' BOŞ?'; warn += 1
    if prev is not None and diff < 0.6: flag += ' DONUK?'; warn += 1
    print(f'{i // fps:3d}sn  parlaklık {mean:5.1f}  kontrast {sd:5.1f}  yazı-bandı {top:5.1f}  değişim {diff:5.2f}{flag}')
    prev = im
print('UYARI', warn)
