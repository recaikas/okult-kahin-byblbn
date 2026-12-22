/* v2.29.3 — GÖRÜŞ ALANI: ekran dışı çizimleri atlamak görüntüyü hiç değiştirmemeli. Aynı donmuş an, süzgeç açık ve kapalı
   (HK_GO_OFF) olarak limanın 14 yerinde çizilir; iki resim piksel piksel aynı olmalı. Ayrıca çizim sayısı gerçekten düşmeli. */
const path = require('path'); const { chromium, openGame, richCove, sleep } = require(path.join(__dirname, 'store/tools/scene'));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PW_EXE });
  const { p } = await openGame(b, 'tr', { width: 390, height: 844 }, 3, `(()=>{const P=CanvasRenderingContext2D.prototype;window.__d=0;['drawImage','fillRect'].forEach(k=>{const f=P[k];P[k]=function(){if(this.canvas.id==='game')window.__d++;return f.apply(this,arguments)}})})();`);
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/HKA\./.test(m.text())) errs.push(m.text()); });
  await richCove(p, 8);
  await p.evaluate(() => { window.HK_LOK_OFF = 0; window.HK_LOK_EVOFF = 1; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); BT.day.t = BT.DAY_LEN * 0.45; });
  await sleep(6000);
  const r = await p.evaluate(() => {
    const yer = [[8, 6], [1, 1], [5, 3], [9, 12], [3, 15], [12, 2], [12, 20], [18, 5], [22, 12], [20, 18], [26, 8], [30, 16], [0, 9], [-4, 4]], out = [];
    const cv = document.getElementById('game'), cx = cv.getContext('2d'), now = performance.now.bind(performance); BT.donuk(true);
    const cek = off => { window.HK_GO_OFF = off; window.__d = 0; BT.render(); return [cx.getImageData(0, 0, cv.width, cv.height).data, window.__d]; };
    for (const [x, y] of yer) {
      BT.kamera(x, y); for (let i = 0; i < 40; i++) cek(1);                 /* zemin parçaları bütçeyle hazırlanır: bitene dek çiz */
      const A = cek(1), B = cek(0), C = cek(1); let f = 0, z = 0; for (let i = 0; i < A[0].length; i += 4) { if (A[0][i] !== B[0][i] || A[0][i + 1] !== B[0][i + 1] || A[0][i + 2] !== B[0][i + 2]) f++; if (A[0][i] !== C[0][i] || A[0][i + 1] !== C[0][i + 1]) z++; }
      out.push({ x, y, fark: f, zemin: z, kapali: A[1], acik: B[1] });
    }
    window.HK_GO_OFF = 0; BT.donuk(false); return out;
  });
  r.forEach(q => console.log(JSON.stringify(q)));
  const kotu = r.filter(q => q.fark > q.zemin + 2), top = r.reduce((s, q) => [s[0] + q.kapali, s[1] + q.acik], [0, 0]);
  console.log('çizim: ' + top[0] + ' → ' + top[1]); if (errs.length) console.log(errs);
  await b.close(); if (kotu.length || errs.length || top[1] > top[0] * 0.8) { console.log('GORUS_FAIL', kotu); process.exit(1); } console.log('GORUS_OK');
})().catch(e => { console.error(e); process.exit(1); });
