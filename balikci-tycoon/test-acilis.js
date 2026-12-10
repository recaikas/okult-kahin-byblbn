/* v2.28 — başlık ekranı + hızlı açılış: logo tuvali çizilir, başlıkta kart altta; ilk oyunda yuva ve oto-kayıt ekranı
   atlanır (OYNA → kahraman → ad → oyun), oto-kayıt 10 dk olur; kayıt varken eski akış (yuva listesi) korunur. */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.HK_QUICK_OFF = 0; });
  const p = await ctx.newPage();
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await sleep(600);
  const T = await p.evaluate(() => {
    const cv = document.getElementById('logoCv'), r = cv.getBoundingClientRect(), card = document.querySelector('#startScreen .card').getBoundingClientRect();
    const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return { w: r.width, top: r.top, bottom: r.bottom, cardTop: card.top, cardBottom: card.bottom, ink: n / (cv.width * cv.height), vh: innerHeight };
  });
  ok(T.ink > 0.3, 'logo çizilmedi ' + JSON.stringify(T));
  ok(T.bottom <= T.cardTop + 2, 'logo kartın üstüne biniyor ' + JSON.stringify(T));
  ok(T.cardBottom <= T.vh + 1, 'kart ekrandan taşıyor ' + JSON.stringify(T));
  await p.click('#playBtn'); await sleep(300);
  const s1 = await p.evaluate(() => ['startScreen', 'slotScr', 'heroScr', 'nameScr', 'autoScr', 'introScr'].filter(id => !document.getElementById(id).classList.contains('hidden')));
  if (s1.includes('introScr')) { await p.click('#introSkip'); await sleep(300); }
  const s2 = await p.evaluate(() => ['startScreen', 'slotScr', 'heroScr', 'nameScr', 'autoScr'].filter(id => !document.getElementById(id).classList.contains('hidden')));
  ok(JSON.stringify(s2) === '["heroScr"]', 'OYNA sonrası kahraman ekranı bekleniyordu ' + JSON.stringify([s1, s2]));
  await p.click('#heroGo'); await sleep(300); await p.click('#nameGo'); await sleep(600);
  const G = await p.evaluate(() => ({ st: BT.S.started, auto: BT.S.autoMin, autoScr: !document.getElementById('autoScr').classList.contains('hidden'), slot: BT.slot ? BT.slot() : null }));
  ok(G.st && G.auto === 10 && !G.autoScr, 'hızlı başlangıç olmadı ' + JSON.stringify(G));
  /* kayıt varken: OYNA devam eder, YENİ OYUN yuva listesini açar */
  await p.evaluate(() => BT.save && BT.save()); await p.reload(); await sleep(900);
  const hasIntro = await p.evaluate(() => !document.getElementById('introScr').classList.contains('hidden'));
  if (hasIntro) { await p.click('#introSkip'); await sleep(300); }
  const newVis = await p.evaluate(() => !document.getElementById('newBtn').classList.contains('hidden'));
  if (newVis) { await p.click('#newBtn'); await sleep(300); }
  const s3 = await p.evaluate(() => !document.getElementById('slotScr').classList.contains('hidden'));
  ok(!newVis || s3, 'kayıt varken YENİ OYUN yuva listesini açmadı');
  ok(!errs.length, 'sayfa hatası ' + errs.join(' | '));
  console.log(JSON.stringify({ T, s1, s2, G, newVis, s3 }));
  if (fail.length) { console.log('ACILIS_FAIL\n - ' + fail.join('\n - ')); process.exitCode = 1; } else console.log('ACILIS_OK');
  await b.close();
})();
