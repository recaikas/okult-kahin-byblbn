#!/usr/bin/env python3
"""pixelfx şeritlerinden Hamsi Koyu için temiz, az kareli piksel verisi üretir -> art/efekt-veri.js
Önce: python3 efekt-sade.py PIXELFX, sonra orada: node tools/render.mjs water/splash-sade critters/fish-school ui/coin-collect --sheet --no-actor --bg none --out OUT
Kullanım: python3 efekt-serit.py OUT art/efekt-veri.js [önizleme.png]
(pixelfx 0.3.1, github.com/patch-gg/pixelfx, MIT)
Temizlik: yarı saydam ışık atılır, renkler oyunun paletine iner, 4 pikselden küçük kırıntılar silinir."""
import sys, json
import numpy as np
from PIL import Image
OUT, HEDEF = sys.argv[1], sys.argv[2]
SU = ['#f2fbff', '#cfe9f2', '#9fd4e6', '#5fb2d0', '#2f7fa3']
def rgb(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)
def sayfa(ad, w, h):
    im = np.array(Image.open(f'{OUT}/{ad}/{ad.split("/")[1]}.png').convert('RGBA')); c = im.shape[1] // w
    return lambda i: im[(i // c) * h:(i // c) * h + h, (i % c) * w:(i % c) * w + w].copy()
def parcalar(m):
    """8 komşulu parçalar"""
    g = np.zeros(m.shape, int); L = []; H, W = m.shape
    for y, x in zip(*np.nonzero(m)):
        if g[y, x]: continue
        n = len(L) + 1; g[y, x] = n; st = [(y, x)]; P = []
        while st:
            a, b = st.pop(); P.append((a, b))
            for i in range(max(0, a-1), min(H, a+2)):
                for j in range(max(0, b-1), min(W, b+2)):
                    if m[i, j] and not g[i, j]: g[i, j] = n; st.append((i, j))
        L.append(P)
    return L
def lum(c): return c[..., 0] * .3 + c[..., 1] * .59 + c[..., 2] * .11
def temiz(q, enaz=4, sinir=None, esik=235):
    m = q[..., 3] >= esik
    for P in parcalar(m):
        yk = max(p[0] for p in P) - min(p[0] for p in P) + 1; en = max(p[1] for p in P) - min(p[1] for p in P) + 1
        arti = len(P) == 5 and yk == 3 and en == 3                         # artı biçimli parıltı
        if len(P) < enaz or arti or (sinir and not sinir(P)):
            for p in P: m[p] = False
    return m
def su(q, m):
    """parlaklığa göre beş su tonu; tek kalan ton komşusuna uyar"""
    l = lum(q[..., :3].astype(float)); d = np.full(m.shape, -1)
    d[m] = np.digitize(l[m], [246, 222, 180, 130][::-1]); d[m] = 4 - d[m]
    e = d.copy(); H, W = d.shape
    for y, x in zip(*np.nonzero(m)):
        K = [d[i, j] for i, j in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)) if 0 <= i < H and 0 <= j < W and m[i, j]]
        if len(K) >= 3 and d[y, x] not in K: e[y, x] = max(set(K), key=K.count)
    return e
def kirp(d, ox, oy):
    ys, xs = np.nonzero(d >= 0)
    if not len(ys): return None
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    return [int(x0 - ox), int(y0 - oy), [''.join('.' if v < 0 else 'abcdefgh'[v] for v in r[x0:x1+1]) for r in d[y0:y1+1]]]
def doldur(d, renk, kapa=0):
    """kapalı boşluklar dolar; kapa: üç yanı dolu boş piksel de dolar"""
    H, W = d.shape
    for _ in range(kapa):
        e = d.copy()
        for y in range(1, H-1):
            for x in range(1, W-1):
                if d[y, x] < 0 and sum(d[i, j] >= 0 for i, j in ((y-1, x), (y+1, x), (y, x-1), (y, x+1))) >= 3: e[y, x] = renk
        d = e
    dis = np.zeros(d.shape, bool); st = [(0, 0)]; dis[0, 0] = True
    while st:
        a, b = st.pop()
        for i, j in ((a-1, b), (a+1, b), (a, b-1), (a, b+1)):
            if 0 <= i < H and 0 <= j < W and not dis[i, j] and d[i, j] < 0: dis[i, j] = True; st.append((i, j))
    d[(d < 0) & ~dis] = renk; return d
V = {}
# --- su sıçraması
f = sayfa('water/splash-sade', 176, 100); K = []
for i in (7, 9, 11, 13, 16, 19, 23, 30, 34):
    q = f(i); m = temiz(q, 4); L = sorted(parcalar(m), key=len, reverse=True)
    uz = lambda P: abs(sum(p[1] for p in P) / len(P) - 88) + max(0, 50 - min(p[0] for p in P)) * 3
    tut = [P for P in L if len(P) > 24] if i < 24 else [min(L, key=lambda P: abs(sum(p[1] for p in P) / len(P) - 88) - len(P) / 10)]
    if i < 20: tut += sorted((P for P in L if len(P) <= 24 and uz(P) < 24), key=uz)[:5]
    m[:] = False
    for P in tut:
        for p in P: m[p] = True
    K.append(kirp(su(q, m), 88, 78))
