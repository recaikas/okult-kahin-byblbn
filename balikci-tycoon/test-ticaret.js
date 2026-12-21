/* v2.29 Ticaret Ofisi derinleşmesi: seri, erken teslim, pazarlık, eksik teslim, fısıltı, hisse grafiği; ortalama alış kayıtta kalır.
   Kullanım: node test-ticaret.js (PW_EXE, URL, SC isteğe bağlı) */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { p } = await openGame(b, 'tr', { width: 360, height: 740 }, 2);
  const errs = [], fail = []; p.on('pageerror', e => errs.push(e.message)); const ok = (c, m) => { if (!c) fail.push(m); };
  const R = await p.evaluate(() => {
    const S = BT.S, M = BT.M(), C = BT.ctr, o = {}; S.tut = 99; S.cash = 5e5; M.office = true; BT.DEPOT.lvl = 2; BT.DEPOT.shelf['fileto|hamsi'] = 12;
    document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.day.phase = 'play';
    const c = M.co[0], mk = (id, rew) => { const q = { id, co: c.id, ty: 'std', k: 'fileto', f: 'hamsi', need: 10, rew, rel: 3, dur: 200, day: M.day }; M.offers.push(q); return q; };
    const run = (rew, left, got) => { M.active.length = 0; const q = mk('t' + Math.random(), rew); BT.acceptContract(q); const a = M.active[0]; a.left = left; a.got = got; const c0 = S.cash; if (got >= a.need) C.complete(a); else C.tick(left + 1); return Math.round(S.cash - c0); };
    c.ser = 0; c.rel = 50;
    o.gec = run(1000, 50, 10);                 /* seri 0, geç → 1000 */
    o.erken = run(1000, 150, 10);              /* seri 1 (+%3) + erken (+%10) → 1133 */
    o.ser = c.ser; c.ser = 9; o.tavan = run(1000, 50, 10);   /* +%15 tavan */
    c.rel = 50; o.eksik = run(1000, 5, 6); o.relEksik = +c.rel.toFixed(2); o.serKirildi = c.ser;   /* 6/10 → 300; ilişki −2 */
    c.rel = 50; o.bos = run(1000, 5, 0); o.relBos = c.rel;
    c.rel = 100; o.sans100 = C.chance(c); c.rel = 0; o.sans0 = C.chance(c);
    let tut = 0, n = 200; for (let i = 0; i < n; i++) { const q = mk('h' + i, 1000), kaldi = C.haggle(q); if (kaldi) { tut++; if (q.rew !== 1150 || C.haggle(q)) o.hagHata = 1; } else if (M.offers.includes(q)) o.hagHata = 2; } o.tut = tut / n; M.offers.length = 0;
    /* fısıltı doğru çıkar: ertesi günün momentumu aynı */
    BT.closeDay(); const nm = JSON.stringify(M.nmom); M.co.forEach(q => { q.rel = 40; }); o.fis = M.co.filter(q => C.whisper(q)).length; M.co.forEach(q => { q.rel = 39; }); o.fisYok = M.co.filter(q => C.whisper(q)).length;
    const sec0 = Object.keys(JSON.parse(nm)); BT.closeDay(); o.tuttu = sec0.every(k => typeof M.mom[k] === 'number');
    for (let i = 0; i < 40; i++) BT.closeDay(); o.hist = M.co[0].hist.length; o.sayi = M.co.every(q => isFinite(q.price) && q.price >= 8);
    /* ortalama alış kayıtta kalır */
    BT.buyShares(M.co[2].id, 50); M.co[2].divBonus = 0.1; M.co[2].ser = 3; const inv = M.co[2].inv; const d = JSON.parse(JSON.stringify(BT.buildSave())); BT.loadFrom(d); const c2 = BT.M().co[2]; o.kayit = c2.inv === inv && inv > 0 && c2.divBonus === 0.1 && c2.ser === 3 && !!BT.M().nmom;
    const eski = JSON.parse(JSON.stringify(d)); delete eski.mk.nmom; eski.mk.co.forEach(q => { delete q.ser; delete q.inv; }); o.eski = BT.loadFrom(eski) && BT.M().co[2].ser === 0; BT.loadFrom(d);
    return o;
  });
  ok(R.gec === 1000 && R.erken === 1133 && R.tavan === 1150, 'ödül: ' + [R.gec, R.erken, R.tavan]);
  ok(R.eksik === 300 && R.relEksik === 48 && R.serKirildi === 0 && R.bos === 0 && R.relBos === 45, 'eksik teslim: ' + [R.eksik, R.relEksik, R.serKirildi, R.bos, R.relBos]);
  ok(R.sans100 === 0.9 && R.sans0 === 0.45 && !R.hagHata && R.tut > 0.33 && R.tut < 0.57, 'pazarlık: ' + JSON.stringify([R.sans0, R.sans100, R.tut, R.hagHata]));
  ok(R.fis >= 1 && R.fisYok === 0 && R.tuttu, 'fısıltı: ' + [R.fis, R.fisYok, R.tuttu]); ok(R.hist === 30 && R.sayi, 'geçmiş ' + R.hist); ok(R.kayit && R.eski, 'kayıt ' + [R.kayit, R.eski]);
  await p.evaluate(() => { const M = BT.M(); M.co.forEach((c, i) => { c.rel = [55, 20, 82][i % 3]; c.ser = i % 4; }); M.offers.length = 0; BT.S.tut = 99; BT.ctr.gen(); BT.acceptContract(M.offers[0]); BT.acceptContract(M.offers[0]); M.active[0].got = 3; M.active[1].left = M.active[1].dur * 0.15; document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.openOffice(); });
  const ui = {};
  for (const t of ['market', 'co', 'ctr', 'port']) { await p.click('#ofTabs .tab[data-t="' + t + '"]'); await sleep(250); if (t === 'co') { await p.evaluate(() => document.querySelectorAll('#ofBody [data-sel]')[2].click()); await sleep(150); }
    ui[t] = await p.evaluate(() => { const b = document.getElementById('ofBody'); return { svg: b.querySelectorAll('svg.stk').length, hag: b.querySelectorAll('.hag').length, tbar: b.querySelectorAll('.tbar').length, tasma: [...b.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > innerWidth + 1) || b.scrollWidth > b.clientWidth + 1, undef: /undefined|NaN|\{[a-z]\}/.test(b.textContent) }; });
    if (process.env.SC) await p.screenshot({ path: process.env.SC + '/ticaret-' + t + '.png' }); }
  await p.click('#ofTabs .tab[data-t="ctr"]'); const n0 = await p.evaluate(() => BT.M().offers.length); await p.click('#ofBody .hag'); await sleep(150);
  ui.hagTik = await p.evaluate(n0 => BT.M().offers.length === n0 - 1 || BT.M().offers.some(o => o.hag), n0);
  ok(ui.market.svg === 12 && ui.co.svg === 1 && ui.ctr.hag >= 1 && ui.ctr.tbar === 2 && ui.hagTik, 'arayüz ' + JSON.stringify(ui));
  ok(!['market', 'co', 'ctr', 'port'].some(t => ui[t].tasma || ui[t].undef), 'taşma/undefined ' + JSON.stringify(ui)); ok(!errs.length, 'hata: ' + errs[0]);
  console.log(JSON.stringify(R)); console.log(fail.length ? 'TICARET_FAIL\n - ' + fail.join('\n - ') : 'TICARET_OK'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
