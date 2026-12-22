/* v2.31 — LOJİSTİK AĞI: kilit koşulu, ilk kamyonet, antlaşma payına dokunmama, satış, doyan pazar, yol açma, yükseltme, kayıt */
const { chromium, openGame, richCove, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {}), errs = [], fail = [], R = {};
  const ok = (c, m) => { if (!c) fail.push(m); };
  const { p } = await openGame(b, 'tr', { width: 360, height: 760 }, 1); p.on('pageerror', e => errs.push(e.message));
  await p.evaluate(() => { window.HK_STORY_OFF = 1; }); await richCove(p, 3);
  R.a = await p.evaluate(() => {
    const o = {}, S = BT.S, M = BT.M(), D = BT.DEPOT, X = BT.mkt; S.cash = 5e5; M.office = true; D.lvl = 1; S.auto = [];
    for (let i = 0; i < 4; i++) X.netTick(0.5); o.kilit = X.net().on; o.req0 = X.netReq().filter(q => q[0]).length;
    S.auto = [1, 1, 1, 1]; D.lvl = 4; BT.hire('sevkiyat', true, -1); o.req = X.netReq().map(q => q[0]);
    for (let i = 0; i < 4; i++) X.netTick(0.5); o.acik = X.net().on; o.kam = X.net().tr.length;
    /* antlaşma payı: 8 hamsi antlaşmaya ayrılı, 10 var → ağ (dengeli: 2 bırakır) dokunmaz */
    D.cold = {}; M.active.length = 0; M.active.push({ id: 'xx', co: 'kuzey', ty: 'std', k: 'fileto', f: 'hamsi', need: 8, got: 0, rew: 100, rel: 1, left: 900, dur: 900 });
    D.cold['fileto|hamsi'] = 10; for (let i = 0; i < 80; i++) X.netTick(0.5); o.pay = D.cold['fileto|hamsi'];
    M.active.length = 0; X.net().wish = null;
    const m0 = X.netMul('ova'), c0 = S.cash; D.cold['fileto|hamsi'] = 40; for (let i = 0; i < 110; i++) X.netTick(0.5);
    o.para = Math.round(S.cash - c0); o.sefer = X.net().trips; o.log = X.net().log[0]; o.m0 = m0; o.m1 = X.netMul('ova');
    const w = X.net(); w.tw.ova.s = 40; o.doymus = X.netMul('ova');
    o.yol0 = w.tw.kent ? w.tw.kent.op : 0; const c1 = S.cash; X.netBuy('yol', 'kent'); o.yol1 = w.tw.kent.op; o.yolc = c1 - S.cash;
    X.netBuy('tr'); o.kam2 = w.tr.length; X.netBuy('lv', 1); X.netBuy('cool', 1); o.lv = [w.tr[1].lv, w.tr[1].cool];
    S.cash = 10; o.fakir = X.netBuy('tr'); S.cash = 5e5;
    return o;
  });
  ok(!R.a.kilit && R.a.req0 === 0 && R.a.req.every(Boolean) && R.a.acik === 1 && R.a.kam === 1, 'kilit ' + JSON.stringify(R.a));
  ok(R.a.pay === 10, 'antlaşma payı gitti ' + R.a.pay);
  ok(R.a.para > 50 && R.a.sefer >= 1 && R.a.log.n >= 6 && R.a.m1 < R.a.m0 && R.a.doymus < 0.65, 'satış ' + JSON.stringify(R.a));
  ok(!R.a.yol0 && R.a.yol1 === 1 && R.a.yolc === 60000 && R.a.kam2 === 2 && R.a.lv.join() === '1,1' && R.a.fakir === false, 'alım ' + JSON.stringify(R.a));
  /* kayıt */
  R.k = await p.evaluate(() => {
    const X = BT.mkt, n = X.net(); n.tr[0].st = 'go'; n.tr[0].t0 = 'ova'; n.tr[0].ld = { 'fileto|hamsi': 5 }; n.tr[0].n = 5; n.tr[0].p = 3; n.tr[0].dur = 50; n.pol = 'ag';
    const s = JSON.parse(JSON.stringify(BT.buildSave())), a = JSON.stringify([n.tr.length, n.pol, n.tw.kent.op, n.tr[1].lv]);
    const L = BT.applySave || BT.loadFrom; const o = { a, s: !!s.meydan[5].net, len: JSON.stringify(s.meydan[5].net).length };
    X.netLoad(s.meydan[5].net); const m = X.net(); o.b = JSON.stringify([m.tr.length, m.pol, m.tw.kent.op, m.tr[1].lv]); o.yolda = [m.tr[0].st, m.tr[0].n];
    X.netLoad({ tr: [['yok', 'x', 9], ['kent', '<b>', 99, 1, 'go', 'a', null, { 'fileto|canavar': 5 }, 7]], tw: { ova: { s: 'a', tot: -5 } }, p: 'zz', w: { t: 'ova', k: 'x' }, l: [1, null] }); const z = X.net(); o.bozuk = [z.tr.length, z.tr[0].lv, z.tr[0].k, z.tr[0].st, z.pol, z.wish, z.log.length];
    X.netLoad(undefined); o.eski = X.net().on; X.netLoad(s.meydan[5].net); return o;
  });
  ok(R.k.a === R.k.b && R.k.s && R.k.yolda.join() === 'go,5' && R.k.bozuk.join() === '1,2,auto,home,den,,0' && R.k.eski === 0, 'kayıt ' + JSON.stringify(R.k));
  /* ekran: iki dilde taşma ve eksik metin yok */
  for (const L of ['tr', 'en']) {
    R[L] = await p.evaluate(L => { BT.setLang(L); BT.mkt.off.toptan = 'ag'; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); BT.openOffice(); document.querySelector('#ofTabs .tab[data-t="toptan"]').click(); const b = document.getElementById('ofBody'); document.querySelector('[data-ntt="sinir"]').click();
      return { tasma: b.scrollWidth - b.clientWidth, sag: [...b.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth).length, bos: /undefined|NaN|\{[a-z]\}|\bnt[A-Z]/.test(b.textContent), kasaba: b.querySelectorAll('[data-ntt]').length, kam: b.querySelectorAll('.ntc').length }; }, L);
    ok(R[L].tasma <= 0 && !R[L].sag && !R[L].bos && R[L].kasaba === 6 && R[L].kam === 2, 'ekran ' + L + JSON.stringify(R[L]));
  }
  await b.close(); console.log(JSON.stringify(R)); console.log(fail.length || errs.length ? 'LOJISTIK_FAIL ' + fail.join('\n - ') + errs.join() : 'LOJISTIK_OK'); process.exit(fail.length || errs.length ? 1 : 0);
})();
