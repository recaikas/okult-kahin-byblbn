/* v2.43 — hamsi akını: yalnız balık sürüsü olayında çizilir, HK_AKIN_OFF ile kapanır. */
const { chromium } = require('./test-offline'); const sleep = ms => new Promise(r => setTimeout(r, ms)), URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = [], fail = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(400);
  const g = () => p.evaluate(() => BT.akin()), o = {}; o.yok = await g(); await p.evaluate(() => { BT.S.tut = 99; BT.setEvent('suru'); }); await sleep(2700); o.suru = await g();
  await p.evaluate(() => { window.HK_AKIN_OFF = 1; }); o.kapali = await g(); await p.evaluate(() => { window.HK_AKIN_OFF = 0; BT.setEvent('gemi'); }); await sleep(200); o.gemi = await g();
  if (o.yok || !(o.suru > 0.9) || o.kapali || o.gemi) fail.push('akın ' + JSON.stringify(o)); if (errs.length) fail.push('hata ' + errs[0]);
  await b.close(); console.log(fail.length ? 'AKIN FAIL\n' + fail.join('\n') : 'AKIN OK'); process.exit(fail.length ? 1 : 0);
})();
