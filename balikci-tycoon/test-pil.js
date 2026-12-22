/* v2.29.3 — Kare sınırı ve PİL TASARRUFU: 120 Hz ekranda ~60 kare, 60 Hz'te hiç kare atlanmaz, tasarruf açıkken ~30 kare; tercih kaydedilir,
   oyun hızı (gün sayacı) değişmez. Kullanım: node test-pil.js */
const { chromium } = require('./test-offline'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  /* sahte ekran: rAF çağrılarını elle, istenen tazeleme hızında veririz */
  await p.addInitScript(() => { window.__q = []; const r0 = window.requestAnimationFrame.bind(window); window.__hz = 0; window.requestAnimationFrame = f => window.__hz ? window.__q.push(f) : r0(f); });
  await p.goto(process.env.URL || 'http://localhost:8106/index.html'); await sleep(1500);
  const olc = (hz, eco) => p.evaluate(async ([hz, eco]) => {
    BT.fps.eco = eco; window.__hz = hz; await new Promise(r => setTimeout(r, 120));
    let n = 0; const P = CanvasRenderingContext2D.prototype, st = P.setTransform; let seen = 0;
    let ts = performance.now() + 1000; BT.fps.next = 0;
    for (let i = 0; i < hz * 4; i++) { const a = BT.fps.next, q = window.__q; window.__q = []; ts += 1000 / hz + (i % 3 - 1) * 0.3; q.forEach(f => f(ts)); if (BT.fps.next !== a) n++; }
    const q = window.__q; window.__q = []; window.__hz = 0; q.forEach(f => requestAnimationFrame(f)); return n / 4;
  }, [hz, eco]);
  const r = { h60: await olc(60, false), h90: await olc(90, false), h120: await olc(120, false), h144: await olc(144, false), e60: await olc(60, true), e120: await olc(120, true) };
  await p.evaluate(() => { BT.fps.eco = false; });
  await p.click('#introSkip'); await p.click('#setBtn'); await sleep(300);
  const lbl = await p.evaluate(() => [document.getElementById('setEco').textContent, document.getElementById('ecoOff').classList.contains('on')]);
  await p.click('#ecoOn'); await sleep(100);
  const pr = await p.evaluate(() => [BT.fps.eco, JSON.parse(localStorage.getItem('balikci_pref')).eco]);
  await p.reload(); await sleep(1500); const kal = await p.evaluate(() => BT.fps.eco);
  await b.close();
  const ok = r.h60 >= 59.5 && r.h120 <= 63 && r.h120 >= 58 && r.h90 <= 64 && r.h144 <= 64 && r.e60 >= 29 && r.e60 <= 32 && r.e120 <= 32 && lbl[0] === 'PİL TASARRUFU' && lbl[1] && pr[0] && pr[1] === 1 && kal && !errs.length;
  console.log(JSON.stringify({ r, lbl, pr, kal, errs }), ok ? 'PIL_OK' : 'PIL_FAIL'); process.exit(ok ? 0 : 1);
})();
