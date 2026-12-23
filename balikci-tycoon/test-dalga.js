/* v2.35 TEZGÂH AÇTIKÇA BÜYÜYEN BORSA: 30 → 48 → 65 → 82 → 100, kapatınca gitmez, kayıt ve eski kayıt, liste sınırı, veri sağlamlığı, ekran 320/390 TR/EN.
   Kullanım: node test-dalga.js (PW_EXE, URL, SC isteğe bağlı) */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const fail = [], errs = [], ok = (c, m, x) => { if (!c) fail.push(m + (x === undefined ? '' : ' ' + JSON.stringify(x))); };
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  for (const [W, H, LN] of [[390, 844, 'tr'], [320, 568, 'en']]) {
    const { p } = await openGame(b, LN, { width: W, height: H }, W === 320 ? 1 : 2); p.on('pageerror', e => errs.push(e.message));
    const R = await p.evaluate(() => {
      const S = BT.S, o = { n: [] }, K = BT.mkt; let M = BT.M(); S.tut = 99; S.cash = 9e5; S.rep = 900; M.office = true; BT.day.phase = 'play'; BT.day.t = 60; document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden'));
      BT.counters.forEach((c, i) => { c.open = i === 0; }); K.dalga(); o.n.push(M.co.length); o.b0 = M.notif.length;
      for (let i = 1; i < BT.areas.length; i++) BT.areas[i].locked = false; BT.rebuildCounters();
      for (let i = 1; i < 4; i++) { BT.counters[i].open = true; K.dalga(); o.n.push(M.co.length); K.dalga(); if (i === 1) { BT.buyShares('tofos', 40); o.al = M.co.find(c => c.id === 'tofos').own; BT.closeDay(); } }
      o.bild = M.notif.length - o.b0; BT.counters[2].open = false; K.dalga(); o.kapali = M.co.length;
      BT.project.done = true; BT.rebuildCounters(); const h = BT.counters.find(c => c.key === 'hal'); o.hal = !!h; h.open = true; K.dalga(); o.n.push(M.co.length);
      for (let i = 0; i < 6; i++) BT.closeDay(); o.fiyat = M.co.every(c => c.price > 0 && isFinite(c.price) && c.tot > 0); o.end = M.idx;
      o.tek = new Set(M.co.map(c => c.id)).size; o.offers = M.offers.length;
      const sv = JSON.parse(JSON.stringify(BT.buildSave())), p0 = M.co.map(c => c.price).join(); o.boy = JSON.stringify(sv.mk).length; o.ac = BT.loadFrom(JSON.parse(JSON.stringify(sv))) !== false; M = BT.M(); K.dalga();
      o.yuk = M.co.length === 100 && M.co.map(c => c.price).join() === p0 && M.co.find(c => c.id === 'tofos').own === o.al;
      /* v2.34 kaydı: 30 şirket, tz yok, bütün tezgâhlar açık */
      const e = JSON.parse(JSON.stringify(sv)); delete e.mk.tz; const D = new Set(K.veri.dalga.flat().map(c => c.id)); e.mk.co = e.mk.co.filter(c => !D.has(c.id)); e.mk.bx.co = e.mk.bx.co.filter(c => !D.has(c.id)); e.mk.bx.ek = e.mk.bx.ek.filter(c => !D.has(c.id)); if (e.mk.bx.hes && e.mk.bx.hes.o) delete e.mk.bx.hes.o.poz.tofos;
      BT.loadFrom(e); M = BT.M(); o.es0 = M.co.length; BT.counters.forEach(c => { c.open = true; }); K.dalga(); o.es1 = M.co.length; for (let i = 0; i < 4; i++) BT.closeDay();
      BT.loadFrom(sv); M = BT.M(); BT.counters.forEach(c => { c.open = true; }); K.dalga(); M.co.filter(c => D.has(c.id) && c.id < 'c').forEach(c => { c.yeni = M.day; });
      /* veri */
      const V = K.veri, L = V.dalga.flat(); o.veri = L.filter(c => { const I = V.info[c.id], r = V.rep[c.id]; return !(V.logo[c.id].length === 100 && I.br[0].e[4].length === 64 && c.p5.t.tr && c.p15.t.en && I.t.en && r.s.en && V.mali[c.id].length === 4 && V.mali[c.id].every(isFinite)) || /undefined|NaN|—|–/.test(JSON.stringify([c, I, r])); }).map(c => c.id);
      return o;
    });
    ok(R.n.join() === '30,48,65,82,100', 'dalga', R.n); ok(R.kapali === 82, 'kapatınca gitti', R.kapali); ok(R.bild >= 3 && R.al === 40 && R.fiyat && R.tek === 100 && R.end > 100 && R.offers > 0, 'işleyiş', R); ok(R.ac && R.yuk && R.boy < 200000, 'kayıt', R); ok(R.es0 === 30 && R.es1 === 100, 'eski kayıt', [R.es0, R.es1]); ok(!R.veri.length, 'veri', R.veri);
    await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.openOffice(); const q = [...document.querySelectorAll('[data-of],[data-tab]')].find(x => (x.dataset.of || x.dataset.tab) === 'market'); if (q) q.click(); }); await sleep(300);
    const say = () => p.evaluate(() => document.querySelectorAll('#ofBody .crow[data-c]:not(.fon)').length), bak = async ad => { const u = await p.evaluate(() => { const b = document.getElementById('ofBody'), w = b.getBoundingClientRect(); return [b.scrollWidth > b.clientWidth + 1, [...b.querySelectorAll('.nm,.yn,.dahaB,.note')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > w.right + 1; }).length]; }); ok(!u[0] && !u[1], ad + ' taşma ' + W, u); if (process.env.SC) await p.screenshot({ path: process.env.SC + '/dal-' + ad + '-' + W + '.png' }); };
    ok(await say() === 20, 'ilk 20', await say()); ok(await p.evaluate(() => !!document.querySelector('#ofBody .yn')), 'YENİ yazısı'); await bak('ust'); await p.evaluate(() => { document.querySelector('#ofBody .crow[data-c]:not(.fon)').scrollIntoView(); }); await sleep(150); await bak('liste');
    await p.evaluate(() => document.querySelector('[data-daha]').scrollIntoView({ block: 'end' })); await sleep(100); await bak('daha'); await p.evaluate(() => document.querySelector('[data-daha]').click()); ok(await say() === 40, '20 daha', await say());
    await p.evaluate(() => document.querySelector('#ofBody [data-f="s:tele"]').click()); ok(await say() >= 8, 'sektör', await say()); await bak('sektor');
    await p.evaluate(() => document.querySelector('#ofBody .crow[data-c="sentup"]').click()); await sleep(200); ok(await p.evaluate(() => document.querySelectorAll('#ofBody .brc').length) === 1, 'markası görünmüyor'); await bak('sirket'); await p.evaluate(() => document.querySelector('#ofBody .knY').scrollIntoView()); await sleep(100); await bak('marka'); const g = await p.evaluate(() => { const r = document.querySelector('.lgrow'); r.scrollIntoView({ block: 'end' }); return r.children.length; }); ok(g >= 8 && g <= 36, 'amblem ızgarası', g); await sleep(100); await bak('izgara');
    if (W === 390) { const y = await p.evaluate(() => { const M = BT.M(); let t = performance.now(); for (let i = 0; i < 10; i++) BT.closeDay(); const gun = (performance.now() - t) / 10; document.getElementById('officeScr').classList.add('hidden'); t = performance.now(); for (let i = 0; i < 10; i++) BT.closeDay(); return [Math.round(gun), Math.round((performance.now() - t) / 10)]; }); console.log('gün kapanışı ms (ofis açık, kapalı):', y.join(' ')); ok(y[1] < 90, 'gün kapanışı ağır', y); }
    await p.close();
  }
  await b.close(); ok(!errs.length, 'sayfa hatası', errs.slice(0, 3));
  console.log(fail.length ? 'HATA\n' + fail.join('\n') : 'TAMAM: test-dalga'); process.exit(fail.length ? 1 : 0);
})();
