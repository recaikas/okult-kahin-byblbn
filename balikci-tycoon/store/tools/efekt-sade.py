"""pixelfx kopyasında su sıçramasını sadeleştirir ve küçültür: serpinti, yıldız, sis, ışık ve ikincil halkalar kapalı."""
import sys,re
K=sys.argv[1]
def yama(ad,yeni,L):
    s=open(f'{K}/src/fx/{ad}.js').read()
    for a,b in L:
        assert a in s,(ad,a); s=s.replace(a,b)
    open(f'{K}/src/fx/{yeni}.js','w').write(s)
yama('water/splash','water/splash-sade',[
 ('=> 19 * ease','=> 13 * ease'),('3 + 7.5 * ease','2.2 + 5 * ease'),('+ 3 * ease.outCubic(clamp(u / 0.25))','+ 2 * ease.outCubic(clamp(u / 0.25))'),('=> 26 * (ease','=> 15 * (ease'),
 ('p.ellipse(0, 0, 5, 2.4','p.ellipse(0, 0, 3.4, 1.6'),('w = 1.15 + 1.5 *','w = 0.9 + 1.2 *'),
 ('rings.add(d.x, d.z, 0.6, 2 + d.s * 1.8, 0.34 + d.s * 0.1, { n: 1, k: 0.95, hot: 0.06 });',''),
 ('plinks.push({ x: d.x, y: d.z * SY, s: d.s, age: 0 });',''),('if (d.s > 1 && !d.small)','if (false)'),
 ('rings.add(0, 0, 8, 56, 2.0, { n: 2, gap: 3.4, k: 1.35, hot: 0.16, glint: 1 });','rings.add(0, 0, 5, 23, 1.5, { n: 1, k: 1.6, hot: 0.16 });'),
 ('rings.add(0, 0, 5, 38, 1.7, { n: 1, k: 0.9, delay: 0.14 });',''),
 ('for (let i = 0; i < 20; i++) {\n          const a = R.range(0, TAU), v','for (let i = 0; i < 0; i++) {\n          const a = R.range(0, TAU), v'),
 ('for (let i = 0; i < 9; i++)','for (let i = 0; i < 0; i++)'),('if (once("spray", HIT + 0.04))','if (false)'),
 ('for (const f of spikes) {\n          const a = f.a','for (const f of spikes.filter((_, i) => i % 2)) {\n          const a = f.a'),
 ('if (u > 0.13 && u < 0.3 && R.chance(0.3))','if (false)'),('if (once("fall", HIT + 0.3))','if (false)'),
 ('for (let i = 0; i < 3; i++) mist.add','for (let i = 0; i < 0; i++) mist.add'),
 ('rings.add(0, 0, 3, 30, 1.5, { n: 2, gap: 2.6, k: 0.9 });','rings.add(0, 0, 3, 15, 1.2, { n: 1, k: 1.4 });'),('for (let i = 0; i < 4; i++) mist.add','for (let i = 0; i < 0; i++) mist.add'),
 ('if (once("glug" + i, HIT + at))','if (false)'),('lace(p, 0, 0, rx, rx * SY + 0.5, k, C, t, o.seed);',''),('sparkle(p, 0, -3',';(()=>{})(p, 0, -3'),
])
