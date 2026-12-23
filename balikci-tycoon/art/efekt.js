/* HAMSİ KOYU — küçük efektler: ağda su sıçraması, balık sürüsü, kasadan para toplama.
   Kareler art/efekt-veri.js'te hazır (pixelfx, MIT). Canlı benzetim yok: efekt başına karede tek drawImage.
   Yalnız ince çizimde çalışır. Kapatma: window.HK_FX_OFF = 1. */
(function () {
'use strict';
var HKA = window.HKA = window.HKA || {}, L = HKA.lib, V = window.HK_EFEKT;
if (!L || !V) return;
var AYAR = {
  sicra: 3.2,                                   /* aynı ağda iki sıçrama arası en az saniye */
  suru: [22, 40], suruSure: 15, suruHiz: 0.42,  /* sürüler arası bekleme, geçiş süresi, karo/sn */
  para: 1.2, sikke: 5
};
var SURU = [[0, 0], [-25, -4], [-20, -22], [-48, -14], [-42, -34], [-66, -28]];   /* balıkların yeri (ince piksel) */
var A = [], son = {}, sira = {}, gt = 0;
function G() { return window.HKG; }
function acik() { var H = G(); return !window.HK_FX_OFF && H && H.K === 2 && H.started; }
function ara(q) { return q[0] + Math.random() * (q[1] - q[0]); }
function kareYaz(b, ad, n, ox, oy) {
  var q = V[ad].k[n], P = V[ad].pal, y, x, c;
  for (y = 0; y < q[2].length; y++) for (x = 0; x < q[2][y].length; x++) { c = q[2][y].charCodeAt(x) - 97; if (c >= 0) b.set(q[0] + x + ox, q[1] + y + oy, P[c]); }
}
function kare(ad, n) { return L.sprite('fx|' + ad + n, function (b) { kareYaz(b, ad, n, 0, 0); }); }
function suruKare(n) { return L.sprite('fx|suru' + n, function (b) { for (var i = SURU.length - 1; i >= 0; i--) kareYaz(b, 'balik', (n + i) & 3, SURU[i][0], SURU[i][1]); }); }
function gorunur(x, y, p) { var H = G(), X = H.pX(x, y) + H.camOX, Y = H.pY(x, y, 0) + H.camOY; return X > -p && X < H.W + p && Y > Math.max(0, H.horizonY + 8) && Y < H.H + p; }

/* olaylar: oyun çağırır */
function sicra(x, y, ad) {
  if (!acik()) return; var t = G().t;
  if (t - (son[ad] === undefined ? -9 : son[ad]) < AYAR.sicra || !gorunur(x, y, 10)) return;
  son[ad] = t; A.push({ ad: 'sicra', x: x, y: y, t: t });
}
function para(x, y) {
  if (!acik()) return; var H = G(), t = H.t, e, c, r, q, i;
  if (t - (son.para === undefined ? -9 : son.para) < AYAR.para || !gorunur(x, y, 10)) return;
  e = document.querySelector('#hud .chip .ci'); c = H.ctx.canvas; if (!e || !c) return;
  r = e.getBoundingClientRect(); q = c.getBoundingClientRect(); if (!r.width || !q.width) return;
  son.para = t;
  for (i = 0; i < AYAR.sikke; i++) A.push({ ad: 'sikke', t: t + i * 0.05, x: H.pX(x, y) + H.camOX, y: H.pY(x, y, 8) + H.camOY, dx: (i - (AYAR.sikke - 1) / 2) * 6, dy: 15 + (i % 2) * 6, n: i,
    hx: (r.left + r.width / 2 - q.left) / q.width * H.W, hy: (r.top + r.height / 2 - q.top) / q.height * H.H });
}

/* sürü: seyrek, yalnız ekranda görünen suda */
function nokta() {
  for (var i = 0, x, y; i < 8; i++) {
    if (Math.random() < 0.5) { x = -3 + Math.random() * 11; y = -2.6 - Math.random() * 3; } else { x = -5.4 - Math.random() * 3; y = Math.random() * 22; }
    if (gorunur(x, y, -10)) return [x, y];
  }
}
function adim(t) {
  var p, i;
  if (sira.suru === undefined || t < gt - 1) { A.length = 0; son = {}; sira = { suru: t + 8 }; }
  gt = t;
  if (t >= sira.suru) { p = nokta(); sira.suru = t + ara(AYAR.suru) + (p ? AYAR.suruSure : -15); if (p) A.push({ ad: 'suru', x: p[0], y: p[1], t: t, ters: p[0] < -5 }); }
  for (i = A.length - 1; i >= 0; i--) if (t - A[i].t > (A[i].ad === 'suru' ? AYAR.suruSure : A[i].ad === 'sikke' ? 1.1 : V[A[i].ad].k.length / V[A[i].ad].fps)) A.splice(i, 1);
}

/* denizde: tekne, iskele ve karadan önce çizilir */
function deniz() {
  if (!acik()) return; var H = G(), t = H.t, i, e, u, g, y; adim(t);
  for (i = 0; i < A.length; i++) {
    e = A[i]; if (e.ad !== 'suru') continue; u = t - e.t; if (u < 0) continue;
    g = (u - AYAR.suruSure / 2) * AYAR.suruHiz; y = Math.min(1, u / 1.5, (AYAR.suruSure - u) / 1.5) * 0.7;
    (e.ters ? L.blitFlip : L.blit)(suruKare(Math.floor(u * V.balik.fps) & 3), H.pX(e.ters ? e.x : e.x + g, e.ters ? e.y + g : e.y), H.pY(e.ters ? e.x : e.x + g, e.ters ? e.y + g : e.y, 0), Math.max(0, y));
  }
}
/* ağın üstünde: derinlik sırasına girer */
function sirala(push) {
  if (!acik()) return;
  A.forEach(function (e) { if (e.ad === 'sicra') push(e.x + e.y, function () { var n = Math.floor((G().t - e.t) * V.sicra.fps); if (n >= 0 && n < V.sicra.k.length) L.blit(kare('sicra', n), G().pX(e.x, e.y), G().pY(e.x, e.y, 0)); }); });
}
/* ekran uzayında: sikkeler kasadan zıplar, para göstergesine uçar */
function ust() {
  if (!acik()) return; var t = G().t, i, e, u, k, x, y;
  for (i = 0; i < A.length; i++) {
    e = A[i]; if (e.ad !== 'sikke') continue; u = t - e.t; if (u < 0) continue;
    k = Math.min(1, u / 0.36); x = e.x + e.dx * k; y = e.y - e.dy * (1 - (1 - k) * (1 - k));
    if (u > 0.5) { k = Math.min(1, (u - 0.5) / 0.42); if (k >= 1) continue; k = k * k; x += (e.hx - x) * k; y += (e.hy - y) * k; }
    L.blit(kare('sikke', [0, 1, 2, 3, 2, 1][(Math.floor(u * V.sikke.fps) + e.n) % 6]), x, y);
  }
}
HKA.efekt = { sicra: sicra, para: para, deniz: deniz, sirala: sirala, ust: ust, liste: A, ayar: AYAR, sira: function () { return sira; } };
})();
