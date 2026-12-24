/* v2.39: kapanış çipi, gemi akını sabaha kalır, ortak kontrat stoğu bir kez sayılır, Yeni Gün hep görünür, Bölüm 1 yazısı
   URL=http://localhost:8106/index.html node test-kapanis.js */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8106/index.html';
(async () => {
  const b = await chromium.launch(), fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); }, R = {};
  await Promise.all([[390, 844], [360, 640], [960, 600]].map(async ([w, h]) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await sleep(900);
    await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(900);
    const r = R[w] = {};
    if (w === 390) {
      r.ctr = await p.evaluate(() => {
        const M = BT.M(), D = BT.DEPOT, o = {}, S = BT.S; S.tut = 99; S.cash = 5e5; BT.day.t = 10;
        document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden'));
        M.office = 1; M.active.length = 0; M.offers.length = 0;
        const a = (id, need, got, left, f) => ({ id, co: M.co[0].id, ty: 'acil', k: 'fileto', f: f || 'hamsi', need, got, rew: 100, rel: 1, left, dur: 200 });
        D.lvl = 2; D.shelf['fileto|hamsi'] = 12; BT.openOffice(); document.querySelector('#ofTabs .tab[data-t="ctr"]').click();
        const oku = L => { M.active.splice(0, 9, ...L); document.querySelector('#ofTabs .tab[data-t="ctr"]').click(); const B = document.getElementById('ofBody'); return { ort: [...B.querySelectorAll('.ctrOrt')].map(e => e.textContent.trim()), pay: [...B.querySelectorAll('.ctrc.act small')].map(e => e.textContent), hazir: B.querySelectorAll('.ctrc.act .up').length, ham: /\{[a-z]\}/.test(B.textContent), tas: B.scrollWidth > B.clientWidth + 1 }; };
        o.iki = oku([a('x', 4, 3, 98), a('y', 22, 0, 83)]);
        o.tek = oku([a('x', 4, 3, 98)]);
        D.shelf['fileto|hamsi'] = 30; o.bol = oku([a('x', 4, 3, 98), a('y', 22, 0, 83)]);
        D.shelf['fileto|hamsi'] = 12; oku([a('x', 4, 3, 98), a('y', 22, 0, 83)]); return o;
      });
      if (process.env.SC) await p.screenshot({ path: process.env.SC + '/kap-ctr.png' });
      ok(r.ctr.iki.ort.length === 1 && /23 .*12.*11/.test(r.ctr.iki.ort[0]) && r.ctr.iki.pay.some(t => /payı 12/.test(t)) && r.ctr.iki.pay.some(t => /payı 0/.test(t)) && !r.ctr.iki.pay.some(t => /hazır/.test(t)), 'ortak stok ' + JSON.stringify(r.ctr.iki));
      ok(!r.ctr.tek.ort.length && /Depoda 12/.test(r.ctr.tek.pay[0]) && r.ctr.tek.hazir, 'tek kontrat ' + JSON.stringify(r.ctr.tek));
      ok(/yeter/.test(r.ctr.bol.ort[0]) && r.ctr.bol.hazir === 2 && !r.ctr.iki.tas && !r.ctr.iki.ham, 'yeten stok ' + JSON.stringify(r.ctr.bol));
      await p.evaluate(() => { BT.M().active.length = 0; document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); });
      r.yazi = await p.evaluate(() => { document.getElementById('chBtn').click(); const t = document.getElementById('chSub').textContent; document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); return t; });
      ok(/Balıkçı Mutfağı/.test(r.yazi) && !/üç tezgâh/.test(r.yazi), 'bölüm yazısı ' + r.yazi);
    }
    /* kapanış: gemi akını durur, çip kimi beklediğini yazar */
    r.kap = await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); const o = {}, d = BT.day, c = () => document.getElementById('eventChip'); BT.S.tut = 99; BT.S.ctrl = 2;
      d.phase = 'closing'; d.ph = 0; d.sp = 2; d.popT = 99; BT.setEvent('gemi'); BT.emek.step(0.05, 100); o.t = BT.eventT(); o.ph = d.ph; BT.syncHUD(0.05); o.cip = c().classList.contains('hidden') ? '' : c().textContent.trim();
      d.sp = 4; if (d.phase === 'closing') { BT.syncHUD(0.05); o.cip2 = c().textContent.trim(); } o.gemi = BT.eventId(); d.phase = 'play'; d.t = 10; BT.syncHUD(0.05); o.sabah = c().textContent.trim(); BT.emek.step(0.05, 40); o.t2 = BT.eventT(); return o; });
    ok(r.kap.t === 38 && r.kap.gemi === 'gemi' && r.kap.t2 < 37, 'gemi akını ' + JSON.stringify(r.kap));
    ok(/misafir.*4\ds/i.test(r.kap.cip) && !/misafir/i.test(r.kap.cip2) && /Son/i.test(r.kap.cip2) && !/Son m/i.test(r.kap.sabah), 'kapanış çipi ' + JSON.stringify(r.kap));
    if (process.env.SC) { await p.evaluate(() => { const d = BT.day; BT.setEvent('gemi'); d.phase = 'closing'; d.ph = 0; d.sp = 2; d.popT = 99; }); await sleep(500); await p.screenshot({ path: process.env.SC + '/kap-cip-' + w + '.png' }); }
    /* uzun gün kartı */
    await p.evaluate(() => { const d = BT.day; d.phase = 'closing'; d.sp = 4; d.ph = 99; d.st.served = 34; d.st.lost = 2; d.st.fish = 120; d.st.inc = 4000; d.st.by = { hamsi: 120 }; d.st.out = { hamsi: 200 }; BT.emek.step(0.05, 4); }); await sleep(900);
    r.gun = await p.evaluate(() => { const g = document.getElementById('dayGo'), k = document.querySelector('#dayScr .card'); const say = document.querySelector('#dayRows .row'); for (let i = 0; i < 12; i++) document.getElementById('dayRows').appendChild(say.cloneNode(true)); k.scrollTop = 0; const q = g.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2), kr = k.getBoundingClientRect(); const o = { acik: !document.getElementById('dayScr').classList.contains('hidden'), uzun: k.scrollHeight > k.clientHeight + 40, alt: Math.round(q.bottom), kart: Math.round(kr.bottom), tik: e === g }; return o; });
    if (process.env.SC) await p.screenshot({ path: process.env.SC + '/kap-gun-' + w + '.png' });
    await p.evaluate(() => { const k = document.querySelector('#dayScr .card'); k.scrollTop = 1e5; }); await sleep(150);
    r.son = await p.evaluate(() => { const g = document.getElementById('dayGo').getBoundingClientRect(), s = document.getElementById('dayStalls').getBoundingClientRect(); return s.bottom <= g.top + 1; });
    ok(r.gun.acik && r.gun.uzun && r.gun.tik && r.gun.alt <= Math.min(h, r.gun.kart) && r.son, w + ' gün kartı ' + JSON.stringify([r.gun, r.son]));
    await p.click('#dayGo'); await sleep(200); ok(await p.evaluate(() => document.getElementById('dayScr').classList.contains('hidden')), w + ' Yeni Gün çalışmadı');
  }));
  ok(!errs.length, 'hata: ' + errs[0]);
  console.log(JSON.stringify(R)); console.log(fail.length ? 'KAPANIS_FAIL\n - ' + fail.join('\n - ') : 'KAPANIS_OK'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
