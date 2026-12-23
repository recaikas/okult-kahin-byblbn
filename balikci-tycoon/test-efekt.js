/* v2.34 — küçük efektler (art/efekt.js): kareler temiz mi, seyrek mi, bağlar çalışıyor mu, kapanıyor mu, çizim yükü */
const path = require('path');
const { chromium, openGame, richCove, sleep } = require(path.join(__dirname, 'store/tools/scene'));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {}), fail = [], errs = [], ok = (c, m, x) => { if (!c) fail.push(m + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
  const { p } = await openGame(b, 'tr', { width: 390, height: 844 }, 2); p.on('pageerror', e => errs.push(e.message));
  await richCove(p, 2); await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.day.phase = 'play'; BT.day.t = 60; BT.player.x = 3; BT.player.y = 2.5; }); await sleep(1500);
  /* 1) kareler: az renk, tek piksel kırıntı yok, küçük */
  const K = await p.evaluate(() => { const o = {}; for (const ad in HK_EFEKT) { const E = HK_EFEKT[ad]; let tek = 0, w = 0, h = 0, bos = 0; E.k.forEach(([x, y, R]) => { w = Math.max(w, R[0].length); h = Math.max(h, R.length); let n = 0; R.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; n++; let k = 0; for (let a = -1; a < 2; a++) for (let d = -1; d < 2; d++) if ((a || d) && R[j + a] && R[j + a][i + d] && R[j + a][i + d] !== '.') k++; if (!k) tek++; })); if (!n) bos++; }); o[ad] = { n: E.k.length, renk: E.pal.length, tek, bos, w, h }; } return o; });
  for (const ad of ['sicra', 'balik', 'sikke']) ok(K[ad] && K[ad].n >= 4 && K[ad].renk <= 5 && !K[ad].tek && !K[ad].bos && K[ad].w < 60 && K[ad].h < 40, 'kare temiz değil: ' + ad, K[ad]);
  /* 2) oyun bağları: ağdan balık çıkınca sıçrama, kasa boşalınca sikke; aynı ağda seyrek */
  const B = await p.evaluate(async () => {
    const E = HKA.efekt, st = HKG.v('gameStep'), o = { sic: 0, sik: 0 }, gor = new Set(); BT.spots.forEach(s => s.stock.length = 0);
    for (let i = 0; i < 1200; i++) { st(0.05); HKG.v('render')(); E.liste.forEach(e => { if (gor.has(e)) return; gor.add(e); if (e.ad === 'sicra') o.sic++; }); if (i % 40 === 0) BT.spots.forEach(s => s.stock.length = 0); }
    const T = [...gor].filter(e => e.ad === 'sicra').map(e => e.t); o.enCok = E.liste.length;
    const c = BT.counters[0]; c.tray.items = [{ k: 'money', v: 50 }, { k: 'money', v: 60 }]; BT.player.x = 8.4; BT.player.y = 4.6; for (let i = 0; i < 40; i++) st(0.05); HKG.v('render')(); await new Promise(r => setTimeout(r, 60));
    c.tray.items = [{ k: 'money', v: 50 }, { k: 'money', v: 60 }]; const n0 = BT.S.cash; HKG.v('iCollectTray')(BT.player, c, 1); const y = E.liste.filter(e => e.ad === 'sikke').length; HKG.v('iCollectTray')(BT.player, c, 1); o.sik = [y, E.liste.filter(e => e.ad === 'sikke').length, BT.S.cash - n0]; HKG.v('iCollectTray')(BT.player, c, 1); return o;
  });
  ok(B.sic >= 3 && B.sic <= 60, '60 sn sıçrama sayısı', B); ok(B.sik[0] === 0 && B.sik[1] === 5 && B.sik[2] === 110, 'kasa boşalınca sikke', B.sik);
  /* 3) kendiliğinden gelenler seyrek, karada değil, ekranda */
  const S = await p.evaluate(() => { const E = HKA.efekt, st = HKG.v('gameStep'), say = { suru: 0 }, gor = new Set(); let kara = 0, enCok = 0; BT.player.x = 0; BT.player.y = 2; for (let i = 0; i < 3000; i++) { st(0.1); E.deniz(); enCok = Math.max(enCok, E.liste.filter(e => e.ad !== 'sikke').length); E.liste.forEach(e => { if (!gor.has(e) && say[e.ad] !== undefined) { gor.add(e); say[e.ad]++; if (e.x > -3.2 && e.y > -1) kara++; } }); } return { say, kara, enCok }; });
  ok(S.say.suru >= 1 && S.say.suru <= 12 && !S.kara && S.enCok <= 8, '300 sn deniz efektleri', S);
  /* 4) yük: efekt başına bir çizim; kapalıyken sıfır iz */
  const Y = await p.evaluate(() => { const E = HKA.efekt, g = HKG.ctx, f = g.drawImage; let n = 0; g.drawImage = function () { n++; return f.apply(g, arguments); }; const t = HKG.t, r = HKG.v('render'), o = {}; E.sira().suru = 1e9;
    E.liste.length = 0; r(); n = 0; r(); o.bos = n; E.liste.push({ ad: 'suru', x: 1, y: -3, t: t - 6 }, { ad: 'sicra', x: -1.7, y: -1.8, t: t - 0.2 }); n = 0; r(); o.dolu = n; window.HK_FX_OFF = 1; n = 0; r(); o.kapali = n; const L = E.liste.length; E.sicra(-1.7, -1.8, 'q'); E.para(9.88, 4.55); o.ek = E.liste.length - L; window.HK_FX_OFF = 0; delete g.drawImage; return o; });
  ok(Y.dolu - Y.bos <= 2 && Y.dolu > Y.bos && Y.kapali <= Y.bos && !Y.ek, 'çizim yükü', Y);
  ok(!errs.length, 'sayfa hatası', errs.slice(0, 3)); await b.close();
  console.log(JSON.stringify({ K, B, S, Y })); console.log(fail.length ? 'EFEKT_FAIL\n - ' + fail.join('\n - ') : 'EFEKT_OK'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('EFEKT_FAIL', e.message); process.exit(1); });
