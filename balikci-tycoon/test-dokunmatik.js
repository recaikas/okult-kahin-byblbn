/* v2.27 — telefonda dokunmatik kontroller (gerçek dokunma olayları, CDP Input.dispatchTouchEvent):
   1) parmakla sürükleme (joystick) oyuncuyu yürütür, parmak kalkınca durur; ikinci parmak joystick'i kaçırmaz
   2) alt çubuk sekmesine dokunma paneli açar; YAPI › Meydan'da Sefer Teknesi kartı dokunarak alınır ve sefere çıkar; ✕ kapatır
   3) ☰ menüsü dokunmayla açılır/kapanır; GÜN kutusu hızı değiştirir
   4) görünür HUD/alt çubuk düğmeleri en az 32 px (44 px altındakiler raporlanır); iki ekran boyunda */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch();
  const errs = [], fail = [], info = [], ok = (c, m) => { if (!c) fail.push(m); };
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { window.HK_BOAT_OFF = 0; window.HK_WX_OFF = 1; });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(vp.width + ': ' + e.message));
    const cdp = await ctx.newCDPSession(p);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q[2] === undefined ? i : q[2], radiusX: 6, radiusY: 6, force: 1 })) });
    await p.goto(URL); await sleep(900);
    await p.tap('#introSkip'); await p.tap('#playBtn'); await p.tap('#slotRows .sb[data-n="1"]'); await p.tap('#heroGo'); await p.tap('#nameGo'); await p.tap('#autoOpts button[data-m="10"]'); await sleep(900);
    await p.evaluate(() => { const S = BT.S; S.tut = 99; S.ctrl = 2; S.cash = 50000; S.rep = 1e6; S.lvFloor = 99; BT.day.phase = 'play'; BT.day.t = 20; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); BT.player.carry.length = 0; });
    await sleep(500);
    /* 1) joystick */
    const p0 = await p.evaluate(() => ({ x: BT.player.x, y: BT.player.y }));
    const cx = Math.round(vp.width / 2), cy = Math.round(vp.height * 0.6);
    await touch('touchStart', [[cx, cy]]);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', [[cx + i * 7, cy - i * 3]]); await sleep(40); }
    await sleep(900);
    const p1 = await p.evaluate(() => ({ x: BT.player.x, y: BT.player.y }));
    /* ikinci parmak: joystick ilk parmakta kalmalı */
    await touch('touchMove', [[cx + 56, cy - 24, 0], [40, 120, 1]]); await sleep(300);
    await touch('touchMove', [[cx + 56, cy - 24, 0]]);
    await touch('touchEnd', []); await sleep(400);
    const p2 = await p.evaluate(() => ({ x: BT.player.x, y: BT.player.y })); await sleep(600);
    const p3 = await p.evaluate(() => ({ x: BT.player.x, y: BT.player.y }));
    const moved = Math.hypot(p1.x - p0.x, p1.y - p0.y), drift = Math.hypot(p3.x - p2.x, p3.y - p2.y);
    ok(moved > 0.4, vp.width + ': sürükleme oyuncuyu yürütmedi (' + moved.toFixed(2) + ')');
    ok(drift < 0.05, vp.width + ': parmak kalkınca oyuncu durmadı (' + drift.toFixed(3) + ')');
    /* 2) alt çubuk → YAPI › Meydan → tekne */
    await p.evaluate(() => { document.getElementById('devbar').classList.remove('hidden'); BT.player.x = 6; BT.player.y = 3; });
    await p.tap('#devbar .dtab[data-t="build"]'); await sleep(400);
    ok(await p.isVisible('#devpanel'), vp.width + ': YAPI paneli açılmadı');
    await p.tap('#dpSub button[data-s="meydan"]'); await sleep(400);
    const boatBtn = async () => p.evaluate(() => { const cs = [...document.querySelectorAll('#dpCards .dcard')]; const i = cs.findIndex(c => /Sefer Teknesi|Fishing Boat/.test(c.textContent)); return i; });
    const bi = await boatBtn();
    ok(bi >= 0, vp.width + ': Meydan\'da Sefer Teknesi kartı yok');
    if (bi >= 0) {
      const sel = '#dpCards .dcard:nth-child(' + (bi + 1) + ') .buy';
      await p.locator(sel).scrollIntoViewIfNeeded(); await p.tap(sel); await sleep(250);   /* 1500: onay ister */
      await p.tap(sel); await sleep(400);
      const st = await p.evaluate(() => BT.boat.st());
      ok(st && st.lv === 1, vp.width + ': tekne dokunarak alınamadı ' + JSON.stringify(st));
      const ti = await p.evaluate(() => [...document.querySelectorAll('#dpCards .dcard')].findIndex(c => /Yakın Sefer|Short Trip/.test(c.textContent)));
      ok(ti >= 0, vp.width + ': sefer kartı çıkmadı');
      if (ti >= 0) {
        const s2 = '#dpCards .dcard:nth-child(' + (ti + 1) + ') .buy';
        await p.locator(s2).scrollIntoViewIfNeeded(); await p.tap(s2); await sleep(400);
        const st2 = await p.evaluate(() => BT.boat.st());
        ok(st2 && st2.sea === 1, vp.width + ': dokunarak sefere çıkılamadı ' + JSON.stringify(st2));
      }
    }
    await p.tap('#dpClose'); await sleep(300);
    ok(!(await p.isVisible('#devpanel')), vp.width + ': panel ✕ ile kapanmadı');
    /* 3) menü + GÜN kutusu */
    await p.tap('#menuBtn'); await sleep(400);
    const menuOpen = await p.evaluate(() => !!document.querySelector('.overlay:not(.hidden)'));
    ok(menuOpen, vp.width + ': ☰ menüsü açılmadı');
    if (await p.isVisible('#closeMenu')) { await p.tap('#closeMenu'); await sleep(400); }
    ok(!(await p.evaluate(() => !!document.querySelector('#menuScreen:not(.hidden)'))), vp.width + ': menü kapanmadı');
    await p.evaluate(() => BT.spd.set(1));
    await p.tap('#dayChip'); await sleep(200);
    ok(await p.evaluate(() => BT.spd.get() === 2), vp.width + ': GÜN kutusu hızı değiştirmedi');
    await p.evaluate(() => BT.spd.set(1));
    /* 4) dokunma hedefleri */
    const small = await p.evaluate(() => [...document.querySelectorAll('.hud button, .hud .chip#dayChip, #devbar .dtab, #menuBtn, #actBtn')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className || e.tagName, t: (e.textContent || '').trim().slice(0, 12), w: Math.round(r.width), h: Math.round(r.height) }; }));
    small.forEach(s => { if (Math.min(s.w, s.h) < 32 && s.id !== 'dayChip') fail.push(vp.width + ': dokunma hedefi çok küçük ' + JSON.stringify(s)); else if (Math.min(s.w, s.h) < 44) info.push(vp.width + ': 44 px altı ' + JSON.stringify(s)); });
    if (process.env.SC) { require('fs').mkdirSync(process.env.SC, { recursive: true }); await p.screenshot({ path: process.env.SC + '/dokunmatik-' + vp.width + '.png' }); }
    console.log(vp.width, JSON.stringify({ moved: moved.toFixed(2), drift: drift.toFixed(3), targets: small.length }));
    await ctx.close();
  }
  if (info.length) console.log('BİLGİ:\n - ' + info.join('\n - '));
  if (errs.length) fail.push('hatalar: ' + errs.join(' | '));
  console.log(fail.length ? 'HATALAR:\n - ' + fail.join('\n - ') : 'TAMAM: dokunmatik kontroller testi geçti');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
