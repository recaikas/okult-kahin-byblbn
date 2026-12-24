/* Görsel karşılaştırma (Pixelmatch, ISC; yalnız test). Seçilmiş çizimleri ve ekranları kayıtlı örnekleriyle piksel piksel karşılaştırır.
   Örnekler: gorsel-ornek/*.png. Bilerek değişen çizimden sonra: GUNCELLE=1 node test-piksel.js. Fark resmi: $SC/gorsel-fark-*.png
   Kullanım: URL=http://localhost:8106/index.html node test-piksel.js */
const fs = require('fs'), path = require('path'), { PNG } = require('pngjs'); const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const URL = process.env.URL || 'http://localhost:8106/index.html', D = path.join(__dirname, 'gorsel-ornek'), SC = process.env.SC || '/tmp', YAZ = !!process.env.GUNCELLE, SINIR = 0.004;
(async () => {
  const pixelmatch = (await import('pixelmatch')).default, fail = [], yeni = []; fs.mkdirSync(D, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900); await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(500);
  await p.evaluate(() => { const S = BT.S; S.ctrl = 2; S.tut = 99; S.cash = 50000; S.rep = 9999; S.help = Object.assign(S.help || {}, { depom: 1, tezgahim: 1 }); BT.areas.forEach(a => { a.locked = false; }); BT.rebuildCounters(); BT.counters.forEach(c => BT.setStall(c.key, true)); BT.ui.openPauseMenu(); });
  const bak = (ad, buf) => {
    const f = path.join(D, ad + '.png'); if (YAZ || !fs.existsSync(f)) { fs.writeFileSync(f, buf); yeni.push(ad); return; }
    const a = PNG.sync.read(fs.readFileSync(f)), c = PNG.sync.read(buf); if (a.width !== c.width || a.height !== c.height) { fail.push(ad + ' boyutu ' + [a.width, a.height] + ' yerine ' + [c.width, c.height]); return; }
    const d = new PNG({ width: a.width, height: a.height }), n = pixelmatch(a.data, c.data, d.data, a.width, a.height, { threshold: 0.12 }), o = n / (a.width * a.height); if (o > SINIR) { fs.writeFileSync(path.join(SC, 'gorsel-fark-' + ad + '.png'), PNG.sync.write(d)); fail.push(ad + ' %' + (o * 100).toFixed(2) + ' farklı'); }
  };
  /* çizim sayfaları: bir kümenin resimleri tek tuvale dizilir */
  const sayfa = async (ad, fn) => { const u = await p.evaluate(async src => { const L = (0, eval)('(' + src + ')')(), I = await Promise.all(L.filter(Boolean).map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }))); const c = document.createElement('canvas'), g = c.getContext('2d'); let x = 0, y = 0, h = 0, W = 1000; const P = []; I.filter(Boolean).forEach(i => { if (x + i.width > W) { x = 0; y += h + 4; h = 0; } P.push([i, x, y]); x += i.width + 4; h = Math.max(h, i.height); }); c.width = W; c.height = y + h; g.fillStyle = '#c39a68'; g.fillRect(0, 0, c.width, c.height); P.forEach(q => g.drawImage(...q)); return c.toDataURL(); }, fn.toString()); bak(ad, Buffer.from(u.split(',')[1], 'base64')); };
  await sayfa('tezgah', () => { const L = []; for (let t = 0; t < 4; t++) for (let s = 1; s <= 5; s++) L.push(HKA.tzResim({ st: s, d: [t, (t + s) % 4, t], p: [null, null, null, null, null] }, 'hamsi', 0)); return L; });
  await sayfa('tezgah-eklenti', () => { const L = []; BT.tz.L.forEach(o => o.v.forEach((_, v) => L.push(HKA.tzIkon(o.id, v, 1)))); return L; });
  await sayfa('depo', () => { const L = []; for (let t = 0; t < 4; t++) L.push(HKA.depoIci({ t, w: 4, h: 3, e: [] })); BT.dpm.L.forEach(o => { for (let v = 0; v < 4; v++) L.push(HKA.depoEsya([o.id, v, 1, 'hamsi'])); }); return L; });
  await sayfa('yol-eklenti', () => { const L = []; BT.yol.L.forEach(o => o.v.forEach((_, v) => { try { L.push(HKA.yolIkon ? HKA.yolIkon(o.id, v, 1) : null); } catch (e) { } })); return L.length && L.some(Boolean) ? L : [HKA.tzIkon('golge', 0, 1)]; });
  /* ekranlar */
  const ekran = async (ad, id, ac, kapat) => { await p.evaluate(ac); await sleep(700); bak(ad, await (await p.$(id + ' .card')).screenshot()); await p.evaluate(kapat); await sleep(100); };
  await ekran('ekran-tezgahim', '#tzScr', () => { BT.S.cash = 50000; BT.tz.ac(0, 0); }, () => BT.tz.kapat());
  await ekran('ekran-depom', '#dpmScr', () => { BT.S.cash = 50000; BT.DEPOT.lvl = 3; BT.dpm.kur(); BT.dpm.taze(); BT.dpm.ac(); BT.dpm.ui.s = 'diz'; BT.dpm.panel(); }, () => BT.dpm.kapat());
  await ekran('ekran-yolum', '#yolScr', () => { BT.S.cash = 50000; BT.yol.ac(); }, () => document.getElementById('yolScr').classList.add('hidden'));
  if (errs.length) fail.push('sayfa hatası ' + errs.slice(0, 3).join(' | '));
  await b.close(); if (yeni.length) console.log('örnek yazıldı: ' + yeni.join(', ')); console.log(fail.length ? 'PIKSEL FAIL\n' + fail.join('\n') : 'PIKSEL OK'); process.exit(fail.length ? 1 : 0);
})();
