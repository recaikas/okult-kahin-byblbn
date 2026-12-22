/* v2.29.3 derinleşme: tezgâh ünü ve son gelenler, etiket tepkisi, şirket amblemi ve haber işareti, antlaşma hızı ve sicili, depo sekmesi, personel adı kayıtta, yolcu adları.
   Kullanım: node test-derin.js (PW_EXE, URL isteğe bağlı) */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { p } = await openGame(b, 'tr', { width: 360, height: 740 }, 2);
  const errs = [], fail = []; p.on('pageerror', e => errs.push(e.message)); const ok = (c, m) => { if (!c) fail.push(m); };
  const R = await p.evaluate(async () => {
    window.HK_PER_OFF = 0; const S = BT.S, M = BT.M(), o = {}, wait = ms => new Promise(r => setTimeout(r, ms)); S.tut = 99; S.ctrl = 2; S.cash = 5e5; M.office = true; BT.achMute(true);
    document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.day.phase = 'play'; BT.day.t = 30; BT.DEPOT.lvl = 2;
    /* yolcu adları: 33 ülke, ülke içinde tekrar yok, TR/EN dolu */
    o.ad = 0; o.cift = 0; BT.per.C.forEach(c => { const g = {}; BT.per.L.forEach(l => { const n = BT.per.name({ c, l }); if (n.tr && n.en) o.ad++; if (g[n.tr]) o.cift++; g[n.tr] = 1; }); });
    o.adN = BT.per.C.length * BT.per.L.length;
    /* tip adları tekrarsız */
    const tn = BT.CUST.map(t => t.n.tr); o.tipCift = tn.length - new Set(tn).size; o.renkli = tn.filter(n => /\((Sarı|Mavi|Siyah)\)/.test(n)).length;
    /* tezgâh ünü */
    const c = BT.counters.find(q => q.fish), k = c.key; BT.stallTag(k, 0);
    const bas = BT.stallSt(k); bas.totN = 0; o.un = [0, 39, 40, 200, 700, 2000].map(n => { bas.totN = n; return BT.fame(k); });
    /* personel adı kayıtta */
    BT.hire('depocu', true, -1); BT.hire('sevkiyat', true, -1); for (let i = 0; i < 6; i++) BT.hire('hamal', true, 0); const adlar = BT.workers.map(w => w.name); o.pCift = adlar.length - new Set(adlar).size; BT.workers[0].tot = 77;
    bas.last = ['de.astronot', 'isci', 'kötü<b>', 's:' + BT.SPECIALS[0].id];
    M.co[0].tes = 4; M.co[0].kac = 1; for (let i = 0; i < 12; i++) BT.closeDay();
    const d = JSON.parse(JSON.stringify(BT.buildSave())); BT.loadFrom(d); o.adKalir = BT.workers.length >= 3 && BT.workers.every(w => adlar.indexOf(w.name) >= 0) && BT.workers[0].name === adlar[0]; o.isim = [adlar, BT.workers.map(w => w.name + ':' + w.role)]; o.tot = BT.workers[0].tot;
    o.last = BT.stallSt(k).last; o.sicil = [BT.M().co[0].tes, BT.M().co[0].kac]; o.ih = BT.M().ih.length;
    /* eski kayıt: ad yok, seviye yok */
    const e = JSON.parse(JSON.stringify(d)); e.workers = e.workers.map(w => [w[0], w[1]]); delete e.mk.ih; e.mk.news.forEach(n => { delete n.c; }); o.eski = !!BT.loadFrom(e) && BT.workers.length >= 3 && BT.workers.every(w => w.name); BT.loadFrom(d);
    /* antlaşma hızı */
    const M2 = BT.M(), mk = { id: 'x1', co: M2.co[0].id, ty: 'std', k: 'fileto', f: 'hamsi', need: 10, rew: 500, rel: 3, dur: 200, day: M2.day }; M2.offers.push(mk); BT.acceptContract(mk); const a = M2.active[M2.active.length - 1];
    BT.DEPOT.shelf = {}; a.left = 100; a.got = 8; o.iyi = BT.pace(a); a.got = 2; o.kotu = BT.pace(a); a.got = 0; o.sifir = BT.pace(a); BT.DEPOT.shelf['fileto|hamsi'] = 12; o.depo = BT.pace(a);
    BT.openOffice(); return o;
  });
  const ui = {};
  for (const t of ['market', 'co', 'ctr', 'port', 'news', 'hold', 'toptan']) { await p.evaluate(t => document.querySelector('#ofTabs .tab[data-t="' + t + '"]').click(), t); await sleep(120);
    ui[t] = await p.evaluate(() => { const b = document.getElementById('ofBody'); return { logo: b.querySelectorAll('img.clg').length, nday: b.querySelectorAll('.nday').length, raf: b.querySelectorAll('.dpc').length, ekip: b.querySelectorAll('.dpw canvas').length, tasma: [...document.querySelectorAll('#officeScr .tab, #ofBody *')].filter(e => e.getBoundingClientRect().right > innerWidth).length, undef: /undefined|NaN/.test(b.textContent) }; }); }
  await p.evaluate(() => { document.getElementById('officeScr').classList.add('hidden'); BT.stallScreen(); }); await sleep(100); await p.evaluate(() => document.querySelector('#stallRows .srow').click()); await sleep(150);
  const st = await p.evaluate(() => ({ fame: !!document.querySelector('.sdet .fame'), pips: document.querySelectorAll('.sdet .fame .pips .on').length, son: [...document.querySelectorAll('.lastc figcaption')].map(e => e.textContent) }));
  ok(R.ad === R.adN && !R.cift, 'yolcu adları ' + R.ad + '/' + R.adN + ' çift ' + R.cift); ok(!R.tipCift && !R.renkli, 'tip adı tekrarı ' + R.tipCift + ' ' + R.renkli);
  ok(R.un.join() === '0,0,1,2,3,4', 'ün ' + R.un); ok(!R.pCift && R.adKalir && R.tot === 77, 'personel adı ' + JSON.stringify([R.pCift, R.adKalir, R.tot, R.isim])); ok(R.eski, 'eski kayıt');
  ok(R.last && R.last.length === 3 && R.last[0] === 'de.astronot' && st.son.length === 3, 'son gelenler ' + JSON.stringify([R.last, st.son])); ok(R.sicil.join() === '4,1' && R.ih > 5, 'sicil/endeks ' + JSON.stringify([R.sicil, R.ih]));
  ok(/yetişir/.test(R.iyi) && /eksik/.test(R.kotu) && /Henüz/.test(R.sifir) && /hazır/.test(R.depo), 'antlaşma hızı ' + JSON.stringify([R.iyi, R.kotu, R.sifir, R.depo]));
  ok(ui.market.logo === 14 && ui.co.logo === 13 && ui.ctr.logo > 0 && ui.news.nday > 2 && ui.toptan.raf === 2 && ui.toptan.ekip >= 2, 'ofis ' + JSON.stringify([ui.news, ui.toptan, ui.ctr]));
  ok(Object.keys(ui).every(t => !ui[t].tasma && !ui[t].undef), 'taşma/undefined ' + JSON.stringify(ui)); ok(st.fame && st.pips === 4, 'ün kartı ' + JSON.stringify(st)); ok(!errs.length, errs[0]);
  console.log(JSON.stringify(R).slice(0, 700)); console.log(fail.length ? 'DERIN_FAIL\n - ' + fail.join('\n - ') : 'DERIN_OK'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
