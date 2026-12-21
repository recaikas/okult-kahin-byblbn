/* v2.29 Mevsimler (1. aşama): takvim (5 gün = 1 mevsim, Kış'tan başlar), mevsim balığının bölgesinde ağ %20 hızlı,
   gün kartında mevsim satırı, dönüş günü "Yarın mevsim dönüyor". Kullanım: node test-mevsim.js (PW_EXE, URL isteğe bağlı) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 760 } });
  await p.addInitScript(() => { window.HK_SEASON_OFF = 0; window.HK_BOAT_OFF = 0; });
  p.on('pageerror', e => errs.push('PE: ' + e.message));
  await p.goto(process.env.URL || 'http://localhost:8106/index.html'); await sleep(1500);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo');
  await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(1500);
  const cal = await p.evaluate(() => [1, 5, 6, 11, 16, 20, 21].map(n => BT.season.at(n).id).join(','));
  /* ağ hızı: aynı süre, mevsim açık / kapalı */
  const rate = await p.evaluate(async () => {
    BT.S.tut = 99; BT.S.ctrl = 2; BT.achMute(true); BT.day.phase = 'play'; BT.day.t = 10;
    document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
    const s = BT.spots[0], meas = async () => { s.stock.length = 0; s.t = 0; s.rate = 1e9; await new Promise(r => setTimeout(r, 1500)); return s.t; };
    const on = await meas(); window.HK_SEASON_OFF = 1; const off = await meas(); window.HK_SEASON_OFF = 0;
    return { on, off, k: on / off, mul0: BT.season.mul(0), mul1: BT.season.mul(1) };
  });
  /* av yasağı (Yaz, gün 11): açık/uzak sefer kapalı, yakın sefer açık; Vira Bismillah ağları doldurur */
  const ban = await p.evaluate(() => {
    BT.S.rep = 1e5; BT.S.lvFloor = 99; BT.boat.buy();
    const o = {}; BT.day.n = 11; o.cust11 = BT.season.cust(); o.acik = BT.boat.why('acik'); o.yakin = BT.boat.why('yakin');
    BT.day.n = 16; o.cust16 = BT.season.cust(); o.acik16 = BT.boat.why('acik');
    BT.spots[0].stock.length = 0; o.vira = BT.season.vira(); o.full = BT.spots[0].stock.length;
    BT.day.n = 5; return o;
  });
  /* gün 5 kartı: yarın İlkbahar */
  await p.evaluate(() => { BT.day.n = 5; BT.day.spec = null; BT.day.sp = 0; BT.customers.length = 0; BT.endDay(); });
  await p.waitForFunction(() => !document.getElementById('dayScr').classList.contains('hidden'), null, { timeout: 75000 });
  const card = await p.evaluate(() => document.getElementById('dayRows').innerText.replace(/\s+/g, ' '));
  await p.close(); await b.close();
  const ok = cal === 'kis,kis,ilk,yaz,son,son,kis' && rate.mul0 === 1.2 && rate.mul1 === 1 && rate.k > 1.1 && rate.k < 1.3 &&
    /Yarın mevsim dönüyor İlkbahar/.test(card) &&
    /Av yasağı/.test(ban.acik) && ban.yakin === '' && ban.cust11 === 1.15 && ban.cust16 === 1 && ban.acik16 === '' && ban.vira > 0 && ban.full >= 12 && !errs.length;
  console.log(JSON.stringify({ cal, rate, ban, card: card.slice(0, 300), MEVSIM_OK: ok, errs }, null, 1));
  process.exit(ok ? 0 : 1);
})();
