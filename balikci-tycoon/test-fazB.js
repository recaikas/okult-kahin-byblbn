/* v1.9.2 (Faz B) kabul testi:
   1) (v2.22) meydan doğuya genişledi, Hizmet Sahası'nın yerini Sahil Lokantası aldı: alan eşitliği artık aranmaz, doğu ucu LAND_UMAX (35.8) içinde;
   2) meydan binaları (kulübe, depo, ofis, hal, tabela) ekranda birbirinin önüne düşmez ve meydanın içinde;
   3) kapılar ve ofisin teslim noktası yürünebilir; iskeleden bütün kapılara ve lokanta kumsalına kesintisiz yol vardır (dolgu taraması);
   4) saha yayaları: bina kurulunca gelir, hiçbir parselin ayak izinden geçmez, sahayı ya da yolu terk etmez;
   5) bütün seviyelerde sahne hatasız çizilir. */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 430, height: 860 } });
  const errs = [], fail = [], R = {}; const ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]');
  await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(500);

  R.geo = await p.evaluate(() => {
    const M = BT.MEYDAN, Y = BT.SERVYARD, area = r => (r.x1 - r.x0) * (r.y1 - r.y0);
    const office = BT.office, B = [
      ['kulübe', BT.HUT], ['depo', BT.DEPOT], ['hal', BT.WHALL], ['ofis', office], ['tabela', { x: 15.6, y: 3.7, w: 0.4, h: 0.2 }]];
    const bad = [];
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i][1], c = B[j][1];
      const du = Math.abs((a.x - a.y) - (c.x - c.y)), need = (a.w + a.h) / 2 + (c.w + c.h) / 2;
      const dv = Math.abs((a.x + a.y) - (c.x + c.y));
      if (du < need && dv < 7) bad.push(B[i][0] + '/' + B[j][0] + ' du=' + du.toFixed(2) + '<' + need.toFixed(2) + ' dv=' + dv.toFixed(1));
    }
    const outside = B.filter(([n, o]) => o.x - o.w / 2 < M.x0 || o.x + o.w / 2 > M.x1 || o.y - o.h / 2 < M.y0 || o.y + o.h / 2 > M.y1).map(q => q[0]);
    const doors = [['kulübe', BT.HUT.door], ['depo', BT.DEPOT.door], ['hal', BT.WHALL.door], ['ofis', { x: office.x, y: office.y + 1.1 }]]
      .filter(([n, d]) => !BT.canStand(d.x, d.y)).map(q => q[0]);
    /* ayakta durulabilen kareler üzerinden iskeleden başlayan dolgu: hedefe 0,6 birimden yakın kare bulunmalı */
    const st = 0.25, key = (i, j) => i + ',' + j, seen = new Set(), q = [[Math.round(BT.player.x / st), Math.round(BT.player.y / st)]]; seen.add(key(...q[0]));
    for (let h = 0; h < q.length && q.length < 60000; h++) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = q[h][0] + a, j = q[h][1] + c, k = key(i, j); if (seen.has(k) || i * st < -6 || i * st > 40 || j * st < -4 || j * st > 40 || !BT.canStand(i * st, j * st)) continue; seen.add(k); q.push([i, j]); }
    const near = (x, y) => q.some(p => Math.hypot(p[0] * st - x, p[1] * st - y) < 0.6);
    const walk = [[15.5, 2.4], [18.2, 5.0], [BT.HUT.door.x, BT.HUT.door.y], [BT.DEPOT.door.x, BT.DEPOT.door.y], [BT.WHALL.door.x, BT.WHALL.door.y], [office.x, office.y + 1.1]].filter(t => !near(t[0], t[1]));
    return { ratio: +(area(M) / area(Y)).toFixed(2), bad, outside, doors, walk, eastCorner: +(M.x1 - M.y0).toFixed(2) };
  });
  ok(R.geo.bad.length === 0, 'meydan binaları ekranda üst üste: ' + R.geo.bad.join(' | '));
  ok(R.geo.outside.length === 0, 'meydan dışında bina: ' + R.geo.outside.join(','));
  ok(R.geo.doors.length === 0, 'yürünemeyen kapı: ' + R.geo.doors.join(','));
  ok(R.geo.walk.length === 0, 'yürüyüş yolu kopuk: ' + JSON.stringify(R.geo.walk));
  ok(R.geo.eastCorner <= 35.8, 'meydan kameranın ulaşamadığı doğu ucuna taştı');

  /* v2.22-deneme: Hizmet Sahası kalktı (yerine Sahil Lokantası) — sahada yaya yok */
  R.folk0 = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 3000)); return BT.yardFolk().length; });
  ok(R.folk0 === 0, 'Hizmet Sahası kalktığı hâlde sahada yaya var ' + R.folk0);

  /* her yerde çizim hatasız */
  for (const [x, y] of [[16.4, 3.5], [18.5, 7.5], [19.7, 16]]) { await p.evaluate(q => { BT.player.x = q[0]; BT.player.y = q[1]; }, [x, y]); await sleep(700); }
  ok(errs.length === 0, 'sayfa hatası: ' + errs.join(' | '));
  await b.close();
  console.log(JSON.stringify(R));
  console.log(fail.length ? 'FAZB_FAIL\n - ' + fail.join('\n - ') : 'FAZB_OK');
  process.exit(fail.length ? 1 : 0);
})();
