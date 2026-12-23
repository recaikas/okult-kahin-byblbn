/* =========================================================
   HAMSİ KOYU — oyuncunun da çıktığı sefer: 1. aşama tekneyi sürme (sur), 2. aşama ağ atma (at)
   3. aşama (ağ çekme) art/av.js'teki üç takım oyunudur; bu dosya oraya iki aşama ekler (HKA.av.EK). DOM'a dokunmaz.
   sur: tekne sola gider, parmak yukarı aşağı sürer. Küçük sürülerin üstünden geçen iz sürer, engele çarpan iz kaybeder. Engeller av yerine göre.
   at: parmağı basılı tutup ağın düşeceği yeri göster, bırak; ağ yarım saniye sonra düşer. Üç atış; ağın biçimi takıma göre.
   ========================================================= */
(function () {
'use strict';
var A = window.HKA && window.HKA.av; if (!A) return;
var I = A.ic, L = I.L, TUR = I.TUR, P = I.P, bas = I.bas, kis = I.kis, ara = I.ara, W = A.W, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, round = Math.round, rnd = Math.random;
function mesafe(a, b) { return Math.hypot(a, b); }

/* ---------- 1. aşama: sürme ---------- */
var TX = 176, HIZ = 88, ARA = 92;                           /* teknenin ekrandaki yeri, akış (piksel/sn), engel sıraları arası */
/* yer → engel türleri (ağırlık), sıra başına engel sayısı, akıntı/dalga gücü */
var YOL = {
  koy: { t: ['samandira', 'samandira', 'kayik'], n: 1, dal: 0 }, kaya: { t: ['kaya', 'kaya', 'kucuk'], n: 2, dal: 0.2 }, kum: { t: ['kumluk', 'kumluk', 'samandira'], n: 2, dal: 0.2 },
  aki: { t: ['kaya', 'kucuk'], n: 1, dal: 0.4, aki: 1 }, der: { t: ['dalga', 'dalga', 'kutuk'], n: 1, dal: 1 }, sog: { t: ['buz', 'buz', 'kucukbuz'], n: 2, dal: 0.5 }
};
var ENG = { samandira: [7, 7], kayik: [16, 9], kaya: [19, 13], kucuk: [10, 8], kumluk: [30, 9], kutuk: [16, 6], buz: [21, 13], kucukbuz: [11, 8], dalga: [9, 30] };   /* yarı en, yarı boy */
function surKur(O) {
  var y = O.q.yer, Y = YOL[y] || YOL.koy, son = O.sure * HIZ * 1.12 - 60, x = 190, h = A.boy(), yol = h * 0.5, i, n; O.tx = TX; O.ty = h * 0.5; O.vy = 0; O.yol = 0; O.carp = 0; O.kir = 0; O.sar = 0; O.top = 0; O.es = []; O.su = []; O.py = O.ty; O.Y = Y; O.ruz = O.q.ruzgar || 0; O.hizk = 1;
  while (x < son) {                                          /* geçilebilir bir yol çizgisi yürür; engeller onun dışına, sürüler üstüne konur */
    var yy = kis(yol + ara(-1, 1) * 104, 46, h - 50); if (abs(yy - yol) < 26) yy = kis(yol + (yol > h / 2 ? -1 : 1) * 52, 46, h - 50); yol = yy;
    n = Y.n + (rnd() < 0.35 + O.ruz * 0.15 ? 1 : 0);
    for (i = 0; i < n; i++) { var t = Y.t[floor(rnd() * Y.t.length)], E = ENG[t], k = 0, ey; do ey = ara(34, h - 34); while ((abs(ey - yol) < E[1] + 21 || O.es.some(function (e) { return abs(e.x - x) < 60 && abs(e.y - ey) < E[1] + ENG[e.t][1] + 8; })) && k++ < 20); if (k < 20) O.es.push({ t: t, x: x + ara(-16, 16), y: ey, f: rnd() * 6 }); }
    var f = O.q.sec(), m = f === 'hamsi' ? 7 : f === 'ton' ? 1 : f === 'uskumru' ? 5 : 3, b = []; for (i = 0; i < m; i++) { var a = i * 2.4, q = 4 + Math.sqrt(i) * (TUR[f].b < 22 ? 7 : 11); b.push([cos(a) * q, sin(a) * q * 0.7, rnd() * 6]); }
    O.su.push({ f: f, x: x + ARA * 0.5, y: kis(yol + ara(-14, 14), 40, h - 44), b: b, al: 0 }); O.top++;
    x += ARA * ara(0.95, 1.1);
  }
  if (Y.aki) for (O.ak = [], i = 0; i < 6; i++) O.ak.push({ x: 260 + i * 210, w: 96, d: i % 2 ? 1 : -1 });
}
function surAdim(O, dt) {
  var h = A.boy(), d = kis(O.py, 34, h - 30) - O.ty, hiz = HIZ * O.hizk * (0.9 + 0.45 * O.t / O.sure), i, e, E; O.hizk = min(1, O.hizk + dt * 1.6);
  O.vy += (kis(d * 7, -190, 190) - O.vy) * min(1, dt * 9); O.yol += hiz * dt; O.sar = max(0, O.sar - dt); O.kir = max(0, O.kir - dt);
  var it = sin(O.t * 1.7) * 10 * (O.Y.dal + O.ruz * 0.5); if (O.ak) O.ak.forEach(function (a) { if (abs(ekx(O, a.x) - TX) < a.w / 2 + 6) it += a.d * 46; });
  O.ty = kis(O.ty + (O.vy + it) * dt, 30, h - 26);
  for (i = O.es.length - 1; i >= 0; i--) {
    e = O.es[i]; E = ENG[e.t]; if (e.t === 'kayik') e.y += sin(O.t * 0.8 + e.f) * 6 * dt; if (e.t === 'dalga') e.x -= 26 * dt;
    var x = ekx(O, e.x); if (x > W + 60) { O.es.splice(i, 1); continue; }
    if (!O.sar && !e.vur && abs(x - TX) < E[0] + 15 && abs(e.y - (O.ty - 1)) < E[1] + 4) {
      e.vur = 1; O.carp++; O.sar = 0.9; O.kir = 0.35; O.hizk = e.t === 'kumluk' ? 0.35 : 0.5; O.vy = (O.ty > e.y ? 1 : -1) * 130; I.damla(TX - 14, O.ty - 4, 10, 80); I.ses('carp');
    }
  }
  O.su.forEach(function (s) { if (s.al) { s.al += dt; return; } var x = ekx(O, s.x); if (abs(x - TX) < 22 && abs(s.y - O.ty) < 17) { s.al = 0.01; O.puan++; I.damla(x, s.y - 2, 5, 60); I.yaz(TX - 4, O.ty - 40, '+1', 1); I.ses('al'); } });
}
function ekx(O, x) { return TX - x + O.yol; }                /* yoldaki yer → ekran: soldan gelir, sağa geçer */
function kayaSpr(t, k) {
  return L.sprite('sf|' + t + k, function (b) {
    var E = ENG[t], w = E[0], h = E[1], x, y, u; 
    if (t === 'kaya' || t === 'kucuk' || t === 'buz' || t === 'kucukbuz') {
      var bz = t.indexOf('buz') >= 0, c = bz ? ['#ffffff', '#dff1f8', '#aed6e6', '#7fb4cb'] : ['#b9c4c4', '#8a979b', '#66747b', '#46545d'];
      for (x = -w; x <= w; x++) { u = Math.sqrt(max(0, 1 - x * x / (w * w))); var ust = round(h * 1.5 * u * (0.72 + 0.28 * sin(x * 0.55 + k * 2)) + (x > -w * 0.4 && x < w * 0.1 ? 3 : 0)); for (y = -ust; y <= h * 0.45 * u; y++) { var q = (y + ust) / (ust + h * 0.45); b.set(x, y, q < 0.16 ? c[0] : x < -w * 0.15 ? (q < 0.55 ? c[1] : c[2]) : q < 0.42 ? c[1] : q < 0.75 ? c[2] : c[3]); } }
      b.outline(0, bz ? '#3f7f9c' : '#1c2c38');
    } else if (t === 'kumluk') { for (y = -h; y <= h; y++) for (x = -w; x <= w; x++) { u = x * x / (w * w) + y * y / (h * h); if (u > 1) continue; b.set(x, y, u < 0.45 ? ((x * 3 + y * 5) % 11 === 0 ? '#d9c283' : '#ecd9a0') : u < 0.72 ? '#d8c488' : '#9cc9bd', u < 0.72 ? 1 : 0.75); } }
    else if (t === 'samandira') { b.rect(-5, -4, 11, 6, '#e0482c'); b.rect(-5, -4, 3, 6, '#ff7a55'); b.rect(-4, 2, 9, 2, '#a02d1a'); b.rect(-3, -9, 7, 5, '#f6f0dc'); b.rect(-3, -9, 2, 5, '#ffffff'); b.rect(-2, -13, 5, 4, '#e0482c'); b.rect(0, -17, 1, 4, '#3a3a40'); b.rect(-1, -19, 3, 2, '#ffd24a'); b.outline(0, '#1c2c38'); }
    else if (t === 'kutuk') { b.rect(-w, -4, w * 2, 7, '#8a5a33'); b.rect(-w, -4, w * 2, 2, '#b07c4a'); b.rect(-w, 2, w * 2, 1, '#5d3a1e'); b.rect(-w, -4, 4, 7, '#d9b07a'); b.rect(-w + 1, -2, 2, 3, '#a9804c'); for (x = 0; x < 4; x++) b.rect(-w + 8 + x * 6, -1 + x % 2, 4, 1, '#6d4526'); b.outline(0, '#1c2c38'); }
    else if (t === 'kayik') { for (y = 0; y < 7; y++) b.rect(-w + y, -3 + y, w * 2 - y * 2 + 1, 1, y < 2 ? '#f0e6cc' : y < 5 ? '#3f8f7a' : '#2c6a5c'); b.rect(-w + 1, -5, w * 2 - 1, 2, '#c9a35c'); b.rect(-3, -13, 6, 8, '#c8442f'); b.rect(-3, -13, 2, 8, '#e0664a'); b.rect(-2, -18, 5, 5, '#e8b98a'); b.rect(-4, -20, 9, 2, '#d9c27a'); b.rect(-2, -22, 5, 2, '#d9c27a'); b.rect(6, -17, 1, 12, '#6a4424'); b.outline(0, '#1c2c38'); }
  });
}
function okSpr(d) { return L.sprite('sf|ok' + d, function (b) { for (var k = 0; k < 4; k++) { b.rect(-k * 2, -d * k * 2, 2, 2, '#e6f8fc', 0.6); if (k) b.rect(k * 2, -d * k * 2, 2, 2, '#e6f8fc', 0.6); } }); }
function kopuk(g, x, y, w, t) { for (var i = 0; i < 5; i++) { var u = i / 4 - 0.5; P(g, x + u * w * 2 - 2 + sin(t * 3 + i) * 1.5, y + (1 - 4 * u * u) * 5 + (sin(t * 4 + i * 2) > 0 ? 1 : 0), 5, 1, 'rgba(240,250,255,.8)'); } }
function engCiz(g, O, e, x) {
  var E = ENG[e.t], s = sin(O.sal * 2 + e.f);
  if (e.t === 'dalga') { for (var i = -E[1]; i <= E[1]; i += 3) { var k = round((1 - (i * i) / (E[1] * E[1])) * 9 + sin(O.sal * 5 + i * 0.3)); P(g, x - k, e.y + i, 7, 3, 'rgba(20,70,104,.45)'); P(g, x - k - 3, e.y + i, 4, 3, '#dff3fa'); P(g, x - k - 5, e.y + i + (i % 2), 2, 2, 'rgba(255,255,255,.75)'); } return; }
  if (e.t === 'kumluk') { bas(g, kayaSpr(e.t, 0), x, e.y); return; }
  bas(g, kayaSpr(e.t, floor(e.f) % 3), x, e.y + (e.t === 'kaya' || e.t === 'kucuk' ? 0 : round(s * 1.5))); kopuk(g, x, e.y + E[1] * 0.35, E[0], O.sal + e.f);
}
function suAk(g, O, vx) {                                    /* sabit deniz resmi iki kopya kayar */
  var u = ((vx % W) + W) % W; g.drawImage(O.fon, round(u) - W, 0); g.drawImage(O.fon, round(u), 0);
}
function surCiz(g, O) {
  var h = A.boy(), x, i, a = O.kir ? round(sin(O.sal * 60) * 2) : 0; g.save(); g.translate(a, 0); suAk(g, O, O.yol);
  if (O.ak) O.ak.forEach(function (q) { x = ekx(O, q.x); if (x < -80 || x > W + 80) return; P(g, x - q.w / 2, 0, q.w, h, 'rgba(190,236,246,.12)'); for (i = 0; i < 9; i++) for (var j = 0; j < 3; j++) { var yy = ((i * 52 + j * 17 + q.d * O.sal * 60) % (h + 40) + h + 40) % (h + 40) - 20, xx = x - 30 + j * 30; bas(g, okSpr(q.d), xx, yy); } });
  if (O.yol < 90) {                                      /* çıkışta iskele geride kalır */
    x = 214 + O.yol; for (i = 0; i < 3; i++) { P(g, x, h * 0.5 + 16 + i * 6, 60, 5, ['#b98652', '#a97645', '#9a693b'][i]); } P(g, x, h * 0.5 + 34, 60, 2, '#5d3a1e'); P(g, x + 2, h * 0.5 + 8, 4, 12, '#6d4526'); P(g, x + 2, h * 0.5 + 6, 4, 2, '#d3a26b'); }
  O.su.forEach(function (s) { x = ekx(O, s.x); if (x < -40 || x > W + 40) return; g.globalAlpha = s.al ? max(0, 1 - s.al * 2.5) : 1; s.b.forEach(function (b, j) { bas(g, I.golge(s.f, I.kareNo(b[2], 7) & 1), x + b[0] + sin(O.sal * 2 + b[2]) * 1.5, s.y + b[1] + cos(O.sal * 1.7 + b[2]) + 6, true); }); g.globalAlpha = 1; });
  for (i = 0; i < 6; i++) { var u = (O.sal * 1.1 + i / 6) % 1; P(g, TX + 22 + u * 46, O.ty + 1 + (i % 2 ? 3 + u * 5 : -u * 3), 8, 1, 'rgba(240,250,255,' + (0.75 * (1 - u)).toFixed(2) + ')'); }
  var L0 = O.es.slice().sort(function (p, q) { return p.y - q.y; }), koy = 0;
  L0.forEach(function (e) { if (!koy && e.y > O.ty) { tek(g, O); koy = 1; } x = ekx(O, e.x); if (x > -60 && x < W + 60) engCiz(g, O, e, x); }); if (!koy) tek(g, O);
  if (O.ruz) for (i = 0; i < 4 + O.ruz * 3; i++) { u = (O.sal * 1.4 + i * 0.37) % 1; P(g, u * (W + 60) - 30, (i * 71) % h, 14 + i % 3 * 6, 1, 'rgba(255,255,255,' + (0.28 * sin(u * Math.PI)).toFixed(2) + ')'); }
  aksam(g, O); g.restore();
}
function tek(g, O) { if (O.sar && floor(O.sal * 16) % 2) return; I.tekneCiz(g, TX, O.ty + 4, false); }
function aksam(g, O) { if (O.q.saat === 2) P(g, 0, 0, W, A.boy(), 'rgba(48,24,72,.20)'); else if (O.q.saat === 0) P(g, 0, 0, W, A.boy(), 'rgba(255,206,130,.08)'); }

/* ---------- 2. aşama: ağ atma ---------- */
var UCUS = 0.55, ATIS = 3, SEK = { uz: { a: 17, b: 52 }, par: { r: 15, n: 5, d: 27 }, gir: { r: 36 } };
var ATKAL = { hamsi: 16, uskumru: 12, palamut: 8, levrek: 7, somon: 6, ton: 3 }, ATHIZ = { hamsi: 34, uskumru: 54, palamut: 64, levrek: 42, somon: 56, ton: 70 };
function icinde(tk, x, y, X, Y) { var S = SEK[tk], dx = x - X, dy = y - Y, i; if (tk === 'uz') return abs(dx) < S.a && abs(dy) < S.b; if (tk === 'gir') return mesafe(dx, dy) < S.r; for (i = 0; i < S.n; i++) if (mesafe(dx - (i - 2) * S.d, dy) < S.r) return true; return false; }
function sur2(O, i) { var f = O.q.sec(), n = ATKAL[f], h = A.boy(), s = { f: f, x: i ? 190 : 66, y: ara(70, h - 190), a: rnd() * TAU, b: [], t: rnd() * 9, g: 0, u: 0 }, k; for (k = 0; k < n; k++) { var a = k * 2.4, r = 4 + Math.sqrt(k) * (f === 'ton' ? 14 : TUR[f].b > 30 ? 9 : 6); s.b.push([cos(a) * r, sin(a) * r * 0.75, rnd() * 6]); } return s; }
function atKur(O) { O.tx = 128; O.ty = A.boy() - 42; O.at = 0; O.ag = []; O.gr2 = O.q.agi || 'uz'; O.sur = [sur2(O, 0), sur2(O, 1)]; O.px = 128; O.py = A.boy() * 0.45; O.isa = 0; var m = O.sur.reduce(function (t, s) { return max(t, s.b.length * TUR[s.f].p); }, 0); O.hed = m * (O.gr2 === 'gir' ? 2.4 : O.gr2 === 'par' ? 1.75 : 1.6); }
function atAdim(O, dt) {
  var h = A.boy(), i, a;
  O.sur.forEach(function (s, i) {
    s.g = min(1, s.g + dt * 1.6); s.t += dt; s.a += sin(s.t * 0.9 + i * 2.2) * dt * 1.5; s.u = max(0, s.u - dt); var v = ATHIZ[s.f] * (s.u ? 1.7 : 1);
    s.x += cos(s.a) * v * dt; s.y += sin(s.a) * v * 0.75 * dt; if (s.x < 38 || s.x > W - 38) { s.a = Math.PI - s.a; s.x = kis(s.x, 38, W - 38); } if (s.y < 52 || s.y > h - 128) { s.a = -s.a; s.y = kis(s.y, 52, h - 128); }
    if (s.b.length < 2) O.sur[i] = sur2(O, i);
  });
  for (i = O.ag.length - 1; i >= 0; i--) {
    a = O.ag[i]; var once = a.t; a.t += dt;
    if (once < UCUS && a.t >= UCUS) {
      var n = 0, pu = 0; O.sur.forEach(function (s) { s.b = s.b.filter(function (b) { var x = s.x + b[0], y = s.y + b[1]; if (s.g < 0.4 || !icinde(O.gr2, x, y, a.x, a.y)) return true; n++; pu += TUR[s.f].p; a.b.push([x, y, s.f, b[2]]); return false; }); if (n) s.u = 1; });
      O.puan += pu; I.damla(a.x, a.y, 14, 90); I.ses(n ? 'kapan' : 'vur'); if (n) { I.yaz(a.x, a.y - 30, '+' + n, n > 5); I.ses(n > 5 ? 'iri' : 'al'); }
    }
    if (a.t > UCUS + 0.9) O.ag.splice(i, 1);
  }
  if (O.at >= ATIS && !O.ag.length) O.t = O.sure; else if (O.t > O.sure - 0.05 && O.ag.length) O.t = O.sure - 0.05;
}
function yerY(y) { return kis(y - 26, 40, A.boy() - 104); }        /* nişan parmağın üstünde durur, parmak kapatmaz */
function atBirak(O) { if (O.at >= ATIS || O.ag.length > 1) return; O.at++; O.ag.push({ x: kis(O.px, 14, W - 14), y: yerY(O.py), t: 0, b: [] }); I.ses('cek'); }
function sekil(g, tk, x, y, c, dol, k) {                    /* nişan ya da ağ: k = açılma 0..1 */
  var S = SEK[tk], i, j, n, r; k = k === undefined ? 1 : k;
  function daire(X, Y, R) { n = max(10, floor(R * 1.1)); if (dol) { for (j = -R; j <= R; j += 1) { var e = Math.sqrt(R * R - j * j); P(g, X - e, Y + j, e * 2, 1, dol); } } for (i = 0; i < n; i++) if (dol || i % 2 === 0) P(g, X + cos(i / n * TAU) * R - 1, Y + sin(i / n * TAU) * R - 1, 2, 2, c); }
  if (tk === 'gir') daire(x, y, S.r * k); else if (tk === 'par') for (r = 0; r < S.n; r++) daire(x + (r - 2) * S.d * k, y, S.r * k * 0.8);
  else { var a = S.a * k, b = S.b * k; if (dol) P(g, x - a, y - b, a * 2, b * 2, dol); for (i = -b; i <= b; i += dol ? 3 : 6) { P(g, x - a - 1, y + i, 2, 2, c); P(g, x + a - 1, y + i, 2, 2, c); } for (i = -a; i <= a; i += dol ? 3 : 6) { P(g, x + i, y - b - 1, 2, 2, c); P(g, x + i, y + b - 1, 2, 2, c); } }
}
function agor(g, tk, x, y, k) {                              /* ağ örgüsü */
  var S = SEK[tk], a = tk === 'uz' ? S.a : tk === 'gir' ? S.r : 0, b = tk === 'uz' ? S.b : a, i, j; if (!a) return; a = round(a * k); b = round(b * k); g.fillStyle = 'rgba(246,238,212,.7)';
  for (j = -b; j <= b; j += 2) for (i = -a; i <= a; i += 2) if (((i + j + 400) % 8 === 0 || (i - j + 400) % 8 === 0) && (tk === 'uz' || i * i + j * j < a * a)) g.fillRect(round(x) + i, round(y) + j, 1, 1);
}
function atCiz(g, O) {
  var i, a, u, x, y; g.drawImage(O.fon, 0, 0);
  O.sur.forEach(function (s) { g.globalAlpha = s.g; s.b.forEach(function (b) { bas(g, I.golge(s.f, I.kareNo(b[2], 7) & 1), s.x + b[0] + sin(O.sal * 2 + b[2]) * 1.5, s.y + b[1], cos(s.a) < 0); }); g.globalAlpha = 1; });
  for (i = 0; i < O.ag.length; i++) {
    a = O.ag[i]; u = a.t / UCUS;
    if (u >= 1) { var k = 1 - kis((a.t - UCUS) / 0.9, 0, 1) * 0.55; sekil(g, O.gr2, a.x, a.y, '#ff9a5a', 'rgba(240,230,200,.16)', k); agor(g, O.gr2, a.x, a.y, k); a.b.forEach(function (b, j) { bas(g, I.balik(b[2], I.kareNo(j, 16)), a.x + (b[0] - a.x) * k, a.y + (b[1] - a.y) * k - abs(sin(a.t * 14 + j)) * 6, j % 2); }); }
  }
  I.tekneCiz(g, O.tx, O.ty + 4, false);
  for (i = 0; i < O.ag.length; i++) { a = O.ag[i]; u = a.t / UCUS; if (u >= 1) continue; x = O.tx - 4 + (a.x - O.tx + 4) * u; y = O.ty - 30 + (a.y - O.ty + 30) * u - sin(u * Math.PI) * 34; sekil(g, O.gr2, a.x, a.y, 'rgba(255,255,255,.5)'); sekil(g, O.gr2, x, y, '#ff9a5a', 'rgba(240,230,200,.22)', 0.15 + 0.85 * u); agor(g, O.gr2, x, y, 0.15 + 0.85 * u); }
  if (O.bas && O.at < ATIS) sekil(g, O.gr2, kis(O.px, 14, W - 14), yerY(O.py), '#ffd24a', 'rgba(255,210,74,.10)');
  for (i = 0; i < ATIS; i++) { x = W / 2 - 24 + i * 24; P(g, x - 7, A.boy() - 17, 14, 10, '#12344a'); P(g, x - 6, A.boy() - 16, 12, 8, i < O.at ? '#35566c' : '#ff9a5a'); if (i >= O.at) { P(g, x - 6, A.boy() - 16, 12, 2, '#ffc79a'); P(g, x - 2, A.boy() - 13, 4, 4, '#f6eed4'); } }
  aksam(g, O);
}
A.EK.sur = { sure: 14, kur: surKur, adim: surAdim, ciz: surCiz, skor: function (O) { return O.puan / max(1, O.top * 0.9) - O.carp * 0.14; }, el: function (g, O, t) { O.py = A.boy() * 0.5 + sin(t * 2) * 46; O.ty += (O.py - O.ty) * 0.08; return [110, O.py]; } };
A.EK.at = { sure: 15, kur: atKur, adim: atAdim, ciz: atCiz, birak: atBirak, skor: function (O) { return O.puan / max(1, O.hed); }, el: function (g, O, t) { var s = O.sur[0], b = t % 1.8 < 1.2; s.g = 1; if (b) sekil(g, O.gr2, s.x, s.y, '#ffd24a', 'rgba(255,210,74,.12)'); return [s.x + 4, s.y + 26 + (b ? 0 : -8)]; } };
A.sefer = { YOL: YOL, ENG: ENG, SEK: SEK };
})();
