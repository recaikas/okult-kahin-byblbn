/* v2.29.3 Ofis önü: antlaşma paletleri (yer sabit, biten paleti kamyonet alır), borsa tahtası; iki görünümde de hatasız çizilir; oyunun parasına dokunmaz.
   Kullanım: node test-palet.js (PW_EXE, URL isteğe bağlı) */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { p } = await openGame(b, 'tr', { width: 390, height: 780 }, 2), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/HKA\./.test(m.text())) errs.push(m.text()); });
  const R = await p.evaluate(async () => {
    const S = BT.S, M = BT.M(), o = {}, wait = ms => new Promise(r => setTimeout(r, ms)); S.tut = 99; S.ctrl = 2; S.cash = 1e5; M.office = true; BT.achMute(true); BT.day.phase = 'play'; BT.day.t = 60;
    document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); for (let i = 0; i < 12; i++) BT.closeDay(); M.active.length = 0;
    const kabul = (i, c) => { const mk = { id: 'p' + i, co: M.co[c].id, ty: 'std', k: 'fileto', f: 'hamsi', need: 12, rew: 500, rel: 3, dur: 900, day: M.day }; M.offers.push(mk); S.cash = 1e5; BT.acceptContract(mk); const a = M.active[M.active.length - 1]; a.left = 900; return a; };
    const a = [kabul(0, 0), kabul(1, 4), kabul(2, 8)]; a.forEach((q, i) => { q.got = i * 5; }); BT.player.x = BT.office.x + 1.6; BT.player.y = BT.office.y + 1.2; await wait(700);
    o.yer = a.map(q => BT.ctrPal.slot(q)); const c0 = S.cash; a[0].got = 12; BT.completeContract(a[0]); o.kaz = S.cash - c0; o.giden = BT.ctrPal.out.length; o.sabit = [1, 2].map(i => BT.ctrPal.slot(a[i]));
    const y = kabul(3, 5); o.yeni = BT.ctrPal.slot(y); o.kam = [];  for (let i = 0; i < 40 && BT.ctrPal.out.length; i++) { const v = BT.ctrPal.truck.on; if (o.kam.indexOf(v) < 0) o.kam.push(v); await wait(300); } o.bitti = BT.ctrPal.out.length; o.nokta = BT.ctrPal.pts(); o.up = BT.ctrPal.up() === (M.ih[M.ih.length - 1] >= M.ih[M.ih.length - 2]);
    const d = JSON.parse(JSON.stringify(BT.buildSave())); o.temiz = JSON.stringify(d.mk || d).indexOf('_p') < 0; o.yukle = BT.loadFrom(d) !== false; await wait(500); return o;
  });
  await p.evaluate(() => { const q = document.querySelector('#gfxSeg button[data-g="0"], #gfxSeg button'); if (q) q.click(); }); await sleep(900);
  ok(R.yer.join() === '0,1,2', 'yerler ' + R.yer); ok(R.sabit.join() === '1,2' && R.yeni === 0, 'yer sabit değil ' + [R.sabit, R.yeni]); ok(R.kaz > 0 && R.giden === 1 && R.bitti === 0, 'biten palet ' + [R.kaz, R.giden, R.bitti]);
  ok(R.nokta.length === 8 && R.nokta.every(v => v >= 0 && v <= 5) && R.up, 'tahta ' + JSON.stringify(R.nokta)); ok(R.temiz && R.yukle, 'kayıt'); ok(/1,2,3$/.test(R.kam.join()), 'kamyonet ' + R.kam); ok(!errs.length, errs[0]);
  console.log(fail.length ? 'PALET_FAIL\n - ' + fail.join('\n - ') : 'PALET_OK ' + JSON.stringify(R)); await b.close(); process.exit(fail.length ? 1 : 0);
})();
