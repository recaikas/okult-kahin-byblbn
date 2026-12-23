/* v2.34 — Ekran görünüşü: Ahşap varsayılan, Klasik tek dokunuşla geri gelir ve kalır; deniz ekranı iki görünüşte de aynı. node test-tema.js  (URL, PW_EXE) */
const { chromium } = require('./test-offline');
const URL = process.env.URL || 'http://localhost:8099/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {}); const bad = [], errs = [];
  const ok = (v, m) => { if (!v) bad.push(m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  const st = () => p.evaluate(() => { const c = getComputedStyle(document.querySelector('#settingsScreen .card')); return { t: document.documentElement.getAttribute('data-theme'), k: localStorage.getItem('hkTheme'), on: [...document.querySelectorAll('#themeSeg button.on')].map(x => x.dataset.th).join(), tahta: /url\(/.test(c.backgroundImage), pnl: getComputedStyle(document.documentElement).getPropertyValue('--pnl').trim() }; });
  await p.goto(URL); await sleep(700); let s = await st();
  ok(s.t === 'd' && s.k === null && s.on === 'd' && s.tahta, 'varsayılan ahşap değil ' + JSON.stringify(s));
  await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); document.getElementById('introScr').classList.add('hidden'); document.getElementById('settingsScreen').classList.remove('hidden'); });
  const gor = await p.evaluate(() => [...document.querySelectorAll('#themeSeg button')].filter(x => x.offsetParent).map(x => [x.textContent, x.getBoundingClientRect().height >= 44]));
  ok(gor.length === 2 && gor.every(g => g[1]), 'ayarlardaki düğmeler ' + JSON.stringify(gor));
  await p.click('#thK'); s = await st(); ok(s.t === null && s.k === 'k' && s.on === 'k' && !s.tahta, 'klasiğe dönmedi ' + JSON.stringify(s)); const kp = s.pnl;
  await p.reload(); await sleep(700); s = await st(); ok(s.t === null && s.on === 'k' && s.pnl === kp, 'klasik yenilemede kalmadı ' + JSON.stringify(s));
  await p.evaluate(() => document.getElementById('thD').click()); s = await st(); ok(s.t === 'd' && s.k === 'd' && s.tahta, 'ahşaba dönmedi ' + JSON.stringify(s));
  await p.evaluate(() => { const c = document.querySelector('.card.dnz'); document.getElementById('seaScr').classList.remove('hidden'); window.__d = getComputedStyle(c).backgroundImage.length; document.getElementById('thK').click(); window.__k = getComputedStyle(c).backgroundImage.length; });
  ok(await p.evaluate(() => window.__d === window.__k && window.__d > 100), 'deniz ekranı temadan etkileniyor');
  await b.close(); console.log(JSON.stringify({ bad, errs })); console.log(bad.length || errs.length ? 'HATALI' : 'TAMAM'); process.exit(bad.length || errs.length ? 1 : 0);
})();
