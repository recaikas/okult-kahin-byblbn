/* v2.28 — Günün İşleri: öğretici bitince günde 3 iş seçilir, HUD bandında sıradaki iş görünür, biten iş para verir,
   üçü bitince ikramiye; "kimseyi kızgın gönderme" gün sonunda değerlendirilir; kayıt/yükleme ve bozuk kayıt korunur. */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.HK_DJ_OFF = 0; window.HK_COMBO_OFF = 0; });
  const p = await ctx.newPage();
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip').catch(() => {}); await sleep(300);
  for (const id of ['playBtn', 'cnsNo', 'introSkip']) { await p.click('#' + id, { timeout: 800 }).catch(() => {}); await sleep(250); }
  await p.click('#slotRows .sb[data-n="1"]', { timeout: 800 }).catch(() => {}); await sleep(250);
  for (const id of ['heroGo', 'nameGo']) { await p.click('#' + id, { timeout: 1500 }).catch(() => {}); await sleep(300); }
  await p.click('#autoOpts button[data-m="10"]', { timeout: 800 }).catch(() => {}); await sleep(600);
  const R = await p.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    o.started = BT.S.started; o.tutGate = BT.dj.hud();            /* öğretici sürerken iş yok */
    BT.S.tut = 999; BT.dj.new(); o.st = JSON.parse(JSON.stringify(BT.dj.st()));
    BT.dj.tick(0); await w(700);
    const ob = document.getElementById('objective');
    o.band = { cls: ob.className, l: document.getElementById('objLbl').textContent, t: document.getElementById('objText').textContent };
    const c0 = BT.S.cash, j = BT.dj.st().j;
    BT.day.st.served = 999; BT.day.st.fish = 9999; BT.day.st.inc = 1e7; BT.day.st.fume = 999; BT.day.st.boat = 99; BT.day.st.spec = ['a', 'b', 'c'];
    BT.day.st.lost = 0; BT.dj.tick(0);
    o.mid = JSON.parse(JSON.stringify(BT.dj.st())); o.gain = BT.S.cash - c0;
    o.end = BT.dj.end(); o.allDone = BT.dj.st().all;
    const sv = BT.dj.save(); BT.dj.load(null); o.cleared = BT.dj.st(); BT.dj.load(JSON.parse(JSON.stringify(sv)));
    o.reloadSame = JSON.stringify(BT.dj.save()) === JSON.stringify(sv);
    BT.dj.load([2, [['yok', 5, 0], ['serve', -3, 0], ['fish', 'x', 1]], 1, 'q']); o.bad = BT.dj.st();
    BT.dj.load({ hack: 1 }); o.bad2 = BT.dj.st();
    /* Bereket Serisi */
    const m = []; for (let i = 0; i < 9; i++) m.push(BT.combo.serve(0.9)); o.combo = { m: m.map(x => +x.toFixed(2)), n: BT.combo.st().n, best: BT.day.st.combo };
    BT.combo.serve(0.2); o.comboSad = BT.combo.st().n; BT.combo.serve(0.9); BT.combo.serve(0.9); BT.combo.serve(0.9); BT.combo.lost(); o.comboLost = BT.combo.st().n;
    return o;
  });
  ok(R.started, 'oyun başlamadı ' + JSON.stringify(R));
  ok(R.tutGate === null, 'öğretici sürerken iş bandı çıktı');
  ok(R.st && R.st.j.length === 3 && new Set(R.st.j.map(q => q[0])).size === 3, '3 farklı iş seçilmedi ' + JSON.stringify(R.st));
  ok(/^(GÜNÜN İŞLERİ|TODAY'S JOBS) 0\/3$/.test(R.band.l) && /dj/.test(R.band.cls) && !/hidden/.test(R.band.cls), 'HUD bandı yok ' + JSON.stringify(R.band));
  ok(R.gain > 0 && R.gain < 100000, 'ödül makul değil ' + R.gain);
  ok(R.end && R.end.a === 3 && R.allDone === 1, 'gün sonunda 3/3 olmadı ' + JSON.stringify([R.end, R.mid]));
  ok(R.cleared === null && R.reloadSame, 'kayıt/yükleme tutmadı');
  ok(R.bad === null && R.bad2 === null, 'bozuk kayıt kabul edildi ' + JSON.stringify([R.bad, R.bad2]));
  ok(R.combo.m.join() === '1,1,1.05,1.1,1.15,1.2,1.25,1.25,1.25' && R.combo.n === 9 && R.combo.best === 9, 'seri çarpanı yanlış ' + JSON.stringify(R.combo));
  ok(R.comboSad === 0 && R.comboLost === 0, 'seri bozulmadı ' + R.comboSad + '/' + R.comboLost);
  ok(!errs.length, 'sayfa hatası ' + errs.join(' | '));
  console.log(JSON.stringify(R));
  if (fail.length) { console.log('GUNLUK_FAIL\n - ' + fail.join('\n - ')); process.exitCode = 1; } else console.log('GUNLUK_OK');
  await b.close();
})();
