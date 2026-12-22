#!/usr/bin/env python3
"""v2.30 — Pixelify Sans okunurluk düzeltmesi: B "G" gibi, 5 "S" gibi, 2 "S/Z", C "O", T ok işareti gibi okunuyordu, j noktasızdı.
Aynı 5x7 piksel ızgarasında birkaç harf ve rakam yeniden çizilir (ince ve kalın ağırlık birlikte).
Özgün dosyalardan üretir: git show eced24b:balikci-tycoon/fonts/<dosya> > /tmp/<dosya>
Kullanım: python3 font-duzelt.py <girdi klasörü> <çıktı klasörü>   (gerekir: fonttools, brotli)"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.ttLib.tables import ttProgram
from array import array
G = {
 'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
 'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
 'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
 'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
 'c': ['.....', '.....', '.####', '#....', '#....', '#....', '.####'],
 'j': ['...#.', '.....', '...#.', '...#.', '...#.', '#..#.', '.##..'],
 'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
 'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
 'G': ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
 'J': ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
 'Z': ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
 'e': ['.....', '.....', '.###.', '#...#', '#####', '#....', '.###.'],
 'f': ['..##.', '.#...', '####.', '.#...', '.#...', '.#...', '.#...'],
 'two': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
 'five': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
 'seven': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
 'percent': ['##.....#', '##....#.', '.....#..', '....#...', '...#....', '..#...##', '.#....##'],
 'parenleft': ['.#', '#.', '#.', '#.', '#.', '#.', '#.', '#.', '.#'],
 'parenright': ['#.', '.#', '.#', '.#', '.#', '.#', '.#', '.#', '#.'],
}
ADV = {}                          # özgün adım genişlikleri korunur
# (sol/alt kenar, adım, kalınlık) — ince ve kalın ağırlık, özgün O/I/L harflerinden ölçüldü
M = {0: ((60, 91.0, 101), (-12, 90.33, 100)), 1: ((61, 88.25, 128), (-11, 85.4, 136))}
def pts(rows, m):
    (x0, sx, w), (y0, sy, h) = M[m]; out = []; n = len(rows); wd = len(rows[0]); up = 6 if n == 7 else 7   # 9 satırlı ayraç bir satır alta ve üste taşar
    for r, row in enumerate(rows):
        yb = round(y0 + (up - r) * sy); c = 0
        while c < wd:
            if row[c] != '#': c += 1; continue
            e = c
            while e < wd - 1 and row[e + 1] == '#': e += 1
            xa, xb = round(x0 + c * sx), round(x0 + e * sx) + w
            out += [(xa, yb), (xa, yb + h), (xb, yb + h), (xb, yb)]; c = e + 1
    return out
src, dst = sys.argv[1], sys.argv[2]
for fn in ('pixelify-latin.woff2', 'pixelify-latin-ext.woff2'):
    f = TTFont(os.path.join(src, fn)); gl = f['glyf']; n = 0
    for name, rows in G.items():
        if name not in gl.keys(): continue
        old = list(f['gvar'].variations.get(name) or []); [v.coordinates for v in old]   # glif değişmeden önce çözülmeli
        a, b = pts(rows, 0), pts(rows, 1)
        g = Glyph(); g.numberOfContours = len(a) // 4; g.endPtsOfContours = [i * 4 + 3 for i in range(len(a) // 4)]
        g.coordinates = GlyphCoordinates(a); g.flags = array('B', [1] * len(a)); g.flags[0] |= 0x40   # OVERLAP_SIMPLE
        g.program = ttProgram.Program(); g.program.fromBytecode(b''); g.recalcBounds(gl); gl[name] = g
        adv, _ = f['hmtx'][name]; f['hmtx'][name] = (ADV.get(name, adv), g.xMin)
        dadv = next((v.coordinates[-3][0] for v in old if v.coordinates[-3]), 17)
        f['gvar'].variations[name] = [TupleVariation({'wght': (0.0, 1.0, 1.0)}, [(q[0] - p[0], q[1] - p[1]) for p, q in zip(a, b)] + [(0, 0), (dadv, 0), (0, 0), (0, 0)])]
        n += 1
    f.flavor = 'woff2'; f.save(os.path.join(dst, fn)); print(fn, n, os.path.getsize(os.path.join(dst, fn)))
