/* Instagram Reels / TikTok / YouTube Shorts için dikey video kareleri.
   v2.28: kapanış kartında oyunun tabela logosu; devlog Gün 1 metni gece cilasına göre; Gün 2: 2.28.1 hata avı. v2.27: iki kip — promo (45 sn tanıtım: vapur, lodos, lokanta, Sefer Teknesi, ×3 hız) ve devlog (gelişim günlüğü: "Oyun geliştiriyoruz • Sezon 2 • Gün N").
   540×960 @2x = 1080×1920, 30 fps, oyunun saati sanal adımlanır (capture-video.js ile aynı yöntem).
   Çıktı: store/video/reel-frames-<dil>/NNNNN.jpg
   Kullanım: node store/tools/capture-reel.js tr|en   (oyun klasörü 8099'da sunulmalı)
   Kodlama: ffmpeg -framerate 30 -i reel-frames-tr/%05d.jpg -i reel-music.wav -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -shortest reel-1080x1920-tr.mp4 */
const { chromium, openGame, richCove, sleep } = require('./scene');
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'tr', MODE = process.argv[3] || 'promo', DAYN = process.argv[4] || '1', FPS = 30;
const OUT = path.resolve(__dirname, '..', 'video', (MODE === 'devlog' ? 'devlog-frames-' : 'reel-frames-') + lang);
const VCLOCK = () => {
  let t = 0, q = [], timers = [], tid = 1;
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  performance.now = () => t;
  const rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window);
  window.setTimeout = (fn, ms) => { if (typeof fn !== 'function') return rST(fn, ms); const id = tid++; timers.push({ id, at: t + (ms || 0), fn }); return id; };
  window.clearTimeout = id => { timers = timers.filter(x => x.id !== id); rCT(id); };
  window.__step = ms => {
    t += ms;
    const due = timers.filter(x => x.at <= t); timers = timers.filter(x => x.at > t); due.forEach(x => { try { x.fn(); } catch (e) { console.error(e); } });
    const cbs = q; q = []; cbs.forEach(cb => { try { cb(t); } catch (e) { console.error(e); } });
  };
  window.__pumpOn = () => { window.__pump = setInterval(() => window.__step(1000 / 30), 33); };
  window.__pumpOff = () => clearInterval(window.__pump);
  window.__pumpOn();
};
const T = {
  tr: { open: 'Karadeniz\'de piksel bir balıkçı işletmesi', c1: 'Balığı tut, kes, tezgâhta sat', c2: 'Vapur yanaşır, yolcular tezgâha koşar', c3: 'Lodos çıkar, şemsiyeler açılır', c4: 'Mutfakta Reis Güveci', c5: 'Personel al, limanı büyüt', end: 'Küçük iskeleden büyük limana',
    lok: 'Sahil Lokantası: aşçı, garson, dolu masalar', b1: 'Kendi tekneni denize aç', b2: 'Ağlara sığmayan av Hal\'e', spd: 'Acelen mi var? Oyun ×3 hızda' },
  en: { open: 'A pixel-art Black Sea fishing business', c1: 'Catch, fillet, sell', c2: 'The ferry docks, passengers rush in', c3: 'A storm rolls in, umbrellas open', c4: 'Captain\'s Stew in the kitchen', c5: 'Hire staff, grow the harbor', end: 'From a tiny pier to a grand harbor',
    lok: 'Seaside Restaurant: cooks, waiters, full tables', b1: 'Send your own boat out to sea', b2: 'Overflow catch sells at the Market', spd: 'In a hurry? Play at ×3 speed' }
}[lang];
/* gelişim günlüğü metinleri (Sezon 2). Etiket: HATA / YENİ / DENGE */
const D = {
  '1': { title: 'OYUN GELİŞTİRİYORUZ', sub: 'Sezon 2 • Gün ' + DAYN, s: [
    ['', 'Bu gece oyunu baştan sona oynayıp elden geçirdim'],
    ['YENİ', 'Günün İşleri: her gün 3 hedef, ödül ve ikramiye'],
    ['YENİ', 'Bereket Serisi: memnun müşteri zinciri, +%25 kazanç'],
    ['YENİ', 'Sefer Teknesi: dedenin teknesi yeniden denizde'],
    ['YENİ', 'İlk seferde Liman Gazetesi özel sayı basar'],
    ['HATA', 'Kalabalıkta karakter kaybolmuyor, GÜN kutusu kolay dokunuluyor'],
    ['DENGE', 'Yeni açılış: tabela logosu, OYNA ve hemen başla'],
  ], end: 'Yarın Gün ' + (parseInt(DAYN, 10) + 1) + ': müşteriler ve lokanta' },
  '2': { title: 'OYUN GELİŞTİRİYORUZ', sub: 'Sezon 2 • Gün ' + DAYN, s: [
    ['', 'Bugün hata avı: oyunu yine baştan sona oynattım'],
    ['HATA', 'Hikâye 8. bölümde takılmıyor: yunus görev bandında'],
    ['DENGE', 'İlk personel %70 indirimli: $800 yerine $240'],
    ['HATA', 'Tezgâh tentesi artık karakteri saklamıyor'],
    ['YENİ', 'Lokanta baştan sona denendi: ocak, servis, hesap'],
    ['DENGE', 'Geçen test sayısı 54\'ten 66\'ya çıktı'],
    ['YENİ', 'Android APK\'sı 2.28.1 sürümüyle hazır'],
  ], end: 'Yarın Gün ' + (parseInt(DAYN, 10) + 1) + ': denge ve cila' }
}[DAYN] || null;
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const { p } = await openGame(b, lang, { width: 540, height: 960 }, 2, VCLOCK);
  const errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('ERR', e.message); });
  await p.evaluate(() => { const z = document.querySelector('#zoomSeg button[data-z="3"]'); if (z) z.click(); const s = document.getElementById('settingsScreen'); if (s) s.classList.add('hidden'); });
  /* v2.27: lokanta + tarif + tekne bu videoda açık (test bayrakları kapatır) */
  await p.evaluate(() => { window.HK_LOK_OFF = 0; window.HK_LOK_EVOFF = 1; window.HK_TARIF_OFF = 0; window.HK_BOAT_OFF = 0; window.HK_WX_OFF = 1; window.HK_DJ_OFF = 0; window.HK_COMBO_OFF = 0; });   /* v2.28: Günün İşleri + Bereket Serisi de */
  await richCove(p, 20);
  const env = await p.evaluate(() => {
    const o = { lok: false, boat: false };
    try { if (BT.lok && !BT.areas[4].locked) { ['lk_asci', 'lk_garson', 'lk_bulasik', 'lk_sef', 'lk_komi'].forEach(r => { try { BT.lok.hire(r); } catch (e) { } }); o.lok = !!BT.lok.open(); } } catch (e) { o.lokErr = e.message; }
    try { if (BT.boat) { BT.boat.buy(); o.boat = !!BT.boat.st(); } } catch (e) { o.boatErr = e.message; }
    return o;
  });
  console.log('ortam', JSON.stringify(env));
  if (env.lok) await sleep(15000);                    /* lokantaya ilk misafirler gelsin */
  await p.evaluate(([t, d, lang]) => {
    const st = document.createElement('style');
    st.textContent = '#pc{position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:90;padding:10px 18px;max-width:88%;box-sizing:border-box;text-align:center;background:rgba(10,26,39,.88);border:3px solid #d9a441;color:#fff1c9;font:700 24px "Pixelify Sans";text-shadow:2px 2px 0 #3d2413;opacity:0}' +
      '#pc em{display:block;margin:0 auto 6px;width:max-content;padding:2px 10px;font:700 16px "Pixelify Sans";font-style:normal;color:#10202c;background:#ffc94a;border:2px solid #3d2413}#pc em.HATA{background:#ff8a6a}#pc em.YENİ{background:#8ef0a8}#pc em.DENGE{background:#9fd8ff}#pc em:empty{display:none}' +
      '#pcard{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:linear-gradient(180deg,#0f2f45,#1d6c8f);opacity:0}' +
      '#pcard img{width:84%;image-rendering:pixelated}#pcard b{font:700 25px "Pixelify Sans";color:#bfe9ff;text-align:center;padding:0 24px;white-space:pre-line}#pcard h1{margin:0;font:700 34px "Pixelify Sans";color:#ffc94a;text-shadow:3px 3px 0 #3d2413;text-align:center}#pcard h1:empty{display:none}' +
      '#pcard i{position:absolute;top:0;left:0;right:0;height:10px;background:repeating-linear-gradient(90deg,#a83d2b 0 10px,#d9a441 10px 20px,#2a4c7d 20px 30px,#d9a441 30px 40px)}' +
      '#dvbar{position:fixed;left:0;right:0;top:calc(4% + 54px);z-index:89;text-align:center;font:700 19px "Pixelify Sans";color:#ffc94a;text-shadow:2px 2px 0 #3d2413;letter-spacing:1px;display:none}' +
      '#achPop,#pauseBadge,#toast{display:none!important}';
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'pc'; c.innerHTML = '<em></em><span></span>'; document.body.appendChild(c);
    const k = document.createElement('div'); k.id = 'pcard'; k.innerHTML = '<i></i><h1></h1>' + (BT.logo ? '<canvas id="pcLogo" width="352" height="184" style="width:84%;image-rendering:pixelated"></canvas>' : '<img src="store/logo/logo-stacked-' + lang + '.png">') + '<b></b>'; document.body.appendChild(k);   /* v2.28: oyunun kendi tabela logosu */
    const bar = document.createElement('div'); bar.id = 'dvbar'; document.body.appendChild(bar);
    if (d) { bar.textContent = d.title + ' • ' + d.sub.toUpperCase(); }
    window.__cap = (txt, a, tag) => { c.querySelector('span').textContent = txt; const e = c.querySelector('em'); e.textContent = tag || ''; e.className = tag || ''; c.style.opacity = a; };
    const lc = document.getElementById('pcLogo'); let lt = 0;
    window.__card = (txt, a, h) => { if (lc && a > 0) { lt += 1 / 30; BT.logo(lc, lt); } k.querySelector('b').textContent = txt; k.querySelector('h1').textContent = h || ''; k.style.opacity = a; k.style.display = a > 0 ? 'flex' : 'none'; bar.style.display = d && !(a > 0) ? 'block' : 'none'; };
    document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
  }, [T, MODE === 'devlog' ? D : null, lang]);
  await sleep(600);
  await p.evaluate(() => window.__pumpOff());
  /* sahne akışı (saniye). ferry: vapur çağrılır; wx: yağmur başlar; dry: yağmur biter; boat: dock|out|back; spd: oyun hızı */
  const DOCK = [-1.4, 2.6];                         /* teknenin bağlı olduğu rıhtıma bakan nokta */
  let SEG;
  if (MODE === 'devlog') {
    if (!D) throw new Error('Bu gün için metin yok: ' + DAYN);
    const L = D.s;
    SEG = [
      { at: 0, len: 3.2, cap: D.sub + ': bugün ne değişti?', tag: '', ferry: true, from: [16.0, 1.0], to: [16.8, 0.6] },   /* ilk saniyede oynanış (kanca), başlık üst bantta */
      { at: 3.2, len: 4.5, cap: L[0][1], tag: L[0][0], from: [3.2, 2.2], to: [5.6, 3.0] },
      { at: 7.7, len: 4.5, cap: L[1][1], tag: L[1][0], from: [7.6, 1.6], to: [8.4, 3.2] },
      { at: 12.2, len: 4.5, cap: L[2][1], tag: L[2][0], from: [16.6, 0.6], to: [17.4, 0.2] },
      { at: 16.7, len: 6, cap: L[3][1], tag: L[3][0], boat: 'out', from: DOCK, to: [DOCK[0] - 0.5, DOCK[1] + 0.3] },
      { at: 22.7, len: 6, cap: L[4][1], tag: L[4][0], boat: 'back', from: DOCK, to: [DOCK[0] + 0.3, DOCK[1] - 0.2] },
      { at: 28.7, len: 4.5, cap: L[5][1], tag: L[5][0], spd: 3, from: [9.5, 11.0], to: [10.5, 9.0] },
      { at: 33.2, len: 4.5, cap: L[6][1], tag: L[6][0], spd: 1, wx: true, from: [6.4, 16.5], to: [6.4, 20.4] },
      { at: 37.7, len: 3.3, card: D.end, h: D.sub, dry: true }
    ];
  } else {
    SEG = [
      { at: 0, len: 3, cap: T.open, ferry: true, from: [16.0, 1.0], to: [16.8, 0.6] },   /* ilk saniyede oynanış, logo sonda */
      { at: 3, len: 5, cap: T.c1, from: [6.0, 3.2], to: [6.8, 7.8] },
      { at: 8, len: 5, cap: T.c2, from: [16.6, 0.6], to: [17.4, 0.2] },
      { at: 13, len: 5, cap: T.c3, wx: true, from: [11.2, 7.4], to: [11.9, 7.0] },
      { at: 18, len: 4, cap: T.c4, dry: true, from: [6.4, 14.5], to: [6.4, 20.4] },
      env.lok ? { at: 22, len: 5, cap: T.lok, from: [29.6, 18.6], to: [31.4, 18.4] } : { at: 22, len: 5, cap: T.c5, from: [9.5, 11.0], to: [10.5, 9.0] },
      { at: 27, len: 5, cap: T.b1, boat: 'out', from: DOCK, to: [DOCK[0] - 0.5, DOCK[1] + 0.3] },
      { at: 32, len: 5, cap: T.b2, boat: 'back', from: DOCK, to: [DOCK[0] + 0.3, DOCK[1] - 0.2] },
      { at: 37, len: 4, cap: T.spd, spd: 3, from: [9.5, 11.0], to: [10.5, 9.0] },
      { at: 41, len: 4, card: T.end, spd: 1 }
    ];
  }
  if (!env.boat) SEG.forEach(g => { if (g.boat) { delete g.boat; g.from = [9.5, 11.0]; g.to = [10.5, 9.0]; if (MODE !== 'devlog') g.cap = T.c5; } });
  const DUR = SEG[SEG.length - 1].at + SEG[SEG.length - 1].len, N = Math.round(DUR * FPS); let cur = -1;
  for (let f = 0; f < N; f++) {
    const s = f / FPS; let si = SEG.findIndex(g => s >= g.at && s < g.at + g.len); if (si < 0) si = SEG.length - 1;
    const g = SEG[si], u = Math.min(1, (s - g.at) / g.len);
    if (si !== cur) {
      cur = si;
      await p.evaluate(g => {
        if (g.ferry && BT.ferry && BT.ferry.call) BT.ferry.call(8);
        if (g.wx && BT.wx) { BT.wx.start(); if (BT.wx.dur) BT.wx.dur(30); }
        if (g.dry && BT.wx) BT.wx.stop(false);
        if (g.spd && BT.spd) BT.spd.set(g.spd);
        if (g.boat && BT.boat) {
          const st = BT.boat.st();
          if (g.boat === 'out') { if (st.sea) BT.boat.set({ sea: 0, t: 0 }); BT.boat.go('yakin'); BT.boat.set({ t: BT.boat.st().tot - 0.2 }); }
          if (g.boat === 'back') { if (!BT.boat.st().sea) BT.boat.go('yakin'); BT.boat.set({ t: 5.2 }); }
        }
        if (g.from) { BT.player.x = g.from[0]; BT.player.y = g.from[1]; }
      }, g);
    }
    await p.evaluate(([g, u]) => {
      const fade = Math.min(1, u * g.len / 0.35, (1 - u) * g.len / 0.35);
      if (g.card) { window.__card(g.card, Math.max(0, fade), g.h); window.__cap('', 0); }
      else { window.__card('', 0); window.__cap(g.cap, Math.max(0, fade), g.tag); }
      if (g.from) { BT.player.x = g.from[0] + (g.to[0] - g.from[0]) * u; BT.player.y = g.from[1] + (g.to[1] - g.from[1]) * u; }
      document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
      window.__step(1000 / 30);
    }, [g, u]);
    await p.screenshot({ path: path.join(OUT, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    if (f % 90 === 0) console.log(MODE, lang, 'kare', f, '/', N, si);
  }
  await b.close();
  console.log('REEL_OK', N, (N / FPS).toFixed(1) + 'sn', 'hata', errs.length);
})().catch(e => { console.error(e); process.exit(1); });
