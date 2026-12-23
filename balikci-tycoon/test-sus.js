/* v2.36 — Süs seviyesi ve buff'ı: 13 süsün tek etkisi var, 5 seviyeye çıkar, sandıkta etkisiz, kayıtta kalır, eski kayıt Sv.1 açılır.
   Kullanım: URL=http://localhost:8106/index.html node test-sus.js [ekran.png] */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8106/index.html';
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]');
  await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(600);
  await p.evaluate(() => { const S = BT.S; S.ctrl = 2; S.tut = 99; S.cash = 9e6; S.rep = 9999; BT.areas.forEach(a => { a.locked = false; });
    window.__ns = setInterval(() => { const s = document.getElementById('stallScr'); if (s && !s.classList.contains('hidden')) document.getElementById('stallGo').click(); }, 300); });
  await sleep(300);
  const R = await p.evaluate(() => {
    const o = {}, X = BT.sus, ids = Object.keys(X.buf), near = (a, b) => Math.abs(a - b) < 1e-9; o.n = ids.length; o.kotu = [];
    ids.forEach(id => {
      const d = BT.decorById(id), k = X.buf[id][0], v = X.buf[id][1]; d.got = false; const once = X.eff(k);
      d.got = true; d.box = false; d.sv = 1; const e1 = X.eff(k); X.up(id); X.up(id); const e3 = X.eff(k); X.up(id); X.up(id); X.up(id); const e5 = X.eff(k), sv = d.sv;
      d.box = true; const eb = X.eff(k); d.box = false;
      if (!(once === 0 && near(e1, v) && near(e3, 3 * v) && near(e5, 5 * v) && sv === 5 && eb === 0)) o.kotu.push(id + ' ' + [once, e1, e3, e5, sv, eb]);
      if (/sus_|\{v\}/.test(X.txt(id, 5))) o.kotu.push(id + ' yazı ' + X.txt(id, 5));
    });
    o.yagmur = X.kotu(0.4); o.iyi = X.kotu(1.5);
    BT.decorById('bank').got = false; const p0 = X.pat(0); const bk = BT.decorById('bank'); bk.got = true; bk.sv = 5; o.pat = X.pat(0) / p0;
    BT.decorById('kilim').sv = 3;
    const sv = JSON.parse(JSON.stringify(BT.buildSave())), i = BT.decor.indexOf(BT.decorById('kilim')); o.kay = sv.decor[i];
    o.okl = BT.loadFrom(sv); o.geri = BT.decorById('kilim').sv; const eski = JSON.parse(JSON.stringify(sv)); eski.decor = eski.decor.map(x => x ? 1 : 0);
    BT.loadFrom(eski); o.eski = [BT.decorById('kilim').got, BT.decorById('kilim').sv]; const bz = JSON.parse(JSON.stringify(sv)); bz.decor[i] = 99; BT.loadFrom(bz); o.bozuk = BT.decorById('kilim').sv;
    BT.decor.forEach(d => { if (X.buf[d.id]) d.sv = 1; }); BT.decorById('fener').got = false; BT.decorById('nazar').sv = 5; BT.S.cash = 9e6; return o;
  });
  ok(R.n === 13, 'buff sayısı ' + R.n); ok(!R.kotu.length, 'etki: ' + R.kotu.join(' | ')); ok(Math.abs(R.yagmur - 0.64) < 1e-9 && R.iyi === 1.5, 'nazar ' + R.yagmur + ' ' + R.iyi);
  ok(R.pat > 1.05, 'bank sabrı ' + R.pat); ok(R.kay === 3 && R.okl && R.geri === 3, 'kayıt ' + JSON.stringify(R)); ok(R.eski[0] && R.eski[1] === 1 && R.bozuk === 5, 'eski kayıt ' + R.eski + ' ' + R.bozuk);
  await sleep(400);
  await p.evaluate(() => { document.querySelectorAll('.overlay:not(.hidden)').forEach(e => e.classList.add('hidden')); });
  await p.click('.dtab[data-t="build"]'); await sleep(250); await p.click('#dpSub button[data-s="decor"]'); await sleep(350);
  const kart = () => p.evaluate(() => [...document.querySelectorAll('#dpCards .dcard')].map(c => ({ t: c.querySelector('b').textContent, s: c.querySelector('small').textContent, r: !!c.querySelector('.susI'), b: c.querySelector('button').textContent, w: c.scrollWidth - c.clientWidth })));
  const K = await kart(); const bi = K.findIndex(c => /^Bank.*1→2/.test(c.t));
  ok(K.some(c => /Fener|Deniz/.test(c.t) && /Tekne avı/.test(c.s)), 'alınmamış fener etkisini söylemiyor ' + JSON.stringify(K)); ok(bi >= 0 && /%3 → %6/.test(K[bi].s), 'bank yükseltme kartı ' + JSON.stringify(K[bi]));
  ok(K.some(c => /Sv\.?5/.test(c.t) && /KURULU/.test(c.b)), 'son seviye kartı yok'); ok(!K.some(c => c.w > 1), 'kart taşıyor');
  if (process.argv[2]) { await p.screenshot({ path: process.argv[2] }); await p.evaluate(() => { document.getElementById('dpCards').scrollLeft = 9999; }); await sleep(200); await p.screenshot({ path: process.argv[2].replace('.png', '2.png') }); }
  if (bi >= 0) { const c0 = await p.evaluate(() => BT.S.cash), fy = await p.evaluate(() => BT.sus.cost('bank'));
    const bas = () => p.evaluate(() => { const c = [...document.querySelectorAll('#dpCards .dcard')].find(c => /^Bank/.test(c.querySelector('b').textContent)); c.querySelector('button').click(); });
    await bas(); await sleep(150); if (await p.evaluate(() => BT.decorById('bank').sv) === 1) { await bas(); await sleep(150); }
    const s = await p.evaluate(() => [BT.decorById('bank').sv, BT.S.cash]); ok(s[0] === 2 && c0 - s[1] >= fy - 500 && c0 - s[1] <= fy + 1, 'satın alma ' + JSON.stringify([s, c0, fy])); }
  /* arkada ses uyur */
  const ses = await p.evaluate(async () => { const A = HKG.v('AC'); if (!A) return 'yok'; const g = v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; const w = () => new Promise(r => setTimeout(r, 400)); const a = A.state; g(true); await w(); const b = A.state; g(false); await w(); return [a, b, HKG.v('AC').state]; });
  ok(ses === 'yok' || (ses[1] === 'suspended' && ses[2] === 'running'), 'arkada ses ' + ses);
  ok(!errs.length, 'hata ' + errs.slice(0, 3)); await b.close();
  console.log(JSON.stringify({ n: R.n, ses, kart: K.length })); console.log(fail.length ? 'HATA\n' + fail.join('\n') : 'TAMAM'); process.exit(fail.length ? 1 : 0);
})();
