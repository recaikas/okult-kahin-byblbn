/* v2.29 FPS göstergesi + kare sınırı + yazı genişliği önbelleği. Kullanım: node test-fps.js (PW_EXE, URL isteğe bağlı) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 760 } });
  p.on('pageerror', e => errs.push('PE: ' + e.message));
  await p.goto(process.env.URL || 'http://localhost:8106/index.html'); await sleep(1500);
  await p.click('#introSkip');
  await p.click('#setBtn'); await sleep(300);
  const lbl = await p.evaluate(() => { const l = document.getElementById('setFps'); return { t: l.textContent, vis: !!l.offsetParent, off: document.getElementById('fpsOff').classList.contains('on') }; });
  await p.click('#fpsOn'); await sleep(1500);
  const on = await p.evaluate(() => { const e = document.getElementById('fpsMeter'); return { txt: e && e.textContent, shown: !!(e && e.style.display !== 'none'), pref: JSON.parse(localStorage.getItem('balikci_pref')).fpsm }; });
  await p.click('#fpsOff'); await sleep(300);
  const off = await p.evaluate(() => { const e = document.getElementById('fpsMeter'); return { hidden: !e || e.style.display === 'none', pref: JSON.parse(localStorage.getItem('balikci_pref')).fpsm }; });
  /* yazı genişliği önbelleği: aynı sonuç */
  const cap = await p.evaluate(() => { const F = BT.fcap(), so = F.iv.slice().sort((a, b) => a - b); return { hi: F.hi, med: +so[so.length >> 1].toFixed(1), n: F.iv.length }; });
  const tw = await p.evaluate(() => { const a = BT.textW('Hamsi Koyu ★'), c = BT.textW('Hamsi Koyu ★'); return a === c && a > 0; });
  await p.close(); await b.close();
  const ok = lbl.vis && lbl.off && /FPS/.test(lbl.t) && on.shown && /^\d+ FPS$/.test(on.txt) && on.pref === 1 && off.hidden && off.pref === 0 && tw && cap.hi === false && cap.med > 12 && !errs.length;
  console.log(JSON.stringify({ lbl, on, off, tw, cap, FPS_OK: ok, errs }));
  process.exit(ok ? 0 : 1);
})();