V['sicra'] = {'pal': SU, 'fps': 12, 'k': K}
# --- balık: sürünün tek balığı, dört kuyruk hâli
f = sayfa('critters/fish-school', 136, 80); K = []
BAL = ['#164c69', '#195473', '#3a8dab', '#8cc7d6', '#d6eef2']
for i in (0, 3, 6, 9):
    q = f(i); m = q[..., 3] >= 235; L = [P for P in parcalar(m) if len(P) > 40]
    P = max(L, key=lambda P: sum(p[0] for p in P) / len(P)); m[:] = False
    for p in P: m[p] = True
    l = lum(q[..., :3].astype(float)); r = q[..., 0].astype(int) - q[..., 2]
    d = np.full(m.shape, -1); d[m] = np.digitize(l[m], [40, 95, 150, 205]); d[m & (r > 20)] = 2          # turuncu şerit yerine su tonu
    d = doldur(d, 1, 2); ys, xs = np.nonzero(d >= 0); cx, cy = round(xs.mean()), round(ys.mean())
    g = np.full((d.shape[0] + 60, d.shape[1]), -1)                         # yüzme yönü ekranda 2:1 eğimli
    for y, x in zip(ys, xs): g[y + 30 + (x - cx) // 2, x] = d[y, x]
    K.append(kirp(g, cx, cy + 30))
V['balik'] = {'pal': BAL, 'fps': 9, 'k': K}
# --- para: dönen tek sikke, dört genişlik
f = sayfa('ui/coin-collect', 176, 116); ALTIN = ['#5c3008', '#c07c14', '#f0b429', '#ffd95a', '#fff3b8']; en = {}
for i in range(12, 40):
    q = f(i); m = q[..., 3] >= 235; r = q[..., 0].astype(int) - q[..., 2]; m &= r > 20
    for P in parcalar(m):
        ys = [p[0] for p in P]; xs = [p[1] for p in P]; h, w = max(ys)-min(ys)+1, max(xs)-min(xs)+1
        if min(ys) < 40 and max(xs) > 100: continue
        if 7 <= h <= 11 and w <= h + 1 and len(P) >= .72 * w * h: en.setdefault((h, w), []).append((len(P), i, P))
print(sorted((k, len(v)) for k, v in en.items()))
h = max(set(k[0] for k in en), key=lambda h: sum(len(v) for k, v in en.items() if k[0] == h)); W = sorted(k[1] for k in en if k[0] == h)
sec = [W[-1], min(W, key=lambda w: abs(w - W[-1] * .7)), min(W, key=lambda w: abs(w - W[-1] * .4)), W[0]]; K = []
for w in sec:
    n, i, P = max(en[(h, w)], key=lambda z: z[0] / (w * h) + sum((p[0], 2 * min(t[1] for t in z[2]) + w - 1 - p[1]) in set(z[2]) for p in z[2]) / len(z[2])); q = f(i); d = np.full(q.shape[:2], -1); l = lum(q[..., :3].astype(float))
    for p in P: d[p] = int(np.digitize(l[p], [75, 140, 185, 222]))
    ys = [p[0] for p in P]; xs = [p[1] for p in P]; x0, y0 = min(xs), min(ys)
    for y in range(y0, y0 + h):                                            # delik kapat: satırın iki ucu arası dolu
        z = [x for x in range(x0, x0 + w) if d[y, x] >= 0]
        for x in range(min(z), max(z) + 1) if z else []:
            if d[y, x] < 0: d[y, x] = 2
    K.append(kirp(d, x0 + w // 2, y0 + h // 2))
V['sikke'] = {'pal': ALTIN, 'fps': 14, 'k': K}
js = "/* HAMSİ KOYU — efekt kareleri. Kaynak: pixelfx (patch-gg/pixelfx, MIT), licenses/pixelfx-MIT.txt.\n   store/tools/efekt-serit.py üretir, elle değiştirme. Kare: [x, y, satırlar]; harf = palet sırası, nokta = boş. */\nwindow.HK_EFEKT = {\n" + ",\n".join(f"{k}: {{ pal: {json.dumps(v['pal'])}, fps: {v['fps']}, k: [\n" + ",\n".join(json.dumps(q, separators=(',', ':')) for q in v['k']) + "\n] }" for k, v in V.items()) + "\n};\n"
open(HEDEF, 'w').write(js); print(len(js), 'bayt', {k: len(v['k']) for k, v in V.items()})
if len(sys.argv) > 3:
    k = 5; W = Image.new('RGB', (2000, 1300), (33, 112, 152)); y = 6
    for v in V.values():
        x = 6; t = 0
        for q in v['k']:
            w, h = len(q[2][0]), len(q[2])
            if x + w * k > 1990: x = 6; y += t + 8; t = 0
            for j, r in enumerate(q[2]):
                for i, c in enumerate(r):
                    if c != '.': W.paste(tuple(int(z) for z in rgb(v['pal']['abcdefgh'.index(c)])), (x + i * k, y + j * k, x + i * k + k, y + j * k + k))
            x += w * k + 12; t = max(t, h * k)
        y += t + 10
    W.crop((0, 0, 2000, min(1300, y))).save(sys.argv[3])
