/* v2.29 Nadir Balık Defteri: ağdan nadir balık (şans), kasaya para + itibar, deftere işlenir, kayıtta kalır,
   ALBÜM sekmesinde görünür. Kullanım: node test-nadir.js (PW_EXE, URL isteğe bağlı) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 760 } });
  await p.addInitScript(() => { window.HK_RARE_OFF = 0; });
  p.on('pageerror', e => errs.push('PE: ' + e.message));
  await p.goto(process.env.URL || 'http://localhost:8106/index.html'); await sleep(1500);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo');
  await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(1200);
  const R = await p.evaluate(() => {
    BT.S.tut = 99; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
    const o = {}, c0 = BT.S.cash, r0 = BT.S.rep;
    o.got = BT.rare.got('lufer'); o.dCash = Math.round(BT.S.cash - c0); o.dRep = BT.S.rep - r0; o.found = BT.rare.found();
    BT.rare.got('lufer'); o.n = BT.rare.q().lufer;
    const mr = Math.random; Math.random = () => 0; o.try0 = BT.rare.tryAt(0, 4, 2); Math.random = () => 0.99; o.try1 = BT.rare.tryAt(0, 4, 2); Math.random = mr;
    const d = BT.buildSave(); o.saved = JSON.stringify(d.rare);
    d.rare = { lufer: 3, sahte: 9, kalkan: 'x' }; BT.loadFrom(d); o.loaded = JSON.stringify(BT.rare.q());
    delete d.rare; BT.loadFrom(d); o.old = JSON.stringify(BT.rare.q());
    BT.loadFrom(Object.assign(BT.buildSave(), { rare: { lufer: 2 } }));
    return o;
  });
  await p.click('#menuBtn'); await sleep(300);
  await p.click('#menuTabs .tab[data-t="album"]'); await sleep(300);
  if (process.env.SC) await p.screenshot({ path: process.env.SC + '/nadir.png' });
  const alb = await p.evaluate(() => document.getElementById('tabBody').innerText.replace(/\s+/g, ' '));
  await p.close(); await b.close();
  const ok = R.got === 'lufer' && R.dCash === 140 && R.dRep === 1 && R.found === 1 && R.n === 2 && !!R.try0 && R.try1 === null &&
    /"lufer":2/.test(R.saved) && R.loaded === '{"lufer":3}' && R.old === '{}' && /Nadir Balık Defteri/.test(alb) && /Lüfer/.test(alb) && /\?\?\?/.test(alb) && !errs.length;
  console.log(JSON.stringify({ R, alb: alb.slice(alb.indexOf('Nadir'), alb.indexOf('Nadir') + 260), NADIR_OK: ok, errs }, null, 1));
  process.exit(ok ? 0 : 1);
})();
