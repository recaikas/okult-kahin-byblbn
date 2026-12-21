/* v2.29 Depo ekibi kontratı bilir: hamal kontrat malını ayırır, tezgâha geri taşımaz; sevkiyatçı süresi az kalandan başlar ve uçtan uca teslim eder. */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { p } = await openGame(b, 'tr', { width: 390, height: 844 }, 1);
  const errs = [], fail = []; p.on('pageerror', e => errs.push(e.message)); const ok = (c, m) => { if (!c) fail.push(m); };
  const R = await p.evaluate(async () => {
    const S = BT.S, M = BT.M(), C = BT.ctr, o = {}, wait = ms => new Promise(r => setTimeout(r, ms)); S.tut = 99; S.ctrl = 2; S.cash = 5e5; S.rep = 900; M.office = true; BT.achMute(true);
    BT.areas.forEach(a => { a.locked = a !== BT.areas[0]; }); BT.rebuildCounters(); BT.HUT.lvl = 2; BT.DEPOT.lvl = 2; BT.DEPOT.shelf = {}; BT.day.phase = 'play'; BT.day.t = 20;
    setInterval(() => { document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.syncPause && BT.syncPause(); BT.counters.forEach(c => { c.spawnT = 99; }); if (BT.day.t > 200) BT.day.t = 20; }, 200);
    const k = 'fileto|hamsi', mk = (id, need, dur) => { const q = { id, co: M.co[0].id, ty: 'std', k: 'fileto', f: 'hamsi', need, rew: 500, rel: 3, dur, day: M.day }; M.offers.push(q); BT.acceptContract(q); return M.active[M.active.length - 1]; };
    const uzun = mk('uzun', 6, 400), kisa = mk('kisa', 4, 200);
    o.once = C.reserve(k);                                   /* sevkiyatçı yok → ayrılmaz */
    BT.hire('sevkiyat', true, -1); o.sonra = C.reserve(k); o.ilk = C.wants({ k: 'fileto', f: 'hamsi' }).id;
    /* ayrılan mal tezgâha gitmez */
    BT.DEPOT.shelf[k] = 5; o.key = C.key();
    /* uçtan uca: hasıra mal koy, ekip taşısın */
    BT.DEPOT.shelf = {}; BT.hire('depocu', true, -1); const mat = BT.tables[0].mat; const t0 = Date.now(); const sira = []; const c0 = S.cash;
    while (Date.now() - t0 < 55000 && M.active.length) { if (mat.items.filter(i => i.k === 'fileto').length < 4) for (let i = 0; i < 4; i++) mat.items.push({ k: 'fileto', f: 'hamsi' }); const n = M.active.map(a => a.id).join(); if (sira[sira.length - 1] !== n) sira.push(n); await wait(250); }
    o.kalan = M.active.map(a => a.id + ' ' + a.got + '/' + a.need); o.sn = Math.round((Date.now() - t0) / 1000); o.sira = sira; o.done = M.done; o.kazanc = S.cash > c0 + 900; o.bitti = C.reserve(k);
    return o;
  });
  ok(R.once === 0 && R.sonra === 10 && R.ilk === 'kisa' && R.key === 'fileto|hamsi', 'ayırma/öncelik ' + JSON.stringify(R));
  ok(!R.kalan.length && R.sira[1] === 'uzun' && R.done === 2 && R.kazanc && R.bitti === 0, 'uçtan uca teslim ' + JSON.stringify(R)); ok(!errs.length, errs[0]);
  console.log(JSON.stringify(R)); console.log(fail.length ? 'DEPOEKIP_FAIL\n - ' + fail.join('\n - ') : 'DEPOEKIP_OK'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
