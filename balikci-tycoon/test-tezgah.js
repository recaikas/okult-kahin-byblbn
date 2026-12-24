/* v2.40 — TEZGÂHIM: 25 eklenti (yer başına 5, dörder çeşit, 3 seviye), aşama kuralı, tasarım (gövde, tente, tepe), etkiler, kayıt, eski kayıt, panel, bütün çizimler.
   Kullanım: URL=http://localhost:8106/index.html node test-tezgah.js [ekran.png] */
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
  await p.evaluate(() => { const S = BT.S; S.ctrl = 2; S.tut = 99; S.cash = 9e6; S.rep = 9999; S.fumeM = [1, 1, 0]; BT.areas.forEach(a => { a.locked = false; a.lvl = 1; }); BT.rebuildCounters(); BT.counters.forEach(c => BT.setStall(c.key, true));
    window.__ns = setInterval(() => { const s = document.getElementById('stallScr'); if (s && !s.classList.contains('hidden')) document.getElementById('stallGo').click(); }, 300); });
  await sleep(300);
  const R = await p.evaluate(() => {
    const o = { kotu: [] }, X = BT.tz, near = (a, b) => Math.abs(a - b) < 1e-9, c = BT.counters.find(q => q.z === 0 && /^b\d$/.test(q.key)), diger = BT.counters.find(q => q.z === 1 && /^b\d$/.test(q.key)); o.n = X.L.length; o.yer = [0, 1, 2, 3, 4].map(y => X.L.filter(q => q.y === y).length);
    o.kural = [X.eksik(0), X.al(0, 'kilim')]; const raf0 = BT.counterMax(c), kasa0 = BT.st.trayCap(c), kar0 = BT.st.profit(c);
    o.ilk = [X.al(0, 'golge'), X.eksik(0), X.q(0).p[0]]; for (let i = 0; i < 4; i++) for (let z = 0; z < 4; z++) BT.st.buy(z, 'ctr'); o.st = X.st(0);
    const raf1 = BT.counterMax(c), kasa1 = BT.st.trayCap(c), kar1 = BT.st.profit(c);
    X.L.forEach(q => {
      if (q.v.length !== 4 || q.v.some(v => !v.tr || !v.en)) o.kotu.push(q.id + ' çeşit'); if (/tzE_|sus_|\{v\}/.test(X.txt(q, 3))) o.kotu.push(q.id + ' yazı');
      if (!X.l(0, q.id)) X.al(0, q.id); const e1 = X.eff(c, q.b[0]), f2 = X.fiyat(0, q.id); X.al(0, q.id); X.al(0, q.id); const son = X.al(0, q.id), e3 = X.eff(c, q.b[0]);
      if (!near(e3 - e1, 2 * q.b[1]) || son || X.l(0, q.id) !== 3 || X.fiyat(0, q.id) !== 0 || !(f2 > 0)) o.kotu.push(q.id + ' etki ' + [e1, e3, son, f2]);
      if (X.eff(diger, q.b[0])) o.kotu.push(q.id + ' öteki tezgâha geçti');
      X.cesit(0, q.id, 3); if (X.v(0, q.id) !== 3 || X.l(0, q.id) !== 3) o.kotu.push(q.id + ' çeşit seçimi');
    });
    ['dolap', 'vitrin'].forEach(i => X.tak(0, i)); o.raf = BT.counterMax(c) - raf1; X.tak(0, 'kasa'); o.kasa = BT.st.trayCap(c) / kasa1; ['yelken', 'kilim', 'limon', 'ciroz', 'altin'].forEach(i => X.tak(0, i)); o.kar = X.eff(c, 'custval'); o.bir = X.q(0).p.join();
    X.hava(0, 0, 2); X.hava(0, 1, 1); X.hava(0, 2, 3); o.d = X.ciz(c).d.join() + '|' + X.ciz(diger).d.join();
    const sv = JSON.parse(JSON.stringify(BT.buildSave())); BT.loadFrom(sv); o.geri = [X.q(0).d.join(), X.q(0).p.join(), X.l(0, 'can'), X.v(0, 'can'), X.q(1).p.filter(Boolean).length, X.st(0)];
    const es = JSON.parse(JSON.stringify(sv)); delete es.tzg; BT.loadFrom(es); o.eski = [X.st(0), X.q(0).p.filter(Boolean).length, X.q(2).d.join(), BT.S.cash === es.cash];
    const bz = JSON.parse(JSON.stringify(sv)); bz.tzg = [{ o: { golge: [99, 99], yok: [1, 1] }, p: ['kilim', 'yok', 7], d: [9, -4, 'x'] }, null, 5]; BT.loadFrom(bz); o.bozuk = [X.l(0, 'golge'), X.v(0, 'golge'), X.q(0).p.filter(Boolean).length, X.q(0).d.join()];
    BT.loadFrom(sv); return o;
  });
  ok(R.n === 25 && R.yer.join() === '5,5,5,5,5', 'sayı ' + R.n + ' ' + R.yer); ok(!R.kotu.length, R.kotu.join(' | '));
  ok(R.kural[0] === 1 && R.kural[1] === false && R.ilk.join() === 'true,0,golge' && R.st === 5, 'aşama kuralı ' + JSON.stringify([R.kural, R.ilk, R.st]));
  ok(R.raf === 15 && Math.abs(R.kasa - 1.45) < 0.03, 'raf/kasa ' + R.raf + ' ' + R.kasa); ok(R.bir === 'yelken,kilim,limon,ciroz,altin' && R.kar > 0.2 && R.kar < 0.25, 'takma ' + R.bir + ' ' + R.kar);
  ok(R.d === '2,1,3|1,1,1', 'tasarım ' + R.d); ok(JSON.stringify(R.geri) === '["2,1,3","yelken,kilim,limon,ciroz,altin",3,3,0,5]', 'kayıt ' + JSON.stringify(R.geri));
  ok(JSON.stringify(R.eski) === '[5,0,"2,2,2",true]', 'eski kayıt ' + JSON.stringify(R.eski)); ok(R.bozuk[0] === 3 && R.bozuk[1] === 3 && R.bozuk[2] === 0 && R.bozuk[3] === '3,0,0', 'bozuk kayıt ' + JSON.stringify(R.bozuk));

  /* bütün görünümler hatasız ve boş olmadan çizilir */
  const G = await p.evaluate(() => {
    const X = BT.tz, o = { n: 0, kotu: [] }, bak = (ad, u) => { o.n++; if (!u || u.length < 300) o.kotu.push(ad); };
    for (let st = 1; st <= 5; st++) for (let a = 0; a < 4; a++) for (let t = 0; t < 4; t++) for (let k = 0; k < (st === 5 ? 4 : 1); k++) if (st < 5 || (a + t + k) % 2) bak([st, a, t, k].join(), HKA.tzResim({ st, d: [a, t, k], p: [null, null, null, null, null] }, 'hamsi', (a + t) % 5));
    const S = new Set(); X.L.forEach(q => q.v.forEach((_, v) => [1, 3].forEach(l => { const P = [null, null, null, null, null]; P[q.y] = [q.id, v, l]; bak(q.id + v + l, HKA.tzResim({ st: 5, d: [0, 0, 0], p: P }, 'hamsi', 0)); const i = HKA.tzIkon(q.id, v, l); bak('simge ' + q.id + v + l, i); if (l === 1) S.add(i); })));
    o.farkli = S.size; return o;
  });
  ok(!G.kotu.length && G.farkli === 100, 'çizimler ' + G.n + ' ' + G.farkli + ' ' + G.kotu.slice(0, 6));

  /* panel */
  await p.evaluate(() => { document.querySelectorAll('.overlay:not(.hidden)').forEach(e => e.classList.add('hidden')); const X = BT.tz; BT.S.tzg = []; X.taze(); X.ac(0, 0); }); await sleep(300);
  const P = () => p.evaluate(() => ({ ac: !document.getElementById('tzScr').classList.contains('hidden'), tab: document.querySelector('#tzScr .yTab.on').dataset.y, sat: document.querySelectorAll('#tzScr .yRow').length, yazi: [...document.querySelectorAll('#tzScr button, #tzScr p, #tzScr b, #tzScr small')].map(e => e.textContent).join('|'), p: BT.tz.q(0).p.join(), d: BT.tz.q(0).d.join(), cash: BT.S.cash }));
  let a = await P(); ok(a.ac && a.tab === '0' && a.sat === 5 && !/undefined|NaN|\{[a-z]\}|tz[A-Z]/.test(a.yazi), 'panel ' + JSON.stringify(a).slice(0, 300));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await p.click('#tzScr .yRow .yBuy'); await sleep(150); let c = await P(); ok(c.p.startsWith('golge') && c.cash < a.cash, 'alma ' + c.p + ' ' + (a.cash - c.cash));
  await p.click('#tzScr .yRow .yC:nth-child(3)'); await sleep(120); ok(await p.evaluate(() => BT.tz.v(0, 'golge')) === 2, 'renk');
  await p.click('#tzScr .yTab[data-y="-1"]'); await sleep(200); a = await P(); ok(a.tab === '-1' && a.sat === 3 && !/undefined|NaN|\{[a-z]\}|tz[A-Z]/.test(a.yazi), 'tasarım sekmesi ' + a.sat);
  await p.click('#tzScr [data-hv="0|3"]'); await sleep(120); await p.click('#tzScr [data-hv="1|2"]'); await sleep(120); c = await P(); ok(c.d === '3,2,0' && c.cash >= a.cash, 'gövde ve tente seçimi ' + c.d);
  await p.waitForFunction(() => { const L = [...document.querySelectorAll('#tzScr .tzDz img')]; return L.length === 12 && L.every(i => i.complete && i.naturalWidth > 20); }, null, { timeout: 8000 }).catch(() => fail.push('tasarım resimleri gelmedi'));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2].replace('.png', '2.png') });
  const D = new Set(); for (let i = 0; i < 6; i++) { await p.click('#tzScr [data-kar]'); await sleep(60); D.add((await P()).d); } ok(D.size > 1, 'karıştır');
  await p.evaluate(() => BT.tz.kapat()); ok(!(await P()).ac, 'kapanış'); await sleep(700);
  ok(!errs.length, 'hatalar ' + errs.slice(0, 4).join(' | '));
  await b.close(); console.log(fail.length ? 'TEZGAH FAIL\n' + fail.join('\n') : 'TEZGAH OK (' + G.n + ' çizim)'); process.exit(fail.length ? 1 : 0);
})();
