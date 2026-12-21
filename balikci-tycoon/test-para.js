/* v2.29 Para sayacı: kazanınca HUD parası sayarak artar ve zıplar, sonunda gerçek paraya eşit; harcayınca hemen düşer.
   Kullanım: node test-para.js (PW_EXE, URL isteğe bağlı) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 760 } });
  await p.addInitScript(() => { window.HK_ROLL_OFF = 0; });
  p.on('pageerror', e => errs.push('PE: ' + e.message));
  await p.goto(process.env.URL || 'http://localhost:8106/index.html'); await sleep(1500);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo');
  await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(1200);
  await p.evaluate(() => { BT.S.tut = 99; BT.S.ctrl = 2; BT.achMute(true); BT.day.phase = 'play'; BT.day.t = 10; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); });
  await sleep(500);
  const num = () => p.evaluate(() => ({ v: +document.getElementById('money').textContent.replace(/\D/g, ''), pop: document.getElementById('money').classList.contains('pop'), cash: Math.round(BT.S.cash) }));
  await p.evaluate(() => { BT.S.cash = 1000; }); await sleep(1500);
  await p.evaluate(() => { BT.S.cash += 5000; }); await sleep(90);
  const mid = await num(); await sleep(1800);
  const end = await num();
  await p.evaluate(() => { BT.S.cash -= 3000; }); await sleep(120);
  const spend = await num();
  await p.close(); await b.close();
  const ok = mid.v > 1000 && mid.v < mid.cash && mid.pop && end.v === end.cash && spend.v === spend.cash && !errs.length;
  console.log(JSON.stringify({ mid, end, spend, PARA_OK: ok, errs }));
  process.exit(ok ? 0 : 1);
})();
