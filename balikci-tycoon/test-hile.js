/* Deneme hilesi (deneme/hile.js) yalnız deneme sayfasındadır: canlı site ve APK derlemesinde izi bile olmamalı. Açık kalırsa bu test düşer. */
const fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms)), URL = process.env.URL || 'http://localhost:8099/index.html', IZ = /hile\.js|HK_HILE|hileP/;
(async () => {
  const fail = [], tara = (d, ad) => fs.readdirSync(d, { withFileTypes: true }).forEach(f => { const q = path.join(d, f.name); if (f.isDirectory()) tara(q, ad); else if (/hile/i.test(f.name) || /\.(js|html|json)$/.test(f.name) && IZ.test(fs.readFileSync(q, 'utf8'))) fail.push(ad + ' içinde hile var: ' + f.name); });
  /* gerçek derleme listeleriyle geçici klasöre derle */
  const { build } = require('./build-site.js'), liste = (f, ad) => { const s = fs.readFileSync(path.join(__dirname, f), 'utf8'), m = new RegExp(ad + ' = (\\[[\\s\\S]*?\\])').exec(s); if (!m) { fail.push(f + ' listesi okunamadı'); return []; } return (0, eval)(m[1]); };
  for (const [ad, files] of [['APK', liste('mobile/scripts/build-www.js', 'FILES')], ['canlı site', liste('build-site.js', 'SITE_FILES')]]) {
    if (files.length < 10) fail.push(ad + ' dosya listesi boş'); const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hk-hile-'));
    await build({ src: __dirname, out, files, dirs: ['fonts', 'art', 'licenses'], obfuscate: false, optional: true }); if (!fs.existsSync(path.join(out, 'game.js'))) fail.push(ad + ' derlenmedi'); tara(out, ad); fs.rmSync(out, { recursive: true });
  }
  const b = await chromium.launch(), errs = []; const oyna = async capacitor => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await sleep(900);
    if (capacitor) await p.evaluate(() => { window.Capacitor = {}; window.HK_HILE = 0; document.querySelectorAll('.hileC').forEach(c => c.classList.remove('hileC')); });
    if (!(await p.evaluate(() => window.HK_HILE))) await p.addScriptTag({ path: path.join(__dirname, 'deneme/hile.js') });
    await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(400); return p; };
  let p = await oyna(false); const say = () => p.evaluate(() => [Math.round(BT.S.cash), Math.round(BT.S.rep), Math.round(BT.S.earned || 0)]), s0 = await say();
  await p.click('#money'); await p.click('#hileP [data-n="1000000"]'); await p.click('#hileP [data-n="100"]'); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); await p.click('#hileP .k'); const s1 = await say();
  if (s1[0] - s0[0] < 1e6 || s1[1] - s0[1] < 100) fail.push('hile çalışmadı ' + JSON.stringify([s0, s1])); if (s1[2] - s0[2] > 1000) fail.push('hile kazanç puanına yazıldı'); if (await p.$('#hileP')) fail.push('panel kapanmadı'); await p.close();
  if (!/8111/.test(URL)) { p = await oyna(true); if (await p.$('.hileC')) fail.push('uygulamada hile açık'); await p.close(); }
  if (errs.length) fail.push('sayfa hatası ' + errs.slice(0, 2).join(' | ')); await b.close(); console.log(fail.length ? 'HILE FAIL\n' + fail.join('\n') : 'HILE OK'); process.exit(fail.length ? 1 : 0);
})();
