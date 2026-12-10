/* Instagram Reels / TikTok için dikey tanıtım videosu kareleri (2.26 sürümü: vapur, lodos, mutfak).
   540×960 @2x = 1080×1920, 30 fps, oyunun saati sanal adımlanır (capture-video.js ile aynı yöntem).
   Çıktı: store/video/reel-frames-<dil>/NNNNN.jpg
   Kullanım: node store/tools/capture-reel.js tr|en   (oyun klasörü 8099'da sunulmalı)
   Kodlama: ffmpeg -framerate 30 -i reel-frames-tr/%05d.jpg -i reel-music.wav -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -shortest reel-1080x1920-tr.mp4 */
const { chromium, openGame, richCove, sleep } = require('./scene');
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'tr', FPS = 30;
const OUT = path.resolve(__dirname, '..', 'video', 'reel-frames-' + lang);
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
  tr: { open: 'Karadeniz\'de piksel bir balıkçı işletmesi', c1: 'Balığı tut, kes, tezgâhta sat', c2: 'Vapur yanaşır, yolcular tezgâha koşar', c3: 'Lodos çıkar, şemsiyeler açılır', c4: 'Mutfakta Reis Güveci', c5: 'Personel al, limanı büyüt', end: 'Küçük iskeleden büyük limana' },
  en: { open: 'A pixel-art Black Sea fishing business', c1: 'Catch, fillet, sell', c2: 'The ferry docks, passengers rush in', c3: 'A storm rolls in, umbrellas open', c4: 'Captain\'s Stew in the kitchen', c5: 'Hire staff, grow the harbor', end: 'From a tiny pier to a grand harbor' }
}[lang];
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const { p } = await openGame(b, lang, { width: 540, height: 960 }, 2, VCLOCK);
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.evaluate(() => { const z = document.querySelector('#zoomSeg button[data-z="3"]'); if (z) z.click(); const s = document.getElementById('settingsScreen'); if (s) s.classList.add('hidden'); });
  await richCove(p, 20);
  await p.evaluate(([t, lang]) => {
    const st = document.createElement('style');
    st.textContent = '#pc{position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:90;padding:10px 18px;max-width:88%;box-sizing:border-box;text-align:center;background:rgba(10,26,39,.88);border:3px solid #d9a441;color:#fff1c9;font:700 24px "Pixelify Sans";text-shadow:2px 2px 0 #3d2413;opacity:0}' +
      '#pcard{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:linear-gradient(180deg,#0f2f45,#1d6c8f);opacity:0}' +
      '#pcard img{width:84%;image-rendering:pixelated}#pcard b{font:700 25px "Pixelify Sans";color:#bfe9ff;text-align:center;padding:0 24px}' +
      '#pcard i{position:absolute;top:0;left:0;right:0;height:10px;background:repeating-linear-gradient(90deg,#a83d2b 0 10px,#d9a441 10px 20px,#2a4c7d 20px 30px,#d9a441 30px 40px)}' +
      '#achPop,#pauseBadge,#toast{display:none!important}';
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'pc'; document.body.appendChild(c);
    const k = document.createElement('div'); k.id = 'pcard'; k.innerHTML = '<i></i><img src="store/logo/logo-stacked-' + lang + '.png"><b></b>'; document.body.appendChild(k);
    window.__cap = (txt, a) => { c.textContent = txt; c.style.opacity = a; };
    window.__card = (txt, a) => { k.querySelector('b').textContent = txt; k.style.opacity = a; k.style.display = a > 0 ? 'flex' : 'none'; };
    document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
  }, [T, lang]);
  await sleep(600);
  await p.evaluate(() => window.__pumpOff());
  /* sahne akışı (saniye). ferry: o sahnenin başında vapur çağrılır; wx: yağmur başlar; dry: yağmur biter */
  const SEG = [
    { at: 0, len: 3, card: T.open, ferry: true },
    { at: 3, len: 5, cap: T.c1, from: [6.0, 3.2], to: [6.8, 7.8] },
    { at: 8, len: 6, cap: T.c2, from: [16.6, 0.6], to: [17.4, 0.2] },
    { at: 14, len: 5, cap: T.c3, wx: true, from: [11.2, 7.4], to: [11.9, 7.0] },
    { at: 19, len: 4, cap: T.c4, dry: true, from: [6.4, 14.5], to: [6.4, 20.4] },
    { at: 23, len: 4, cap: T.c5, from: [9.5, 11.0], to: [10.5, 9.0] },
    { at: 27, len: 3, card: T.end }
  ];
  const DUR = SEG[SEG.length - 1].at + SEG[SEG.length - 1].len, N = DUR * FPS; let cur = -1;
  for (let f = 0; f < N; f++) {
    const s = f / FPS, si = SEG.findIndex(g => s >= g.at && s < g.at + g.len), g = SEG[si], u = (s - g.at) / g.len;
    if (si !== cur) {
      cur = si;
      await p.evaluate(g => {
        if (g.ferry && BT.ferry && BT.ferry.call) BT.ferry.call(8);
        if (g.wx && BT.wx) { BT.wx.start(); if (BT.wx.dur) BT.wx.dur(30); }
        if (g.dry && BT.wx) BT.wx.stop(false);
        if (g.from) { BT.player.x = g.from[0]; BT.player.y = g.from[1]; }
      }, g);
    }
    await p.evaluate(([g, u]) => {
      const fade = Math.min(1, u * g.len / 0.35, (1 - u) * g.len / 0.35);
      if (g.card) { window.__card(g.card, Math.max(0, fade)); window.__cap('', 0); }
      else { window.__card('', 0); window.__cap(g.cap, Math.max(0, fade)); }
      if (g.from) { BT.player.x = g.from[0] + (g.to[0] - g.from[0]) * u; BT.player.y = g.from[1] + (g.to[1] - g.from[1]) * u; }
      document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
      window.__step(1000 / 30);
    }, [g, u]);
    await p.screenshot({ path: path.join(OUT, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    if (f % 90 === 0) console.log(lang, 'kare', f, '/', N);
  }
  await b.close();
  console.log('REEL_OK', N);
})().catch(e => { console.error(e); process.exit(1); });
