/* v2.31 — Ekip: huy, enerji/mola, keyif, zam isteği, prim, tecrübe indirimi, aday seçimi, kayıt (eski kayıt dahil), panel */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(); const fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.HK_EMEK_OFF = 0; window.HK_WX_OFF = 1; window.HK_FERRY_OFF = 1; window.HK_HELP_OFF = 1; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(700);
  const A = await p.evaluate(() => {
    const o = {}, X = BT.ek, S = BT.S, W = BT.workers; S.ctrl = 2; S.tut = 99; S.rep = 1e6; S.lvFloor = 99; S.cash = 1e6; BT.areas.forEach(a => { if (!a.lok) a.locked = false; }); W.length = 0;
    const st = HKG.v('gameStep'), set = (w, q) => Object.assign(X.init(w), q), HI = id => X.HUY.findIndex(h => h.id === id); o.on = X.on();
    ['tezgahtar', 'balikci', 'filetocu', 'hamal', 'kasiyer'].forEach(r => { const w = BT.hire(r, true, 0); set(w, {}); }); o.n = W.length;
    const [t, bl, f, h, k] = W;
    /* çarpan: dinç+keyifli > yorgun+küskün; ortalama ≈ 1 */
    set(f, { hy: HI('kedici'), en: 1, mo: 1 }); const m1 = X.mul(f); set(f, { en: 0.05, mo: 0.05 }); const m0 = X.mul(f); set(f, { en: 0.72, mo: 0.65 }); o.mul = [m0, X.mul(f), m1];
    set(h, { hy: HI('sakin') }); const c0 = X.cap(h); h.hy = HI('guclu'); o.cap = [c0, X.cap(h)];
    set(k, { hy: HI('sakin') }); const w0 = X.wage(k); k.hy = HI('kanaat'); o.wage = [w0, X.wage(k)];
    /* yorulma ve mola */
    W.forEach(w => set(w, { en: 0.6, mo: 0.6, hy: HI('kedici') })); BT.day.t = 10; BT.day.phase = 'play'; X.S().pol = 'den';
    f.en = 0.34; let brk = 0, both = 0; for (let i = 0; i < 20 * 40; i++) { st(0.05); if (f.br > 0) brk++; if (W.filter(w => w.br > 0).length > 1) both++; } o.brk = brk / 20; o.fen = f.en; o.both = both; o.tEn = t.en;
    X.S().pol = 'az'; f.en = 0.3; f.br = 0; for (let i = 0; i < 40; i++) st(0.05); o.azBrk = f.br || 0;
    /* tecrübe ve ustalık indirimi */
    set(f, { xp: 0 }); const u0 = X.cost(f); f.xp = 1; o.cost = [u0, X.cost(f)]; const cash = S.cash; HKG.v('emekLvUp')(f); o.lv = [f.lv, f.xp, cash - S.cash];
    /* keyif, zam isteği */
    X.S().pol = 'den'; const days = {}; W.forEach(w => set(w, { mo: 0.65, gn: 0, wg: 1, xp: 0.5, rq: 0 })); BT.pets && 0; let first = 0, asks = 0;
    for (let d = 1; d <= 40; d++) { BT.day.st.lost = 2; BT.day.st.served = 40; W.forEach(w => w.en = 0.4); X.dayEnd(); BT.day.n++; X.morning(); const r = W.filter(w => w.rq); if (r.length > 1) o.two = 1; if (r.length) { asks++; if (!first) first = d; const m = r[0].mo, g = r[0].wg; X.answer(r[0], 'zam'); if (!(r[0].wg > g && r[0].mo > 0.9)) o.zamBad = 1; } }
    o.asks = [first, asks, Math.max(...W.map(w => w.wg))];
    set(t, { rq: 1, mo: 0.3, pr: 0 }); X.answer(t, 'yok'); o.no = [t.rq, t.mo, t.rf]; set(t, { rq: 1, pr: 0 }); const c1 = S.cash; X.answer(t, 'prim'); o.prim = [t.rq, t.mo, c1 - S.cash]; o.prim2 = X.give(t);
    set(t, { rq: 1, pr: 0 }); S.cash = 1; o.poor = [X.answer(t, 'prim'), t.rq]; S.cash = 1e6; t.rq = 0;
    /* adaylar: gün içinde sabit, üç ayrı huy, güçlü tezgâhtar yok */
    const a1 = JSON.stringify(X.cands('hamal', 1)), a2 = JSON.stringify(X.cands('hamal', 1)); o.same = a1 === a2; o.hu = new Set(X.cands('hamal', 1).map(q => q.hy)).size; o.nm = new Set(X.cands('hamal', 1).map(q => q.n)).size;
    let bad = 0; for (let d = 1; d < 80; d++) { BT.day.n = d; if (X.cands('tezgahtar', 0).some(q => X.HUY[q.hy].id === 'guclu')) bad++; } o.bad = bad; const seen = new Set(); for (let d = 1; d < 80; d++) { BT.day.n = d; X.cands('hamal', 0).forEach(q => seen.add(q.hy)); } o.seen = seen.size;
    /* kayıt */
    set(f, { en: 0.42, mo: 0.33, xp: 0.25, wg: 1.21, gn: 7, rf: 2, rq: 1, hy: HI('gece') }); X.S().pol = 'cok'; const js = JSON.parse(JSON.stringify(BT.buildSave())); o.sv = js.workers.find(r => r[0] === 'filetocu')[7]; o.ek = js.ek; o.js = JSON.stringify(js);
    return o;
  });
  ok(A.on && A.n === 5, 'ekip açık değil'); ok(A.mul[0] < 0.75 && A.mul[1] > 0.95 && A.mul[1] < 1.08 && A.mul[2] > 1.1, 'çarpan ' + A.mul);
  ok(A.cap[1] > A.cap[0] && A.wage[1] < A.wage[0] * 0.85, 'huy etkisi ' + A.cap + ' ' + A.wage);
  ok(A.brk > 8 && A.brk < 15.5 && A.fen > 0.7 && !A.both && A.tEn < 0.6, 'mola ' + JSON.stringify([A.brk, A.fen, A.both, A.tEn])); ok(!A.azBrk, 'az molada erken mola');
  ok(A.cost[1] < A.cost[0] * 0.45 && A.lv[0] === 2 && A.lv[1] === 0 && A.lv[2] === A.cost[1], 'ustalık indirimi ' + JSON.stringify([A.cost, A.lv]));
  ok(A.asks[0] >= 4 && A.asks[0] <= 14 && A.asks[1] >= 4 && A.asks[1] <= 14 && A.asks[2] < 1.8 && !A.two && !A.zamBad, 'zam istekleri ' + JSON.stringify([A.asks, A.two, A.zamBad]));
  ok(A.no[0] === 0 && A.no[1] < 0.3 && A.prim[0] === 0 && A.prim[2] > 100 && A.prim2 === false && A.poor[0] === false && A.poor[1] === 1, 'cevaplar ' + JSON.stringify([A.no, A.prim, A.prim2, A.poor]));
  ok(A.same && A.hu >= 2 && A.nm === 3 && !A.bad && A.seen >= 10, 'adaylar ' + JSON.stringify([A.same, A.hu, A.nm, A.bad, A.seen]));
  ok(Array.isArray(A.sv) && A.sv[1] === 0.42 && A.sv[4] === 1.21 && A.sv[7] === 1 && A.ek[0] === 'cok', 'kayıt ' + JSON.stringify([A.sv, A.ek]));
  const L = await p.evaluate(js => { const o = {}, ld = HKG.v('loadFrom'), d = JSON.parse(js); o.fn = typeof ld; const go = d => { BT.workers.length = 0; ld(d); return BT.workers.map(w => [w.role, w.hy, w.en, w.mo, w.wg, w.rq]); };
    o.a = go(d); const e = JSON.parse(js); e.workers.forEach(r => r.length = 7); delete e.ek; o.eski = go(e); o.eski2 = go(e); o.pol = BT.ek.S().pol; const q = JSON.parse(js); q.workers.forEach(r => { r[7] = ['x', 9, -4, null, 55, -3, {}, 0]; }); o.boz = go(q); return o; }, A.js);
  ok(L.a.some(r => r[0] === 'filetocu' && r[2] === 0.42 && r[5] === 1), 'yükleme ' + JSON.stringify(L.a)); ok(L.eski.length === L.a.length && L.eski.every(r => r[1] >= 0 && r[2] === 1) && JSON.stringify(L.eski) === JSON.stringify(L.eski2) && L.pol === 'den', 'eski kayıt ' + JSON.stringify(L.eski));
  ok(L.boz.every(r => r[2] <= 1 && r[3] >= 0 && r[4] <= 2 && r[1] >= 0), 'bozuk kayıt ' + JSON.stringify(L.boz));
  /* arayüz */
  await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); BT.S.tut = 99; BT.S.cash = 1e5; });
  for (const l of ['tr', 'en']) {
    await p.evaluate(l => { HKG.v('setLangTo')(l); BT.workers.forEach(w => BT.ek.init(w)); BT.workers[1].rq = 1; BT.ek.open(0); }, l); await sleep(200);
    const u = await p.evaluate(() => { const c = document.querySelector('#ekipScr .card'), b = document.getElementById('ekBody'); return { t: /undefined|NaN|\{\w+\}|\bek[A-Z]\w*/.exec(c.textContent), ov: b.scrollWidth - b.clientWidth, w: [...b.querySelectorAll('button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), n: b.querySelectorAll('.ekc').length, h: [...b.querySelectorAll('button')].map(e => Math.round(e.getBoundingClientRect().height)) }; });
    ok(!u.t && u.ov <= 0 && !u.w.length && u.n >= 5 && u.h.every(v => v >= 40), l + ' panel ' + JSON.stringify(u)); await p.evaluate(() => BT.ek.close());
  }
  await p.evaluate(() => { HKG.v('setLangTo')('tr'); BT.ek.open(); }); await sleep(150); const c0 = await p.evaluate(() => BT.S.cash); await p.tap('[data-eka="prim"]'); await sleep(100); ok(await p.evaluate(c0 => BT.S.cash < c0 && !BT.workers.some(w => w.rq), c0), 'prim düğmesi'); await p.evaluate(() => BT.ek.close());
  /* aday kartı: ⟳ başka aday, alınca adaydaki kişi gelir */
  const R = await p.evaluate(async () => { BT.workers.splice(0, BT.workers.length); HKG.v('openBar')('staff'); const g = () => document.querySelector('#dpCards [data-ap]'), q = [g().textContent]; g().click(); q.push(g().textContent); const c = BT.ek.cand('tezgahtar', 0); const card = [...document.querySelectorAll('#dpCards .dcard')].find(d => d.querySelector('[data-ap]')); const b = card.querySelector('.buy'); b.click(); const b2 = document.querySelector('#dpCards .buy.cf'); if (b2) b2.click(); const w = BT.workers[0]; return { q, c, w: w && [w.name, w.hy, w.role] }; });
  ok(R.q[0] !== R.q[1] && R.w && R.w[0] === R.c.n && R.w[1] === R.c.hy, 'aday kartı ' + JSON.stringify(R));
  /* kapalıyken eskisi gibi */
  ok(await p.evaluate(() => { window.HK_EK_OFF = 1; const w = BT.workers[0]; const r = BT.ek.mul(w) === 1 && BT.ek.open() === false && BT.ek.step(w, 1, 0.1) === false; window.HK_EK_OFF = 0; return r; }), 'kapatma anahtarı');
  console.log(JSON.stringify({ mul: A.mul, brk: A.brk, cost: A.cost, asks: A.asks, sv: A.sv }));
  if (errs.length) fail.push('hatalar: ' + errs.join(' | '));
  console.log(fail.length ? 'HATALAR:\n - ' + fail.join('\n - ') : 'TAMAM: Ekip testi geçti'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
