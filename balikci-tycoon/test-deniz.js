/* v2.31 — Deniz Haritası: av yerleri, bolluk, saat, takım, kaptanlık, ağ çekme, kaptana bırak, rekor, kayıt (eski kayıt dahil) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(); const fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.HK_BOAT_OFF = 0; window.HK_WX_OFF = 1; window.HK_FERRY_OFF = 1; window.HK_HELP_OFF = 1; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(700);
  const A = await p.evaluate(() => {
    const o = {}, X = BT.sea, B = BT.boat; BT.S.ctrl = 2; BT.S.tut = 99; BT.S.rep = 1e7; BT.S.lvFloor = 99; BT.S.cash = 1e6;
    o.noBoat = X.open(); B.buy();
    /* eski kayıt: 7 alanlı tekne */
    B.load([2, 1, 'uzak', 100, 192, 0, 5]); o.old = { st: B.st(), q: X.q() };
    B.load([3, 0, '', 0, 0, 0, 0]); const q = X.q();
    o.cards = B.cards().map(c => c.id);
    /* saat: hamsi sabah çıkar, öğle seyrekleşir */
    const pr = (g, r, s, f) => X.w(g, r, s).find(e => e.f === f).p;
    o.ham = [pr(0, 0, 0, 'hamsi'), pr(0, 0, 1, 'hamsi')]; o.par = [pr(1, 0, 2, 'levrek'), pr(1, 1, 2, 'levrek')];
    o.sum = X.G.map((g, i) => [0, 1, 2].map(s => X.w(i, 0, s).reduce((a, e) => a + e.p, 0)));
    /* bolluk: avlandıkça azalır, dinlenince gelir */
    const y0 = q.y[0]; B.go('yakin'); o.g = q.g; B.set({ t: 0.1 }); B.tick(0.2); o.y1 = q.y[0]; o.y0 = y0; o.n = q.n; o.xp = q.xp; o.rec = JSON.stringify(q.rec);
    q.y[0] = 0.3; const m3 = X.mul(0, 0, 0); q.y[0] = 1; o.mul = [m3, X.mul(0, 0, 0)]; q.y[0] = 0.3; X.tick(150); o.y2 = q.y[0]; for (let i = 0; i < 20; i++) X.tick(100); o.yMax = Math.max(...q.y);
    /* takım */
    BT.S.cash = 100; o.poor = X.gear(1); BT.S.cash = 1e5; const c0 = BT.S.cash; o.buy = X.gear(1); o.cost = c0 - BT.S.cash; X.gear(0); const c1 = BT.S.cash; X.gear(1); o.free = c1 - BT.S.cash;
    B.set({ lv: 1 }); o.girLv = X.gear(2); B.set({ lv: 3 }); X.gear(0);
    /* kapalı yer */
    q.xp = 0; o.capt = [X.cap().l]; B.go('acik', 3); o.lockG = q.g; o.busy = X.gear(1); B.set({ t: 0.1 }); B.tick(0.2);
    q.xp = 300; o.capt.push(X.cap().l); q.y[3] = 1; B.go('acik', 3); o.openG = q.g;
    /* ağ teklifi ve çekme */
    X.haulTick(0.1); for (let i = 0; i < 400 && q.h !== 1; i++) B.tick(0.5); o.h = [q.h, q.ht, B.st().t / B.st().tot];
    const play = (skill) => { q.h = 1; X.haulOpen(); const H = X.haul(); H.man = 1; for (let i = 0; i < 2000 && !H.end; i++) { H.reel = skill === 0 ? true : H.sg !== 2 && (skill === 2 ? H.ten < 66 : H.ten < 84); X.haulTick(0.03); } const r = [H.r, Math.round(H.t * 10) / 10, q.hm]; X.haulClose(); return r; };
    o.good = []; o.mid = []; o.dumb = []; for (let i = 0; i < 12; i++) { o.good.push(play(2)); o.mid.push(play(1)); o.dumb.push(play(0)); }
    q.h = 1; X.haulOpen(); X.haulClose(); o.left = [q.h];
    /* teklif süresi dolarsa tayfa çeker */
    q.h = 1; q.ht = 1; q.hm = 1; B.tick(2); o.exp = [q.h, q.hm]; B.set({ t: 0.1 }); B.tick(0.2); o.home = B.st().sea;
    /* kaptana bırak */
    q.auto = 1; q.xp = 300; for (let i = 0; i < 20; i++) B.tick(0.5); o.auto = [B.st().sea, B.st().k, BT.S.cash]; q.auto = 0; B.set({ t: 0.1 }); B.tick(0.2);
    /* kayıt */
    B.go('uzak'); q.rec.ton = 200; const sv = JSON.parse(JSON.stringify(BT.buildSave())).boat; B.load(sv); o.rt = [['y', 'gr', 'own', 'xp', 'g', 'sel', 'h', 'hm', 'auto', 'n'].every(k => JSON.stringify(X.save()[k]) === JSON.stringify(sv[7][k])) && X.save().rec.ton === 200, B.st().k];
    B.load([2, 1, 'yakin', 20, 60, 0, 1, { y: ['a', 9, -3], gr: 7, own: 'x', xp: 'b', rec: { ton: 9999, hamsi: -4, zz: 5 }, g: 5, sel: { yakin: 4 }, h: 9, hm: 50 }]); o.bad = JSON.parse(JSON.stringify(X.q()));
    B.load([3, 0, '', 0, 0, 0, 0]); X.q().xp = 300;
    window.HK_SEA_OFF = 1; o.off = [X.open(), B.go('yakin')]; window.HK_SEA_OFF = 0; B.set({ sea: 0 });
    return o;
  });
  const near = (a, x) => Math.abs(a - x) < 1e-6;
  ok(A.noBoat === false, 'teknesiz harita açıldı');
  ok(A.old.st.sea === 1 && A.old.st.k === 'uzak' && A.old.q.g === 4 && A.old.q.y.every(v => v === 1), 'eski kayıt ' + JSON.stringify(A.old));
  ok(A.cards.includes('mbmap') && A.cards.includes('mbuzak'), 'kartlar ' + A.cards);
  ok(A.ham[0] > 0.55 && A.ham[1] < 0.45, 'saat etkisi yok ' + A.ham); ok(A.par[1] > A.par[0], 'paraketa iri balığı artırmadı ' + A.par);
  ok(A.sum.flat().every(v => near(v, 1)), 'olasılıklar 1 etmiyor');
  ok(A.g === 0 && A.y1 < A.y0 - 0.15 && A.n === 1 && A.xp > 10 && A.rec.length > 5, 'sefer sonrası ' + JSON.stringify([A.g, A.y0, A.y1, A.n, A.xp, A.rec]));
  ok(A.mul[1] > A.mul[0] * 1.7, 'bolluk avı değiştirmiyor ' + A.mul); ok(A.y2 > 0.5 && A.yMax <= 1, 'balık geri gelmiyor ' + A.y2);
  ok(A.poor === false && A.buy === true && A.cost === 2500 && A.free === 0 && A.girLv === false, 'takım ' + JSON.stringify([A.poor, A.buy, A.cost, A.free, A.girLv]));
  ok(A.capt[0] === 1 && A.capt[1] === 3 && A.lockG === 2 && A.openG === 3 && A.busy === false, 'kaptanlık kilidi ' + JSON.stringify([A.capt, A.lockG, A.openG]));
  ok(A.h[0] === 1 && A.h[2] < 0.56 && A.h[2] > 0.3, 'ağ teklifi ' + A.h);
  ok(A.good.filter(r => r[0] === 2).length >= 9 && A.good.every(r => r[1] < 25), 'iyi oyuncu kazanamıyor ' + JSON.stringify(A.good));
  ok(A.mid.filter(r => r[0] >= 1).length >= 8, 'orta oyuncu ' + JSON.stringify(A.mid)); ok(A.dumb.filter(r => r[0] === 0).length >= 10, 'hep basılı tutan kazanıyor ' + JSON.stringify(A.dumb));
  ok(A.left[0] === 2 && A.exp[0] === 2 && A.exp[1] === 1 && A.home === 0, 'teklif sonu ' + JSON.stringify([A.left, A.exp, A.home]));
  ok(A.auto[0] === 1 && A.auto[1], 'kaptan kendi çıkmadı ' + A.auto); ok(A.rt[0] && A.rt[1] === 'uzak', 'kayıt turu ' + A.rt);
  ok(A.bad.y.every(v => v >= 0.06 && v <= 1) && A.bad.gr === 0 && !A.bad.rec.ton === false === (A.bad.rec.ton === 270) && !A.bad.rec.hamsi && A.bad.g === 0 && A.bad.sel.yakin === 0 && A.bad.hm <= 1.5, 'bozuk kayıt ' + JSON.stringify(A.bad));
  ok(A.off[0] === false && A.off[1] === true, 'kapalıyken eski sefer ' + A.off);
  /* arayüz TR/EN: taşma ve boş metin yok; dokunarak sefer, çip, basılı tutma */
  await p.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')));
  for (const l of ['tr', 'en']) {
    await p.evaluate(l => { HKG.v('setLangTo')(l); BT.sea.open(1); }, l); await sleep(200);
    const u = await p.evaluate(() => { const c = document.querySelector('#seaScr .card'), b = document.getElementById('seaBody'); return { t: /undefined|NaN|\{\w+\}|\bsea[A-Z]\w*/.exec(c.textContent), ov: b.scrollWidth - b.clientWidth, w: [...b.querySelectorAll('button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), n: b.querySelectorAll('.nmap button').length, h: [...b.querySelectorAll('.go2,.sea2,.seg3 button')].map(e => Math.round(e.getBoundingClientRect().height)) }; });
    ok(!u.t && u.ov <= 0 && !u.w.length && u.n === 6 && u.h.every(v => v >= 40), l + ' panel ' + JSON.stringify(u));
    await p.evaluate(() => BT.sea.close());
  }
  await p.evaluate(() => { HKG.v('setLangTo')('tr'); BT.S.cash = 1e5; BT.sea.open(0); }); await p.tap('[data-sg="2"]'); await sleep(80); await p.tap('#seaBody .go2'); await sleep(200);
  const U = await p.evaluate(() => ({ g: BT.sea.q().g, sea: BT.boat.st().sea, cash: BT.S.cash, hid: document.getElementById('seaScr').classList.contains('hidden') })); ok(U.g === 2 && U.sea === 1 && U.cash <= 1e5 - 300 && U.hid, 'dokunarak sefer ' + JSON.stringify(U));
  await p.evaluate(() => { for (let i = 0; i < 400 && BT.sea.q().h !== 1; i++) BT.boat.tick(0.5); }); await sleep(400);
  ok(await p.isVisible('#seaChip'), 'AĞ DOLDU düğmesi görünmüyor'); await p.tap('#seaChip'); await sleep(300);
  const bx = await p.locator('#haulBtn').boundingBox(); const pr0 = await p.evaluate(() => BT.sea.haul().pr); await p.mouse.move(bx.x + 40, bx.y + 30); await p.mouse.down(); await sleep(1200); const mid = await p.evaluate(() => ({ pr: BT.sea.haul().pr, r: BT.sea.haul().reel, p: BT.paused() })); await p.mouse.up(); await sleep(80);
  ok(mid.r && mid.pr > pr0 + 2 && mid.p && !(await p.evaluate(() => BT.sea.haul().reel)), 'basılı tutma ' + pr0 + ' ' + JSON.stringify(mid)); await p.screenshot({ path: '/tmp/deniz-hal.png' });
  await p.evaluate(() => BT.sea.haulClose()); await sleep(150); ok(!(await p.evaluate(() => BT.paused())), 'kapanınca oyun duruyor');
  /* SEFERE HAZIR etiketine dokununca harita açılır */
  await p.evaluate(() => { BT.boat.set({ sea: 0, t: 0 }); BT.player.x = 0.8; BT.player.y = 3.2; }); await sleep(900);
  const hr = await p.evaluate(() => HKG.v('UIHIT').sea || null); ok(!!hr, 'tekne etiketi yok'); if (hr) { await p.touchscreen.tap(hr.x + hr.w / 2, hr.y + hr.h / 2); await sleep(250); ok(await p.isVisible('#seaScr'), 'etikete dokununca harita açılmadı'); }
  console.log(JSON.stringify({ ham: A.ham, mul: A.mul, y: [A.y0, A.y1, A.y2], good: A.good.slice(0, 5), mid: A.mid.slice(0, 5), dumb: A.dumb.slice(0, 4), auto: A.auto }));
  if (errs.length) fail.push('hatalar: ' + errs.join(' | '));
  console.log(fail.length ? 'HATALAR:\n - ' + fail.join('\n - ') : 'TAMAM: Deniz Haritası testi geçti'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
