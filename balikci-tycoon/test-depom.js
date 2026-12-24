/* v2.41 — DEPOM: odada yürüme, elle koyma ve alma, dizme kuralları, gizli etkiler, hamal kilidi, kapasite, stok uyumu, kayıt, eski kayıt, bozuk kayıt, panel.
   Kullanım: URL=http://localhost:8106/index.html node test-depom.js [ekran.png] */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8106/index.html';
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/HKA\./.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]');
  await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(600);
  await p.evaluate(() => { const S = BT.S; S.ctrl = 2; S.tut = 99; S.cash = 9e6; S.rep = 9999; S.help = Object.assign(S.help || {}, { depom: 1 }); BT.areas.forEach(a => { a.locked = false; });
    window.__ns = setInterval(() => { ['stallScr'].forEach(i => { const s = document.getElementById(i); if (s && !s.classList.contains('hidden')) document.getElementById('stallGo').click(); }); }, 300); });
  await sleep(300);
  const R = await p.evaluate(() => {
    const o = { cap: [] }, X = BT.dpm, D = BT.DEPOT, d = BT.depo; BT.S.dpo = null;
    for (let l = 1; l <= 5; l++) { D.lvl = l; const q = X.kur(); X.taze(); o.cap.push([d.rawCap(), d.coldCap(), d.depotCap(), X.uygun(q.e), q.e.length].join()); }
    /* kurallar */
    BT.S.dpo = null; D.lvl = 1; D.raw = {}; D.cold = {}; const q = X.kur(); X.taze();
    o.kural = [X.uygun([{ i: 'raf', x: 2, y: 0 }]), X.uygun([{ i: 'kasa', x: 0, y: 2 }]), X.uygun([{ i: 'raf', x: 0, y: 0 }, { i: 'kasa', x: 1, y: 0 }]), X.uygun([{ i: 'kasa', x: 0, y: 1 }, { i: 'kasa', x: 1, y: 2 }, { i: 'kasa', x: 2, y: 0 }]), X.uygun([{ i: 'kasa', x: 0, y: 1 }])];
    /* gizli etkiler */
    D.lvl = 5; const E = (i, x, y) => ({ i, v: 0, x, y, s: {} }); q.lv = 5; q.e = [E('buz', 1, 0), E('raf', 1, 2), E('aski', 4, 2), E('dolap', 6, 0), E('kasa', 3, 0), E('kasa', 1, 4), E('araba', 6, 4)]; X.taze(); const c = X.onb();
    o.iyi = [X.iyi(0, 'fish|hamsi'), X.iyi(1, 'fish|hamsi'), X.iyi(4, 'fish|hamsi'), X.iyi(2, 'fume|hamsi'), X.iyi(3, 'fileto|hamsi')]; o.yakin = c.h[5] > c.h[4]; o.gecerli = X.uygun(q.e);
    const h1 = c.h[1]; q.e.push(E('masa', 1, 3)); X.taze(); o.masa = X.uygun(q.e) ? X.onb().h[1] / h1 : 0; q.e.pop();
    q.e[1].x = 2; X.taze(); o.koku = [X.iyi(1, 'fish|hamsi') < 0.45]; q.e[1].x = 1; X.taze();
    /* fiyat ve stok uyumu */
    D.raw = { 'fish|hamsi': 12 }; D.cold = {}; q.e[0].s = { 'fish|hamsi': 12 }; const f1 = d.toptanUnit('fish|hamsi'); q.e[0].s = {}; q.e[1].s = { 'fish|hamsi': 12 }; const f2 = d.toptanUnit('fish|hamsi'); o.fiyat = f1 / f2;
    D.raw = { 'fish|hamsi': 5, 'fish|uskumru': 7 }; D.cold = { 'fileto|hamsi': 9 }; X.esit(); const T = {}; q.e.forEach(e => { for (const k in e.s) T[k] = (T[k] || 0) + e.s[k]; }); o.esit = JSON.stringify(Object.keys(T).sort().map(k => k + T[k]));
    /* kayıt */
    q.t = 2; q.n = 17; const sv = JSON.parse(JSON.stringify(BT.buildSave())); BT.loadFrom(sv); const g = X.q(); o.geri = [g.t, g.n, g.lv, g.e.length, g.e[0].i].join(); o.ayni = JSON.stringify(BT.buildSave().dpo) === JSON.stringify(sv.dpo);
    const es = JSON.parse(JSON.stringify(sv)); delete es.dpo; BT.loadFrom(es); o.eski = [X.q().lv, d.rawCap(), d.coldCap(), D.raw['fish|uskumru']].join();
    const bz = JSON.parse(JSON.stringify(sv)); bz.dpo = { t: 99, n: 'x', lv: 77, e: [['raf', 9, 50, 1, 3], ['yok', 1, 1, 1], 5, null, ['kasa', 1, 2, 2, { 'fish|hamsi': 999, 'a|b': 1 }]] }; BT.loadFrom(bz); o.bozuk = [X.q().t, X.uygun(X.q().e), X.q().e.some(e => e.i === 'yok')].join();
    return o;
  });
  ok(JSON.stringify(R.cap) === JSON.stringify(['30,30,30,true,2', '30,30,60,true,4', '30,30,60,true,5', '80,60,140,true,10', '80,60,140,true,11']), 'kapasite ' + JSON.stringify(R.cap));
  ok(R.kural.join() === 'false,false,false,false,true', 'diziliş kuralları ' + R.kural); ok(R.gecerli && R.yakin, 'yakınlık');
  ok(R.iyi[0] === 1 && R.iyi[2] > R.iyi[1] && R.iyi[3] === 1 && R.iyi[4] === 0.9, 'iyi durma ' + R.iyi); ok(Math.abs(R.masa - 1.25) < 0.01, 'masa ' + R.masa); ok(R.koku[0], 'füme kokusu'); ok(R.fiyat > 1.05 && R.fiyat < 1.25, 'fiyat ' + R.fiyat);
  ok(R.esit === '["fileto|hamsi9","fish|hamsi5","fish|uskumru7"]', 'stok uyumu ' + R.esit); ok(R.geri === '2,17,5,7,buz' && R.ayni, 'kayıt ' + R.geri + ' ' + R.ayni); ok(R.eski === '5,80,60,7', 'eski kayıt ' + R.eski); ok(R.bozuk === '3,true,false', 'bozuk kayıt ' + R.bozuk);

  /* oyuncu eliyle: yürür, bırakır, alır; çiğ balık kapıda kendiliğinden raflanmaz */
  await p.evaluate(() => { document.querySelectorAll('.overlay:not(.hidden)').forEach(e => e.classList.add('hidden')); const D = BT.DEPOT, P = BT.player; BT.S.dpo = null; D.lvl = 1; D.raw = {}; D.cold = {}; BT.dpm.taze(); BT.S.cash = 9e6; BT.day.t = 20; P.carry.length = 0; for (let i = 0; i < 5; i++) P.carry.push({ k: 'fish', f: 'hamsi' }); P.x = D.door.x; P.y = D.door.y + 0.4; HKG.v('syncPause')(); });
  await sleep(700); ok(await p.evaluate(() => BT.player.carry.length === 5 && !document.getElementById('tradeBtn').classList.contains('hidden')), 'kapıda kendiliğinden bırakmaz, DEPO düğmesi çıkar');
  await p.click('#tradeBtn'); await sleep(300); const t0 = await p.evaluate(() => BT.day.t);
  const bas = i => p.evaluate(i => { const e = BT.dpm.q().e[i]; BT.dpm.dokun((e.x - e.y) * 12, (e.x + e.y + 1) * 6 - 2); }, i);
  await bas(0); await p.waitForSelector('#dpmBil [data-koy]', { timeout: 6000 }); await p.click('#dpmBil [data-koy]'); await p.waitForFunction(() => BT.player.carry.length === 0, null, { timeout: 8000 }).catch(() => fail.push('elle bırakma'));
  const A = await p.evaluate(() => ({ raw: BT.DEPOT.raw['fish|hamsi'], s: BT.dpm.q().e[0].s['fish|hamsi'], n: BT.dpm.q().n, t: BT.day.t, yazi: document.getElementById('dpmScr').textContent })); ok(A.raw === 5 && A.s === 5 && A.n === 5 && A.t > t0, 'elle taşıma ' + JSON.stringify(A).slice(0, 80)); ok(!/undefined|NaN|\{[a-z]\}|dm[A-Z]/.test(A.yazi), 'yazı ' + A.yazi.slice(0, 200));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await p.click('#dpmBil [data-al]'); await p.waitForFunction(() => BT.player.carry.length === 5, null, { timeout: 8000 }).catch(() => fail.push('elle alma')); ok(await p.evaluate(() => !BT.DEPOT.raw['fish|hamsi']), 'alma sonrası stok');
  /* v2.44: depo şartı yok: hamal en baştan tutulur, kapıda mal kendiliğinden iner, kötü diziliş ceza getirmez */
  const Z = await p.evaluate(() => { const X = BT.dpm, q = X.q(); q.n = 0; X.taze(); let a = 9, b = 0, h = 9; for (const k of ['fish|hamsi', 'fileto|hamsi', 'fume|hamsi']) for (const e of q.e) { const s0 = e.s; e.s = { [k]: 1 }; const v = X.kat(k); a = Math.min(a, v); b = Math.max(b, v); h = Math.min(h, X.hiz(k)); e.s = s0; } return [a, b, h]; }); ok(Z[0] >= 1 && Z[1] <= 1.1001 && Z[2] >= 1, 'diziliş cezası ' + Z);
  /* dizme, satın alma, hava */
  await p.click('#dpmTabs [data-s="diz"]'); await sleep(120); ok(await p.evaluate(() => { const q = BT.dpm.q(); BT.dpm.ui.i = 1; BT.dpm.dokun((1 - 1) * 12, (1 + 1) * 6 + 6); return q.e[1].x === 1 && q.e[1].y === 1; }), 'taşıma');
  await p.click('#dpmTabs [data-s="al"]'); await sleep(200); const c0 = await p.evaluate(() => [BT.S.cash, BT.dpm.q().e.length]); await p.click('#dpmBil [data-ea="fici"]'); await sleep(200); ok(await p.evaluate(c => BT.S.cash < c[0] && BT.dpm.q().e.length === c[1] + 1 && BT.dpm.uygun(BT.dpm.q().e), c0), 'satın alma'); ok(await p.evaluate(() => BT.depo.rawCap()) === 40, 'yeni kapasite');
  await p.click('#dpmTabs [data-s="hav"]'); await sleep(200); await p.click('#dpmBil [data-hv="2"]'); ok(await p.evaluate(() => BT.dpm.q().t) === 2, 'hava');
  await p.click('#dpmX'); await sleep(300); ok(await p.evaluate(() => document.getElementById('dpmScr').classList.contains('hidden')), 'kapanış');
  ok(!errs.length, 'hatalar ' + errs.slice(0, 4).join(' | '));
  await b.close(); console.log(fail.length ? 'DEPOM FAIL\n' + fail.join('\n') : 'DEPOM OK'); process.exit(fail.length ? 1 : 0);
})();
