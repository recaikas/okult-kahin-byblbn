/* v2.29.3 — Mevsim görselleri: her mevsimde sahne hatasız çizilir, dört mevsim birbirinden farklı görünür, kışın kar tanesi / güzün yaprak iner,
   Sonbahar'ın ilk günü flama ipi vardır, ikinci günü yoktur; kare başına çizim sınırın altında kalır; HK_SEASON_OFF iken hiçbiri yok. */
const path = require('path'); const { chromium, openGame, richCove, sleep } = require(path.join(__dirname, 'store/tools/scene'));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PW_EXE }), errs = [];
  const { p } = await openGame(b, 'tr', { width: 390, height: 844 }, 3, `(()=>{const P=CanvasRenderingContext2D.prototype;window.__d=0;['drawImage','fillRect'].forEach(k=>{const f=P[k];P[k]=function(){if(this.canvas.id==='game')window.__d++;return f.apply(this,arguments)}})})();`);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/HKA\./.test(m.text())) errs.push(m.text()); });
  await richCove(p, 8);
  const r = await p.evaluate(async () => {
    window.HK_SEASON_OFF = 0; window.HK_WX_OFF = 1; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); BT.day.phase = 'play';
    const cv = document.getElementById('game'), cx = cv.getContext('2d'), out = {}, HK = window.HKA, sy = {}; ['yagan', 'viraFlama', 'mevYer'].forEach(k => { const f = HK[k]; HK[k] = function () { sy[k] = (sy[k] || 0) + 1; return f.apply(this, arguments); }; });
    BT.donuk(true); BT.customers.length = 0;
    for (const [ad, n] of [['kis', 1], ['ilk', 6], ['yaz', 11], ['son', 16], ['son2', 17], ['kapali', 0]]) {
      window.HK_SEASON_OFF = n ? 0 : 1; BT.day.n = n || 1; BT.day.t = BT.DAY_LEN * 0.17; BT.kamera(12, 2); for (let i = 0; i < 90; i++) BT.render();
      for (const k in sy) delete sy[k]; window.__d = 0; for (let i = 0; i < 10; i++) BT.render();
      const im = cx.getImageData(0, 0, cv.width, cv.height).data; out[ad] = { im, d: window.__d / 10, sy: Object.assign({}, sy) };
    }
    const fark = (a, b) => { let f = 0, A = out[a].im, B = out[b].im; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) f++; return Math.round(f / (A.length / 4) * 1000) / 10; };
    return { fark: { kisYaz: fark('kis', 'yaz'), ilkYaz: fark('ilk', 'yaz'), sonYaz: fark('son', 'yaz'), kapaliYaz: fark('kapali', 'yaz') }, d: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.d])), sy: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.sy])) };
  });
  await b.close(); console.log(JSON.stringify(r, null, 1), errs);
  const s = r.sy, ok = !errs.length && r.fark.kisYaz > 4 && r.fark.sonYaz > 2 && r.fark.ilkYaz > 0.3 && r.fark.kapaliYaz < 1.5 && s.kis.yagan > 100 && s.ilk.yagan > 0 && s.son.yagan > 0 && !s.yaz.yagan && !s.kapali.yagan &&
    s.son.viraFlama > 0 && !s.son2.viraFlama && !s.kis.viraFlama && Object.values(r.d).every(x => x < 400);
  console.log(ok ? 'MEVSIMGORSEL_OK' : 'MEVSIMGORSEL_FAIL'); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
