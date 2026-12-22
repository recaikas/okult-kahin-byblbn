/* v2.29.1 — İlk 5 gün aynı müşteri iki kez gelmez. 5 oyun günü hızlı benzetimle oynanır; tezgâha gelen herkesin görünüşü
   (ülke + kılık ya da koylu tipi) kaydedilir, tekrar sayılır. İki durum: "yeni" (tek bölge) ve "dolu" (bütün bölgeler, lokanta, eski kayıt).
   Ortada kayıt/yükleme yapılır. Kullanım: node test-tekrarsiz.js [yeni|dolu] (PW_EXE, URL, SC isteğe bağlı) */
const { chromium, openGame, richCove, sleep } = require('./store/tools/scene');
const MODE = process.argv[2] ? [process.argv[2]] : ['yeni', 'dolu'];
async function run(b, mode) {
  const { ctx, p } = await openGame(b, 'tr', { width: 390, height: 800 }, 2);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluate(() => { window.HK_PER_OFF = 0; });
  if (mode === 'dolu') {
    await p.evaluate(() => { window.HK_LOK_OFF = 0; });
    await richCove(p, 1);
    /* eski kayıt: koylu tiplerinin çoğu görülmüş, birkaç yolcu tanınmış */
    await p.evaluate(() => { BT.S.custSeen = {}; BT.custBook().type.slice(0, 60).forEach(e => { BT.S.custSeen[e.id] = 3; }); BT.S.per = { 'tr.gezgin': 1, 'jp.doktor': 1 }; BT.customers.length = 0; BT.counters.forEach(c => c.slots.fill(null)); });
  } else await p.evaluate(() => { const S = BT.S; S.tut = 99; S.ctrl = 2; S.cash = 5000; S.rep = 20; BT.zoneRoles(0).forEach(r => BT.hire(r, true, 0)); BT.reassignWorkers(); BT.day.phase = 'play'; BT.day.t = 5; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); });
  const R = { mode, days: [], n: 0, rep: 0, per: 0, tip: 0, lok: 0, komsu: 0 }, keys = {}, son = [];
  await p.evaluate(() => { window.__log = []; window.__s = new WeakSet(); });
  for (let d = 0; d < 5; d++) {
    let done = false; const t0 = Date.now();
    while (!done && Date.now() - t0 < 60000) {
      done = await p.evaluate(() => {
        const d0 = BT.day.n, t = Date.now();
        while (Date.now() - t < 400) {
          if (BT.day.phase !== 'play' && BT.day.phase !== 'close') break;
          BT.emek.step(0.05);
          BT.customers.forEach(c => { if (!c.spec && !__s.has(c)) { __s.add(c); const q = BT.per.of(c); __log.push(q ? q.id : 'tip:' + c.type.id); } });
          if (BT.day.t >= BT.DAY_LEN - 2 && BT.day.phase === 'play') { return true; }
        }
        document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); return false;
      });
      await sleep(5);
    }
    /* gün geçişi: arayüze takılmadan yeni gün; bekleyen müşteriler dağılır */
    const lg = await p.evaluate(() => { const l = __log.splice(0); BT.day.n++; BT.day.t = 1; BT.day.normals = 0; BT.day.phase = 'play'; return l; });
    R.days.push(lg.length);
    lg.forEach(k => { R.n++; if (keys[k]) R.rep++; keys[k] = 1; if (/^tip:/.test(k)) R.tip++; else { R.per++; const l = k.split('.')[1]; if (son.slice(-6).includes(l)) R.komsu++; son.push(l); } });
    if (d === 2) { /* kayıt/yükleme: bekleyen yolcular aynı kişi kalır, sıra kaldığı yerden sürer */
      R.save = await p.evaluate(() => { const w = () => BT.customers.filter(c => !c.spec && c.state === 'wait' && BT.per.of(c)).map(c => BT.per.of(c).id).sort().join(); const a = w(), n = BT.per.count(), s = BT.buildSave(); BT.loadFrom(JSON.parse(JSON.stringify(s))); BT.day.phase = 'play'; const b2 = w(); BT.customers.forEach(c => __s.add(c)); return { ayni: a === b2, bekleyen: a ? a.split(',').length : 0, n, n2: BT.per.count() }; });
    }
  }
  R.gorulen = await p.evaluate(() => BT.per.count());
  /* defter */
  await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); document.getElementById('custBtn').classList.remove('hidden'); document.getElementById('custBtn').click(); }); await sleep(300);
  const t0 = Date.now(); await p.click('#custTabs .tab[data-c="type"]'); await sleep(200); R.ms = Date.now() - t0 - 200;
  R.book = await p.evaluate(() => ({ tab: document.querySelector('#custTabs .tab.on').textContent, sub: document.getElementById('custSub').textContent, cards: document.querySelectorAll('#custGrid .cc').length, ok: document.querySelectorAll('#custGrid .cc.ok').length, more: (document.querySelector('.ccmore') || {}).textContent }));
  if (process.env.SC) await p.screenshot({ path: process.env.SC + '/tekrarsiz-' + mode + '.png' });
  /* karta dokun: 33 ülke açılır, tekrar dokununca kapanır; başka karta geçince tek panel */
  R.pan = await p.evaluate(async () => { const q = s => document.querySelectorAll(s), kart = () => q('#custGrid .cc')[0]; const o = { once: q('.ccpan').length, ad: kart().innerText.replace(/\n+/g, '|') };
    const t = performance.now(); kart().click(); o.ms = Math.round(performance.now() - t); o.ac = q('.ccpan').length; o.ulke = q('.uc').length; o.gelen = q('.uc:not(.no)').length; o.bas = document.querySelector('.uhd span').textContent; return o; });
  await sleep(500); if (process.env.SC) await p.screenshot({ path: process.env.SC + '/tekrarsiz-' + mode + '-acik.png' });
  Object.assign(R.pan, await p.evaluate(() => { const q = s => document.querySelectorAll(s); q('.uc')[0].click(); const hi = document.querySelector('.uhi').textContent; q('#custGrid .cc')[1].click(); const iki = q('.ccpan').length; q('#custGrid .cc')[1].click(); return { hi, iki, kapali: q('.ccpan').length, over: document.querySelector('#custScr .card').scrollWidth > document.querySelector('#custScr .card').clientWidth }; }));
  for (let i = 0; i < 12 && await p.$('.ccmore'); i++) { await p.evaluate(() => document.querySelector('.ccmore').click()); await sleep(150); }
  R.book.cards2 = await p.evaluate(() => document.querySelectorAll('#custGrid .cc').length); R.book.tot = await p.evaluate(() => BT.CUST ? BT.CUST.length + BT.per.L.length : BT.custBook().type.length + BT.per.L.length);
  await ctx.close(); R.errs = errs;
  R.ok = !errs.length && R.n > 50 && R.rep === 0 && R.komsu === 0 && R.save.ayni && R.save.n === R.save.n2 && R.book.cards === 40 && R.book.cards2 === R.book.tot && R.book.tab.endsWith('/' + R.book.tot) && !R.pan.once && R.pan.ac === 1 && R.pan.ulke === 33 && R.pan.bas === R.pan.gelen + '/33' && R.pan.iki === 1 && !R.pan.kapali && !R.pan.over && R.days.every(x => x > 5);
  return R;
}
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const RR = await Promise.all(MODE.map(m => run(b, m)));
  await b.close(); RR.forEach(r => console.log(JSON.stringify(r)));
  const ok = RR.every(r => r.ok); console.log('TEKRARSIZ_OK', ok); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
