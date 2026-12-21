/* v2.29 Titreşim: Ayarlar › TİTREŞİM görünür ve kaydedilir; oyuncu ağdan alınca kısa titreşim; KAPALI iken titreşmez.
   Kullanım: node test-hap.js  (PW_EXE ile başka Chromium verilebilir) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const errs = [];
  const p = await b.newPage({ viewport: { width: 430, height: 860 } });
  await p.addInitScript(() => { window.HK_HAP_OFF = 0; window.__vib = []; navigator.vibrate = x => { window.__vib.push(x); return true; }; });
  p.on('pageerror', e => errs.push('PE: ' + e.message));
  await p.goto(process.env.URL || 'http://localhost:8106/index.html');
  await sleep(1600);
  await p.click('#introSkip');
  /* ayarlar: TİTREŞİM satırı */
  await p.click('#setBtn'); await sleep(300);
  const set = await p.evaluate(() => { const l = document.getElementById('setHap'), on = document.getElementById('hapOn');
    return { lbl: l && l.textContent, vis: !!(l && l.offsetParent), on: on && on.classList.contains('on') }; });
  await p.click('#hapOff'); await sleep(100);
  const off = await p.evaluate(() => ({ on: BT.hap().on, pref: JSON.parse(localStorage.getItem('balikci_pref')).hap }));
  await p.click('#hapOn'); await sleep(100);
  const on = await p.evaluate(() => ({ on: BT.hap().on, pref: JSON.parse(localStorage.getItem('balikci_pref')).hap, vib: window.__vib.length }));
  await p.click('#setClose'); await sleep(300);
  /* yeni oyun, oyuncu ağın yanına */
  await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo');
  await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]');
  await sleep(9000);
  const pick = async () => p.evaluate(async () => {
    const s = BT.spots[0], n0 = window.__vib.length, c0 = BT.player.carry.length;
    BT.player.x = s.x + 0.6; BT.player.y = s.y + 0.6;
    await new Promise(r => setTimeout(r, 2500));
    return { stock: s.stock.length, carried: BT.player.carry.length - c0, vib: window.__vib.length - n0 };
  });
  const r1 = await pick();
  await p.evaluate(() => { BT.hap().on = false; BT.player.carry.length = 0; BT.player.x = 4.5; BT.player.y = 3.2; });
  await sleep(4000);
  const r2 = await pick();
  await p.close(); await b.close();
  const ok = set.vis && set.on && off.on === false && off.pref === 0 && on.on && on.pref === 1 && on.vib >= 1 &&
    r1.carried > 0 && r1.vib > 0 && r2.vib === 0 && !errs.length;
  console.log(JSON.stringify({ set, off, on, r1, r2, HAP_OK: ok, errs }, null, 1));
  process.exit(ok ? 0 : 1);
})();
