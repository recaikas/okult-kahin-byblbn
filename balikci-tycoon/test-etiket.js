/* v1.9.6 — dünya etiketleri: yazı kutusunun tam ortasında (iPhone Safari'de U+FE0F'li emoji içeren etiket kutunun
   ortasından başlayıp sağa taşıyordu). Ortalamayı tarayıcıya bırakmıyoruz: her fillText 'left' hizada ve yazı
   ortası kutu ortasıyla çakışmalı. TR ve EN'de meydan (kurulmamış binalar + emojili etiketler) ve bölgeler. */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(); const fail = [], errs = [], seen = []; let ikon = 0;
  for (const lang of ['tr', 'en']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', e => errs.push(e.message));
    /* v2.29.3: yazılar bir kez küçük resme dökülüp kopyalanıyor → bütün tuvaller baştan izlenir */
    await p.addInitScript(() => {
      window.__lab = []; const P = CanvasRenderingContext2D.prototype, fr = P.fillRect, ft = P.fillText;
      P.fillRect = function (x, y, w, h) { if (this.fillStyle === '#0a1a27' && h >= 12 && h <= 20) this.__b = { x, w }; return fr.call(this, x, y, w, h); };
      P.fillText = function (s, x, y) {
        if (this.canvas.id || !this.canvas.isConnected && this.__b) { const w = this.measureText(s).width; if (this.__b) window.__lab.push({ s, align: this.textAlign, mid: x + w / 2, box: this.__b.x + this.__b.w / 2 }); this.__b = null; }
        return ft.call(this, s, x, y);
      };
    });
    await p.goto(URL); await sleep(900);
    await p.evaluate(l => BT.setLang(l), lang);
    await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]');
    await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(600);
    await p.evaluate(() => {
      BT.S.ctrl = 2; BT.S.tut = 99;
    });
    for (const [x, y] of [[16.4, 3.4], [18.2, 6.5], [5, 3], [5, 9]]) {
      await p.evaluate(q => { BT.player.x = q[0]; BT.player.y = q[1]; }, [x, y]); await sleep(700);
      const r = await p.evaluate(() => window.__lab.slice());
      /* v2.31: baştaki emoji çizim simgeye dönüyor (14 px); simge + yazı birlikte ortalanır → yazı 7 px sağda */
      const ic = new Set(await p.evaluate(() => [...HKG.v('UIP').keys()].map(k => HKG.v('uiEmo')(k.split('|').slice(5).join('|').replace(/^\d+\|/, ''))).filter(Boolean).map(e => e[1]))); ikon += ic.size;
      for (const q of r) {
        seen.push(q.s);
        if (q.align !== 'left') fail.push(lang + ': hizalama ' + q.align + ' — ' + q.s);
        if (q.box !== null && Math.abs(q.mid - q.box - (ic.has(q.s) ? 7 : 0)) > 1.5) fail.push(lang + ': yazı kutudan kaymış (' + (q.mid - q.box).toFixed(1) + ' px) — ' + q.s);
      }
    }
    await p.close();
  }
  await b.close();
  const labs = [...new Set(seen)];
  if (!ikon) fail.push('simgeli etiket hiç çizilmedi: test bir şey ölçmedi');
  if (labs.some(s => /️/.test(s))) fail.push('etikette telefon emojisi kaldı: ' + labs.filter(s => /️/.test(s)).join(', '));
  if (errs.length) fail.push('sayfa hatası: ' + errs.join(' | '));
  console.log(labs.length + ' farklı etiket', JSON.stringify(labs.slice(0, 12)));
  console.log(fail.length ? 'ETIKET_FAIL\n - ' + [...new Set(fail)].slice(0, 20).join('\n - ') : 'TAMAM: etiket hizası testi geçti');
  process.exit(fail.length ? 1 : 0);
})();
