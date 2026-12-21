/* v2.29 Tezgâh fiyat etiketi: HESAPLI/NORMAL/PAHALI ödemeyi, müşteri akışını ve sabrı değiştirir; özel müşteriyi değiştirmez; kayıtta kalır; öneri doğru.
   Kullanım: node test-fiyatetiket.js (PW_EXE, URL, SC isteğe bağlı) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const errs = [], p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push('PE: ' + e.message));
  await p.goto(process.env.URL || 'http://localhost:8106/index.html'); await sleep(1200);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(1200);
  await p.evaluate(() => { BT.S.tut = 99; BT.S.ctrl = 2; BT.achMute(true); BT.day.phase = 'play'; BT.day.t = 10; BT.customers.length = 0; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); });
  /* ödeme: aynı müşteri, aynı sipariş, üç etiket */
  const pay = await p.evaluate(() => {
    const c = BT.counters[0], out = {}, rnd = Math.random;
    for (const t of [0, 1, 2]) for (const spec of [null, 1]) {
      BT.stallTag('b0', t); BT.S.stallSt.b0.inc = 0;
      const ty = Object.assign({}, BT.CUST ? BT.CUST[0] : BT.customers[0] && BT.customers[0].type, {});
      const cu = { type: { id: 'x', mult: 1, rep: 1, pat: 40, n: { tr: 'x', en: 'x' } }, ord: { k: 'fileto', f: c.fish, need: 20, got: 20 }, pat: 40, patMax: 40, slot: 0, c, x: 12, y: 4, spec: spec ? 'yok_boyle' : undefined };
      BT.S.rep = 0; BT.finishOrder(c, cu); out[(spec ? 's' : 'n') + t] = BT.S.stallSt.b0.inc;
    }
    return out;
  });
  /* akış ve sabır: 0,1 sn adımlarla 600 sn müşteri doğumu (kuyruk hep boşaltılır) */
  const flow = await p.evaluate(() => {
    const c = BT.counters[0], out = {}; let sd = 7; const R = Math.random; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (const t of [0, 1, 2]) {
      BT.stallTag('b0', t); sd = 7; let n = 0, pat = 0;
      c.tray.items.length = 0;
      for (let i = 0; i < 24000; i++) { while (c.buffer.length < 10) c.buffer.push({ k: 'fileto', f: c.fish }); BT.day.t = 10; BT.updateCounter(c, 0.1);
        for (let k = 0; k < c.slots.length; k++) if (c.slots[k]) { const q = c.slots[k]; n++; pat += q.patMax / q.type.pat; c.slots[k] = null; } BT.customers.length = 0; }
      out[t] = [n, +(pat / n).toFixed(3)];
    }
    Math.random = R; return out;
  });
  /* öneri */
  const tip = await p.evaluate(() => {
    const c = BT.counters[0], ord = n => ({ state: 'wait', ord: { need: n, got: 0 } }); BT.stallTag('b0', 1); const o = {};
    c.buffer.length = 0; c.slots[0] = ord(6); c.slots[1] = ord(5); o.az = BT.tagTip('b0');
    c.slots.fill(null); while (c.buffer.length < 18) c.buffer.push({ k: 'fileto', f: c.fish }); o.bol = BT.tagTip('b0');
    BT.stallTag('b0', 0); o.uygun = BT.tagTip('b0'); return o;
  });
  /* arayüz + kayıt */
  await p.evaluate(() => { BT.stallTag('b0', 1); BT.stallScreen(); }); await sleep(300);
  await p.click('.srow[data-d="b0"] .nm'); await sleep(200); await p.click('[data-tg="2"]'); await sleep(200);
  const ui = await p.evaluate(() => ({ on: document.querySelector('.stag .on').textContent, d: document.querySelector('.stag em').textContent, t: BT.stallTag('b0'), over: document.documentElement.scrollWidth > innerWidth }));
  if (process.env.SC) await p.screenshot({ path: process.env.SC + '/etiket-1.png' });
  await p.click('#stallGo'); await p.evaluate(() => { BT.S.rep = 30; BT.player.x = 9.6; BT.player.y = 6.2; }); await sleep(900);
  if (process.env.SC) await p.screenshot({ path: process.env.SC + '/etiket-2.png' });
  await p.reload(); await sleep(1200);
  await p.evaluate(() => { const i = document.getElementById('introSkip'); if (i && i.offsetParent) i.click(); }); await p.click('#playBtn'); await sleep(200);
  await p.evaluate(() => { const e = document.querySelector('#slotRows .sb[data-n="1"]'); if (e && e.offsetParent) e.click(); }); await sleep(1200);
  const kept = await p.evaluate(() => BT.stallTag('b0'));
  await b.close();
  const ok = Math.abs(pay.n0 / pay.n1 - 0.9) < 0.01 && Math.abs(pay.n2 / pay.n1 - 1.15) < 0.01 && pay.s0 === pay.s1 && pay.s2 === pay.s1 &&
    flow[0][0] > flow[1][0] * 1.08 && flow[2][0] < flow[1][0] * 0.95 && Math.abs(flow[0][1] / flow[1][1] - 1.1) < 0.01 && Math.abs(flow[2][1] / flow[1][1] - 0.85) < 0.01 &&
    tip.az === 1 && tip.bol === -1 && tip.uygun === 0 && ui.on === 'PAHALI' && ui.t === 2 && !ui.over && kept === 2 && !errs.length;
  console.log(JSON.stringify({ ETIKET_OK: ok, pay, flow, tip, ui, kept, errs })); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
