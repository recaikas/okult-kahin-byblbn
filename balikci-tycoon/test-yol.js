/* v2.37 — YOL: 5 aşama, 17 eklenti, üçer çeşit, 5 seviye; aşama kuralı (önce 2 eklenti), kayıt, eski süslerin geçişi ve iadesi, YOLUM paneli, arkada ses.
   Kullanım: URL=http://localhost:8106/index.html node test-yol.js [ekran.png] */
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
  await p.evaluate(() => { const S = BT.S; S.ctrl = 2; S.tut = 99; S.cash = 9e6; S.rep = 9999; BT.areas.forEach(a => { a.locked = false; });
    window.__ns = setInterval(() => { const s = document.getElementById('stallScr'); if (s && !s.classList.contains('hidden')) document.getElementById('stallGo').click(); }, 300); });
  await sleep(300);
  const R = await p.evaluate(() => {
    const o = {}, Y = BT.yol, X = BT.sus, near = (a, b) => Math.abs(a - b) < 1e-9; o.n = Y.L.length; o.st = [1, 2, 3, 4, 5].map(s => Y.L.filter(q => q.st === s).length); o.kotu = [];
    Y.L.forEach(q => {
      if (q.v.length < 3) o.kotu.push(q.id + ' çeşit'); if (/sus_|\{v\}/.test(Y.txt(q, 3))) o.kotu.push(q.id + ' yazı'); if (q.adet) return;
      const f0 = X.eff(q.b[0]); Y.al(q.id); const f1 = X.eff(q.b[0]); for (let i = 0; i < 6; i++) Y.al(q.id); const f5 = X.eff(q.b[0]);
      if (!(near(f1 - f0, q.b[1]) && near(f5 - f0, 5 * q.b[1]) && Y.l(q.id) === 5)) o.kotu.push(q.id + ' etki ' + [f0, f1, f5, Y.l(q.id)]);
      Y.cesit(q.id, 2); if (Y.v(q.id) !== 2 || Y.l(q.id) !== 5) o.kotu.push(q.id + ' çeşit seçimi');
    });
    const sv = JSON.parse(JSON.stringify(BT.buildSave())); o.kay = JSON.stringify(sv.yol.havuz); BT.loadFrom(sv); o.geri = [Y.l('havuz'), Y.v('havuz'), Y.say()];
    /* eski kayıt (v2.36): süs dizisi, yol yok */
    const es = JSON.parse(JSON.stringify(sv)); delete es.yol; es.env = 3; es.cash = 1000; es.decor = es.decor.map(() => 0); es.decor[2] = 3; es.decor[5] = 1; es.decor[1] = 1; es.decor[11] = 2; es.decor[es.decor.length - 1] = 2;
    BT.loadFrom(es); o.eski = { bank: Y.l('bank'), iade: [1, 2, 3].reduce((a, l) => a + (l === 1 ? 400 : Math.round(400 * HKG.v('DEC_CK')[l - 1] / 50) * 50), 0), kemer: Y.l('kemer'), lamba: Y.l('lamba'), cit: Y.l('cit'), cash: BT.S.cash, hut: BT.decorById('gozcu').got, hutSv: BT.decorById('gozcu').sv, rm: BT.decor.filter(d => d.rm && d.got).length, say: Y.say(), env: BT.envStage() };
    const s2 = JSON.parse(JSON.stringify(BT.buildSave())), c2 = BT.S.cash; BT.loadFrom(s2); o.iki = BT.S.cash === c2 && Y.l('kemer') === 1;
    /* v2.44: çit ve bank kalktı; alınmış olanın parası bir kez iade edilir */
    const s4 = JSON.parse(JSON.stringify(BT.buildSave())); s4.yol.cit = [1, 1]; s4.yol.bank = [3, 0]; const c4 = s4.cash; BT.loadFrom(s4); o.kalk = [BT.S.cash - c4 === 600 + o.eski.iade, Y.l('cit'), Y.l('bank')]; const s5 = JSON.parse(JSON.stringify(BT.buildSave())), c5 = BT.S.cash; BT.loadFrom(s5); o.kalk.push(BT.S.cash === c5);
    /* aşama kuralı */
    ['saksi', 'lamba', 'simit', 'tabela', 'kemer', 'cay', 'kilim', 'kir'].forEach(id => Y.ver(id, 0)); BT.S.yol = {}; BT.S.env = 1; o.eksik = [Y.eksik()]; Y.al('saksi'); o.eksik.push(Y.eksik()); Y.al('kir'); o.eksik.push(Y.eksik()); BT.S.env = 5; o.eksik.push(Y.eksik()); BT.S.env = 1; BT.S.cash = 9e6; return o;
  });
  ok(R.n === 15 && R.st.join() === '2,3,3,3,4', 'sayı ' + R.n + ' ' + R.st); ok(!R.kotu.length, R.kotu.join(' | ')); ok(R.kay === '[5,2]' && R.geri.join() === '5,2,13', 'kayıt ' + R.kay + ' ' + R.geri);
  ok(R.eski.bank === 0 && R.eski.kemer === 1 && R.eski.lamba === 1 && R.eski.cit === 0 && R.eski.cash === 1000 + 1300 + 5200 + 7800 + R.eski.iade && R.eski.hut && R.eski.hutSv === 2 && R.eski.rm === 0 && R.eski.env === 3, 'eski kayıt ' + JSON.stringify(R.eski)); ok(R.iki, 'ikinci yükleme'); ok(R.kalk.join() === 'true,0,0,true', 'çit/bank iadesi ' + R.kalk); ok(R.eksik.join() === '2,1,0,0', 'aşama kuralı ' + R.eksik);
  await sleep(300); await p.evaluate(() => { document.querySelectorAll('.overlay:not(.hidden)').forEach(e => e.classList.add('hidden')); });
  await p.click('.dtab[data-t="build"]'); await sleep(250); await p.click('#dpSub button[data-s="decor"]'); await sleep(350);
  const K = await p.evaluate(() => [...document.querySelectorAll('#dpCards .dcard')].map(c => c.querySelector('b').textContent + '|' + c.querySelector('small').textContent + '|' + c.querySelector('button').textContent));
  ok(/YOLUM/.test(K[0]) && K.some(t => /Arnavut/.test(t)) && K.some(t => /Kır Çiçekleri/.test(t)) && !K.some(t => /Havuz|Mendirek/.test(t)), 'kartlar ' + K.join(' // '));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2].replace('.png', '0.png') });
  await p.evaluate(() => document.querySelector('#dpCards .dcard button').click()); await sleep(250);
  const P = () => p.evaluate(() => ({ ac: !document.getElementById('yolScr').classList.contains('hidden'), rows: document.querySelectorAll('#yolList .yRow').length, tab: document.querySelector('.yTab.on').dataset.s, big: !!document.querySelector('#yolList .big'), tas: [...document.querySelectorAll('#yolScr button, #yolScr .yAd')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), w: document.getElementById('yolList').scrollWidth - document.getElementById('yolList').clientWidth }));
  let q = await P(); ok(q.ac && q.tab === '2' && q.big && q.rows === 3 && q.w <= 1, 'panel ' + JSON.stringify(q)); ok(!q.tas.length, 'taşan yazı ' + q.tas.join(' | '));
  await p.click('#yolList .big'); await sleep(200); ok(await p.evaluate(() => BT.envStage()) === 2, 'aşama yapılmadı');
  await p.click('#yolList [data-b="lamba"]'); await p.click('#yolList [data-b="simit"]'); await sleep(100); await p.click('#yolList [data-v="simit|1"]'); await sleep(150);
  ok(await p.evaluate(() => BT.yol.l('lamba') === 1 && BT.yol.v('simit') === 1), 'panelden alım / çeşit'); if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  for (const s of [1, 3, 4, 5]) { await p.click('.yTab[data-s="' + s + '"]'); await sleep(80); q = await P(); ok(q.tab === '' + s && !q.tas.length && q.w <= 1, 'sekme ' + s + JSON.stringify(q)); }
  await p.click('#yolX'); await sleep(100); ok(!(await P()).ac, 'panel kapanmadı');
  /* bütün çeşitler iki çizim modunda hatasız */
  await p.evaluate(() => { BT.S.env = 5; }); for (const v of [0, 1, 2]) { await p.evaluate(v => BT.yol.L.forEach(o => BT.yol.ver(o.id, o.adet || (1 + v * 2), v)), v); await sleep(250); }
  const ses = await p.evaluate(async () => { const A = HKG.v('AC'); if (!A) return 'yok'; const g = v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; const w = () => new Promise(r => setTimeout(r, 400)); const a = A.state; g(true); await w(); const b = A.state; g(false); await w(); return [a, b, HKG.v('AC').state]; });
  ok(ses === 'yok' || (ses[1] === 'suspended' && ses[2] === 'running'), 'arkada ses ' + ses);
  ok(!errs.length, 'hata ' + errs.slice(0, 3)); await b.close();
  console.log(fail.length ? 'HATA\n' + fail.join('\n') : 'TAMAM'); process.exit(fail.length ? 1 : 0);
})();
