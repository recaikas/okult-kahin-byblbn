/* v2.29 mağaza ham görüntüleri: 8 sahne × TR/EN, iki boy: 440×956 @3x (App Store 1320×2868) ve 440×782 @3x (Play 9:16).
   Kullanım: URL=http://localhost:8106/index.html OUT=klasör node store/tools/capture-229.js tr|en [sahne,sahne] */
const { chromium, openGame, richCove, sleep } = require('./scene');
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'tr', only = (process.argv[3] || '').split(',').filter(Boolean), OUT = path.join(process.env.OUT || path.resolve(__dirname, '..', 'raw-229'), lang);
fs.mkdirSync(OUT, { recursive: true });
const BIG = { width: 440, height: 956 }, PLAY = { width: 440, height: 782 };
const FLAGS = `window.HK_STORE_SHOT=1;`;
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const want = n => !only.length || only.includes(n);
  const errs = [];
  const shot = async (p, name, pre) => {
    for (const [k, vp] of [['app', BIG], ['play', PLAY]]) {
      await p.setViewportSize(vp); await sleep(900); if (pre) await pre(k); await sleep(500);
      await p.screenshot({ path: path.join(OUT, name + '-' + k + '.png') });
    }
    await p.setViewportSize(BIG); console.log(lang, name);
  };
  const clean = p => p.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); ['toast', 'coach', 'lvlUp', 'specPop', 'dayBanner'].forEach(id => { const e = document.getElementById(id); if (e) { e.classList.add('hidden'); e.classList.remove('on'); } }); BT.syncPause && BT.syncPause(); });
  /* A) dolu koy */
  if (only.length === 0 || only.some(n => !['hoca'].includes(n))) {
    const { ctx, p } = await openGame(b, lang, BIG, 3);
    p.on('pageerror', e => errs.push(e.message));
    await p.addStyleTag({ content: '#queueHint,#toast,#coach,#lvlUp,#dayBanner{display:none!important}' });
    await p.evaluate(() => { window.HK_LOK_OFF = 0; window.HK_LOK_EVOFF = 1; window.HK_TARIF_OFF = 0; window.HK_WX_OFF = 1; window.HK_PER_OFF = 0; window.HK_RARE_OFF = 0; window.HK_SEASON_OFF = 0;
      const z = document.querySelector('#zoomSeg button[data-z="2"]'); z && z.click(); document.getElementById('settingsScreen').classList.add('hidden'); });
    await richCove(p, 1);
    await p.evaluate(() => {
      ['lk_asci', 'lk_garson', 'lk_bulasik', 'lk_sef', 'lk_komi'].forEach(r => { try { BT.lok.hire(r); } catch (e) { } });
      const q = BT.lok.q(); q.lv = 5; q.tb = 5; q.op = 1; q.dc = q.dc || {}; q.dc.akvaryum = 1; q.dc.cicek = 1; q.dl = 1;
      ['tava', 'izgara', 'tencere', 'firin'].forEach((k, i) => { q.sl[i] = q.sl[i] || { k: k, lv: 3 }; });
      BT.lok.loadWorld && BT.lok.loadWorld(); BT.M().office = true;
      const tq = BT.tarif.q(); BT.tarif.list.forEach(r => { if (!r.kitchen && tq.known.indexOf(r.id) < 0) tq.known.push(r.id); });
      q.menu = [null, null, null, null, null]; ['hamsitava', 'hamsipilav', 'levrekbugulama', 'orkinosizgara', 'palamutpilaki'].forEach(id => BT.lok.menuAdd(id));
      window.__lok = setInterval(() => { const L = BT.lok; BT.tarif.ing.forEach(g => { tq.kiler[g.id] = 50; }); ['hamsi', 'uskumru', 'levrek', 'palamut', 'somon', 'ton'].forEach(f => { L.q().dolap[f] = 6; }); }, 1000);
      window.__sp = setInterval(() => { const L = BT.lok; if (L.R.grp.length < 9) L.spawn(['turist', 'aile', 'kahve', 'is'][Math.floor(Math.random() * 4)]); }, 1500);
      ['lufer', 'barbun', 'kirlangic', 'altin', 'altinhamsi'].forEach(id => BT.rare.got(id)); BT.rare.got('lufer'); BT.rare.got('barbun');
      window.__per = setInterval(() => BT.customers.forEach(cu => { if (!cu.spec && !cu.per && !cu.__p) { cu.__p = 1; cu.per = [Math.floor(Math.random() * BT.per.C.length), Math.floor(Math.random() * BT.per.L.length)]; } }), 200);
      window.__sq = setInterval(() => { BT.counters.forEach(c => { c.spawnT = Math.min(c.spawnT, 0.4); }); BT.customers.forEach(c => { if (c.state === 'wait' && c.pat !== undefined) c.pat = Math.max(c.pat, 40); }); }, 300);
      for (let i = 0; i < 26; i++) { if (i === 9) BT.M().co.forEach((c, k) => { c.own = [420, 0, 760, 0, 900, 130][k % 6]; c.free -= c.own; c.inv = c.own * c.price; c.rel = 30 + k * 5; }); BT.closeDay(); }
      window.__t = setInterval(() => { if (window.__gece) { if (BT.day.t < BT.DAY_LEN * 0.9 || BT.day.t > BT.DAY_LEN * 0.96) BT.day.t = BT.DAY_LEN * 0.93; } else if (BT.day.t > BT.DAY_LEN * 0.55) BT.day.t = BT.DAY_LEN * 0.35; }, 500);
    });
    await sleep(25000);
    const look = (x, y) => p.evaluate(([x, y]) => { BT.player.x = x; BT.player.y = y; BT.player.carry.length = 0; }, [x, y]);
    if (want('liman')) { await clean(p); await look(6.6, 2.6); await sleep(1500); await shot(p, 'liman', () => clean(p)); }
    if (want('yolcu')) { await clean(p); await p.evaluate(() => { const z = document.querySelector('#zoomSeg button[data-z="3"]'); z && z.click(); document.getElementById('settingsScreen').classList.add('hidden'); });
      /* v2.31: meydanda kalabalık: hepsi ayrı kılıkta, yerinde duran yolcular (yalnız çekim için) */
      await p.evaluate(() => { const base = BT.customers.find(c => c.per && !c.spec) || BT.customers[0], C = BT.per.C.length, L = BT.per.L.length, kal = BT.customers.length; window.__kala = [];
        const YER = []; for (let r = 0; r < 11; r++) for (let k = 0; k < 11; k++) { const x = 11.9 + k * 1.2 + (r % 2) * 0.55, y = -3.6 + r * 1.12; if (x + y > 8.4 && x + y < (x > 17.8 ? 25.5 : 19.4) && Math.hypot(x - 15.4, y - 1.2) > 1.1 && !(x > 13.9 && x < 17.2 && y > 3.2) && !(x > 19 && x < 22 && y < -0.4)) YER.push([x, y]); } try { BT.HUT.lvl = BT.HUT.lvl || 1; } catch (e) { }
        YER.forEach(([x, y], n) => { const c = Object.assign({}, base); c.x = x; c.y = y; c.per = [(n * 7 + 40) % C, (n * 5) % L]; c.state = 'leave'; c.vx = c.vy = 0; c.need = 0; c.spec = null; c.hiT = 0; c.sayT = 0; Object.keys(c).filter(k => k[0] === '_').forEach(k => delete c[k]); c._sx = x; c._sy = y; c.face = n % 2 ? 1 : -1; window.__kala.push(c); });
        const f = () => { if (!window.__kala) return; BT.customers.length = 0; window.__kala.forEach(c => { c.x = c._sx; c.y = c._sy; c.vx = c.vy = 0; c.state = 'leave'; BT.customers.push(c); }); requestAnimationFrame(f); }; f(); });
      await look(15.4, 1.2); await sleep(1500);
      await shot(p, 'yolcu', async () => { await clean(p); await p.evaluate(() => [4, 15, 27, 38].forEach(k => { if (__kala[k]) __kala[k].hiT = 0.03; })); });
      await p.evaluate(() => { window.__kala = null; BT.customers.length = 0; });
      await p.evaluate(() => { const z = document.querySelector('#zoomSeg button[data-z="2"]'); z && z.click(); document.getElementById('settingsScreen').classList.add('hidden'); }); }
    if (want('lokanta')) { await look(30.2, 20.6); await sleep(want('liman') ? 14000 : 30000); if (process.env.DBG) console.log(await p.evaluate(() => JSON.stringify([BT.lok.R.grp.map(g => [g.type, g.st, g.tb, g.mem[0] && [g.mem[0].x.toFixed(1), g.mem[0].y.toFixed(1)]]), BT.lok.R.t.map(t => t.st), BT.lok.tbl(), BT.lok.menu(), BT.day.phase, BT.areas[4].lvl]))); await shot(p, 'lokanta', () => clean(p)); }
    if (want('aksam')) {                               /* v2.31: akşam, ışıklar yanınca */
      await p.evaluate(() => { window.__gece = 1; BT.day.t = BT.DAY_LEN * 0.93; }); await look(6.6, 2.6); await sleep(4000); await shot(p, 'aksam', () => clean(p));
      await p.evaluate(() => { window.__gece = 0; BT.day.t = BT.DAY_LEN * 0.35; }); await sleep(1500);
    }
    if (want('grafik')) {                              /* Play öne çıkan görselinin zemini: arayüzsüz, yatay */
      await p.addStyleTag({ content: 'body.gfx #ui{visibility:hidden!important} body.gfx > *:not(#game):not(#wrap):not(canvas), body.gfx .hud, body.gfx #hud, body.gfx #devbar { visibility:hidden!important }' });
      await p.setViewportSize({ width: 1024, height: 500 }); await look(11.8, 6.4); await sleep(3000); await clean(p);
      await p.evaluate(() => { document.body.classList.add('gfx'); }); await sleep(300);
      await p.screenshot({ path: path.join(OUT, 'grafik.png') }); console.log(lang, 'grafik', await p.evaluate(() => [...document.body.children].map(e => e.tagName + '#' + e.id).join(' ').slice(0, 900)));
      const lg = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 352; c.height = 184; BT.logo(c, 0.4); return c.toDataURL(); }); fs.writeFileSync(path.join(OUT, 'logo.png'), Buffer.from(lg.split(',')[1], 'base64'));
      await p.evaluate(() => { document.body.classList.remove('gfx'); }); await p.setViewportSize(BIG);
    }
    if (want('ozel')) {
      await p.evaluate(() => { const z = document.querySelector('#zoomSeg button[data-z="3"]'); z && z.click(); document.getElementById('settingsScreen').classList.add('hidden');
        BT.S.names = BT.S.names.filter(id => id !== 'temel'); BT.S.jobs = (BT.S.jobs || []).filter(id => id !== 'temel');
        const c = BT.counters[0]; c.slots.fill(null); BT.customers.forEach(q => { if (q.c === c) q.state = 'leave'; });
        BT.day.spec = ['temel', 'caner']; BT.spawnSpecial(0);
        const cu = BT.customers.find(q => q.spec === 'temel'); cu.state = 'wait'; cu.sayT = 1.5; cu.x = 10.8; cu.y = c.y + 0.1; });
      await look(9.2, 3.6); await sleep(1200);
      await shot(p, 'ozel', async () => { await clean(p); await p.evaluate(() => { const cu = BT.customers.find(q => q.spec === 'temel'); if (cu) { cu.sayT = 1.5; cu.pat = Math.max(cu.pat || 0, 60); } }); });
    }
    if (want('nadir')) { await clean(p); await p.evaluate(() => { document.getElementById('menuBtn').click(); }); await sleep(400); await p.click('#menuTabs .tab[data-t="album"]'); await sleep(400);
      await shot(p, 'nadir', () => p.evaluate(() => { const e = [...document.querySelectorAll('#tabBody *')].filter(x => /^(Yolcu Defteri|Travell?er Log)/.test(x.textContent.trim())).pop(); e && e.scrollIntoView({ block: 'start' }); })); await clean(p); }
    if (want('ofis')) { await p.evaluate(() => BT.openOffice()); await sleep(400); await p.click('#ofTabs .tab[data-t="co"]'); await sleep(200); await p.evaluate(() => { const M = BT.M(), k = M.co.map((c, i) => [c.own ? Math.max(...c.hist) / Math.min(...c.hist) + (c.price > c.hist[0] ? 2 : 0) : 0, i]).sort((a, b) => b[0] - a[0])[0][1]; document.querySelectorAll('#ofBody [data-sel]')[k].click(); }); await sleep(400); await shot(p, 'ofis'); await clean(p); }
    if (want('deniz')) {                              /* v2.31: Deniz Haritası */
      await clean(p); await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); window.HK_BOAT_OFF = 0; window.HK_EMEK_OFF = 0; for (let i = 0; i < 3 && !(BT.S.boat && BT.S.boat.lv >= 3); i++) BT.boat.buy();
        const q = BT.sea.q(); q.xp = 1500; q.n = 41; q.own = [1, 1, 1]; q.gr = 1; q.y = [0.82, 0.5, 0.95, 0.68, 0.9, 1]; q.rec = { hamsi: 16.4, uskumru: 38.2, palamut: 61.5, levrek: 78.3, somon: 109, ton: 231 }; BT.day.t = BT.DAY_LEN * 0.12;
        const i = BT.workers.findIndex(w => !w.lok && w.role === 'hamal'); if (i >= 0) BT.tf.pick(i); BT.sea.open(3); });
      await shot(p, 'deniz', () => p.evaluate(() => { document.getElementById('seaBody').scrollTop = 0; })); await p.evaluate(() => BT.sea.close());
    }
    if (want('ekip')) {                               /* v2.31: Ekip */
      await clean(p); await p.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); window.HK_EMEK_OFF = 0; window.HK_EK_OFF = 0; const X = BT.ek, H = ['caliskan', 'turkucu', 'kedici', 'cayci', 'erken', 'guclu', 'gece', 'sakin'];
        BT.workers.filter(w => w.role && w.role.slice(0, 3) !== 'lk_').forEach((w, i) => { X.init(w); w.hy = X.HUY.findIndex(h => h.id === H[i % 8]); w.en = [0.86, 0.62, 0.94, 0.4, 0.78, 0.55][i % 6]; w.mo = [0.8, 0.95, 0.7, 0.55, 0.88, 0.28][i % 6]; w.xp = [0.7, 0.35, 0.9, 0.2][i % 4]; w.gn = 3; w.rq = 0; w.br = 0; });
        BT.ek.open(1); });
      await shot(p, 'ekip', () => p.evaluate(() => { document.getElementById('ekBody').scrollTop = 0; })); await p.evaluate(() => BT.ek.close());
    }
    if (want('soz')) { await p.evaluate(l => { HK_STORY.open(8, { lang: l, ber: 6, flags: {}, known: ['k', 'h', 't', 'a', 's'] }); }, lang); await sleep(2600);
      for (let i = 0; i < 3; i++) { await p.evaluate(() => HK_STORY._tap()); await sleep(250); await p.evaluate(() => HK_STORY._tap()); await sleep(900); }
      await sleep(1800); await shot(p, 'soz'); await p.evaluate(() => HK_STORY.close()); }
    await ctx.close();
  }
  /* B) ilk adım: Hamsi Hoca */
  if (want('hoca')) {
    const { ctx, p } = await openGame(b, lang, BIG, 3);
    p.on('pageerror', e => errs.push(e.message));
    await p.evaluate(() => { window.HK_GUIDE_OFF = 0; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); BT.syncPause && BT.syncPause(); });
    await sleep(1800); await shot(p, 'hoca'); await ctx.close();
  }
  if (errs.length) console.log('HATA', errs);
  await b.close();
})();
