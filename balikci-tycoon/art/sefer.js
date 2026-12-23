/* =========================================================
   HAMSİ KOYU — oyuncunun da çıktığı sefer, üç aşama birbirine bağlı:
     sur (sürüş)   : martıların altındaki sürünün üstünde kal, dört sürü bul. Bulduğun sürüler ikinci aşamada karşına çıkar; yüzen ağı alan bir atış kazanır.
     at  (ağ atma) : sürü toplanıp su köpürünce at. Ağa giren balık üçüncü aşamada ağdadır.
     cek (çekme)   : basılı tut çek, halat kızarınca bırak, yırtığa ve martıya dokun. Tekneye çıkan balık seferin sonucudur.
   HKA.av.EK'e eklenir (art/av.js), DOM'a dokunmaz. İlk seferde her aşama elden tutup öğretir (q.ogren): O.og adımı biter, sonra asıl oyun başlar.
   hud(O) ekranda yazacak hedefi ve kalanı, ozet(O) sonuç ekranının sayılarını, cikti(O) sonraki aşamaya geçeni verir.
   ========================================================= */
(function () {
'use strict';
var A = window.HKA && window.HKA.av; if (!A) return;
var I = A.ic, L = I.L, TUR = I.TUR, P = I.P, bas = I.bas, kis = I.kis, ara = I.ara, W = A.W, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, round = Math.round, rnd = Math.random;
function mesafe(a, b) { return Math.hypot(a, b); }
function ip(O, k) { if (O.ipk !== k) O.ipk = k; }                /* o anki yönlendirme cümlesi (game.js: ip_<k>) */

/* ---------- 1. aşama: sürüş ---------- */
var TX = 176, HIZ = 62, ARA = 90, BUY = 330;               /* teknenin ekrandaki yeri, akış (piksel/sn), engel sıraları arası, büyük sürünün yanında gidilen yol */
var BX = [400, 1070, 1740, 2410], SON = 2850;
/* yer → engel türleri (ağırlık), sıra başına engel sayısı, akıntı/dalga gücü */
var YOL = {
  koy: { t: ['samandira', 'samandira', 'kayik'], n: 1, dal: 0 }, kaya: { t: ['kaya', 'kaya', 'kucuk'], n: 2, dal: 0.2 }, kum: { t: ['kumluk', 'kumluk', 'samandira'], n: 2, dal: 0.2 },
  aki: { t: ['kaya', 'kucuk'], n: 1, dal: 0.4, aki: 1 }, der: { t: ['dalga', 'dalga', 'kutuk'], n: 1, dal: 1 }, sog: { t: ['buz', 'buz', 'kucukbuz'], n: 2, dal: 0.5 }
};
var ENG = { samandira: [7, 7], kayik: [16, 9], kaya: [19, 13], kucuk: [10, 8], kumluk: [30, 9], kutuk: [16, 6], buz: [21, 13], kucukbuz: [11, 8], dalga: [9, 26] };   /* yarı en, yarı boy */
function demet(f, k) { var m = f === 'hamsi' ? 7 : f === 'ton' ? 1 : f === 'uskumru' ? 5 : 3, b = [], i; m = round(m * k); for (i = 0; i < m; i++) { var a = i * 2.4, q = 4 + Math.sqrt(i) * (TUR[f].b < 22 ? 7 : 11); b.push([cos(a) * q, sin(a) * q * 0.7, rnd() * 6]); } return b; }
function yolY(O, x) { var i = kis(floor((x - 200) / ARA), 0, O.yp.length - 2), u = kis((x - 200) / ARA - i, 0, 1); u = (1 - cos(u * Math.PI)) / 2; return O.yp[i] + (O.yp[i + 1] - O.yp[i]) * u; }   /* engelsiz geçit */
function surKur(O) {
  var h = A.boy(), Y = YOL[O.q.yer] || YOL.koy, x, i, n, r, yol = h * 0.5; O.tx = TX; O.ty = O.py = h * 0.5; O.vy = 0; O.yol = 0; O.oy = 0; O.carp = 0; O.kir = 0; O.sar = 0; O.es = []; O.su = []; O.Y = Y; O.ruz = O.q.ruzgar || 0; O.hizk = 1; O.yp = [];
  for (x = 200; x < SON + ARA * 3; x += ARA) { O.yp.push(yol); var yy = kis(yol + ara(-1, 1) * 78, 56, h - 58); if (abs(yy - yol) < 22) yy = kis(yol + (yol > h / 2 ? -1 : 1) * 46, 56, h - 58); yol = yy; }
  O.sl = BX.map(function (bx) { var f = O.q.sec(); return { f: f, x: bx, k: 0, b: demet(f, 2), son: 0 }; });
  BX.forEach(function (bx, j) { for (i = 3; i > 0; i--) O.su.push({ f: O.sl[j].f, x: bx - i * 82, y: yolY(O, bx - i * 82), b: demet(O.sl[j].f, 0.6), al: 0, j: j }); });   /* küçük balıklar büyük sürüye giden yolu gösterir */
  var cj = floor(rnd() * 3), cx = BX[cj] + BUY + 95, cy = yolY(O, cx); O.can = { x: cx, y: cy > h / 2 ? cy - 78 : cy + 78, al: 0 };
  for (x = 330; x < SON - 90; x += ARA) {
    r = O.sl.some(function (s) { return x > s.x - 20 && x < s.x + BUY; }); n = r ? 1 : Y.n + (rnd() < 0.3 + O.ruz * 0.15 ? 1 : 0);
    for (i = 0; i < n; i++) {
      var t = Y.t[floor(rnd() * Y.t.length)], E = ENG[t], k = 0, ey, ex = x + ara(-14, 14);
      do ey = ara(36, h - 36); while ((abs(ey - yolY(O, ex)) < E[1] + (r ? 50 : 28) || abs(ey - yolY(O, ex - 30)) < E[1] + 22 || abs(ey - yolY(O, ex + 30)) < E[1] + 22 || (abs(ex - O.can.x) < 60 && abs(ey - O.can.y) < E[1] + 26) || O.es.some(function (e) { return abs(e.x - ex) < 60 && abs(e.y - ey) < E[1] + ENG[e.t][1] + 8; })) && k++ < 24);
      if (k < 24) O.es.push({ t: t, x: ex, y: ey, f: rnd() * 6 });
    }
  }
  if (Y.aki) for (O.ak = [], i = 0; i < 9; i++) O.ak.push({ x: 800 + i * 230, w: 96, d: i % 2 ? 1 : -1 });
  O.og = O.q.ogren ? 1 : 0; O.ogy = h * 0.26;
}
function ekx(O, x) { return TX - x + O.yol; }                /* yoldaki yer → ekran: soldan gelir, sağa geçer */
function dumen(O, dt, it) {                                  /* ağır tekne: parmağa doğru yavaşça döner, hızını hemen kesmez */
  var h = A.boy(), d = kis(O.py, 34, h - 30) - O.ty; O.vy += (kis(d * 2.5, -104, 104) - O.vy) * min(1, dt * 4.4); O.ty = kis(O.ty + (O.vy + it) * dt, 30, h - 26);
}
function carpti(O, e) { O.sar = 1.1; O.kir = 0.35; O.hizk = e.t === 'kumluk' ? 0.35 : 0.5; O.vy = (O.ty > e.y ? 1 : -1) * 90; I.damla(TX - 14, O.ty - 4, 10, 80); I.ses('carp'); }
function simdiki(O) { for (var i = 0; i < O.sl.length; i++) if (O.yol < O.sl[i].x + BUY) return O.sl[i]; return null; }
function suruY(O, s, x) { return kis(yolY(O, x) + sin((x - s.x) / 46) * 17, 44, A.boy() - 44); }   /* sürü yolda kıvrılır */
function surAdim(O, dt) {
  var i, e, E, s, x; O.hizk = min(1, O.hizk + dt * 0.9); O.sar = max(0, O.sar - dt); O.kir = max(0, O.kir - dt); O.par = max(0, (O.par || 0) - dt);
  if (O.og) return surOgren(O, dt);
  O.yol += HIZ * O.hizk * (0.92 + 0.2 * O.yol / SON) * dt; O.t = min(O.t, O.sure - 1);
  var it = sin(O.t * 1.5) * 7 * (O.Y.dal + O.ruz * 0.5); if (O.ak) O.ak.forEach(function (a) { if (abs(ekx(O, a.x) - TX) < a.w / 2 + 6) it += a.d * 30; }); dumen(O, dt, it);
  s = simdiki(O);
  for (i = O.es.length - 1; i >= 0; i--) {
    e = O.es[i]; E = ENG[e.t]; x = ekx(O, e.x); if (x > W + 60) { O.es.splice(i, 1); continue; } if (x > -60) { if (e.t === 'kayik') e.y += sin(O.t * 0.8 + e.f) * 6 * dt; if (e.t === 'dalga') e.x -= 12 * dt; }
    if (!O.sar && !e.vur && abs(x - TX) < E[0] + 14 && abs(e.y - (O.ty - 1)) < E[1] + 4) { e.vur = 1; O.carp++; carpti(O, e); if (s) s.k = max(0, s.k - 0.2); O.ipz = 1.6; O.ipz0 = 'carp'; }
  }
  O.su.forEach(function (q) { if (q.al) { q.al += dt; return; } x = ekx(O, q.x); if (abs(x - TX) < 24 && abs(q.y - O.ty) < 20) { q.al = 0.01; O.sl[q.j].k = min(1, O.sl[q.j].k + 0.08); I.damla(x, q.y - 2, 5, 60); I.ses('al'); } });
  var c = O.can; x = ekx(O, c.x); if (!c.al && abs(x - TX) < 24 && abs(c.y - O.ty) < 20) { c.al = 0.01; I.ses('iri'); I.damla(x, c.y, 8, 70); O.ipz = 2; O.ipz0 = 'can'; } else if (c.al) c.al += dt;
  if (s && O.yol >= s.x) { O.ust = abs(suruY(O, s, O.yol) - O.ty) < 26; if (!O.ust && s.k < 1) s.k = max(0, s.k - dt * 0.06); if (O.ust && s.k < 1) { s.k = min(1, s.k + dt / 4); if (rnd() < dt * 5) I.damla(TX + ara(-16, 12), O.ty + 6, 1, 40); if (s.k >= 1) { I.ses('iri'); I.damla(TX, O.ty, 14, 90); O.par = 1; } } } else O.ust = 0;
  O.ipz = max(0, (O.ipz || 0) - dt); x = s ? s.x - O.yol : 999;
  ip(O, O.ipz ? O.ipz0 : s && x <= 0 ? (s.k >= 1 ? 'buldun' : O.ust ? 'kal' : 'gel') : x < 190 ? 'marti1' : c && !c.al && ekx(O, c.x) > -20 && ekx(O, c.x) < TX - 20 ? 'yuzen' : O.yol > BX[3] + BUY ? 'vardi' : 'yol');
  if (O.yol >= SON) O.t = O.sure;
}
/* öğretme: 1 yukarı, 2 aşağı, 3 sürünün üstünde kal, 4 kayadan kaç */
function surOgren(O, dt) {
  var h = A.boy(), e; O.t = 0; O.oy += HIZ * O.hizk * dt; dumen(O, dt, 0); O.ogt = (O.ogt || 0) + dt;
  if (O.og < 3) { ip(O, O.og === 1 ? 'o_yukari' : 'o_asagi'); if (abs(O.ty - O.ogy) < 9) { I.ses('al'); I.damla(TX, O.ty, 8, 70); if (O.og === 1) { O.og = 2; O.ogy = h * 0.7; } else { O.og = 3; O.ogs = { f: O.sl[0].f, x: -40, y: h * 0.42, k: 0, b: demet(O.sl[0].f, 2) }; } } return; }
  if (O.og === 3) { e = O.ogs; e.x = min(TX, e.x + 70 * dt); if (e.x >= TX) { e.y += cos(O.ogt * 0.9) * 16 * dt; O.ust = abs(e.y - O.ty) < 27; if (O.ust) e.k = min(1, e.k + dt / 2.6); } O.ogy = e.y; ip(O, e.x < TX ? 'o_marti' : O.ust ? 'kal' : 'gel'); if (e.k >= 1) { I.ses('iri'); I.damla(TX, O.ty, 14, 90); O.par = 1; O.ust = 0; O.og = 4; O.oge = null; O.ogk = 0; } return; }
  if (!O.oge) O.oge = { t: YOL[O.q.yer] === YOL.sog ? 'buz' : 'kaya', x: -30, y: O.ty, f: 0 };
  e = O.oge; e.x += HIZ * O.hizk * 0.9 * dt; ip(O, O.ogk ? 'o_tekrar' : 'o_kaya');
  if (!O.sar && !e.vur && abs(e.x - TX) < ENG[e.t][0] + 14 && abs(e.y - O.ty + 1) < ENG[e.t][1] + 4) { e.vur = 1; O.ogk = 1; carpti(O, e); }
  if (e.x > TX + 44) { if (e.vur) O.oge = null; else { O.og = 0; O.ogbit = 1; O.ipz = 2.4; O.ipz0 = 'o_hazir'; I.ses('iri'); O.oy = max(O.oy, 200); if (O.q.ogrendi) O.q.ogrendi(); } }
}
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
function martiSpr(k) { return L.sprite('sf|mr' + k, function (b) { [['#.......#', 'w#.....#w', '.ww#.#ww.', '..wwwww..', '...www...'], ['.........', '..#####..', 'wwwwwwwww', '#..www..#', '.........']][k].forEach(function (r, y) { for (var x = 0; x < 9; x++) if (r[x] !== '.') b.rect(x * 2 - 9, y * 2 - 4, 2, 2, r[x] === 'w' ? '#ffffff' : '#9fb4c0'); }); b.rect(-1, 5, 2, 1, '#ff9a3c'); b.outline(0, '#1c2c38'); }); }
function martilar(g, O, x, y, n, r) { for (var i = 0; i < n; i++) { var a = O.sal * 1.5 + i * TAU / n; P(g, x + cos(a) * r - 3, y + sin(a) * r * 0.4 + 6, 6, 2, 'rgba(8,40,60,.28)'); bas(g, martiSpr(floor(O.sal * 5 + i * 1.4) & 1), x + cos(a) * r, y - 26 + sin(a) * r * 0.4, sin(a) > 0); } }
function yuzenSpr() { return L.sprite('sf|can', function (b) { for (var y = -6; y <= 6; y++) for (var x = -10; x <= 10; x++) if (x * x / 100 + y * y / 36 <= 1) b.set(x, y, (x + y + 60) % 4 === 0 || (x - y + 60) % 4 === 0 ? '#fff0d0' : '#c98a4a'); [-9, -3, 3, 9].forEach(function (x) { b.rect(x - 2, abs(x) > 5 ? -4 : -8, 4, 4, '#ff7a4a'); b.rect(x - 2, abs(x) > 5 ? -4 : -8, 2, 1, '#ffc79a'); }); b.outline(0, '#1c2c38'); }); }
function bayrakSpr() { return L.sprite('sf|by', function (b) { b.rect(-7, -3, 15, 6, '#e0482c'); b.rect(-7, -3, 15, 2, '#ff7a55'); b.rect(-5, 3, 11, 2, '#a02d1a'); b.rect(0, -30, 2, 27, '#6a4424'); b.rect(2, -30, 14, 9, '#ffd24a'); b.rect(2, -30, 14, 2, '#ffe98a'); b.rect(2, -23, 14, 2, '#d99a22'); b.outline(0, '#1c2c38'); }); }
function halka(g, x, y, r, c) { for (var i = 0; i < 18; i += 1) if (i % 3) P(g, x + cos(i / 18 * TAU) * r - 1, y + sin(i / 18 * TAU) * r * 0.75 - 1, 3, 3, c); }
function dolum(g, x, y, k, c) { P(g, x - 21, y, 42, 8, '#12344a'); P(g, x - 20, y + 1, 40, 6, '#27465a'); P(g, x - 20, y + 1, round(40 * k), 6, c); P(g, x - 20, y + 1, round(40 * k), 2, 'rgba(255,255,255,.35)'); }
function suruCiz(g, O, b, f, x, y, sp, ters) { b.forEach(function (q) { bas(g, I.golge(f, I.kareNo(q[2], 7) & 1), x + q[0] * sp + sin(O.sal * 2 + q[2]) * 1.5, y + q[1] * sp + cos(O.sal * 1.7 + q[2]), ters); }); }
function suAk(g, O, vx) { var u = ((vx % W) + W) % W; g.drawImage(O.fon, round(u) - W, 0); g.drawImage(O.fon, round(u), 0); }   /* sabit deniz resmi iki kopya kayar */
function surCiz(g, O) {
  var h = A.boy(), x, i, j, a = O.kir ? round(sin(O.sal * 60) * 2) : 0, v = O.yol + O.oy, s, y; g.save(); g.translate(a, 0); suAk(g, O, v);
  if (O.ak) O.ak.forEach(function (q) { x = ekx(O, q.x); if (x < -80 || x > W + 80) return; P(g, x - q.w / 2, 0, q.w, h, 'rgba(190,236,246,.12)'); for (i = 0; i < 9; i++) for (j = 0; j < 3; j++) { var yy = ((i * 52 + j * 17 + q.d * O.sal * 60) % (h + 40) + h + 40) % (h + 40) - 20; bas(g, okSpr(q.d), x - 30 + j * 30, yy); } });
  if (v < 90) { x = 214 + v; for (i = 0; i < 3; i++) { P(g, x, h * 0.5 + 16 + i * 6, 60, 5, ['#b98652', '#a97645', '#9a693b'][i]); } P(g, x, h * 0.5 + 34, 60, 2, '#5d3a1e'); P(g, x + 2, h * 0.5 + 8, 4, 12, '#6d4526'); P(g, x + 2, h * 0.5 + 6, 4, 2, '#d3a26b'); }   /* çıkışta iskele geride kalır */
  if (!O.og) {
    O.su.forEach(function (q) { x = ekx(O, q.x); if (x < -40 || x > W + 40) return; g.globalAlpha = q.al ? max(0, 1 - q.al * 2.5) : 0.9; suruCiz(g, O, q.b, q.f, x, q.y, 1, true); g.globalAlpha = 1; });
    x = ekx(O, SON); if (x > -40) bas(g, bayrakSpr(), x - 34, h * 0.42 + sin(O.sal * 2) * 1.5);
    if (!O.can.al || O.can.al < 0.4) { x = ekx(O, O.can.x); if (x > -30 && x < W + 30) { y = O.can.y - (O.can.al || 0) * 60; if (!O.can.al) halka(g, x, y, 17 + sin(O.sal * 5) * 1.5, '#ffd24a'); bas(g, yuzenSpr(), x, y + sin(O.sal * 2) * 1.5); } }
  }
  s = O.og === 3 ? O.ogs : O.og ? null : simdiki(O);
  O.sl.forEach(function (q) { var d = O.yol - q.x; if (O.og || d < -260 || d > BUY + 90) return; x = d < 0 ? TX + d : TX + max(0, d - BUY) * 1.2; y = suruY(O, q, kis(O.yol, q.x, q.x + BUY)); buyuk(g, O, q, x, y, d > BUY ? 1 - (d - BUY) / 90 : 1); });
  if (O.og === 3) buyuk(g, O, O.ogs, O.ogs.x, O.ogs.y, 1);
  if (!O.og && s && O.yol > s.x - 330 && O.yol < s.x - 190 && floor(O.sal * 4) % 2) { y = yolY(O, s.x); bas(g, martiSpr(0), 14, y - 12); P(g, 6, y, 3, 3, '#ffd24a'); P(g, 9, y - 3, 3, 9, '#ffd24a'); }   /* sürü yaklaşıyor: hangi hizadan */
  if (O.bas && !O.bit) { for (i = 1; i < 7; i++) { var u = i / 6; P(g, TX - 30 - i * 13, O.ty + (kis(O.py, 34, h - 30) - O.ty) * u * (2 - u), 5, 2, 'rgba(255,244,214,' + (0.75 - i * 0.08).toFixed(2) + ')'); } }   /* rota */
  for (i = 0; i < 6; i++) { u = (O.sal * 0.9 + i / 6) % 1; P(g, TX + 22 + u * 46, O.ty + 1 + (i % 2 ? 3 + u * 5 : -u * 3), 8, 1, 'rgba(240,250,255,' + (0.75 * (1 - u)).toFixed(2) + ')'); }
  if (O.og && O.og < 3) { halka(g, TX, O.ogy, 26 + sin(O.sal * 5) * 2, '#ffd24a'); }
  var koy = 0; if (O.og === 4 && O.oge) { if (O.oge.y > O.ty) { tek(g, O); koy = 1; } engCiz(g, O, O.oge, O.oge.x); } else if (!O.og) O.es.slice().sort(function (p, q) { return p.y - q.y; }).forEach(function (e) { if (!koy && e.y > O.ty) { tek(g, O); koy = 1; } x = ekx(O, e.x); if (x > -60 && x < W + 60) engCiz(g, O, e, x); }); if (!koy) tek(g, O);
  if (s && (O.og ? s.x >= TX : O.yol >= s.x)) dolum(g, TX, O.ty - 62, s.k, s.k >= 1 ? '#7ee29a' : O.ust ? '#ffd24a' : '#ff9a4a');
  if (O.ruz) for (i = 0; i < 4 + O.ruz * 3; i++) { u = (O.sal * 1.1 + i * 0.37) % 1; P(g, u * (W + 60) - 30, (i * 71) % h, 14 + i % 3 * 6, 1, 'rgba(255,255,255,' + (0.28 * sin(u * Math.PI)).toFixed(2) + ')'); }
  aksam(g, O); if (O.og) { y = O.og === 4 ? (O.oge && O.oge.y < h / 2 ? O.oge.y + 70 : (O.oge ? O.oge.y : h / 2) - 70) : O.ogy; if (!O.bas || abs(O.py - y) > 26) bas(g, I.elSpr(), 92, y - 8 + sin(O.sal * 5) * 4); } g.restore();
}
function buyuk(g, O, q, x, y, a) { g.globalAlpha = max(0, a); if (q.k < 1) halka(g, x, y, 30, O.ust ? '#ffd24a' : 'rgba(255,255,255,.55)'); suruCiz(g, O, q.b, q.f, x, y, 1.15, true); martilar(g, O, x, y - 14, 3, 24); g.globalAlpha = 1; }
function tek(g, O) { if (O.sar && floor(O.sal * 16) % 2) return; I.tekneCiz(g, TX, O.ty + 4, false); }
function aksam(g, O) { if (O.q.saat === 2) P(g, 0, 0, W, A.boy(), 'rgba(48,24,72,.20)'); else if (O.q.saat === 0) P(g, 0, 0, W, A.boy(), 'rgba(255,206,130,.08)'); }
function bulunan(O) { return O.sl.filter(function (s) { return s.k >= 0.6; }); }

/* ---------- 2. aşama: ağ atma ---------- */
var UCUS = 0.6, ATIS = 6, SEK = { uz: { a: 19, b: 46 }, par: { r: 15, n: 5, d: 27 }, gir: { r: 29 } };
var ATKAL = { hamsi: 21, uskumru: 17, palamut: 13, levrek: 11, somon: 10, ton: 6 }, ATHIZ = { hamsi: 26, uskumru: 40, palamut: 48, levrek: 32, somon: 42, ton: 52 };
function icinde(tk, x, y, X, Y) { var S = SEK[tk], dx = x - X, dy = y - Y, i; if (tk === 'uz') return abs(dx) < S.a && abs(dy) < S.b; if (tk === 'gir') return mesafe(dx, dy) < S.r; for (i = 0; i < S.n; i++) if (mesafe(dx - (i - 2) * S.d, dy) < S.r) return true; return false; }
function sur2(O, f, n, i) { var h = A.boy(), s = { f: f, x: [70, 186, 80, 180][i % 4], y: [0.2, 0.34, 0.5, 0.62][i % 4] * (h - 60) + 20, a: rnd() * TAU, b: [], t: 1.6 + i * 1.8, w: rnd() * 9, g: 0, u: 0, st: 0, sp: 1.4 }, k; for (k = 0; k < n; k++) { var a = k * 2.4, r = 4 + Math.sqrt(k) * (f === 'ton' ? 16 : TUR[f].b > 25 ? 10.5 : f === 'uskumru' ? 9 : 7.6); s.b.push([cos(a) * r, sin(a) * r * 0.75, rnd() * 6]); } return s; }
function atKur(O) {
  O.tx = 128; O.ty = A.boy() - 42; O.at = 0; O.ag = []; O.tut = []; O.gr2 = O.q.agi || 'uz'; O.px = 128; O.py = A.boy() * 0.45; var G = O.q.gelen || {}, L0 = (G.suru || [{ k: 0.7 }, { k: 0.7 }]).filter(function (s) { return s.k >= 0.25; }); if (!L0.length) L0 = [{ k: 0 }];
  O.hak = ATIS + (G.ekat ? 1 : 0); O.sur = L0.map(function (s, i) { var f = s.f || O.q.sec(); return sur2(O, f, round(ATKAL[f] * (0.55 + 0.5 * s.k)), i); }); O.n0 = 0; O.hed = 0; O.sur.forEach(function (s) { O.n0 += s.b.length; O.hed += s.b.length * TUR[s.f].p; }); O.hed *= 0.9;
  O.og = O.q.ogren ? 1 : 0; if (O.og) O.ogs = ogSuru(O);
}
function ogSuru(O) { var s = sur2(O, O.sur[0].f, max(5, round(O.sur[0].b.length * 0.7)), 0); s.x = 128; s.y = A.boy() * 0.36; s.st = 2; s.sp = 0.78; s.g = 1; return s; }
function agAt(O, L0, a, kac) {                              /* ağ düştü: içindekileri al */
  var n = 0; L0.forEach(function (s) { s.b = s.b.filter(function (b) { var x = s.x + b[0] * s.sp, y = s.y + b[1] * s.sp; if (s.g < 0.4 || !icinde(O.gr2, x, y, a.x, a.y)) return true; n++; a.b.push([x, y, s.f, b[2]]); return false; }); if (kac && mesafe(s.x - a.x, s.y - a.y) < 96) { s.u = 1.3; s.st = 0; s.t = ara(3.4, 4.6); s.a = Math.atan2(s.y - a.y, s.x - a.x) + ara(-0.5, 0.5); } });
  I.damla(a.x, a.y, 14, 90); I.ses(n ? 'kapan' : 'vur'); if (n) { I.yaz(a.x, a.y - 30, '+' + n, n > 5); I.ses(n > 5 ? 'iri' : 'al'); } return n;
}
function atAdim(O, dt) {
  var h = A.boy(), i, a, n; if (O.og) return atOgren(O, dt);
  O.sur.forEach(function (s, i) {
    s.g = min(1, s.g + dt * 1.6); s.w += dt; s.t -= dt; s.u = max(0, s.u - dt);
    if (s.t <= 0) { s.st = (s.st + 1) % 3; s.t = s.st === 0 ? ara(3.4, 5.4) : s.st === 1 ? 0.9 : 2.7; if (s.st === 2) I.ses('dus'); }                /* gezer, toplanır, köpürür */
    s.sp += ((s.st ? 0.78 : 1.4) - s.sp) * min(1, dt * 3.4); s.a += sin(s.w * 0.9 + i * 2.2) * dt * 1.3; var v = ATHIZ[s.f] * (s.u ? 1.9 : [1, 0.4, 0.15][s.st]);
    s.x += cos(s.a) * v * dt; s.y += sin(s.a) * v * 0.75 * dt; if (s.x < 44 || s.x > W - 44) { s.a = Math.PI - s.a; s.x = kis(s.x, 44, W - 44); } if (s.y < 60 || s.y > h - 124) { s.a = -s.a; s.y = kis(s.y, 60, h - 124); }
  });
  for (i = O.ag.length - 1; i >= 0; i--) { a = O.ag[i]; var once = a.t; a.t += dt; if (once < UCUS && a.t >= UCUS) { n = agAt(O, O.sur, a, 1); a.b.forEach(function (b) { O.tut.push(b[2]); O.puan += TUR[b[2]].p; }); O.ipz = 1.3; O.ipz0 = n > 5 ? 'atiyi' : n ? 'ataz' : 'atbos'; } if (a.t > UCUS + 1.1) O.ag.splice(i, 1); }
  O.sur = O.sur.filter(function (s) { return s.b.length; }); O.ipz = max(0, (O.ipz || 0) - dt);
  ip(O, O.ipz ? O.ipz0 : O.sure - O.t < 11 ? 'dagil' : O.sur.some(function (s) { return s.st === 2; }) ? 'simdi' : O.sur.some(function (s) { return s.st === 1; }) ? 'topla' : 'bekle');
  if ((O.at >= O.hak || !O.sur.length) && !O.ag.length) O.t = O.sure; else if (O.t > O.sure - 0.05 && O.ag.length) O.t = O.sure - 0.05;
}
/* öğretme: 1 bas, 2 bırak, 3 köpürünce at */
function atOgren(O, dt) {
  var s = O.ogs, i, a, n; O.t = 0; s.w += dt; s.g = min(1, s.g + dt * 1.6);
  if (O.og < 3) { var us = O.bas && mesafe(kis(O.px, 14, W - 14) - s.x, yerY(O.py) - s.y) < 24; if (!O.ag.length) O.og = us ? 2 : 1; ip(O, O.ag.length ? 'o_ag' : O.og === 2 ? 'o_birak' : O.bas ? 'o_kaydir' : 'o_bas'); }
  else { s.t -= dt; if (s.t <= 0) { s.st = (s.st + 1) % 3; s.t = [2.2, 0.9, 3.4][s.st]; } s.sp += ((s.st ? 0.78 : 1.4) - s.sp) * min(1, dt * 3.4); s.x = 128 + sin(s.w * 0.7) * (s.st === 2 ? 0 : 1) * 40 * (s.st ? 0.5 : 1); ip(O, O.ag.length ? 'o_ag' : s.st === 2 ? 'o_simdi' : 'o_bekle'); }
  for (i = O.ag.length - 1; i >= 0; i--) { a = O.ag[i]; var once = a.t; a.t += dt; if (once < UCUS && a.t >= UCUS) a.n = agAt(O, [s], a, 0); if (a.t > UCUS + 1) { n = a.n; O.ag.splice(i, 1); if (O.og < 3) { O.og = n > 2 ? 3 : 1; O.ogs = ogSuru(O); if (O.og === 3) { O.ogs.st = 0; O.ogs.t = 2.4; } } else if (n > 2) { O.og = 0; O.ipz = 2.2; O.ipz0 = 'o_hazir'; O.at = 0; O.bas = false; if (O.q.ogrendi) O.q.ogrendi(); } else O.ogs = ogSuru(O); } }
}
function yerY(y) { return kis(y - 26, 40, A.boy() - 104); }        /* nişan parmağın üstünde durur, parmak kapatmaz */
function atBirak(O) {
  if (O.ag.length > (O.og ? 0 : 1) || (!O.og && O.at >= O.hak)) return; if (O.og && O.og < 3 && O.og !== 2) return; if (O.og === 3 && O.ogs.st !== 2) { I.ses('vur'); return; }   /* öğretirken yalnız doğru anda atılır */
  if (!O.og) O.at++; O.ag.push({ x: kis(O.px, 14, W - 14), y: yerY(O.py), t: 0, b: [] }); I.ses('cek');
}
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
  var i, a, u, x, y, L0 = O.og ? [O.ogs] : O.sur, n; g.drawImage(O.fon, 0, 0);
  L0.forEach(function (s) {
    if (s.st === 2) { for (i = 0; i < 12; i++) { a = i / 12 * TAU + O.sal * 0.8; var r = 26 + (i * 7 % 5) + sin(O.sal * 6 + i) * 2; P(g, s.x + cos(a) * r, s.y + sin(a) * r * 0.75, i % 3 ? 2 : 4, 2, 'rgba(255,255,255,.85)'); } }   /* köpüren su */
    g.globalAlpha = s.g; suruCiz(g, O, s.b, s.f, s.x, s.y, s.sp, cos(s.a) < 0); g.globalAlpha = 1; if (s.st) martilar(g, O, s.x, s.y - 14, s.st, 20);
  });
  for (i = 0; i < O.ag.length; i++) {
    a = O.ag[i]; u = a.t / UCUS; if (u < 1) continue; var k = 1 - kis((a.t - UCUS) / 1.1, 0, 1) * 0.55; sekil(g, O.gr2, a.x, a.y, '#ff9a5a', 'rgba(240,230,200,.16)', k); agor(g, O.gr2, a.x, a.y, k); a.b.forEach(function (b, j) { bas(g, I.balik(b[2], I.kareNo(j, 16)), a.x + (b[0] - a.x) * k, a.y + (b[1] - a.y) * k - abs(sin(a.t * 14 + j)) * 6, j % 2); });
  }
  I.tekneCiz(g, O.tx, O.ty + 4, false);
  for (i = 0; i < O.ag.length; i++) { a = O.ag[i]; u = a.t / UCUS; if (u >= 1) continue; x = O.tx - 4 + (a.x - O.tx + 4) * u; y = O.ty - 30 + (a.y - O.ty + 30) * u - sin(u * Math.PI) * 34; sekil(g, O.gr2, a.x, a.y, 'rgba(255,255,255,.5)'); sekil(g, O.gr2, x, y, '#ff9a5a', 'rgba(240,230,200,.22)', 0.15 + 0.85 * u); agor(g, O.gr2, x, y, 0.15 + 0.85 * u); }
  if (O.bas && !O.bit && (O.og || O.at < O.hak)) {              /* nişan: altında kaç balık olduğunu da yazar */
    x = kis(O.px, 14, W - 14); y = yerY(O.py); n = 0; L0.forEach(function (s) { s.b.forEach(function (b) { if (icinde(O.gr2, s.x + b[0] * s.sp, s.y + b[1] * s.sp, x, y)) n++; }); });
    sekil(g, O.gr2, x, y, n ? '#ffd24a' : '#ffffff', n ? 'rgba(255,210,74,.14)' : 'rgba(255,255,255,.06)'); if (n) bas(g, I.sayi('' + n, '#ffd24a'), x + 2, y - (O.gr2 === 'uz' ? SEK.uz.b : O.gr2 === 'gir' ? SEK.gir.r : SEK.par.r) - 10);
  }
  if (!O.og) for (i = 0; i < O.hak; i++) { x = W / 2 - (O.hak - 1) * 11 + i * 22; P(g, x - 8, A.boy() - 17, 16, 11, '#12344a'); P(g, x - 7, A.boy() - 16, 14, 9, i < O.at ? '#35566c' : '#ff9a5a'); if (i >= O.at) { P(g, x - 7, A.boy() - 16, 14, 2, '#ffc79a'); P(g, x - 2, A.boy() - 13, 4, 4, '#f6eed4'); } }
  aksam(g, O); if (O.og && !O.ag.length) { var s = O.ogs; if (O.og < 3 ? O.og === 1 : s.st === 2 && !O.bas) { if (!O.bas) sekil(g, O.gr2, s.x, s.y, '#ffd24a'); bas(g, I.elSpr(), s.x + 4, s.y + 26 + (sin(O.sal * 5) > 0 ? 0 : 8)); } }
}

/* ---------- 3. aşama: çekme ---------- */
var CEK = { hiz: 0.042, ger: 0.38, gev: 0.95, sal: 5.4 }, KUT = { uz: [78, 32], gir: [62, 40], par: [100, 26] };
function cekKur(O) {
  var T0 = (O.q.gelen && O.q.gelen.tut || []).slice(), n = T0.length, K, i; while (T0.length < 4) T0.push(O.q.sec()); O.gr2 = O.q.agi || 'uz'; K = KUT[O.gr2]; O.y = 0; O.ge = 0; O.n0 = T0.length; O.yir = []; O.kac = []; O.mar = null; O.sy = 6; O.sm = 3; O.kayip = 0; O.kopma = 0; O.pt0 = 0;
  var hk = min(9, O.n0);
  O.fl = T0.map(function (f, i) { O.pt0 += TUR[f].p; var u = L.hash(i, 3), v = L.hash(i, 7), a = i * 2.4, r = Math.sqrt((i + 0.5) / O.n0); return { f: f, z: v * 6, x: O.gr2 === 'gir' ? cos(a) * r * (K[0] - 16) : O.gr2 === 'par' ? (hk > 1 ? -92 + 184 * (i % hk) / (hk - 1) : 0) : (u * 2 - 1) * (K[0] - 18), y: O.gr2 === 'gir' ? sin(a) * r * (K[1] - 10) : O.gr2 === 'par' ? 20 + floor(i / hk) * 13 + (i % 2) * 6 : (v * 2 - 1) * (K[1] - 9), t: v < 0.5 }; });
  O.og = O.q.ogren ? 1 : 0;
}
function agMer(O) { var SU = A.su(), h = A.boy(), a = h - (O.gr2 === 'par' ? 104 : 74), b = SU + (O.gr2 === 'par' ? 22 : 46); return a + (b - a) * O.y; }
function dalgaK(O) { return sin(O.sal * TAU / CEK.sal) * (1 + 0.2 * (O.q.ruzgar || 0)); }
function yirtikAc(O) { var K = KUT[O.gr2], s = rnd() < 0.5 ? -1 : 1, x, y; if (O.gr2 === 'par') { var q = O.fl[floor(rnd() * O.fl.length)]; x = q.x; y = q.y; } else { x = s * ara(0.35, 0.78) * K[0]; y = ara(-0.2, 0.62) * K[1]; } if (O.yir.some(function (z) { return abs(z.x - x) < 34; })) x = -x || 40; O.yir.push({ x: x, y: y, t: 0, k: 1.7, n: 0 }); I.ses('vur'); }
function kacir(O, x, y) { for (var c = max(1, round(O.n0 / 17)); c > 0; c--) kac1(O, x, y + c * 5); }   /* dolu ağdan çok balık kaçar */
function kac1(O, x, y) { if (O.fl.length <= 1) return; var m = 0, i; for (i = 1; i < O.fl.length; i++) if (abs(O.fl[i].x - x) < abs(O.fl[m].x - x)) m = i; var q = O.fl.splice(m, 1)[0]; O.kayip++; O.kac.push({ f: q.f, x: 128 + x, y: agMer(O) + y, v: x < 0 ? -1 : 1, t: 0 }); I.ses('dus'); }
function cekDokun(O, x, y) {                                 /* önce yırtık ve martı, yoksa halat */
  var i, z, Y = agMer(O); O.tik = 0;
  for (i = O.yir.length - 1; i >= 0; i--) { z = O.yir[i]; if (mesafe(x - 128 - z.x, y - Y - z.y) < 30) { O.yir.splice(i, 1); O.tik = 1; O.yama = (O.yama | 0) + 1; I.ses('al'); I.damla(128 + z.x, Y + z.y, 8, 60); if (O.og === 3) { O.og = 0; O.ipz = 2.2; O.ipz0 = 'o_hazir'; O.sal2 = 0; if (O.q.ogrendi) O.q.ogrendi(); } return; } }
  if (O.mar && O.mar.t > 0 && mesafe(x - O.mar.x, y - O.mar.y) < 34) { O.mar.git = 1; O.tik = 1; I.ses('al'); }
}
function cekAdim(O, dt) {
  var i, z, sw = dalgaK(O), c = O.bas && !O.tik && !O.bit; O.cek = c; O.gz = (O.gz || 0) + (O.og ? 0 : dt); O.t = min(O.t, O.sure - 1); O.ipz = max(0, (O.ipz || 0) - dt);
  for (i = O.kac.length - 1; i >= 0; i--) { z = O.kac[i]; z.t += dt; z.x += z.v * 70 * dt; z.y += 14 * dt; if (z.t > 1.3) O.kac.splice(i, 1); }
  if (O.og === 1) { ip(O, 'o_tut'); if (c) { O.y += CEK.hiz * dt; O.ge = min(0.6, O.ge + dt * 0.2); if (O.y > 0.09) { O.og = 2; } } else O.ge = max(0, O.ge - dt); return; }
  if (O.og === 2) { if (c && !O.ogr) { O.ge = min(0.97, O.ge + dt * 0.45); O.y = min(0.2, O.y + CEK.hiz * dt); ip(O, O.ge > 0.76 ? 'gergin' : 'o_tut'); if (O.ge > 0.76) O.ogk = 1; } else { O.ge = max(0, O.ge - dt * CEK.gev); if (O.ogk) { O.ogr = 1; ip(O, 'o_gevse'); if (O.ge < 0.12) { O.og = 3; O.yir.push({ x: 40, y: 6, t: 0, k: 1e9, n: 0 }); I.ses('vur'); } } else ip(O, 'o_tut'); } return; }
  if (O.og === 3) { ip(O, O.gr2 === 'par' ? 'kanca' : 'yirtik'); O.ge = max(0, O.ge - dt * CEK.gev); O.yir[0].t += dt; return; }
  if (c) { O.y = min(1, O.y + CEK.hiz * (O.gr2 === 'gir' ? 0.94 : 1) * dt); O.ge += CEK.ger * (1 + 0.72 * sw) * (O.gr2 === 'gir' ? 1.1 : 1) * dt; if (O.ge >= 1) { O.ge = 0.5; O.kopma++; O.tik = 1; kacir(O, ara(-40, 40), 10); yirtikAc(O); I.ses('carp'); O.ipz = 1.8; O.ipz0 = 'koptu'; } }
  else O.ge = max(0, O.ge - CEK.gev * dt);
  O.sy -= dt; if (O.sy <= 0 && O.y < 0.93) { O.sy = ara(4.6, 7.4) - (O.q.ruzgar || 0) * 0.4; if (O.yir.length < 2) yirtikAc(O); }
  for (i = O.yir.length - 1; i >= 0; i--) { z = O.yir[i]; z.t += dt; if (z.t > z.k) { z.k += 1.1; z.n++; kacir(O, z.x, z.y); if (z.n > 4) O.yir.splice(i, 1); } }
  if (O.y > 0.55 && !O.mar) { O.sm -= dt; if (O.sm <= 0) O.mar = { x: W + 20, y: A.su() - 30, t: 0, a: 0 }; }
  z = O.mar; if (z) {
    if (z.git) { z.x += 130 * dt; z.y -= 90 * dt; if (z.x > W + 30) { O.mar = null; O.sm = ara(5, 7); } }
    else { z.t += dt; var hx = 128 + 46, hy = agMer(O) - 14, u = min(1, z.t / 1.3); z.x += (hx - z.x) * min(1, dt * 2.6); z.y += (hy - 12 + sin(z.t * 4) * 4 - z.y) * min(1, dt * 2.6); z.a += dt; if (z.a > 3.2) { z.a = 1.6; kacir(O, 46, -10); z.n = (z.n | 0) + 1; if (z.n > 1) z.git = 1; } }
  }
  ip(O, O.ipz ? O.ipz0 : O.ge > 0.72 && c ? 'gergin' : O.yir.length ? (O.gr2 === 'par' ? 'kanca' : 'yirtik') : O.mar && !O.mar.git && O.mar.a > 0.5 ? 'marti' : c ? 'cekiyor' : O.ge > 0.35 ? 'gevsiyor' : 'tut');
  if (O.y >= 1) { O.fl.forEach(function (q) { O.av.push({ f: q.f, k: 1 }); }); O.t = O.sure; } else if (O.gz > 80) O.t = O.sure;
}
function agRenk(k) { return k > 0.78 ? '#ff5a3c' : k > 0.55 ? '#ffc24a' : '#efe4c4'; }
function cekCiz(g, O) {
  var SU = A.su(), h = A.boy(), sw = dalgaK(O), Y = agMer(O), K = KUT[O.gr2], i, x, y, k, c = agRenk(O.ge), t = O.cek && O.ge > 0.6 ? sin(O.sal * 50) : 0, by = SU + 4 - sw * 4, ust = O.gr2 === 'par' ? 0 : -K[1]; g.drawImage(O.fon, 0, 0);
  function ip2(x0, y0, x1, y1) { var n = max(1, floor(Math.hypot(x1 - x0, y1 - y0) / 3)); for (var i = 0; i <= n; i++) P(g, x0 + (x1 - x0) * i / n + t * sin(i / n * Math.PI) * 2, y0 + (y1 - y0) * i / n, 2, 3, c); }
  var yb = Y + ust - min(16, max(4, (Y + ust - SU) * 0.35)); ip2(128, by - 12, 128, yb); ip2(128, yb, 128 - K[0] * 0.8, Y + ust); ip2(128, yb, 128 + K[0] * 0.8, Y + ust);
  I.tekneCiz(g, 128, by, false);
  if (O.gr2 === 'par') { for (x = -K[0]; x <= K[0]; x += 2) P(g, 128 + x, Y + abs(sin(x * 0.05)) * 2, 2, 2, '#efe4c4'); }
  else bas(g, torSpr(O.gr2), 128, Y);
  O.fl.forEach(function (q, j) { x = 128 + q.x; y = Y + q.y; if (O.gr2 === 'par') { P(g, x, Y + 2, 1, max(1, q.y - 6), '#cfe0e6'); } bas(g, I.balik(q.f, I.kareNo(q.z, 5)), x + sin(O.sal * 3 + q.z), y + cos(O.sal * 2.6 + q.z) * 1.4, q.t); });
  if (O.gr2 !== 'par') bas(g, torSpr(O.gr2 + '1'), 128, Y);
  O.kac.forEach(function (z) { g.globalAlpha = max(0, 1 - z.t / 1.3); bas(g, I.balik(z.f, I.kareNo(z.t * 5, 16)), z.x, z.y, z.v < 0); g.globalAlpha = 1; });
  O.yir.forEach(function (z) { x = 128 + z.x; y = Y + z.y; if (O.gr2 !== 'par') { P(g, x - 7, y - 6, 14, 12, '#0c3a56'); P(g, x - 9, y - 3, 18, 6, '#0c3a56'); P(g, x - 8, y - 7, 2, 4, '#f0e6c8'); P(g, x + 6, y - 8, 2, 5, '#f0e6c8'); P(g, x - 6, y + 5, 2, 4, '#f0e6c8'); P(g, x + 5, y + 5, 2, 3, '#f0e6c8'); } halka(g, x, y, 15 + (O.sal * 14 % 6), floor(O.sal * 6) % 2 ? '#ff5a3c' : '#ffd24a'); });
  if (O.mar) { z = O.mar; bas(g, martiSpr(floor(O.sal * 7) & 1), z.x, z.y, false); if (!z.git && z.a > 0.5) halka(g, z.x, z.y, 17 + (O.sal * 14 % 5), '#ffd24a'); } var z;
  for (i = 0; i < 26; i++) P(g, i * 10 + sin(O.sal * 1.8 + i) * 2, SU - sw * 3 + sin(O.sal * 2.2 + i * 0.8), 7, 1, 'rgba(226,246,252,.85)');
  gosterge(g, O, h); aksam(g, O);
  if (O.og) { if (O.og === 3) bas(g, I.elSpr(), 128 + O.yir[0].x + 2, Y + O.yir[0].y + 6 + (sin(O.sal * 6) > 0 ? 0 : 8)); else if (O.og === 1 ? !O.cek : !O.cek && !O.ogk) bas(g, I.elSpr(), 60, h * 0.56 + (sin(O.sal * 4) > -0.3 ? 0 : 9)); }
}
function gosterge(g, O, h) {                                 /* halatın gerginliği: yeşil, sarı, kırmızı */
  var x = 48, w = 160, y = h - 21, k = min(1, O.ge), r = O.ge > 0.78 && floor(O.sal * 8) % 2; P(g, x - 2, y - 2, w + 4, 15, r ? '#ff5a3c' : '#12344a'); P(g, x, y, w * 0.55, 11, '#2f7a52'); P(g, x + w * 0.55, y, w * 0.23, 11, '#9a7a24'); P(g, x + w * 0.78, y, w * 0.22, 11, '#8a3226');
  P(g, x, y + 2, w * k, 7, k > 0.78 ? '#ff6a4a' : k > 0.55 ? '#ffd24a' : '#7ee29a'); P(g, x, y + 2, w * k, 2, 'rgba(255,255,255,.35)'); P(g, x + w * k - 1, y - 3, 3, 17, '#ffffff');
}
function torSpr(tk) {                                        /* balık dolu ağ: arka yüz ve öndeki örgü ('1') */
  var on = tk.length > 3 || tk === 'uz1', t = on ? tk.slice(0, -1) : tk, K = KUT[t]; return L.sprite('sf|tor' + tk, function (b) {
    var a = K[0], h = K[1], x, y; for (y = -h; y <= h; y++) for (x = -a; x <= a; x++) { var ic = t === 'gir' ? x * x / (a * a) + y * y / (h * h) <= 1 || (y < 0 && y > -h && abs(x) < a * (0.72 + 0.28 * (1 + y / h))) : abs(x) <= a - max(0, y - h * 0.4) * 0.5; if (!ic) continue; if (!on) { b.set(x, y, '#0e3c58', 0.45); continue; } if ((x + y + 800) % 8 === 0 || (x - y + 800) % 8 === 0) b.set(x, y, '#f0e6c8', 0.8); }
    if (on) { b.rect(-a, -h - 1, a * 2 + 1, 2, '#c9a35c'); for (x = -a; x <= a - 4; x += 14) { b.rect(x, -h - 5, 6, 5, '#ff7a4a'); b.rect(x, -h - 5, 6, 1, '#ffc79a'); } if (t !== 'gir') for (x = -a + 12; x <= a - 14; x += 12) b.rect(x, h - 1, 4, 3, '#8a93a0'); }
  });
}
function cekPuan(O) { return O.fl.reduce(function (t, q) { return t + TUR[q.f].p; }, 0); }

/* ---------- kayıt: EK ---------- */
A.EK.sur = { sure: 90, gec: function (O) { O.og = 0; O.oy = max(O.oy, 200); O.ust = 0; }, kur: surKur, adim: surAdim, ciz: surCiz, skor: function (O) { return O.sl.reduce(function (t, s) { return t + s.k; }, 0) / 3.8 - O.carp * 0.03; },
  hud: function (O) { return O.og ? ['hdOg', { a: O.og, b: 4 }, '', 0, O.og / 4] : ['hdSur', { n: bulunan(O).length, m: O.sl.length }, 'hdYol', { n: max(0, round((SON - O.yol) / 4)) }, O.yol / SON]; },
  ozet: function (O) { return { n: bulunan(O).length, m: O.sl.length, c: O.carp, f: bulunan(O).map(function (s) { return s.f; }) }; }, cikti: function (O) { return { suru: O.sl.map(function (s) { return { f: s.f, k: s.k }; }), ekat: O.can.al ? 1 : 0 }; },
  el: function (g, O, t) { O.ty = O.py = A.boy() * 0.24 + sin(t * 1.6) * 34; return [96, O.py]; } };
A.EK.at = { sure: 75, gec: function (O) { O.og = 0; O.at = 0; O.ag = []; O.bas = false; }, kur: atKur, adim: atAdim, ciz: atCiz, birak: atBirak, skor: function (O) { return O.puan / max(1, O.hed); },
  hud: function (O) { return O.og ? ['hdOg', { a: O.og, b: 3 }, '', 0, O.og / 3] : ['hdAg', { n: O.tut.length, m: O.n0 }, 'hdAt', { n: O.hak - O.at }, O.at / O.hak]; },
  ozet: function (O) { return { n: O.tut.length, m: O.n0, c: O.at }; }, cikti: function (O) { return { tut: O.tut.slice(0, 110) }; },
  el: function (g, O, t) { var s = O.sur[0], b = t % 2 < 1.3; s.x = 128; s.y = A.boy() * 0.24; s.sp = 0.7; s.st = 2; s.t = 2.7; s.g = 1; if (b) sekil(g, O.gr2, s.x, s.y, '#ffd24a', 'rgba(255,210,74,.12)'); return [s.x + 4, s.y + 26 + (b ? 0 : 8)]; } };
A.EK.cek = { sure: 80, gec: function (O) { O.og = 0; O.yir = []; }, yan: 1, son: 1, kur: cekKur, adim: cekAdim, ciz: cekCiz, dokun: cekDokun, birak: function (O) { O.tik = 0; }, skor: function (O) { return O.y >= 1 ? cekPuan(O) / (O.pt0 * 0.96) : cekPuan(O) / O.pt0 * O.y * 0.8; },
  bitir: function (O) { if (O.y < 1) { var n = floor(O.fl.length * O.y * 0.8); O.fl.slice(0, n).forEach(function (q) { O.av.push({ f: q.f, k: 1 }); }); } },
  hud: function (O) { return O.og ? ['hdOg', { a: O.og, b: 3 }, '', 0, O.og / 3] : ['hdAg', { n: O.fl.length, m: O.n0 }, 'hdDer', { n: max(0, Math.ceil((1 - O.y) * (O.q.derin || 30))) }, O.y]; },
  ozet: function (O) { return { n: O.av.length, m: O.n0, c: O.kopma }; }, cikti: function () { return {}; },
  el: function (g, O, t) { return [128, A.boy() * 0.34 + (sin(t * 3) > -0.4 ? 0 : 9)]; } };
/* anlatım kartının küçük resimleri (52×40) */
A.ikon = function (g, ad, q) {
  g.imageSmoothingEnabled = false; var c = ['#2f8aa8', '#1d6484'], y; P(g, 0, 0, 52, 40, c[0]); P(g, 0, 26, 52, 14, c[1]); var O = { sal: 0.35, q: {} };
  if (ad === 'suru') { [[-9, 4], [6, 1], [-1, 9], [12, 9]].forEach(function (k) { bas(g, I.golge('hamsi', 0), 24 + k[0], 25 + k[1], true); }); bas(g, martiSpr(0), 17, 12); bas(g, martiSpr(1), 37, 9); }
  else if (ad === 'engel') { var t = (YOL[q.yer] || YOL.koy).t[0]; if (t === 'dalga') { g.save(); g.translate(28, 20); engCiz(g, O, { t: t, y: 0, f: 0 }, 0); g.restore(); } else bas(g, kayaSpr(t, 0), 26, 26); }
  else if (ad === 'yuzen') { halka(g, 26, 21, 16, '#ffd24a'); bas(g, yuzenSpr(), 26, 22); }
  else if (ad === 'kopur') { for (y = 0; y < 12; y++) P(g, 26 + cos(y / 12 * TAU) * 20, 20 + sin(y / 12 * TAU) * 14, 3, 2, '#ffffff'); [[-6, -3], [5, -1], [-1, 4], [8, 6], [-9, 5]].forEach(function (k) { bas(g, I.golge('hamsi', 0), 26 + k[0], 20 + k[1], true); }); }
  else if (ad === 'nisan') { g.save(); g.translate(26, 0); halka(g, 0, 15, 13, '#ffd24a'); g.restore(); bas(g, I.elSpr(), 28, 16); }
  else if (ad === 'tut') { for (y = 0; y < 26; y++) P(g, 14, y, 2, 1, '#efe4c4'); P(g, 6, 26, 18, 10, '#c98a4a'); P(g, 6, 26, 18, 2, '#ff7a4a'); bas(g, I.elSpr(), 38, 12); }
  else if (ad === 'halat') { for (y = 0; y < 40; y++) P(g, 13 + (y % 6 < 3 ? 1 : 0), y, 3, 1, '#ff5a3c'); P(g, 24, 15, 24, 9, '#12344a'); P(g, 25, 16, 12, 7, '#2f7a52'); P(g, 37, 16, 5, 7, '#9a7a24'); P(g, 42, 16, 5, 7, '#ff5a3c'); }
  else if (ad === 'yirtik') { for (y = 0; y < 40; y += 1) for (var x = 0; x < 52; x++) if ((x + y) % 8 === 0 || (x - y + 80) % 8 === 0) P(g, x, y, 1, 1, '#f0e6c8'); P(g, 17, 13, 18, 14, '#0c3a56'); P(g, 14, 17, 24, 6, '#0c3a56'); halka(g, 26, 20, 17, '#ffd24a'); }
};
A.sefer = { YOL: YOL, ENG: ENG, SEK: SEK, CEK: CEK, SON: SON, BX: BX, BUY: BUY, yolY: yolY, suruY: suruY, simdiki: simdiki, agMer: agMer };
})();
