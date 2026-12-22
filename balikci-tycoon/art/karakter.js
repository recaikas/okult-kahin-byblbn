/* =====================================================================
   HAMSİ KOYU — ince piksel: KARAKTER (sanatçı dosyası)
   drawPerson (oyuncu, işçiler, müşteriler, özel müşteriler, hikâye karakterleri, müdürler, kahraman portresi),
   drawEmote (duygu balonu), drawCat (kedi).

   ORANLAR (ince piksel, K = 2; çapa (0,0) = ayak ortası, orta çizgi -1 ile 0 arası)
     kafa 12×14 (x -6..5), gövde 16×18 (x -8..7), kol 4 px, bacak 6×14, toplam ~46 px (saç dahil).
     Klasik drawPerson'ın her ölçüsü 2 katı; uzun boy +8, kısa boy -4 ince piksel.
   ÖNBELLEK
     Kıyafet anahtarı: o'nun kendi alanları (face/mood/walk hariç) sırayla birleştirilir (for-in, ~1 µs).
     Kıyafet başına 5 duruş (yürüme A / geçiş / yürüme B / duruş / nefes) × 4 kol (serbest / taşıma / iş 2 kare)
     × 2 yön × 4 yüz ifadesi = 160 yuva; yalnız görülen yuvalar kurulur. Kendi önbelleğimiz (ortak L.sprite'ı
     şişirip arka planı sildirmesin diye).
   ===================================================================== */
(function () {
'use strict';
var HKA = window.HKA = window.HKA || {};
var L = HKA.lib;
if (!L) return;
var G = function () { return window.HKG; };
var lite = L.lite, dark = L.dark, mix = L.mix;

var CRE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
function col(v, d) { return (typeof v === 'string' && CRE.test(v)) ? v : d; }

/* ---------------- oyun köprüsü (tembel) ---------------- */
var gShadow = null, gStack = null, WALK = null, ANIM = null, PAL = null;
function init() {
  if (gShadow) return;
  var H = G();
  gShadow = H.shadow || H.v('shadow'); gStack = H.drawStack || H.v('drawStack');   /* köprü alanı (mimar, v2.13) */
  WALK = H.WALK; ANIM = H.ANIM; PAL = H.PAL;
}

/* ---------------- önbellek ---------------- */
/* v2.29: iki kuşak × 90 kıyafet (eskiden 600'e dek birikirdi: her biri 10+ küçük tuval, telefonda bellek ve ısı).
   Ekrandaki herkes (≤40 müşteri + personel) canlı kuşakta kalır; oyuncu ve personel çizimi artık hiç atılmaz. */
var OUT = new Map(), OUT0 = new Map(), OUT_MAX = 90, builds = 0;
function okey(o) {
  if (o._k) return o._k;                               /* sabit kıyafet: anahtar hazır */
  var s = '';
  for (var k in o) {
    if (k === 'face' || k === 'mood' || k === 'walk' || k === 'wave') continue;
    var v = o[k];
    if (v === undefined || v === null) continue;
    s += k + ':' + v + ';';
  }
  if (o._k === '') o._k = s;
  return s;
}
function outfitSlots(o) {
  var key = okey(o), e = OUT.get(key);
  if (!e) {
    e = OUT0.get(key) || new Array(160);
    if (OUT.size >= OUT_MAX) { OUT0 = OUT; OUT = new Map(); }
    OUT.set(key, e);
  }
  return e;
}
var CATS = new Map(), EMO = new Map();
HKA.onReset(function () { OUT.clear(); OUT0.clear(); CATS.clear(); EMO.clear(); gShadow = null; });

/* =====================================================================
   KİŞİ SPRITE'I
   pose: 0 yürüme A (sol bacak adımda), 1 geçiş, 2 yürüme B, 3 duruş, 4 duruş-nefes (üst gövde 1 px yukarı)
   arm : 0 serbest, 1 taşıma/tutma, 2-3 iş (eğilme + 2 kare el hareketi)
   fx  : 1 sağa, -1 sola bakar.  mood: 0 yok, 1 kızgın, 2 düz, 3 mutlu
   ===================================================================== */
function build(o, pose, arm, fx, mood, wave) {
  var b = L.buf();
  var coat = col(o.coat, PAL.indigo), coat2 = col(o.coat2, coat);
  var skin = col(o.skin, PAL.skin[0]), hair = col(o.hair, PAL.hair[0]);
  var pants = col(o.pants, '#2b3a45'), boot = col(o.boot, '#1a2830'), bootTop = col(o.bootTop, '#2f4450');
  if (o.mask) skin = col(o.mask, '#c62828');           /* v2.25: tam maske — baş ve eller maske renginde (ten görünmez) */
  var skL = lite(skin, 0.2), skS = dark(skin, 0.2), skD = dark(skin, 0.36);
  var hrL = lite(hair, 0.3), hrD = dark(hair, 0.3);
  var H2 = o.tall ? 8 : o.short ? -4 : 0;
  var ub = pose === 4 ? -1 : 0;
  var wk = arm >= 2, wf = arm === 3 ? 1 : 0;
  var lean = wk ? fx * 2 : 0;                         /* gövde eğilmesi (ince px, yönlü) */
  var L2 = wk ? 2 : 0;                                /* aynı eğilme, sağa bakış koordinatında */
  var hx = wk ? fx : 0, c = wk ? 1 : 0;               /* kafa 1 px öne */
  var Wk = pose === 0 ? WALK[0] : pose === 2 ? WALK[2] : null;
  var fl = Wk ? Wk.fl : 0, bl = Wk ? Wk.bl : 0, fa = Wk ? Wk.fa : 0, ba = Wk ? Wk.ba : 0;
  var TT = -30 - H2 + ub, TB = -13 - H2 + ub, HY = -44 - H2 + ub;
  var belly = !!o.belly, bo = belly ? 2 : 0;

  function r(x, y, w, h, cc) { b.rect(x, y, w, h, cc); }
  function p(x, y, cc) { b.set(x, y, cc); }
  function X(x, w) { return fx > 0 ? x : -x - (w || 1); }   /* yöne bağlı ayna (sağa bakış koordinatı → gerçek) */
  function rf(x, y, w, h, cc) { b.rect(X(x, w), y, w, h, cc); }
  function pf(x, y, cc) { b.set(X(x, 1), y, cc); }
  function ell(cx, cy, rx, ry, f) {                   /* gölgeli elips: f(nx, ny) → renk; nx,ny -1..1 */
    for (var y = -ry; y <= ry; y++) for (var x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx + 0.35) + (y * y) / (ry * ry + 0.35) > 1) continue;
      var cc = f(x / (rx || 1), y / (ry || 1), x, y); if (cc) b.set(cx + x, cy + y, cc);
    }
  }
  function ellF(cx, cy, rx, ry, f) {                  /* yöne bağlı elips (cx sağa bakış koordinatı) */
    var X0 = fx > 0 ? cx : -cx - 1;
    for (var y = -ry; y <= ry; y++) for (var x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx + 0.35) + (y * y) / (ry * ry + 0.35) > 1) continue;
      var cc = f(x / (rx || 1), y / (ry || 1), x, y); if (cc) b.set(X0 + x, cy + y, cc);
    }
  }
  function shd(base) {                                /* ışık sol üstten: 3 ton */
    var l = lite(base, 0.24), d = dark(base, 0.26);
    return function (nx, ny) { var s = nx * 0.75 + ny * 0.65; return s < -0.55 ? l : s > 0.5 ? d : base; };
  }

  /* ---------- pelerin (en arkada) ---------- */
  if (o.cape) {
    var cp = col(o.cape, '#6a2a2a'), cpD = dark(cp, 0.25), cpL = lite(cp, 0.2);
    for (var cy = TT - 1; cy <= TT + 26; cy++) {
      var t = (cy - TT) / 26, hw = Math.round(10 + t * 3);
      for (var cx = -hw; cx < hw; cx++) p(cx + lean, cy, cx > hw - 4 ? cpD : cx < -hw + 2 ? cpL : cp);
    }
    r(-9 + lean, TT - 1, 18, 1, cpL);
    r(-11 + lean, TT + 18, 1, 8, cpD); r(9 + lean, TT + 18, 1, 8, dark(cp, 0.4));    /* kıvrımlar */
  }
  /* ---------- sırt küfesi / gitar (gövdenin arkasında) ---------- */
  if (o.kufe) {
    var kW = '#9a7340', kL = '#c9a15e', kD = '#7a5a30';
    for (var ky = 0; ky < 19; ky++) for (var kx = 0; kx < 10; kx++) {
      var kc = ky % 4 === 3 ? kD : (kx + (ky >> 2)) % 3 === 0 ? kL : kW;
      if (kx === 9) kc = dark(kc, 0.18);
      pf(-18 + L2 + kx, TT - 4 + ky, kc);
    }
    rf(-19 + L2, TT - 5, 12, 2, kL); rf(-19 + L2, TT - 5, 12, 1, lite(kL, 0.25));
  }
  if (o.guitar) {
    var gc = col(o.guitar, '#b5652a'), gs = shd(gc);
    rf(-13 + L2, TT - 13, 2, 22, '#5a3a1a'); rf(-13 + L2, TT - 13, 1, 22, '#7a5230');
    rf(-14 + L2, TT - 16, 4, 3, '#3a2410'); pf(-15 + L2, TT - 15, '#cfd8de'); pf(-10 + L2, TT - 14, '#cfd8de');
    ellF(-15 + L2, TT + 8, 4, 3, gs); ellF(-15 + L2, TT + 15, 5, 5, gs);
    rf(-16 + L2, TT + 12, 2, 2, '#2a1a0a');
    rf(-17 + L2, TT + 17, 5, 1, '#3a2410');
  }

  /* v2.29.1 — YOLCU EŞYALARI: sirt (arkada), on (göğüste), el (öndeki elde), kol (yanda sarkan), bas (başta). Renk: elC. */
  var eC = col(o.elC, coat2);
  if (o.sirt === 'kanat') {                           /* kelebek kanadı */
    var kn1 = function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.72 ? '#2a2430' : d < 0.12 ? '#fff4c8' : ny < 0 ? lite(eC, 0.12) : dark(eC, 0.1); };
    ell(-15, TT + 1, 7, 9, kn1); ell(14, TT + 1, 7, 9, kn1); ell(-13, TT + 14, 5, 6, kn1); ell(12, TT + 14, 5, 6, kn1);
  } else if (o.sirt === 'surf') {                     /* sörf tahtası */
    ellF(-9, TT, 6, 25, function (nx, ny, x) { return x === 0 || x === 1 ? '#f4f0e6' : Math.abs(ny) < 0.12 ? dark(eC, 0.3) : nx < -0.5 ? lite(eC, 0.25) : nx > 0.5 ? dark(eC, 0.25) : eC; });
  } else if (o.sirt === 'olta') {                     /* omuzda olta, ucunda küçük balık */
    for (var oi = 0; oi < 42; oi++) { pf(-5 - Math.round(oi * 0.32), TT + 14 - oi, oi < 9 ? '#3a2414' : '#a8743a'); pf(-4 - Math.round(oi * 0.32), TT + 14 - oi, oi < 9 ? '#5a3a20' : '#7a5228'); }
    for (var oj = 0; oj < 13; oj++) pf(-19, TT - 27 + oj, '#dfe8ec');
    rf(-20, TT - 14, 3, 5, '#9fb8c8'); rf(-20, TT - 14, 1, 5, '#dbe8f0'); rf(-21, TT - 9, 5, 1, '#6f8a9a'); pf(-18, TT - 13, '#1a1a1a');
  } else if (o.sirt === 'valiz') {                    /* tekerlekli valiz */
    rf(-21, -26, 1, 10, '#8a98a2'); rf(-16, -26, 1, 10, '#5a666e'); rf(-21, -27, 6, 2, '#2a2a30');
    rf(-24, -17, 12, 15, eC); rf(-24, -17, 12, 1, lite(eC, 0.3)); rf(-24, -17, 1, 15, lite(eC, 0.2)); rf(-14, -16, 2, 14, dark(eC, 0.25));
    rf(-24, -12, 12, 1, dark(eC, 0.3)); rf(-24, -7, 12, 1, dark(eC, 0.3)); rf(-20, -14, 3, 2, '#fff1c9'); rf(-17, -10, 3, 2, '#e05a4a');
    rf(-23, -2, 3, 2, '#1a1a1a'); rf(-15, -2, 3, 2, '#1a1a1a');
  } else if (o.sirt === 'kontrbas') {                 /* v2.29.3: sırtta kontrbas */
    var kbs = shd('#a8562a');
    rf(-12, TT - 24, 3, 28, '#3a2010'); rf(-12, TT - 24, 1, 28, '#6a4424'); rf(-14, TT - 28, 6, 4, '#5a3218'); pf(-15, TT - 27, '#e6be59'); pf(-8, TT - 26, '#e6be59');
    ellF(-12, TT + 6, 8, 7, kbs); ellF(-12, TT + 19, 10, 9, kbs); rf(-15, TT + 11, 2, 5, '#3a1a0a'); rf(-9, TT + 11, 2, 5, '#3a1a0a');
    rf(-12, TT - 20, 1, 38, '#f0e6cc'); rf(-10, TT - 20, 1, 38, '#f0e6cc'); rf(-14, TT + 20, 7, 1, '#2a1408');
  } else if (o.sirt === 'kamp') {                     /* kamp çantası, üstte dürülü mat, altta tencere */
    rf(-21, TT - 6, 13, 23, eC); rf(-21, TT - 6, 1, 23, lite(eC, 0.25)); rf(-10, TT - 5, 2, 22, dark(eC, 0.25)); rf(-21, TT + 2, 13, 1, dark(eC, 0.3)); rf(-19, TT + 7, 8, 7, dark(eC, 0.12)); rf(-19, TT + 7, 8, 1, lite(eC, 0.2));
    rf(-23, TT - 13, 16, 7, '#5a8a5a'); rf(-23, TT - 13, 16, 2, '#7aae76'); ellF(-22, TT - 10, 3, 3, function (nx, ny) { return nx * nx + ny * ny < 0.3 ? '#3a5a3a' : '#8ac088'; }); rf(-14, TT - 13, 2, 7, '#3a2a1c');
    rf(-20, TT + 17, 7, 4, '#9aa4ac'); rf(-20, TT + 17, 7, 1, '#d8e0e4');
  } else if (o.sirt === 'kayak') {                    /* bir çift kayak ve batonlar */
    rf(-16, TT - 24, 3, 46, eC); rf(-16, TT - 24, 1, 46, lite(eC, 0.35)); rf(-15, TT - 27, 2, 3, eC); rf(-11, TT - 22, 3, 46, dark(eC, 0.15)); rf(-10, TT - 25, 2, 3, dark(eC, 0.15));
    rf(-17, TT - 4, 10, 2, '#2a2a30'); rf(-17, TT + 10, 10, 2, '#2a2a30'); rf(-20, TT - 16, 1, 36, '#c8d0d6'); rf(-22, TT + 16, 5, 1, '#2a2a30');
  } else if (o.sirt === 'kurye') {                    /* kurye kutusu */
    rf(-25, TT - 7, 17, 19, eC); rf(-25, TT - 7, 17, 2, lite(eC, 0.35)); rf(-25, TT - 7, 1, 19, lite(eC, 0.2)); rf(-10, TT - 5, 2, 17, dark(eC, 0.28)); rf(-25, TT + 9, 17, 2, '#f4f0e6');
    rf(-21, TT - 1, 2, 2, '#f8f4ea'); rf(-15, TT - 1, 2, 2, '#f8f4ea'); rf(-21, TT + 4, 8, 1, '#f8f4ea'); pf(-22, TT + 3, '#f8f4ea'); pf(-13, TT + 3, '#f8f4ea');
  } else if (o.sirt === 'kuyruk') {                   /* tilki kuyruğu */
    ellF(-11, -13, 6, 5, shd('#e0762a')); ellF(-16, -19, 5, 6, shd('#e0762a')); ellF(-18, -26, 3, 4, shd('#fff2dc'));
  } else if (o.sirt === 'yuzgec') {                   /* hamsi maskotu: kuyruk yüzgeci */
    for (var yz = 0; yz < 9; yz++) { rf(-10 - yz, -12 - yz, 2, 3 + yz, yz % 3 ? '#5a7f9c' : '#466880'); rf(-10 - yz, -9 + (yz >> 1), 2, 3 + (yz >> 1), yz % 3 ? '#4f7390' : '#3f6078'); }
  } else if (o.sirt === 'dikenli') {                  /* v2.29.3 (3. parti): dinozor kuyruğu ve sırt dikenleri */
    for (var dk = 0; dk < 5; dk++) { rf(-11 - (dk & 1), TT + 1 + dk * 5, 4, 3, '#ffb03a'); rf(-13 - (dk & 1), TT + 2 + dk * 5, 2, 1, '#e08a1e'); }
    for (var dq = 0; dq < 12; dq++) { rf(-9 - dq, -11 + (dq >> 1), 2, 7 - (dq >> 1), dq % 4 === 3 ? '#3a8a3e' : '#5ab052'); }
  } else if (o.sirt === 'arikanat') {
    var ak1 = function (nx, ny) { return nx * nx + ny * ny > 0.66 ? '#9fb8c4' : ny < -0.2 ? '#ffffff' : '#dcecf4'; }; ell(-13, TT + 3, 7, 9, ak1); ell(12, TT + 3, 7, 9, ak1);
  } else if (o.sirt === 'kabuk') {                    /* kaplumbağa kabuğu */
    ellF(-9, TT + 9, 10, 13, function (nx, ny, x, y) { var d = nx * nx + ny * ny; return d > 0.8 ? '#d8b868' : (x + y * 2 + 60) % 9 < 1 || (y - x * 2 + 60) % 11 < 1 ? '#2f5a2a' : nx + ny < -0.4 ? '#7ab858' : '#4f8a3e'; });
  } else if (o.sirt === 'salyangoz') {
    ellF(-11, TT + 8, 12, 12, function (nx, ny) { var d = Math.sqrt(nx * nx + ny * ny), an = Math.atan2(ny, nx) / 6.283; var k = (d * 2.6 + an + 4) % 1; return k < 0.22 ? '#7a4420' : nx + ny < -0.3 ? '#f0c088' : '#d89a58'; }); rf(-20, -5, 14, 4, '#e8d0a0'); rf(-23, -3, 5, 2, '#d8bc88');
  } else if (o.sirt === 'paspas') {
    for (var pk = 0; pk < 44; pk++) rf(-9 - Math.round(pk * 0.12), TT + 18 - pk, 2, 1, pk & 8 ? '#c89a5a' : '#b0824a'); for (var pk2 = 0; pk2 < 7; pk2++) rf(-19 + pk2 * 2, TT - 34 + (pk2 % 3), 2, 9 - (pk2 % 3), pk2 & 1 ? '#f4f0e6' : '#cfd8dc'); rf(-18, TT - 28, 10, 2, '#3f8ab8');
  } else if (o.sirt === 'merdiven') {
    rf(-18, TT - 26, 2, 48, '#c99a5a'); rf(-18, TT - 26, 1, 48, '#e8c890'); rf(-9, TT - 26, 2, 48, '#a8743a'); for (var md = 0; md < 8; md++) rf(-16, TT - 22 + md * 6, 7, 2, md & 1 ? '#c99a5a' : '#b88a4a');
  } else if (o.sirt === 'hali') {                     /* omuzda dürülü halı */
    rf(-16, TT - 22, 9, 42, '#a8242c'); rf(-16, TT - 22, 1, 42, '#d8565a'); rf(-9, TT - 22, 2, 42, '#7a141c'); for (var hl2 = 0; hl2 < 6; hl2++) { rf(-14, TT - 18 + hl2 * 7, 5, 1, '#f4e0b0'); rf(-13, TT - 16 + hl2 * 7, 3, 3, hl2 & 1 ? '#2a4c7d' : '#ffc94a'); }
    ellF(-12, TT - 22, 4, 3, function (nx, ny) { var d = nx * nx + ny * ny; return d < 0.15 ? '#3a0a10' : d < 0.5 ? '#f4e0b0' : '#a8242c'; }); rf(-16, TT + 20, 9, 2, '#f4e9d2');
  } else if (o.sirt === 'kurek') {
    for (var kr2 = 0; kr2 < 2; kr2++) { var kx = -13 - kr2 * 5; rf(kx, TT - 14, 2, 38, kr2 ? '#a8743a' : '#c99a5a'); rf(kx - 1, TT - 30, 4, 16, eC); rf(kx - 1, TT - 30, 1, 16, lite(eC, 0.35)); rf(kx - 1, TT - 24, 4, 2, '#f4f0e6'); }
  } else if (o.sirt === 'ok') {                       /* sadak, oklar ve yay */
    rf(-14, TT - 1, 7, 18, '#7a4e2a'); rf(-14, TT - 1, 1, 18, '#a8743a'); rf(-14, TT + 3, 7, 2, '#c9952f'); for (var ok2 = 0; ok2 < 3; ok2++) { rf(-13 + ok2 * 2, TT - 9 - (ok2 & 1) * 2, 1, 9, '#e8d8a8'); rf(-14 + ok2 * 2, TT - 12 - (ok2 & 1) * 2, 3, 4, ['#e0403a', '#f4f0e6', '#3f7ab8'][ok2]); }
    for (var yy2 = -20; yy2 <= 20; yy2++) { var yb = Math.round((1 - yy2 * yy2 / 400) * 7); rf(-17 - yb, TT + 4 + yy2, 2, 1, yy2 > -3 && yy2 < 4 ? '#3a2414' : '#8a5a32'); pf(-16, TT + 4 + yy2, '#f4f0e6'); }
  } else if (o.sirt === 'ibrik') {                    /* şerbetçinin sırtındaki pirinç güğüm */
    ellF(-14, TT + 7, 8, 10, shd('#e0a830')); rf(-17, TT - 8, 7, 7, '#c9952f'); rf(-17, TT - 8, 1, 7, '#fff0a8'); rf(-19, TT - 10, 11, 3, '#f0c850'); ellF(-14, TT - 13, 2, 3, shd('#ffd24a')); for (var ib = 0; ib < 9; ib++) rf(-20 - (ib >> 1), TT + 3 - ib, 2, 2, '#c9952f'); rf(-20, TT + 7, 13, 1, '#a87a1c'); rf(-21, TT + 11, 13, 1, '#a87a1c');
  } else if (o.sirt === 'pazar') {                    /* tekerlekli pazar arabası */
    for (var pz = 0; pz < 14; pz++) rf(-10 - (pz >> 1), -29 + pz, 2, 1, '#8a929a'); rf(-25, -20, 14, 16, eC); rf(-25, -20, 14, 1, lite(eC, 0.3)); for (var pz2 = 0; pz2 < 4; pz2++) { rf(-25 + pz2 * 4, -20, 1, 16, dark(eC, 0.2)); } rf(-25, -14, 14, 1, dark(eC, 0.2)); rf(-25, -9, 14, 1, dark(eC, 0.2));
    rf(-24, -26, 3, 7, '#4a9a3e'); rf(-26, -28, 4, 4, '#6abc52'); rf(-19, -24, 4, 5, '#e8952e'); rf(-15, -23, 3, 4, '#d8342a'); ellF(-22, -3, 3, 3, shd('#2a2a30')); ellF(-14, -3, 3, 3, shd('#2a2a30'));
  } else if (o.sirt === 'golf') {                  /* 5. parti */
    rf(-19, TT - 2, 9, 24, eC); rf(-19, TT - 2, 2, 24, lite(eC, 0.35)); rf(-12, TT - 2, 2, 24, dark(eC, 0.3)); rf(-20, TT - 3, 11, 2, '#f4f0e6'); rf(-19, TT + 12, 9, 2, '#f4f0e6'); [[-19, -16, '#c8d0d6'], [-15, -20, '#e8b030'], [-11, -14, '#c8d0d6']].forEach(function (q, qi) { rf(q[0], TT + q[1], 1, -q[1] - 2, '#e8eef2'); rf(q[0] - (qi === 1 ? 2 : 0), TT + q[1] - 3, 4, 4, q[2]); });
  } else if (o.sirt === 'orkestra') {
    ellF(-12, TT + 7, 11, 11, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.78 ? '#c8202a' : d > 0.68 ? '#ffd24a' : nx + ny < -0.5 ? '#ffffff' : '#f0e8d4'; }); rf(-15, TT + 5, 6, 4, '#c8202a'); rf(-21, TT - 12, 13, 2, '#ffd24a'); rf(-20, TT - 14, 11, 1, '#fff0a8'); rf(-15, TT - 11, 2, 8, '#8a949c'); rf(7, TT + 12, 13, 4, '#ffd24a'); rf(7, TT + 12, 13, 1, '#fff0a8'); rf(19, TT + 9, 3, 10, '#e8b030'); rf(9, TT + 9, 2, 3, '#c08a24'); rf(12, TT + 9, 2, 3, '#c08a24'); rf(15, TT + 9, 2, 3, '#c08a24');
  } else if (o.sirt === 'ugur') {                     /* 4. parti: uğur böceği kabuğu */
    var ug = function (nx, ny, x, y) { return nx * nx + ny * ny > 0.85 ? '#7a1010' : (x > -4 && x < 0 && y > -7 && y < -3) || (x > 0 && x < 4 && y > 1 && y < 5) ? '#1e1a1e' : nx + ny < -0.5 ? '#f86a58' : '#dc2c22'; }; ell(-12, TT + 8, 7, 11, ug); ell(11, TT + 8, 7, 11, ug);
  } else if (o.sirt === 'kirpi') {
    ellF(-6, TT + 8, 12, 13, shd('#7a5636')); for (var kq = 0; kq < 9; kq++) { rf(-20 - (kq & 1) * 2, TT - 4 + kq * 3, 5, 1, kq & 1 ? '#f0e0c0' : '#c8a878'); rf(-16, TT - 3 + kq * 3, 5, 1, '#4a3018'); }
  } else if (o.sirt === 'tavus') {                    /* tavus kuyruğu yelpazesi */
    for (var ta = 0; ta < 9; ta++) { var tan = 3.5 + ta * 0.36, tx = Math.cos(tan), ty = Math.sin(tan); for (var tr2 = 8; tr2 < 25; tr2++) r(Math.round(tx * tr2) - 1, TT + 8 + Math.round(ty * tr2), 3, 2, tr2 & 3 ? '#1f8a6a' : '#3ab88a'); ell(Math.round(tx * 26), TT + 8 + Math.round(ty * 26), 4, 4, function (nx, ny) { var d = nx * nx + ny * ny; return d < 0.16 ? '#1a2a6a' : d < 0.5 ? '#2fb0d8' : '#e8c84a'; }); }
  } else if (o.sirt === 'teleskop') {
    for (var ts = 0; ts < 32; ts++) rf(-20 + (ts >> 1), TT + 6 - ts, 6, 2, ts > 27 ? '#c9952f' : ts < 3 ? '#8fd8ec' : ts & 8 ? '#e8ecf0' : '#d0d6dc'); rf(-22, TT + 5, 3, 22, '#8a5a32'); rf(-15, TT + 5, 2, 20, '#6a4424');
  } else if (o.sirt === 'arp') {
    for (var ar = 0; ar < 34; ar++) { rf(-24 + Math.round(ar * ar * 0.004), TT - 14 + ar, 3, 1, '#e0a830'); } for (ar = 0; ar < 16; ar++) rf(-23 + ar, TT - 17 + Math.round(Math.sin(ar / 5) * 3), 1, 4, ar & 1 ? '#ffd24a' : '#e0a830'); for (ar = 0; ar < 6; ar++) rf(-20 + ar * 2, TT - 12 + ar, 1, 26 - ar * 3, '#f8f4e0'); rf(-9, TT - 14, 3, 34, '#c9952f'); rf(-21, TT + 19, 15, 3, '#a87a1c');
  } else if (o.sirt === 'caysepet') {                 /* çay sepeti: sırtta, yaprak dolu */
    rf(-22, TT - 3, 14, 22, '#c08a48'); for (var cs = 0; cs < 7; cs++) rf(-22, TT - 2 + cs * 3, 14, 1, cs & 1 ? '#e0b070' : '#94622c'); rf(-22, TT - 3, 1, 22, '#e8c088'); [[-21, -8, '#4aa03e'], [-17, -10, '#6cc454'], [-13, -8, '#3a8a34'], [-19, -6, '#7ad060'], [-14, -5, '#5ab048'], [-11, -6, '#4aa03e']].forEach(function (q) { rf(q[0], TT + q[1], 5, 4, q[2]); });
  } else if (o.sirt === 'parasut') {
    rf(-19, TT - 1, 11, 18, eC); rf(-19, TT - 1, 11, 1, lite(eC, 0.3)); rf(-17, TT + 4, 7, 8, dark(eC, 0.2)); rf(-15, TT + 7, 3, 2, '#ffc94a'); ell(0, HY - 18, 22, 13, function (nx, ny, x) { if (ny > 0.1) return null; return (Math.floor((nx + 1) * 3) & 1) ? '#fbf6e8' : nx > 0.4 ? dark(eC, 0.15) : eC; }); for (var ps2 = 0; ps2 < 34; ps2++) { p(-20 + Math.round(ps2 * 0.35), HY - 16 + ps2, '#f4f0e6'); p(19 - Math.round(ps2 * 0.35), HY - 16 + ps2, '#f4f0e6'); }
  } else if (o.sirt === 'tup') {
    rf(-18, TT - 4, 8, 23, '#ffc42e'); rf(-18, TT - 4, 2, 23, '#ffe48a'); rf(-11, TT - 3, 2, 22, '#c8821a'); rf(-16, TT - 8, 4, 4, '#8a949c'); rf(-18, TT + 6, 8, 2, '#2a2a30'); for (var tu = 0; tu < 12; tu++) rf(-13 + tu, TT - 8 - Math.round(Math.sin(tu / 12 * 3.1) * 3), 1, 2, '#2a2a30');
  } else if (o.sirt === 'sezlong') {
    rf(-18, TT - 20, 11, 40, eC); for (var sz3 = 0; sz3 < 5; sz3++) rf(-18, TT - 17 + sz3 * 8, 11, 3, '#fbf6e8'); rf(-20, TT - 23, 2, 46, '#a8743a'); rf(-7, TT - 23, 2, 46, '#8a5a32'); rf(-20, TT - 23, 15, 2, '#c99a5a');
  }

  /* ---------- bacaklar / etek ---------- */
  if (o.skirt) {
    var sk = col(o.skirt, '#4a3a4a'), skrL = lite(sk, 0.16), skrD = dark(sk, 0.24), top = -16 - H2;
    var sl = fl > 0 ? 1 : 0, sr = bl > 0 ? 1 : 0;
    r(-6, -2 - sl, 5, 2, boot); r(-6, -2 - sl, 5, 1, lite(boot, 0.2));            /* ayakkabılar */
    r(1, -2 - sr, 5, 2, dark(boot, 0.15)); r(1, -2 - sr, 5, 1, boot);
    for (var y = top; y <= -3; y++) {
      var hw2 = 8 + Math.round((y - top) / (-3 - top) * 2.4);
      for (var x = -hw2; x < hw2; x++) {
        var ccol = x < -hw2 + 2 ? skrL : x >= hw2 - 3 ? skrD : sk;
        if (y > top + 3 && (x === -3 || x === 2) && ((y - top) & 1)) ccol = skrD;
        if (y === -3) ccol = skrD;
        p(x, y, ccol);
      }
    }
    r(-8, top, 16, 1, skrL);
  } else {
    var lt = -14 - H2;
    var leg = function (x0, lift, right) {
      var pc = right ? dark(pants, 0.2) : pants;
      var bot = -5 - lift;
      r(x0, lt, 6, bot - lt + 1, pc);
      if (!right) r(x0, lt, 1, bot - lt + 1, lite(pants, 0.14));
      r(right ? x0 : x0 + 5, lt + 2, 1, bot - lt - 1, dark(pc, 0.14));
      var fx0 = right ? x0 : x0 - 1, bc = right ? dark(boot, 0.12) : boot;
      if (o.boots !== false) {                        /* lastik çizme: konç + ağız */
        var bt = right ? dark(bootTop, 0.12) : bootTop;
        r(x0, -8 - lift, 6, 4, bc); r(x0, -8 - lift, 6, 1, bt); r(x0, -7 - lift, 6, 1, mix(bt, bc, 0.5));
        if (!right) r(x0, -6 - lift, 1, 2, lite(bc, 0.18));
      }
      r(fx0, -4 - lift, 7, 4, bc);                    /* ayak */
      r(fx0, -4 - lift, 7, 1, lite(bc, right ? 0.12 : 0.24));
      r(fx0, -1 - lift, 7, 1, dark(bc, 0.4));         /* taban */
    };
    leg(-7, fl > 0 ? 2 : 0, false); leg(1, bl > 0 ? 2 : 0, true);
  }

  function sleeve(x, y0, len, right, real) {          /* real: x gerçek koordinat */
    var R0 = real ? r : rf;
    R0(x, y0, 4, len, right ? svD : sv);
    R0(right ? x + 3 : x, y0 + 1, 1, len - 1, right ? dark(svD, 0.12) : svL);
    R0(x, y0, 4, 1, right ? sv : svL);
    R0(x, y0 + len - 1, 4, 1, dark(right ? svD : sv, 0.12));    /* kol ağzı */
  }
  function handAt(x, y, right, real) {
    var R0 = real ? r : rf;
    R0(x, y, 4, 3, right ? skS : skin); R0(x, y, 4, 1, right ? skin : skL); R0(right ? x + 3 : x, y + 2, 1, 1, right ? skD : skS);
  }
  /* ---------- kollar ---------- */
  function drawArms() {
  if (o.noArms) return;                              /* v2.22-sanat: kolları çağıran çizer (tellal: tokmak + megafon) */
  if (carrying) {                                     /* iki kol önde, eller göğüs hizasında */
    sleeve(-12 - bo + lean, TT + 1, 8, false, true); sleeve(8 + bo + lean, TT + 1, 8, true, true);
    r(-10 - bo + lean, TT + 8, 4, 3, sv); r(6 + bo + lean, TT + 8, 4, 3, svD);
    handAt(-8 + lean, TT + 9, false, true); handAt(4 + lean, TT + 9, true, true);
    hand = { x: 4 + L2, y: TT + 9 };
  } else if (wk) {                                    /* iş: öne eğik, yöndeki el aşağı-öne, 2 kare */
    var bx = fx > 0 ? -12 - bo + lean : 8 + bo + lean;  /* arkadaki kol (gerçek x) */
    sleeve(bx, TT + 1, 11, fx < 0, true); handAt(bx, TT + 12, fx < 0, true);
    var hy = TT + 12 - wf * 3;
    sleeve(8 + bo + L2, TT + 1, 8, fx > 0); rf(10 + bo + L2, TT + 8, 4, hy - TT - 8 + 1, fx > 0 ? svD : sv);
    handAt(11 + bo + L2, hy, fx > 0);
    hand = { x: 11 + bo + L2, y: hy };
  } else {
    var lenOf = function (s) { return s < 0 ? 10 : s > 0 ? 13 : 12; };
    var la = lenOf(fa), ra = lenOf(ba);
    var backRight = fx < 0;                           /* arkadaki kol sağdaki mi */
    /* sol kol (gerçek) */
    if (!(raise && fx < 0) && !(wave && fx > 0)) { sleeve(-12 - bo, TT + 1, la, false, true); handAt(-12 - bo, TT + 1 + la, false, true); }
    if (!(raise && fx > 0) && !(wave && fx < 0)) { sleeve(8 + bo, TT + 1, ra, true, true); handAt(8 + bo, TT + 1 + ra, true, true); }
    if (!raise) hand = { x: 8 + bo, y: TT + 1 + (fx > 0 ? ra : la) };
    else {                                            /* yöndeki kol bükük: dirsek aşağıda, el önde-yukarıda */
      var rr = fx > 0;
      if (o.phone) {
        sleeve(8 + bo, TT + 1, 6, rr); rf(7 + bo, HY + 10, 4, TT + 2 - HY - 10, rr ? svD : sv);
        hand = { x: 6 + bo, y: HY + 7 };
      } else if (o.mic || o.bell) {
        sleeve(8 + bo, TT + 1, 9, rr); hand = { x: 8 + bo, y: TT + 4 };
      } else if (o.tray) {
        sleeve(8 + bo, TT + 1, 9, rr); rf(10 + bo, TT + 6, 4, 4, rr ? svD : sv); hand = { x: 11 + bo, y: TT + 6 };
      } else {
        sleeve(8 + bo, TT + 1, 9, rr); rf(9 + bo, TT + 8, 4, 3, rr ? svD : sv); hand = { x: 9 + bo, y: TT + 10 };
      }
    }
    if (wave) {                                       /* v2.29.3: selam — arkadaki kol yukarıda, el iki karede sallanır (öndeki elde eşya olabilir) */
      var wx = backRight ? 8 + bo : -12 - bo, wo = (wave === 2 ? 2 : 0) * (backRight ? 1 : -1);
      sleeve(wx, TT - 1, 6, backRight, true); r(wx + (backRight ? 1 : -1), TT - 8, 4, 9, backRight ? svD : sv); r(wx + (backRight ? 1 : -1), TT - 8, 1, 8, backRight ? sv : svL);
      r(wx + (backRight ? 1 : -1) + wo, TT - 12, 4, 4, backRight ? skS : skin); r(wx + (backRight ? 1 : -1) + wo, TT - 13, 1, 1, skin); r(wx + (backRight ? 3 : 1) + wo, TT - 13, 1, 1, skin);
    }
  }
  }

  var sv = coat2, svL = lite(coat2, 0.16), svD = dark(coat2, 0.2);
  var carrying = arm === 1;
  var raise = arm === 0 && (o.el || o.mic || o.phone || o.notebook || o.tray || o.bell);   /* yöndeki kol bir şey tutuyor (v2.19: tellal zili) */
  var hand = { x: 9, y: TT + 13 };                    /* yöndeki elin yeri (sağa bakış koordinatı) */
  var armsEarly = belly && !carrying;          /* göbekte kollar göbeğin arkasında kalır */

  /* ---------- gövde ---------- */
  var tx = -8 + lean, th = TB - TT + 1;
  var cL = lite(coat, 0.12), cD = dark(coat, 0.24);
  r(tx, TT, 16, th, coat);
  r(tx, TT + 1, 2, th - 1, cL);
  r(tx + 13, TT + 1, 3, th - 1, cD);
  r(tx, TT, 16, 1, coat2); r(tx + 1, TT + 1, 13, 1, mix(coat2, coat, 0.5));
  for (var fj = 0; fj < 3; fj++) { p(tx + 5 + fj, TT + 6 + fj * 3, dark(coat, 0.1)); p(tx + 6 + fj, TT + 6 + fj * 3, dark(coat, 0.1)); }
  if (armsEarly) drawArms();
  if (belly) {                                        /* göbek: önde yuvarlak, yöne biraz taşar, kemerin üstüne sarkar */
    var bl1 = lite(coat, 0.22), bd1 = dark(coat, 0.22), bd2 = dark(coat, 0.36);
    ellF(1 + L2, TT + 12, 11, 7, function (nx, ny) {
      var s = nx * 0.72 + ny * 0.7;
      return ny > 0.82 ? bd2 : s < -0.62 ? bl1 : s > 0.42 ? bd1 : coat;
    });
    rf(-3 + L2, TT + 8, 3, 1, bl1); rf(-5 + L2, TT + 9, 2, 1, bl1);
    pf(2 + L2, TT + 14, dark(coat, 0.3));
  }
  if (o.stripes) {                                    /* v2.25: dikey forma çizgileri — gövdenin (göbek dahil) kendi tonlarının üstüne */
    var stc = col(o.stripes, '#f2f2f2'), stM = {};
    stM[coat] = stc; stM[dark(coat, 0.1)] = stc; stM[mix(coat2, coat, 0.5)] = stc;
    stM[cL] = lite(stc, 0.14); stM[lite(coat, 0.22)] = lite(stc, 0.2);
    stM[cD] = dark(stc, 0.24); stM[dark(coat, 0.22)] = dark(stc, 0.22); stM[dark(coat, 0.3)] = dark(stc, 0.3); stM[dark(coat, 0.36)] = dark(stc, 0.36);
    for (var sy3 = TT + 1; sy3 <= TB; sy3++) for (var sx3 = belly ? lean - 13 : tx; sx3 < (belly ? lean + 14 : tx + 16); sx3++) {
      if (((sx3 - tx + 1) & 3) > 1) continue;
      var stv = stM[b.get(sx3, sy3)]; if (stv) p(sx3, sy3, stv);
    }
  }
  if (!o.tie && !o.bowtie && !o.scarf && !o.mask) {   /* V yaka */
    r(-3 + lean, TT, 6, 1, skS); r(-2 + lean, TT + 1, 4, 1, skS); r(-1 + lean, TT + 2, 2, 1, skD);
    p(-4 + lean, TT, lite(coat2, 0.2)); p(3 + lean, TT, lite(coat2, 0.2));
  }
  if (o.knit) {                                       /* örgü kazak: baklava şeridi */
    var kn = col(o.knit, '#cfe3f0'), bw = belly ? 10 : 8;
    for (var kx2 = -bw; kx2 < bw; kx2++) {
      var m4 = (kx2 + 16) & 3;
      if (m4 === 0) p(kx2 + lean, TT + 6, kn);
      if (m4 === 1 || m4 === 3) p(kx2 + lean, TT + 7, kn);
      if (m4 === 2) p(kx2 + lean, TT + 8, kn);
      if (!belly && ((kx2 + 16) & 1)) p(kx2 + lean, TT + 3, dark(kn, 0.2));
    }
  }
  if (!o.skirt && !belly) {                           /* kemer */
    r(tx, TB - 1, 16, 2, dark(pants, 0.42)); r(tx, TB - 1, 16, 1, dark(pants, 0.3));
    r(-2 + lean, TB - 1, 3, 2, '#c9a15e'); p(-1 + lean, TB - 1, '#f0d890');
  }
  if (o.apron) {                                      /* muşamba önlük */
    var ap = col(o.apron, '#c9782f'), apL = lite(ap, 0.25), apD = dark(ap, 0.18);
    var aw = belly ? 9 : 6;
    r(-aw + lean, TT + 8, aw * 2, 13, ap); r(-aw + lean, TT + 8, aw * 2, 1, apL);
    r(aw - 3 + lean, TT + 9, 3, 12, apD); r(-aw + lean, TT + 20, aw * 2, 1, dark(ap, 0.3));
    r(-4 + lean, TT + 2, 8, 6, ap); r(-4 + lean, TT + 2, 8, 1, apL); r(2 + lean, TT + 3, 2, 5, apD);
    r(-6 + lean, TT, 1, 3, apD); r(5 + lean, TT, 1, 3, apD);
    r(-3 + lean, TT + 12, 5, 4, dark(ap, 0.1)); r(-3 + lean, TT + 12, 5, 1, dark(ap, 0.28));   /* cep */
  }
  if (o.vest) {                                       /* yelek */
    var vs = col(o.vest, '#4a3a5e'), vL = lite(vs, 0.2), vD = dark(vs, 0.22), vh = 16 + (belly ? 1 : 0);
    r(tx - bo, TT, 5 + bo, vh, vs); r(tx - bo, TT, 1, vh, vL);
    r(tx + 11, TT, 5 + bo, vh, vD);
    p(tx + 4, TT, coat); p(tx + 4, TT + 1, coat); p(tx + 11, TT, coat); p(tx + 11, TT + 1, coat);
    r(tx + 4, TT + 2, 1, vh - 2, vL); r(tx + 11, TT + 2, 1, vh - 2, vs);
    p(tx + 3, TT + 7, '#d9c27a'); p(tx + 3, TT + 11, '#d9c27a');
  }
  if (o.sash) {                                       /* kuşak */
    var sa = col(o.sash, '#d9a441'), sw = belly ? 10 : 8;
    r(-sw + lean, TT + 12, sw * 2, 4, sa); r(-sw + lean, TT + 12, sw * 2, 1, lite(sa, 0.25));
    r(-sw + lean, TT + 15, sw * 2, 1, dark(sa, 0.25));
    for (var sq = -sw + 1; sq < sw; sq += 3) p(sq + lean, TT + 13, dark(sa, 0.18));
    rf(-6 + L2, TT + 16, 2, 4, sa); rf(-4 + L2, TT + 16, 1, 3, dark(sa, 0.25));
  }
  if (o.scales) {                                     /* balık pulu */
    var scc = col(o.scales, '#7fc8c0'), scL = lite(scc, 0.3);
    for (var sr2 = 0; sr2 < 5; sr2++) for (var sc2 = 0; sc2 < 4; sc2++) {
      var sx0 = tx + sc2 * 4 + (sr2 & 1 ? 2 : 0), sy0 = TT + 2 + sr2 * 3;
      if (sx0 + 3 > tx + 15) continue;
      p(sx0, sy0, scc); p(sx0 + 3, sy0, scc); p(sx0 + 1, sy0 + 1, scc); p(sx0 + 2, sy0 + 1, scL);
    }
  }
  if (o.tie) {                                        /* kravat + beyaz yaka */
    var ti = col(o.tie, '#3f6fb0');
    r(-4 + lean, TT, 3, 2, '#f4f0e6'); r(1 + lean, TT, 3, 2, '#dcd6c8');
    r(-2 + lean, TT, 4, 2, dark(ti, 0.2)); r(-2 + lean, TT + 2, 4, 9, ti); r(-1 + lean, TT + 11, 2, 2, ti);
    r(-2 + lean, TT + 2, 1, 9, lite(ti, 0.2)); r(1 + lean, TT + 3, 1, 8, dark(ti, 0.18));
  }
  if (o.bowtie) {                                     /* papyon */
    var bt2 = col(o.bowtie, '#1a1a1a');
    r(-4 + lean, TT, 3, 2, '#f4f0e6'); r(1 + lean, TT, 3, 2, '#dcd6c8');
    r(-5 + lean, TT, 4, 4, bt2); r(1 + lean, TT, 4, 4, bt2); r(-1 + lean, TT + 1, 2, 2, lite(bt2, 0.3));
    p(-5 + lean, TT, lite(bt2, 0.2));
  }
  if (o.chain) {                                      /* altın kolye */
    var gC = '#d9a441', gL = '#ffd76a';
    for (var ci = 0; ci < 5; ci++) { p(-6 + ci + lean, TT + ci, gC); p(5 - ci + lean, TT + ci, gC); }
    r(-2 + lean, TT + 5, 3, 3, gL); p(-1 + lean, TT + 8, gC); p(-2 + lean, TT + 5, '#fff2b0');
  }

  if (!armsEarly) drawArms();

  /* ---------- eşyalar ---------- */
  if (o.kufe) { rf(-7 + L2, TT, 2, 9, '#5a4028'); rf(-7 + L2, TT, 1, 9, '#7a5a38'); }
  if (o.guitar) for (var gi = 0; gi < 14; gi++) pf(6 - gi + L2, TT + Math.round(gi * 0.85), '#3a2a1a');
  if (o.bag) {                                        /* omuz çantası: kayış çaprazlama, çanta arka kalçada */
    var bg = '#4a3a2a', bgL = '#6a5640';
    for (var bi = 0; bi < 15; bi++) pf(6 - bi + L2, TT + Math.round(bi * 0.62), dark(bg, 0.1));
    rf(-16 - bo + L2, TT + 9, 7, 7, bg); rf(-16 - bo + L2, TT + 9, 7, 3, bgL); rf(-16 - bo + L2, TT + 11, 7, 1, dark(bg, 0.25));
    pf(-13 - bo + L2, TT + 11, '#c9a15e');
  }
  if (o.bigBag && !carrying) {                        /* büyük el çantası: arkadaki elde */
    var bb = col(o.bigBag, '#6b4a2a'), bbL = lite(bb, 0.22), bbD = dark(bb, 0.25);
    var hb = TT + 13 + 1;
    for (var hi = 0; hi < 5; hi++) { pf(-16 - bo + L2 + hi, hb - (hi === 0 || hi === 4 ? 1 : 3), bbD); }
    pf(-16 - bo + L2, hb, bbD); pf(-12 - bo + L2, hb, bbD);
    for (var by = 0; by < 9; by++) {
      var bww = by < 2 ? 8 : 10, bx0 = -19 - bo + L2 + (by < 2 ? 1 : 0);
      for (var bxx = 0; bxx < bww; bxx++) pf(bx0 + bxx, hb + 1 + by, by === 0 ? bbL : bxx >= bww - 2 ? bbD : bb);
    }
    rf(-15 - bo + L2, hb + 4, 2, 1, '#e6be59'); rf(-19 - bo + L2, hb + 9, 10, 1, dark(bb, 0.4));
  }
  if (o.briefcase && !carrying) {                     /* evrak çantası: arkadaki elde, deri gövde + pirinç kilit + sap */
    var bc = col(o.briefcase, '#4a2c18'), bcL = lite(bc, 0.22), bcD = dark(bc, 0.3);
    var bcx = -21 - bo + L2, bcy = TT + 15;
    rf(bcx + 4, bcy - 3, 6, 1, bcD); pf(bcx + 3, bcy - 2, bcD); pf(bcx + 10, bcy - 2, bcD); pf(bcx + 3, bcy - 1, bcD); pf(bcx + 10, bcy - 1, bcD);   /* sap */
    rf(bcx, bcy, 14, 9, bc); rf(bcx, bcy, 14, 1, bcL); rf(bcx, bcy, 1, 9, bcL); rf(bcx + 12, bcy + 1, 2, 8, bcD); rf(bcx, bcy + 8, 14, 1, bcD);
    rf(bcx, bcy + 3, 14, 1, bcD);                                                                    /* kapak çizgisi */
    rf(bcx + 3, bcy + 3, 2, 2, '#e6be59'); rf(bcx + 9, bcy + 3, 2, 2, '#e6be59'); pf(bcx + 3, bcy + 3, '#fff0b0');   /* kilitler */
  }
  if (o.notebook) {                                   /* not defteri, öndeki elde */
    var nx = hand.x + 2, ny = hand.y - 7;
    rf(nx, ny, 6, 8, '#e8ddc8'); rf(nx, ny, 6, 2, '#b3422f'); rf(nx, ny, 6, 1, '#d0604a');
    rf(nx + 1, ny + 3, 4, 1, '#a89878'); rf(nx + 1, ny + 5, 3, 1, '#a89878'); rf(nx + 5, ny + 2, 1, 6, '#c8bca4');
    handAt(hand.x, hand.y, fx > 0);
  }
  if (o.tray) {                                       /* tepsi: çay bardakları */
    var tyy = hand.y - 2;
    rf(hand.x - 5, tyy, 13, 2, '#c9a15e'); rf(hand.x - 5, tyy, 13, 1, '#e6c27a'); rf(hand.x - 5, tyy + 1, 13, 1, '#8a6a3a');
    rf(hand.x - 3, tyy - 4, 2, 4, '#c0602a'); rf(hand.x - 3, tyy - 4, 2, 1, '#f4efe4');
    rf(hand.x + 1, tyy - 4, 2, 4, '#b04a20'); rf(hand.x + 1, tyy - 4, 2, 1, '#f4efe4');
    rf(hand.x + 4, tyy - 2, 3, 2, '#e8ddc8');
    handAt(hand.x, tyy + 2, fx > 0);
  }
  if (o.knife) {                                      /* bıçak öndeki elde, ağzı yukarı */
    var kx3 = hand.x + 4, ky3 = hand.y + 1;
    rf(kx3 - 1, ky3, 2, 3, '#6f4526'); pf(kx3 - 1, ky3, '#8a5a32'); rf(kx3 - 1, ky3 - 1, 3, 1, '#5a3a20');
    for (var kb = 0; kb < 9; kb++) { var kxx = kx3 + (kb >> 2); pf(kxx, ky3 - 2 - kb, kb < 8 ? '#e8f0f4' : '#cfd8de'); pf(kxx + 1, ky3 - 2 - kb, '#8a98a2'); }
  }
  if (o.mic) {                                        /* mikrofon */
    var mx = hand.x + 1, my = hand.y;
    rf(mx + 1, my - 6, 2, 10, '#2a2a2a'); rf(mx, my - 10, 4, 4, '#9aa4ac'); rf(mx, my - 10, 4, 1, '#d4dadf');
    pf(mx + 1, my - 8, '#5a636b'); pf(mx + 3, my - 8, '#5a636b'); pf(mx + 2, my - 7, '#5a636b');
    handAt(mx, my, fx > 0);
  }
  if (o.bell && raise) {                              /* v2.19-deneme: tellal zili — elde sap, altta tunç çan; o.bell 1|2 sallanma karesi */
    var bx = hand.x + 1, by = hand.y + 2, sw = o.bell === 2 ? 1 : -1;
    rf(bx + 1, by - 5, 2, 6, '#6a4424'); pf(bx + 1, by - 5, '#8a5a32'); rf(bx, by - 6, 4, 1, '#4a2f1c');
    var bc = '#c9952f', bL = '#f0cf6a', bD = '#8a6420';
    rf(bx + sw, by + 1, 4, 2, bc); rf(bx - 1 + sw, by + 3, 6, 2, bc); rf(bx - 2 + sw, by + 5, 8, 2, bc);
    pf(bx + sw, by + 1, bL); rf(bx - 1 + sw, by + 3, 1, 2, bL); rf(bx - 2 + sw, by + 5, 1, 2, bL);
    rf(bx + 4 + sw, by + 3, 1, 2, bD); rf(bx + 5 + sw, by + 5, 1, 2, bD); rf(bx - 3 + sw, by + 7, 10, 1, bD);
    pf(bx + 1 + sw * 2, by + 8, '#4a3a18'); pf(bx + 2 + sw * 2, by + 8, '#4a3a18');
    handAt(hand.x, hand.y, fx > 0);
  }

  /* v2.29.1 — yolcu eşyaları (ön katman) */
  if (o.on === 'kamera') {
    for (var ka = 0; ka < 6; ka++) { p(-6 + ka + lean, TT + ka, '#1a1a1e'); p(6 - ka + lean, TT + ka, '#1a1a1e'); }
    r(-6 + lean, TT + 6, 12, 8, '#2a2a30'); r(-6 + lean, TT + 6, 12, 2, '#8a929a'); r(-3 + lean, TT + 4, 5, 2, '#3a3a42');
    r(-3 + lean, TT + 8, 6, 5, '#121216'); r(-2 + lean, TT + 9, 4, 3, '#4a7ab0'); p(-2 + lean, TT + 9, '#d8f0ff'); p(4 + lean, TT + 7, '#e03a2a');
  } else if (o.on === 'bebek') {                      /* göğüste bebek taşıma askısı */
    for (var be = 0; be < 7; be++) { r(-8 + lean, TT + be, 2, 1, dark(eC, 0.1)); r(6 + lean, TT + be, 2, 1, dark(eC, 0.25)); }
    r(-6 + lean, TT + 6, 12, 11, eC); r(-6 + lean, TT + 6, 1, 11, lite(eC, 0.25)); r(4 + lean, TT + 7, 2, 10, dark(eC, 0.22));
    ell(lean - 1, TT + 4, 4, 4, function (nx, ny) { return ny < -0.35 ? '#f4f0e6' : nx > 0.6 ? '#d8a888' : '#f0c8a8'; });
    p(-3 + lean, TT + 5, '#2a1a14'); p(1 + lean, TT + 5, '#2a1a14'); p(-1 + lean, TT + 7, '#c86a5a');
    r(-8 + lean, TT + 15, 3, 3, '#f0c8a8'); r(5 + lean, TT + 15, 3, 3, '#d8a888');
  } else if (o.on === 'davul') {
    for (var da = 0; da < 12; da++) p(-6 + da + lean, TT + Math.round(da * 0.75), '#3a2414');
    r(-10 + lean, TT + 8, 20, 12, eC); r(-10 + lean, TT + 8, 3, 12, lite(eC, 0.2)); r(6 + lean, TT + 8, 4, 12, dark(eC, 0.25));
    r(-10 + lean, TT + 7, 20, 3, '#f0e6cc'); r(-10 + lean, TT + 9, 20, 1, '#8a6a3a'); r(-10 + lean, TT + 18, 20, 2, '#c9952f');
    for (var db = 0; db < 20; db++) p(-10 + db + lean, TT + 11 + Math.abs((db % 8) - 4), '#f4e9d2');
    r(-12 + lean, TT + 2, 2, 8, '#a8743a'); r(10 + lean, TT + 3, 2, 7, '#8a5a32');
  } else if (o.on === 'akordeon') {
    r(-11 + lean, TT + 3, 6, 13, eC); r(-11 + lean, TT + 3, 6, 1, lite(eC, 0.35)); r(5 + lean, TT + 3, 6, 13, dark(eC, 0.12)); r(5 + lean, TT + 3, 6, 1, lite(eC, 0.2));
    for (var ak = 0; ak < 10; ak++) r(-5 + ak + lean, TT + 4 + (ak & 1), 1, 11, ak & 1 ? '#2a2a30' : '#f0e6cc');
    for (var at2 = 0; at2 < 5; at2++) { r(8 + lean, TT + 5 + at2 * 2, 3, 1, '#f8f6f0'); p(-9 + lean, TT + 5 + at2 * 2, '#ffe9a8'); p(-7 + lean, TT + 6 + at2 * 2, '#ffe9a8'); }
  } else if (o.on === 'keman') {                      /* çenede keman, yay çapraz */
    ellF(6, TT, 4, 3, function (nx, ny) { return ny < -0.4 ? '#d08a48' : ny > 0.5 ? '#6a3414' : '#a85a28'; });
    ellF(11, TT - 1, 3, 2, function (nx, ny) { return ny < -0.4 ? '#d08a48' : '#a85a28'; });
    rf(13, TT - 2, 8, 2, '#3a2010'); rf(20, TT - 3, 2, 3, '#5a3218');
    for (var ke = 0; ke < 17; ke++) { pf(3 + ke, TT + 9 - Math.round(ke * 0.95), '#f4f0e6'); pf(3 + ke, TT + 10 - Math.round(ke * 0.95), '#6a4424'); }
    handAt(3, TT + 9, fx > 0);
  } else if (o.on === 'pasta') {                      /* v2.29.3: mumlu pasta */
    r(-10 + lean, TT + 12, 20, 2, '#d8dce0'); r(-10 + lean, TT + 12, 20, 1, '#f4f8fa'); r(-8 + lean, TT + 5, 16, 7, '#f2b8cc'); r(-8 + lean, TT + 8, 16, 1, '#c86a8a'); r(5 + lean, TT + 5, 3, 7, '#d896b0');
    r(-8 + lean, TT + 3, 16, 3, '#fff6f0'); for (var pa = 0; pa < 5; pa++) r(-7 + pa * 3 + lean, TT + 6, 2, 1 + (pa & 1), '#fff6f0');
    for (var pm = 0; pm < 3; pm++) { r(-5 + pm * 5 + lean, TT - 1, 1, 4, ['#5aa0d8', '#7ee29a', '#ffc94a'][pm]); r(-5 + pm * 5 + lean, TT - 3, 1, 2, '#ff9a3a'); p(-5 + pm * 5 + lean, TT - 4, '#fff4b0'); }
    r(-11 + lean, TT + 11, 3, 3, skin); r(8 + lean, TT + 11, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'kutu') {                       /* hediye paketi */
    r(-10 + lean, TT + 3, 20, 15, eC); r(-10 + lean, TT + 3, 20, 2, lite(eC, 0.3)); r(-10 + lean, TT + 3, 1, 15, lite(eC, 0.2)); r(7 + lean, TT + 5, 3, 13, dark(eC, 0.25)); r(-2 + lean, TT + 3, 3, 15, '#fff1c9'); r(-10 + lean, TT + 9, 20, 2, '#fff1c9');
    r(-6 + lean, TT - 1, 5, 4, '#ffd24a'); r(0 + lean, TT - 1, 5, 4, '#e0a830'); r(-4 + lean, TT, 2, 2, '#b8821c'); r(1 + lean, TT, 2, 2, '#8a6010'); r(-2 + lean, TT, 3, 3, '#fff0a8');
    r(-11 + lean, TT + 13, 3, 3, skin); r(8 + lean, TT + 13, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'karpuz') {
    ell(lean, TT + 10, 11, 8, function (nx, ny, x) { return Math.abs((x + 22) % 5 - 2) < 1 ? '#1f5a2a' : nx * 0.7 + ny * 0.7 < -0.5 ? '#7ac86a' : nx + ny > 0.7 ? '#2f7a3a' : '#4aa04a'; }); r(-1 + lean, TT, 2, 3, '#6a8a3a');
    r(-12 + lean, TT + 12, 3, 3, skin); r(9 + lean, TT + 12, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'kemence') {                    /* Karadeniz kemençesi ve yayı */
    rf(3, TT - 3, 6, 18, '#8a4420'); rf(3, TT - 3, 1, 18, '#c07840'); rf(8, TT - 2, 1, 17, '#5a2810'); rf(4, TT - 11, 4, 8, '#5a3218'); rf(3, TT - 15, 6, 4, '#7a4826'); rf(2, TT - 14, 1, 2, '#f0e6cc'); rf(9, TT - 14, 1, 2, '#f0e6cc');
    rf(5, TT - 11, 1, 24, '#f0e6cc'); rf(7, TT - 11, 1, 24, '#d8ccb0'); rf(4, TT + 3, 1, 3, '#1a0a04'); rf(7, TT + 3, 1, 3, '#1a0a04');
    for (var kn = 0; kn < 24; kn++) { pf(-8 + kn, TT + 8 - (kn >> 3), '#f8f4ea'); pf(-8 + kn, TT + 6 - (kn >> 3), '#5a3218'); }
    handAt(-8, TT + 7, fx > 0); handAt(8, TT - 7, fx > 0);
  } else if (o.on === 'tulum') {                      /* Karadeniz tulumu */
    ellF(-1, TT + 9, 10, 7, shd('#ead9b8')); rf(-9, TT + 5, 3, 2, '#c9b48a'); rf(5, HY + 11, 2, TT - HY - 5, '#5a3218'); rf(5, HY + 11, 1, 4, '#8a5a32');
    rf(8, TT + 10, 3, 13, '#6a3a1a'); rf(8, TT + 10, 1, 13, '#a8683a'); rf(7, TT + 22, 5, 3, '#c9952f'); for (var tl2 = 0; tl2 < 4; tl2++) pf(9, TT + 12 + tl2 * 3, '#1a0a04');
    handAt(8, TT + 15, fx > 0);
  } else if (o.on === 'saz') {                        /* bağlama */
    ellF(-4, TT + 13, 7, 6, function (nx, ny) { return ny < -0.45 ? '#d89a58' : ny > 0.5 ? '#7a4018' : '#b06a30'; }); rf(-6, TT + 12, 3, 2, '#3a1a0a');
    for (var sz = 0; sz < 24; sz++) { rf(2 + sz, TT + 9 - Math.round(sz * 0.62), 1, 3, sz % 4 === 3 ? '#f0e6cc' : '#6a3a1a'); }
    rf(24, TT - 9, 4, 5, '#4a2810'); pf(25, TT - 10, '#f0e6cc'); pf(28, TT - 8, '#f0e6cc'); for (var sy2 = 0; sy2 < 28; sy2++) pf(-4 + sy2, TT + 12 - Math.round(sy2 * 0.62), '#f8f0d8');
    handAt(-3, TT + 12, fx > 0); handAt(16, TT + 2, fx > 0);
  } else if (o.on === 'cansimidi') {                  /* belde can simidi */
    ell(lean, TT + 14, 15, 6, function (nx, ny, x) { var d = nx * nx + ny * ny; if (d < 0.38 && ny < 0.35) return null; var q = Math.abs(x) > 4 && Math.abs(x) < 10; return q ? (ny > 0.5 ? '#a8242a' : '#e0403a') : ny > 0.5 ? '#c8ccd0' : '#fbf8f0'; });
  } else if (o.on === 'durbun') {
    for (var du = 0; du < 7; du++) { p(-5 + (du >> 1) + lean, TT + du, '#2a2a30'); p(5 - (du >> 1) + lean, TT + du, '#2a2a30'); }
    r(-6 + lean, TT + 7, 5, 8, '#3a3a44'); r(1 + lean, TT + 7, 5, 8, '#2c2c36'); r(-1 + lean, TT + 8, 2, 4, '#5a5a66'); r(-6 + lean, TT + 7, 5, 1, '#6a6a78'); r(1 + lean, TT + 7, 5, 1, '#5a5a66'); r(-5 + lean, TT + 13, 3, 2, '#8fd8ec'); r(2 + lean, TT + 13, 3, 2, '#6ab8d0');
  } else if (o.on === 'kedi') {                       /* kucakta kedi */
    ellF(-1, TT + 11, 8, 6, shd('#e09a48')); rf(-4, TT + 7, 1, 4, '#a8601e'); rf(-1, TT + 6, 1, 4, '#a8601e'); ellF(5, TT + 4, 5, 4, shd('#e8a858')); rf(1, TT - 2, 3, 3, '#e09a48'); rf(7, TT - 2, 3, 3, '#c8823a'); pf(2, TT - 1, '#ffb8c0'); pf(8, TT - 1, '#ffb8c0');
    rf(3, TT + 3, 2, 2, '#1a2a14'); rf(7, TT + 3, 2, 2, '#1a2a14'); pf(6, TT + 5, '#e06a78'); rf(-10, TT + 12, 4, 2, '#e09a48'); rf(-12, TT + 8, 2, 5, '#c8823a'); rf(-6, TT + 15, 12, 3, sv); handAt(5, TT + 15, fx > 0);
  } else if (o.on === 'robot') {                      /* karton kutu gövde */
    r(-11 + lean, TT, 22, 20, '#c89a60'); r(-11 + lean, TT, 22, 1, '#e8c890'); r(-11 + lean, TT, 1, 20, '#dcb47c'); r(8 + lean, TT + 1, 3, 19, '#a07840'); r(-1 + lean, TT, 2, 20, '#b08a50');
    r(-8 + lean, TT + 4, 7, 5, '#1f2a36'); r(-7 + lean, TT + 5, 5, 1, '#7ee29a'); r(-7 + lean, TT + 7, 3, 1, '#7ee29a'); r(2 + lean, TT + 4, 3, 3, '#e0403a'); r(2 + lean, TT + 9, 3, 3, '#ffc94a'); r(-7 + lean, TT + 12, 13, 2, '#8a6a3a'); r(-7 + lean, TT + 15, 13, 1, '#8a6a3a');
  } else if (o.on === 'hamsi') {                      /* hamsi maskotu gövdesi */
    r(-10 + lean, TT, 20, 20, '#5f89a8'); r(-10 + lean, TT, 2, 20, '#8fb4cc'); r(7 + lean, TT + 1, 3, 19, '#44687f'); r(-6 + lean, TT + 3, 12, 17, '#e6f0f6'); r(4 + lean, TT + 3, 2, 17, '#c4d6e0');
    for (var hm = 0; hm < 6; hm++) r(-4 + (hm % 2) * 5 + lean, TT + 5 + hm * 2, 3, 1, '#b8ccd8');
  } else if (o.on === 'madalya') {
    for (var ma = 0; ma < 8; ma++) { p(-5 + (ma >> 1) + lean, TT + ma, '#d8283a'); p(-4 + (ma >> 1) + lean, TT + ma, '#f4f0e6'); p(4 - (ma >> 1) + lean, TT + ma, '#2f5fa8'); p(3 - (ma >> 1) + lean, TT + ma, '#f4f0e6'); }
    ell(lean, TT + 11, 4, 4, shd('#ffc94a')); r(-1 + lean, TT + 9, 2, 4, '#a87a1c');
  } else if (o.on === 'ordek') {                  /* 5. parti */
    ell(lean, TB - 2, 17, 6, function (nx, ny) { return nx + ny < -0.5 ? '#fff4a0' : ny > 0.5 ? '#e0a01e' : '#ffd83a'; }); r(-9 + lean, TB - 6, 18, 3, o.coat); rf(14, TB - 16, 6, 13, '#ffd83a'); rf(14, TB - 16, 1, 13, '#fff4a0'); ellF(18, TB - 19, 6, 5, shd('#ffd83a')); rf(23, TB - 19, 6, 3, '#f0802a'); rf(19, TB - 21, 2, 2, '#1a1a1e'); rf(-19, TB - 7, 4, 4, '#ffd83a');
  } else if (o.on === 'mezura') {
    for (var mz = 0; mz < 19; mz++) { r(-7 + lean, TT - 1 + mz, 3, 1, mz % 3 ? '#ffd83a' : '#3a3020'); r(4 + lean, TT - 1 + mz, 3, 1, mz % 3 ? '#f0c42e' : '#3a3020'); } r(-3 + lean, TT + 8, 6, 5, '#d8485a'); [[-2, 7], [0, 6], [2, 8]].forEach(function (q) { r(q[0] + lean, TT + q[1], 1, 2, '#e8eef2'); }); rf(8, TT + 12, 9, 2, '#c8d0d6'); rf(8, TT + 15, 9, 2, '#a8b4bc'); rf(5, TT + 11, 4, 3, '#2a2a30'); rf(5, TT + 15, 4, 3, '#2a2a30');
  } else if (o.on === 'boyasandik') {
    r(-13 + lean, TT + 10, 26, 13, '#d8a030'); r(-13 + lean, TT + 10, 26, 2, '#fff0a8'); r(-13 + lean, TT + 21, 26, 2, '#9a6a14'); for (var by = 0; by < 5; by++) { r(-11 + by * 5 + lean, TT + 5, 4, 5, ['#1a1a1e', '#6a3a1c', '#a8242c', '#f4f0e6', '#2a4c7d'][by]); r(-11 + by * 5 + lean, TT + 4, 4, 1, '#ffd24a'); r(-10 + by * 5 + lean, TT + 14, 2, 4, '#8a5a14'); } r(-15 + lean, TT + 13, 3, 3, skin); r(12 + lean, TT + 13, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'tursu') {
    [[-11, '#8ac04a', '#4a8a2a'], [1, '#f09a4a', '#d84a2a']].forEach(function (q) { r(q[0] + lean, TT + 4, 10, 15, '#cfe8ea'); r(q[0] + 1 + lean, TT + 6, 8, 12, q[1]); r(q[0] + 2 + lean, TT + 8, 3, 6, q[2]); r(q[0] + 6 + lean, TT + 10, 2, 6, q[2]); r(q[0] + 1 + lean, TT + 5, 1, 12, '#ffffff'); r(q[0] + lean, TT + 1, 10, 3, '#c8342a'); r(q[0] + lean, TT + 1, 10, 1, '#ff8a7a'); }); r(-13 + lean, TT + 14, 3, 3, skin); r(10 + lean, TT + 14, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'peynir') {
    ell(lean, TT + 11, 13, 9, function (nx, ny) { return nx * nx + ny * ny > 0.8 ? '#d89a1e' : nx + ny < -0.6 ? '#fff0a0' : '#ffd24a'; }); for (var py = 0; py < 9; py++) r(1 + lean, TT + 11 - py, 12 - py, 1, '#fff4c0'); [[-7, 8], [-3, 14], [-9, 13], [4, 15], [-3, 6]].forEach(function (q) { r(q[0] + lean, TT + q[1], 3, 2, '#d89a1e'); }); r(-14 + lean, TT + 14, 3, 3, skin); r(11 + lean, TT + 14, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'yumurta') {
    r(-12 + lean, TT + 10, 24, 10, '#b8803e'); for (var yu = 0; yu < 5; yu++) r(-12 + lean, TT + 11 + yu * 2, 24, 1, yu & 1 ? '#d8a860' : '#8a5a28'); [[-9, 7], [-4, 6], [1, 7], [6, 6], [-6, 3], [-1, 2], [4, 3]].forEach(function (q, qi) { ell(q[0] + 1 + lean, TT + q[1], 3, 4, function (nx, ny) { return nx + ny < -0.4 ? '#ffffff' : qi & 1 ? '#f0d0a8' : '#fbf4e4'; }); }); r(-12 + lean, TT + 9, 24, 2, '#d8a860'); r(-14 + lean, TT + 13, 3, 3, skin); r(11 + lean, TT + 13, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'semaver') {
    r(-7 + lean, TT + 5, 14, 12, '#e0a83a'); r(-7 + lean, TT + 5, 3, 12, '#fff0a8'); r(4 + lean, TT + 5, 3, 12, '#a87418'); r(-9 + lean, TT + 8, 18, 2, '#c08a24'); r(-4 + lean, TT + 17, 8, 3, '#a87418'); r(-6 + lean, TT + 20, 12, 2, '#c08a24'); r(-4 + lean, TT + 1, 8, 4, '#e0a83a'); r(-5 + lean, TT - 4, 10, 5, '#f4f0e6'); r(-5 + lean, TT - 1, 10, 1, '#c8342a'); rf(7, TT + 12, 5, 2, '#c08a24'); rf(10, TT + 14, 2, 2, '#c08a24'); rf(9, TT + 17, 4, 4, '#d85a2a'); rf(9, TT + 16, 4, 1, '#ffffff'); r(-11 + lean, TT + 10, 3, 3, skin); r(9 + lean, TT + 8, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'kanun') {
    for (var kn = 0; kn < 10; kn++) r(-15 + lean, TT + 7 + kn, 30 - kn * 2, 1, kn === 0 ? '#e8b870' : kn > 8 ? '#6a3a1c' : '#c08040'); for (kn = 0; kn < 4; kn++) r(-13 + lean, TT + 8 + kn * 2, 25 - kn * 4, 1, '#fff4d8'); r(-8 + lean, TT + 11, 4, 4, '#4a2410'); r(-7 + lean, TT + 12, 2, 2, '#c08040'); handAt(-8, TT + 8, false); handAt(5, TT + 8, true);
  } else if (o.on === 'ksilofon') {
    for (var ks = 0; ks < 7; ks++) { r(-14 + ks * 4 + lean, TT + 7 + (ks >> 1), 3, 13 - ks, ['#e8382a', '#f08a2a', '#ffd24a', '#5ab84a', '#3f9ad8', '#3a5ac8', '#8a4ab0'][ks]); r(-14 + ks * 4 + lean, TT + 7 + (ks >> 1), 1, 13 - ks, '#ffffff'); } r(-15 + lean, TT + 10, 30, 1, '#5a3216'); r(-15 + lean, TT + 15, 28, 1, '#5a3216'); for (ks = 0; ks < 9; ks++) { p(-9 + ks + lean, TT - 2 + ks, '#c9a15e'); p(9 - (ks >> 1) + lean, TT - 2 + ks, '#c9a15e'); } ell(-1 + lean, TT + 7, 2, 2, function () { return '#e8382a'; }); ell(4 + lean, TT + 7, 2, 2, function () { return '#3f9ad8'; });
  } else if (o.on === 'boks') {
    [[-9, 0], [9, 1]].forEach(function (q) { ell(q[0] + lean, TT + 6, 6, 6, function (nx, ny) { return nx + ny < -0.6 ? '#ff8a7a' : nx + ny > 0.8 ? '#8a141c' : '#d8282a'; }); r(q[0] - 4 + lean, TT + 11, 8, 3, '#f4f0e6'); r(q[0] - 4 + lean, TT + 12, 8, 1, '#c8342a'); }); r(-10 + lean, TB - 3, 20, 4, '#ffc94a'); r(-3 + lean, TB - 3, 6, 4, '#fff0a8');
  } else if (o.on === 'ayna') {
    ell(lean, TT + 9, 13, 15, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.72 ? (nx + ny < 0 ? '#ffe48a' : '#c08a24') : nx - ny > 0.1 && nx - ny < 0.45 ? '#ffffff' : ny < -0.1 ? '#bfe4f4' : '#8ac4de'; }); r(-2 + lean, TT - 9, 4, 4, '#e0a83a'); r(-15 + lean, TT + 10, 3, 4, skin); r(12 + lean, TT + 10, 3, 4, dark(skin, 0.15));
  } else if (o.on === 'comlek') {
    ell(lean, TT + 12, 10, 9, function (nx, ny) { return Math.abs(ny + 0.1) < 0.13 ? '#f4e0b8' : nx + ny < -0.6 ? '#f0a070' : nx > 0.5 ? '#8a3e1e' : '#c8683a'; }); r(-5 + lean, TT + 1, 10, 4, '#c8683a'); r(-7 + lean, TT - 1, 14, 2, '#e08a58'); r(-7 + lean, TT, 14, 1, '#4a1e0e'); for (var cm = 0; cm < 5; cm++) p(-8 + cm * 4 + lean, TT + 15, '#f4e0b8'); r(-13 + lean, TT + 11, 3, 3, skin); r(10 + lean, TT + 11, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'lokma') {
    r(-13 + lean, TT + 13, 26, 4, '#f4f0e6'); r(-13 + lean, TT + 16, 26, 1, '#b8b0a0'); [[-9, 11], [-3, 11], [3, 11], [9, 11], [-6, 7], [0, 7], [6, 7], [-3, 3], [3, 3], [0, -1]].forEach(function (q) { ell(q[0] + lean, TT + q[1], 3, 3, function (nx, ny) { return nx + ny < -0.5 ? '#ffe0a0' : nx + ny > 0.7 ? '#a85a18' : '#e09030'; }); }); r(-15 + lean, TT + 14, 3, 3, skin); r(12 + lean, TT + 14, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'amfora') {
    for (var am2 = 0; am2 < 20; am2++) { var aw = am2 < 3 ? 5 : am2 < 5 ? 3 : Math.round(9 - Math.pow((am2 - 9) / 4.2, 2)); if (aw < 2) aw = 2; r(-aw + lean, TT + am2, aw * 2, 1, am2 === 9 || am2 === 13 ? '#2a1a10' : '#d07a40'); r(-aw + lean, TT + am2, 2, 1, '#f0a870'); } for (am2 = 0; am2 < 4; am2++) r(-6 + am2 * 3 + lean, TT + 10, 2, 2, '#2a1a10'); r(-9 + lean, TT + 1, 2, 7, '#a85a2a'); r(7 + lean, TT + 1, 2, 7, '#a85a2a'); r(-11 + lean, TT + 12, 3, 3, skin); rf(9, TT + 6, 2, 8, '#8a5a32'); rf(8, TT + 2, 4, 4, '#e8dcc0'); r(9 + lean, TT + 12, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'yavru') {
    ell(lean, TT + 11, 9, 7, shd('#f0c078')); ellF(4, TT + 4, 7, 6, shd('#f0c078')); rf(-4, TT + 1, 4, 8, '#a8682a'); rf(8, TT + 1, 3, 7, '#a8682a'); rf(6, TT + 5, 6, 4, '#fbf0dc'); rf(9, TT + 4, 3, 2, '#1a1a1e'); rf(2, TT + 2, 2, 2, '#1a1a1e'); rf(7, TT + 2, 2, 2, '#1a1a1e'); rf(7, TT + 9, 3, 2, '#ff8a9a'); r(-8 + lean, TT + 13, 16, 4, '#fbf6f0'); r(-2 + lean, TT + 13, 3, 4, '#e85a6a'); r(-11 + lean, TT + 13, 4, 3, skin); r(7 + lean, TT + 14, 4, 3, dark(skin, 0.15));
  } else if (o.on === 'inek') {                       /* 4. parti: benekli gövde */
    r(-10 + lean, TT, 20, 20, '#fbf8f0'); r(7 + lean, TT, 3, 20, '#d8d2c4'); r(-8 + lean, TT + 2, 6, 5, '#2a2628'); r(2 + lean, TT + 6, 7, 6, '#2a2628'); r(-9 + lean, TT + 12, 5, 5, '#2a2628'); r(-3 + lean, TT + 16, 6, 4, '#ffb0c0'); r(-1 + lean, TT, 3, 3, '#ffc94a');
  } else if (o.on === 'denizkizi') {
    r(-10 + lean, TB - 6, 20, 6, '#2fa89a'); for (var dz = 0; dz < 13; dz++) { var dzw = 9 - (dz >> 1); r(-dzw + lean, TB - 1 + dz, dzw * 2, 1, dz % 3 === 2 ? '#1f7a70' : dz % 3 ? '#3fc4b2' : '#2fa89a'); } r(-12 + lean, -4, 11, 4, '#3fc4b2'); r(2 + lean, -4, 11, 4, '#2fa89a'); r(-14 + lean, -6, 4, 3, '#7ae4d4'); r(11 + lean, -6, 4, 3, '#2fa89a'); r(-7 + lean, TT + 3, 6, 5, '#e88ac0'); r(1 + lean, TT + 3, 6, 5, '#d0709f');
  } else if (o.on === 'mumya') {
    for (var mu = 0; mu < 12 && TT + mu * 3 < -4; mu++) { r(-10 + lean, TT + mu * 3, 20, 2, mu & 1 ? '#f0e8d4' : '#e0d4b8'); r(-10 + lean, TT + mu * 3 + 2, 20, 1, '#b8a888'); } rf(8, TT + 14, 3, 11, '#f0e8d4');
  } else if (o.on === 'agac') {
    r(-9 + lean, TT, 18, -TT, '#8a5a32'); r(-9 + lean, TT, 2, -TT, '#b07a44'); r(6 + lean, TT, 3, -TT, '#5a3a1c'); for (var ag2 = 0; ag2 < 5; ag2++) r(-5 + (ag2 * 5) % 9 + lean, TT + 3 + ag2 * 6, 2, 4, '#5a3a1c'); r(-2 + lean, TT + 11, 5, 6, '#3a2210');
  } else if (o.on === 'corba') {                      /* tencere, kepçe */
    r(-11 + lean, TT + 5, 22, 13, '#b8c0c8'); r(-11 + lean, TT + 5, 3, 13, '#eef4f8'); r(7 + lean, TT + 6, 4, 12, '#7a848c'); r(-12 + lean, TT + 4, 24, 3, '#d8302a'); r(-9 + lean, TT + 4, 18, 1, '#ffb04a'); rf(3, TT - 8, 2, 13, '#8a949c'); rf(2, TT - 10, 6, 3, '#d8e0e6'); r(-14 + lean, TT + 8, 3, 3, skin); r(11 + lean, TT + 8, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'orgu') {                       /* örgü, iki şiş, yumak */
    r(-6 + lean, TT + 8, 12, 13, eC); for (var og = 0; og < 6; og++) r(-6 + lean, TT + 9 + og * 2, 12, 1, og & 1 ? lite(eC, 0.3) : dark(eC, 0.12)); for (og = 0; og < 14; og++) { p(-10 + og + lean, TT + 1 + (og >> 1), '#e8eef2'); p(9 - og + lean, TT + 1 + (og >> 1), '#c9a15e'); } ellF(12, TT + 19, 4, 4, shd(eC)); r(-8 + lean, TT + 6, 3, 3, skin); r(5 + lean, TT + 6, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'gramofon') {
    r(-9 + lean, TT + 11, 18, 8, '#8a4a24'); r(-9 + lean, TT + 11, 18, 1, '#c07a44'); ell(lean, TT + 10, 8, 2, function () { return '#22222a'; }); rf(5, TT + 2, 2, 8, '#c9952f'); for (var gm = 0; gm < 9; gm++) rf(5 + gm, TT - 1 - gm, 2, 4 + gm * 2, gm > 7 ? '#fff0a8' : gm & 1 ? '#f0b83a' : '#e0a830'); r(-11 + lean, TT + 14, 3, 3, skin); r(8 + lean, TT + 14, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'tuba') {
    ellF(3, TT + 9, 9, 10, function (nx, ny) { var d = nx * nx + ny * ny; return d < 0.3 ? null : nx + ny < -0.3 ? '#ffe48a' : d > 0.8 ? '#b8821c' : '#f0b83a'; }); rf(8, HY - 4, 5, TT - HY + 8, '#f0b83a'); rf(8, HY - 4, 1, TT - HY + 8, '#fff0a8'); ellF(10, HY - 7, 10, 5, function (nx, ny) { return nx * nx + ny * ny < 0.45 ? '#8a6010' : '#ffd24a'; }); handAt(3, TT + 13, fx > 0);
  } else if (o.on === 'zurna') {
    for (var zu = 0; zu < 17; zu++) rf(5 + zu, HY + 11 + (zu >> 1), 1, zu > 13 ? 4 + (zu - 13) * 2 : 3, zu > 15 ? '#e8c84a' : zu & 1 ? '#8a4a24' : '#a85e30'); rf(4, HY + 10, 2, 3, '#f0e6cc'); handAt(9, HY + 14, fx > 0); handAt(14, HY + 17, fx > 0);
  } else if (o.on === 'horon') {                      /* Karadeniz yerel kıyafeti: gümüş köstek, çapraz işleme */
    for (var hk = 0; hk < 8; hk++) { r(-7 + hk + lean, TT + 2 + hk, 2, 1, '#e8eef2'); r(5 - hk + lean, TT + 2 + hk, 2, 1, '#b8c4cc'); } r(-3 + lean, TT + 9, 6, 6, '#d8e0e6'); r(-1 + lean, TT + 11, 2, 2, '#2a4c7d'); for (hk = 0; hk < 5; hk++) { p(-9 + lean, TT + 3 + hk * 3, '#c9952f'); p(8 + lean, TT + 3 + hk * 3, '#c9952f'); } r(-10 + lean, TB - 3, 20, 3, '#a8242c'); r(-10 + lean, TB - 2, 20, 1, '#e8c84a');
  } else if (o.on === 'muhlama') {                    /* bakır tavada uzayan peynir */
    r(-9 + lean, TT + 10, 18, 5, '#c8703a'); r(-9 + lean, TT + 10, 18, 1, '#f0a870'); rf(9, TT + 11, 11, 2, '#8a4a24'); r(-8 + lean, TT + 8, 16, 3, '#ffd24a'); r(-6 + lean, TT + 8, 4, 1, '#fff0a0'); r(1 + lean, TT - 1, 2, 10, '#ffe07a'); r(-1 + lean, TT + 6, 6, 3, '#ffe07a'); r(0 + lean, TT - 6, 4, 5, '#e8c078'); r(-11 + lean, TT + 11, 3, 3, skin);
  } else if (o.on === 'maket') {                      /* maket tekne */
    for (var mt = 0; mt < 5; mt++) rf(-12 + mt, TT + 11 + mt, 25 - mt * 2, 1, mt < 1 ? '#f4f0e6' : mt < 3 ? '#2f6ab8' : '#a8242c'); rf(0, TT - 9, 1, 20, '#8a5a32'); for (mt = 0; mt < 13; mt++) { rf(2, TT - 7 + mt, 1 + (mt >> 1), 1, '#fbf6e8'); rf(-1 - (mt * 2 / 3 | 0), TT - 5 + mt, 1 + (mt * 2 / 3 | 0), 1, '#e0d8c4'); } r(-11 + lean, TT + 15, 3, 3, skin); r(8 + lean, TT + 15, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'kitaplar') {
    [['#c8342a', -9, 18], ['#2f6ab8', -8, 17], ['#e8b030', -9, 16], ['#3a8a4a', -7, 15], ['#8a4ab0', -8, 16]].forEach(function (q, qi) { r(q[1] + lean, TT + 14 - qi * 4, q[2], 4, q[0]); r(q[1] + lean, TT + 14 - qi * 4, q[2], 1, lite(q[0], 0.3)); r(q[1] + q[2] - 3 + lean, TT + 15 - qi * 4, 3, 2, '#f8f2e2'); }); r(-11 + lean, TT + 17, 3, 3, skin); r(8 + lean, TT + 17, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'baklava') {
    r(-13 + lean, TT + 9, 26, 6, '#c9952f'); r(-13 + lean, TT + 9, 26, 1, '#fff0a8'); for (var bv = 0; bv < 6; bv++) { r(-11 + bv * 4 + lean, TT + 6 - (bv & 1), 3, 4, '#d88a34'); r(-11 + bv * 4 + lean, TT + 6 - (bv & 1), 3, 1, '#f4c070'); r(-10 + bv * 4 + lean, TT + 5 - (bv & 1), 1, 1, '#6cc454'); } r(-14 + lean, TT + 11, 3, 3, skin); r(11 + lean, TT + 11, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'pano') {                       /* önlük tabela: balık resmi */
    r(-12 + lean, TT + 1, 24, 25, '#f4ead0'); r(-12 + lean, TT + 1, 24, 2, '#c8342a'); r(-12 + lean, TT + 24, 24, 2, '#c8342a'); r(-9 + lean, TT, 2, 2, '#5a3a20'); r(7 + lean, TT, 2, 2, '#5a3a20'); rf(-7, TT + 7, 12, 6, '#5f89a8'); rf(-7, TT + 10, 12, 2, '#dce8f0'); rf(-10, TT + 6, 3, 8, '#466880'); rf(3, TT + 8, 2, 2, '#14141a'); r(-8 + lean, TT + 17, 16, 2, '#8a5a32'); r(-5 + lean, TT + 20, 10, 2, '#8a5a32');
  } else if (o.on === 'aricizgi') {
    r(-10 + lean, TT, 20, 20, '#ffc42e'); r(-10 + lean, TT, 2, 20, '#ffe48a'); r(7 + lean, TT, 3, 20, '#d8921a'); r(-10 + lean, TT + 3, 20, 4, '#2a2420'); r(-10 + lean, TT + 10, 20, 4, '#2a2420'); r(-10 + lean, TT + 17, 20, 3, '#2a2420');
  } else if (o.on === 'penguen') {
    r(-11 + lean, TT, 22, 20, '#2a3242'); r(-11 + lean, TT, 2, 20, '#4a5670'); ell(lean, TT + 11, 8, 10, function (nx, ny) { return nx > 0.55 ? '#d0d8de' : '#fbfaf4'; }); rf(9, TT + 2, 4, 15, '#1e2432'); rf(-13, TT + 2, 4, 15, '#3a4458');
  } else if (o.on === 'kardan') {
    ell(lean, TT + 10, 13, 11, shd('#f4f8fc')); r(-2 + lean, TT + 6, 3, 3, '#2a2a30'); r(-2 + lean, TT + 12, 3, 3, '#2a2a30'); r(-9 + lean, TT - 1, 18, 4, eC); r(-9 + lean, TT - 1, 18, 1, lite(eC, 0.3)); rf(4, TT + 2, 4, 9, eC); rf(4, TT + 9, 4, 1, '#f4f0e6');
  } else if (o.on === 'dizustu') {
    r(-10 + lean, TT + 13, 20, 3, '#b8c0c8'); r(-10 + lean, TT + 13, 20, 1, '#e8eef2'); r(-9 + lean, TT + 2, 18, 11, '#8a929a'); r(-9 + lean, TT + 2, 18, 1, '#d8e0e4'); r(7 + lean, TT + 3, 2, 10, '#6a727a'); r(-1 + lean, TT + 6, 3, 3, '#f4f8fa'); r(-12 + lean, TT + 13, 3, 3, skin); r(9 + lean, TT + 13, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'harita') {
    for (var hr = 0; hr < 4; hr++) { r(-14 + hr * 7 + lean, TT + 2 + (hr & 1), 7, 14, hr & 1 ? '#e8d8a8' : '#f8ecc4'); } r(-11 + lean, TT + 5, 7, 4, '#8ac0d8'); r(-5 + lean, TT + 9, 6, 4, '#8aba6a'); r(3 + lean, TT + 5, 6, 5, '#8aba6a'); for (var hs2 = 0; hs2 < 6; hs2++) p(-9 + hs2 * 3 + lean, TT + 12 - (hs2 % 3), '#c8342a'); r(8 + lean, TT + 7, 2, 2, '#e0282a'); r(-15 + lean, TT + 9, 3, 3, skin); r(13 + lean, TT + 9, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'saat') {                       /* duvar saati */
    r(-8 + lean, TT + 13, 16, 7, '#6a3a1a'); r(-1 + lean, TT + 14, 3, 5, '#ffc94a'); ell(lean, TT + 7, 11, 9, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.68 ? (nx + ny < 0 ? '#b8743a' : '#7a4420') : '#fbf6e6'; }); r(-1 + lean, TT + 1, 2, 7, '#2a2a30'); rf(0, TT + 7, 6, 2, '#2a2a30'); p(lean, TT, '#c8342a'); p(lean, TT + 13, '#c8342a'); p(-7 + lean, TT + 7, '#c8342a'); p(7 + lean, TT + 7, '#c8342a');
  } else if (o.on === 'pide') {                       /* tahtada Karadeniz pidesi */
    r(-14 + lean, TT + 11, 28, 3, '#a8743a'); r(-14 + lean, TT + 11, 28, 1, '#d8a868'); ell(lean, TT + 8, 13, 4, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.55 ? (ny > 0.3 ? '#a8641e' : '#dc963e') : '#ffd868'; }); r(-3 + lean, TT + 6, 5, 3, '#fff8e8'); r(-2 + lean, TT + 7, 3, 2, '#ff9a1e'); p(-7 + lean, TT + 8, '#c8501e'); p(6 + lean, TT + 7, '#c8501e'); r(-12 + lean, TT + 13, 3, 3, skin); r(9 + lean, TT + 13, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'akvaryum') {                   /* cam fanusta kırmızı balık */
    ell(lean, TT + 8, 11, 10, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.84 ? '#e8f8ff' : ny < -0.45 ? '#d4ecf6' : ny > 0.62 ? '#e0c88a' : nx < -0.5 ? '#a8e0f4' : '#6cc0e0'; }); rf(-1, TT + 7, 7, 4, '#ff7a2a'); rf(0, TT + 6, 4, 1, '#ffb060'); rf(-4, TT + 6, 3, 6, '#ff9a4a'); pf(4, TT + 8, '#1a1a1e'); r(-7 + lean, TT - 2, 14, 2, '#f4fcff'); rf(-7, TT + 10, 1, 5, '#4aa04a'); rf(-6, TT + 12, 1, 3, '#4aa04a'); r(-12 + lean, TT + 14, 3, 3, skin); r(9 + lean, TT + 14, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'tavuk') {                      /* kucakta tavuk */
    ellF(-1, TT + 11, 9, 6, shd('#f4ece0')); rf(-11, TT + 4, 3, 7, '#e0d4c4'); rf(-9, TT + 3, 2, 6, '#fbf6ee'); ellF(6, TT + 4, 4, 5, shd('#fbf6ee')); rf(5, TT - 3, 4, 3, '#e0282a'); rf(6, TT - 4, 1, 1, '#e0282a'); rf(10, TT + 3, 3, 2, '#ffb02a'); rf(9, TT + 6, 2, 3, '#c81e22'); rf(7, TT + 2, 2, 2, '#1a1a1e'); rf(-5, TT + 10, 7, 4, '#d8ccba'); rf(-6, TT + 15, 12, 3, sv); handAt(5, TT + 15, fx > 0);
  } else if (o.on === 'trompet') {
    rf(5, HY + 10, 15, 2, '#ffc94a'); rf(5, HY + 10, 15, 1, '#fff0a8'); rf(8, HY + 13, 8, 2, '#c9952f'); rf(8, HY + 11, 1, 3, '#c9952f'); rf(15, HY + 11, 1, 3, '#a87a1c'); for (var tp = 0; tp < 5; tp++) rf(20 + tp, HY + 10 - tp, 1, 2 + tp * 2, tp > 3 ? '#fff0a8' : '#f0b83a'); for (tp = 0; tp < 3; tp++) rf(9 + tp * 2, HY + 7, 1, 3, '#e8eef2'); handAt(10, HY + 13, fx > 0);
  } else if (o.on === 'flut') {
    rf(2, HY + 11, 23, 2, '#d8e0e6'); rf(2, HY + 11, 23, 1, '#ffffff'); for (var fk = 0; fk < 5; fk++) rf(9 + fk * 3, HY + 10, 2, 1, '#8a98a2'); rf(24, HY + 11, 1, 2, '#8a98a2'); handAt(11, HY + 13, fx > 0); handAt(18, HY + 13, fx > 0);
  } else if (o.on === 'mangal') {                     /* kestane mangalı */
    r(-13 + lean, TT + 7, 26, 3, '#8a929a'); r(-13 + lean, TT + 7, 26, 1, '#d0d8dc'); r(-11 + lean, TT + 10, 22, 6, '#4a4a54'); r(-9 + lean, TT + 11, 18, 2, '#ff7a1e'); r(-6 + lean, TT + 11, 4, 1, '#ffe04a'); r(3 + lean, TT + 11, 3, 1, '#ffe04a'); for (var ks2 = 0; ks2 < 7; ks2++) { r(-12 + ks2 * 3 + (ks2 & 1) + lean, TT + 4 - (ks2 & 1) * 2, 4, 3, '#7a3a1a'); p(-11 + ks2 * 3 + (ks2 & 1) + lean, TT + 4 - (ks2 & 1) * 2, '#f0c888'); } r(-14 + lean, TT + 8, 3, 3, skin); r(12 + lean, TT + 8, 3, 3, dark(skin, 0.15));
  } else if (o.on === 'tutu') {                       /* bale eteği */
    for (var tt = 0; tt < 7; tt++) { r(-11 - tt + lean, TB - 5 + tt, 22 + tt * 2, 1, tt % 3 === 2 ? '#f090b4' : tt % 3 ? '#fbd0e0' : '#ffe8f0'); } for (tt = 0; tt < 9; tt++) r(-17 + tt * 4 + lean, TB + 2, 2, 2, '#fbd0e0'); r(-10 + lean, TB - 7, 20, 2, '#e86a98');
  }
  if (o.el && raise) {
    var ex = hand.x, ey = hand.y;
    if (o.el === 'cay') {                             /* ince belli bardakta çay (mola veren personel) */
      rf(ex, ey, 7, 1, '#f4f0e6'); rf(ex + 1, ey + 1, 5, 1, '#c8bfa8'); rf(ex + 2, ey - 6, 4, 1, '#e8f4f8'); rf(ex + 2, ey - 5, 4, 2, '#c8501e'); rf(ex + 3, ey - 3, 2, 1, '#a83a14'); rf(ex + 2, ey - 2, 4, 2, '#b8441a'); pf(ex + 2, ey - 5, '#f0a070');
    } else if (o.el === 'balon') {
      for (var ba2 = 0; ba2 < 27; ba2++) pf(ex + 2 + (((ba2 >> 3) & 1) ? 1 : 0), ey - ba2, '#e8e2d2');
      ellF(ex + 2, ey - 35, 7, 8, shd(eC)); rf(ex - 2, ey - 40, 2, 3, lite(eC, 0.6)); rf(ex + 1, ey - 27, 3, 2, dark(eC, 0.3));
    } else if (o.el === 'cicek') {
      rf(ex + 1, ey - 5, 4, 8, '#f0e6cc'); rf(ex, ey - 8, 7, 3, '#4a8a3a'); rf(ex + 2, ey - 10, 4, 3, '#6aaa4a');
      [[-1, -11, '#e8486a'], [3, -14, '#ffd24a'], [6, -11, '#f4f0ff'], [1, -8, '#ff8a3a'], [5, -8, '#c04ac0']].forEach(function (q) { rf(ex + q[0], ey + q[1], 3, 3, q[2]); pf(ex + q[0] + 1, ey + q[1] + 1, '#fff4b0'); });
    } else if (o.el === 'dondurma') {
      rf(ex + 1, ey - 5, 5, 2, '#e0ae66'); rf(ex + 2, ey - 3, 3, 3, '#c98f48'); pf(ex + 3, ey, '#a8743a');
      ellF(ex + 3, ey - 8, 4, 3, shd('#f08aa8')); ellF(ex + 3, ey - 12, 3, 2, shd('#fff0c8')); rf(ex + 3, ey - 16, 2, 2, '#d8283a');
    } else if (o.el === 'kitap') {
      rf(ex - 2, ey - 8, 14, 9, eC); rf(ex - 1, ey - 9, 6, 8, '#f8f2e2'); rf(ex + 5, ey - 9, 6, 8, '#e6dcc6'); rf(ex + 5, ey - 9, 1, 8, '#b8ac90');
      for (var kt = 0; kt < 3; kt++) { rf(ex, ey - 7 + kt * 2, 4, 1, '#a89c80'); rf(ex + 7, ey - 7 + kt * 2, 3, 1, '#a89c80'); }
    } else if (o.el === 'mektup') {
      rf(ex, ey - 8, 11, 8, '#f8f4ea'); rf(ex, ey - 1, 11, 1, '#c8bfa8'); for (var mk = 0; mk < 6; mk++) { pf(ex + mk, ey - 8 + Math.round(mk * 0.7), '#b8ac90'); pf(ex + 10 - mk, ey - 8 + Math.round(mk * 0.7), '#b8ac90'); }
      rf(ex + 5, ey - 5, 2, 2, '#d8283a');
    } else if (o.el === 'semsiye') {                  /* v2.29.3: güneş şemsiyesi */
      rf(ex + 2, ey - 34, 1, 38, '#8a5a32'); rf(ex + 1, ey + 3, 2, 2, '#5a3a20');
      ellF(ex + 2, ey - 32, 17, 11, function (nx, ny, x) { if (ny > 0.05) return null; var sg = Math.floor((nx + 1) * 3) & 1; return ny > -0.08 ? '#ffffff' : sg ? '#fdf6e6' : nx > 0.3 ? dark(eC, 0.15) : eC; }); rf(ex + 1, ey - 46, 3, 3, '#c9952f');
    } else if (o.el === 'pamuk') {                    /* pamuk şeker */
      rf(ex + 2, ey - 12, 1, 14, '#f4f0e6'); ellF(ex + 2, ey - 20, 8, 7, shd('#f8a8cc')); ellF(ex - 2, ey - 25, 5, 5, shd('#fbc0dc')); ellF(ex + 6, ey - 25, 5, 5, shd('#f49ac2')); ellF(ex + 2, ey - 29, 5, 4, shd('#ffd4e8'));
    } else if (o.el === 'firin') {                    /* fırıncı küreği, üstünde ekmek */
      rf(ex + 2, ey - 26, 2, 34, '#a8743a'); rf(ex + 2, ey - 26, 1, 34, '#c99a5a'); rf(ex - 4, ey - 40, 14, 15, '#c99a5a'); rf(ex - 4, ey - 40, 14, 1, '#e8c890'); rf(ex + 8, ey - 39, 2, 14, '#a07840');
      ellF(ex + 3, ey - 33, 6, 5, shd('#d88a34')); rf(ex, ey - 35, 2, 4, '#ffe0a0'); rf(ex + 4, ey - 35, 2, 4, '#ffe0a0');
    } else if (o.el === 'ucurtma') {                  /* uçurtma */
      for (var uc = 0; uc < 26; uc++) pf(ex + 2 + Math.round(uc * 0.35), ey - 2 - uc, '#e8e2d2');
      for (var ud = -8; ud <= 8; ud++) { var uw = 8 - Math.abs(ud); for (var ue = -uw; ue <= uw; ue++) pf(ex + 12 + ue, ey - 36 + ud, ue === 0 || ud === 0 ? '#fff4d0' : (ue < 0) === (ud < 0) ? eC : lite(eC, 0.35)); }
      [[13, -26, '#ffc94a'], [15, -22, '#e5533d'], [13, -18, '#5aa0d8']].forEach(function (q) { rf(ex + q[0] - 1, ey + q[1], 3, 2, q[2]); });
    } else if (o.el === 'kupa') {
      rf(ex - 2, ey - 14, 11, 7, '#ffc94a'); rf(ex - 2, ey - 14, 11, 1, '#fff0a8'); rf(ex - 1, ey - 13, 2, 5, '#fff0a8'); rf(ex + 7, ey - 13, 2, 6, '#b8821c'); rf(ex, ey - 7, 7, 2, '#e6a82a'); rf(ex + 2, ey - 5, 3, 3, '#c9952f'); rf(ex - 1, ey - 2, 9, 2, '#6a4424');
      rf(ex - 5, ey - 13, 2, 5, '#c9952f'); rf(ex - 4, ey - 13, 2, 1, '#e6be59'); rf(ex - 4, ey - 9, 2, 1, '#c9952f'); rf(ex + 10, ey - 13, 2, 5, '#a87a1c'); rf(ex + 9, ey - 13, 2, 1, '#c9952f'); rf(ex + 9, ey - 9, 2, 1, '#a87a1c');
    } else if (o.el === 'fener') {                    /* el feneri (gemici) */
      rf(ex + 1, ey - 2, 5, 1, '#8a929a'); rf(ex, ey - 1, 1, 3, '#8a929a'); rf(ex + 6, ey - 1, 1, 3, '#5a636b'); rf(ex, ey + 2, 7, 2, '#c9952f'); rf(ex, ey + 4, 7, 7, '#ffe08a'); rf(ex + 2, ey + 5, 3, 5, '#fffbe0'); rf(ex, ey + 4, 1, 7, '#6a4a14'); rf(ex + 6, ey + 4, 1, 7, '#6a4a14'); rf(ex - 1, ey + 11, 9, 2, '#a87a1c');
    } else if (o.el === 'rulo') {                     /* boya rulosu */
      rf(ex + 2, ey - 6, 2, 9, '#c0392b'); rf(ex + 2, ey - 12, 1, 6, '#9aa4ac'); rf(ex + 2, ey - 13, 8, 1, '#9aa4ac'); rf(ex + 10, ey - 17, 1, 5, '#9aa4ac'); rf(ex - 4, ey - 20, 14, 6, eC); rf(ex - 4, ey - 20, 14, 1, lite(eC, 0.35)); rf(ex - 4, ey - 15, 14, 1, dark(eC, 0.25)); rf(ex - 2, ey - 14, 1, 3, eC); rf(ex + 6, ey - 14, 1, 2, eC);
    } else if (o.el === 'diploma') {
      rf(ex - 3, ey - 5, 15, 5, '#f8f2e2'); rf(ex - 3, ey - 5, 15, 1, '#ffffff'); rf(ex - 3, ey - 1, 15, 1, '#cfc4a8'); rf(ex - 3, ey - 4, 1, 3, '#b8ac90'); rf(ex + 4, ey - 6, 3, 7, '#d8283a'); rf(ex + 3, ey + 1, 2, 3, '#d8283a'); rf(ex + 6, ey + 1, 2, 3, '#a81e2c');
    } else if (o.el === 'bal') {                      /* bal kavanozu */
      rf(ex - 1, ey - 11, 9, 11, '#e89a1e'); rf(ex - 1, ey - 11, 2, 11, '#ffd070'); rf(ex + 6, ey - 11, 2, 11, '#b8700e'); rf(ex - 2, ey - 14, 11, 3, '#f4f0e6'); rf(ex - 2, ey - 12, 11, 1, '#c8bfa8'); rf(ex + 1, ey - 8, 5, 5, '#fff4d0'); rf(ex + 2, ey - 6, 3, 1, '#c9952f');
    } else if (o.el === 'pizza') {                  /* 5. parti */
      rf(ex + 2, ey - 9, 1, 8, '#e8dcc0'); ellF(ex + 3, ey - 14, 13, 5, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.72 ? '#e0a050' : ny < -0.4 ? '#ffe48a' : '#f8c84a'; }); [[-6, -14], [0, -16], [5, -13], [9, -15], [-1, -12]].forEach(function (q, qi) { rf(ex + 2 + q[0], ey + q[1], 3, 2, qi & 1 ? '#5aa03e' : '#d8382a'); }); rf(ex - 9, ey - 11, 24, 1, '#a8682a');
    } else if (o.el === 'cezve') {
      rf(ex - 2, ey - 1, 10, 2, '#5a3216'); rf(ex + 8, ey - 5, 9, 9, '#c8703a'); rf(ex + 8, ey - 5, 2, 9, '#f0a870'); rf(ex + 15, ey - 5, 2, 9, '#8a4420'); rf(ex + 7, ey - 7, 11, 2, '#e08a50'); rf(ex + 8, ey - 8, 9, 2, '#a8784a'); rf(ex + 10, ey - 9, 4, 1, '#d8b080');
    } else if (o.el === 'balonkopek') {
      [[4, -14, 7, 4], [-2, -9, 2, 5], [9, -9, 2, 5], [12, -18, 5, 3], [10, -23, 2, 4], [-4, -18, 1, 5]].forEach(function (q) { ellF(ex + q[0], ey + q[1], q[2], q[3], function (nx, ny) { return nx + ny < -0.6 ? '#ffd0e8' : nx + ny > 0.8 ? '#c83a8a' : '#f45ab0'; }); }); rf(ex + 1, ey - 5, 1, 6, '#f45ab0');
    } else if (o.el === 'baloncuk') {
      rf(ex + 1, ey - 8, 2, 10, '#3f9ad8'); ellF(ex + 2, ey - 11, 4, 4, function (nx, ny) { return nx * nx + ny * ny < 0.4 ? '#d8f4ff' : '#3f9ad8'; }); [[10, -18, 4], [17, -26, 3], [6, -29, 5], [14, -36, 2], [20, -14, 2]].forEach(function (q) { ellF(ex + q[0], ey + q[1], q[2], q[2], function (nx, ny) { var d = nx * nx + ny * ny; return nx + ny < -0.7 && d < 0.8 ? '#ffffff' : d > 0.6 ? (nx > 0 ? '#e8a8f0' : '#8ad8f8') : null; }); });
    } else if (o.el === 'def') {
      ellF(ex + 6, ey - 8, 10, 10, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.76 ? '#a85a28' : nx + ny < -0.6 ? '#fffaf0' : '#f0e4c8'; }); [[-3, -8], [6, -18], [15, -8], [6, 1], [0, -15], [12, -15]].forEach(function (q) { rf(ex + q[0], ey + q[1], 2, 2, '#ffd24a'); }); rf(ex + 4, ey - 9, 5, 1, '#c8342a'); rf(ex + 6, ey - 11, 1, 5, '#c8342a');
    } else if (o.el === 'klaket') {
      rf(ex - 1, ey - 13, 20, 14, '#22222a'); rf(ex + 1, ey - 9, 16, 1, '#f4f0e6'); rf(ex + 1, ey - 5, 16, 1, '#f4f0e6'); rf(ex + 9, ey - 9, 1, 8, '#f4f0e6'); for (var kk2 = 0; kk2 < 20; kk2++) rf(ex - 1 + kk2, ey - 15 - (kk2 >> 1), 1, 4, ((kk2 + 1) >> 2) & 1 ? '#f8f8f4' : '#1a1a1e'); rf(ex - 1, ey - 13, 20, 1, '#8a949c');
    } else if (o.el === 'kart') {
      rf(ex, ey - 17, 9, 14, '#e8282a'); rf(ex, ey - 17, 2, 14, '#ff8a7a'); rf(ex + 8, ey - 17, 1, 14, '#a8141c'); rf(ex + 1, ey - 3, 3, 4, skin); rf(-3, TT + 3, 2, 7, '#1a1a1e'); rf(-4, TT + 10, 4, 3, '#ffd24a');
    } else if (o.el === 'dur') {
      rf(ex + 2, ey - 16, 2, 20, '#d8d2c4'); ellF(ex + 3, ey - 23, 10, 10, function (nx, ny) { var m = Math.max(Math.abs(nx), Math.abs(ny), (Math.abs(nx) + Math.abs(ny)) * 0.72); return m > 0.98 ? null : m > 0.84 ? '#ffffff' : '#d8282a'; }); rf(ex - 3, ey - 25, 13, 5, '#ffffff'); rf(ex - 1, ey - 24, 9, 1, '#d8282a'); rf(ex - 1, ey - 22, 9, 1, '#d8282a');
    } else if (o.el === 'elmasekeri') {
      rf(ex + 2, ey - 26, 2, 30, '#a8743a'); rf(ex - 3, ey - 28, 12, 9, '#e8c890'); rf(ex - 3, ey - 28, 12, 1, '#fff0c8'); [[-8, -30], [-2, -36], [5, -37], [11, -31], [-8, -21], [11, -22], [2, -33]].forEach(function (q) { rf(ex + q[0] + 2, ey + q[1] + 3, 1, 4, '#f4ead0'); ellF(ex + q[0] + 2, ey + q[1], 3, 3, function (nx, ny) { return nx + ny < -0.4 ? '#ffb0a8' : nx + ny > 0.7 ? '#8a0e18' : '#d8182a'; }); });
    } else if (o.el === 'deney') {
      rf(ex + 2, ey - 16, 4, 8, '#d8f0f8'); rf(ex + 1, ey - 17, 6, 2, '#f8fcff'); for (var dt2 = 0; dt2 < 11; dt2++) rf(ex + 4 - 2 - (dt2 >> 1) - 1, ey - 8 + dt2, 6 + (dt2 >> 1) * 2, 1, dt2 < 3 ? '#d8f0f8' : dt2 & 1 ? '#6ae05a' : '#4ac83a'); rf(ex + 1, ey - 5, 1, 7, '#ffffff'); [[2, -21, 2], [6, -25, 3], [1, -30, 2]].forEach(function (q) { ellF(ex + q[0], ey + q[1], q[2], q[2], function (nx, ny) { return nx + ny < 0 ? '#c8ffb8' : '#6ae05a'; }); });
    } else if (o.el === 'megafon') {
      for (var mg2 = 0; mg2 < 13; mg2++) rf(ex + 1 + mg2, ey - 9 - (mg2 >> 1), 1, 5 + (mg2 >> 1) * 2, mg2 > 11 ? '#f4f0e6' : mg2 > 9 ? '#a8242c' : '#e8483a'); rf(ex - 2, ey - 9, 3, 5, '#2a2a30'); rf(ex + 1, ey - 4, 3, 6, '#2a2a30');
    } else if (o.el === 'ruzgar') {                   /* rüzgâr gülü */
      rf(ex + 2, ey - 18, 1, 21, '#c99a5a'); [[0, -8, '#e8483a'], [1, 0, '#3f9ad8'], [-8, 0, '#ffc94a'], [-8, -8, '#5ab052']].forEach(function (q) { for (var rz = 0; rz < 7; rz++) rf(ex + 2 + q[0] + (q[0] < 0 ? rz : 0), ey - 21 + q[1] + rz, 7 - rz, 1, rz > 3 ? dark(q[2], 0.2) : q[2]); }); rf(ex + 1, ey - 22, 3, 3, '#ffffff');
    } else if (o.el === 'sis') {                      /* şişte balık */
      rf(ex + 2, ey - 26, 1, 29, '#c8d0d6'); [[-22, '#d88a34'], [-15, '#c8342a'], [-11, '#d88a34'], [-4, '#5aa03e']].forEach(function (q, qi) { rf(ex - 1, ey + q[0], 7, qi & 1 ? 3 : 6, q[1]); rf(ex - 1, ey + q[0], 7, 1, lite(q[1], 0.35)); });
    } else if (o.el === 'damali') {                   /* yarış bayrağı */
      rf(ex + 2, ey - 32, 1, 36, '#d8d2c4'); for (var dy2 = 0; dy2 < 4; dy2++) for (var dx3 = 0; dx3 < 6; dx3++) rf(ex + 3 + dx3 * 3, ey - 32 + dy2 * 3 + (dx3 >> 1), 3, 3, (dx3 + dy2) & 1 ? '#1e1e24' : '#f8f8f4');
    } else if (o.el === 'dis') {                      /* dev diş fırçası */
      rf(ex + 1, ey - 26, 4, 32, '#3f9ad8'); rf(ex + 1, ey - 26, 1, 32, '#9ad4f4'); rf(ex + 5, ey - 27, 5, 13, '#f8fcff'); for (var dr = 0; dr < 6; dr++) rf(ex + 5, ey - 26 + dr * 2, 5, 1, '#b8dcf0'); rf(ex + 1, ey - 29, 4, 3, '#2a7ab8');
    } else if (o.el === 'kalem') {
      rf(ex, ey - 24, 6, 28, '#ffc42e'); rf(ex, ey - 24, 2, 28, '#ffe48a'); rf(ex + 5, ey - 24, 1, 28, '#d8921a'); for (var kl2 = 0; kl2 < 6; kl2++) rf(ex + (kl2 >> 1), ey - 25 - kl2, 6 - kl2, 1, kl2 > 3 ? '#2a2a30' : '#f0d8a8'); rf(ex, ey + 2, 6, 2, '#8a949c'); rf(ex, ey + 4, 6, 3, '#f08aa8');
    } else if (o.el === 'anahtar') {
      rf(ex + 1, ey - 18, 3, 21, '#f0b83a'); rf(ex + 1, ey - 18, 1, 21, '#fff0a8'); rf(ex + 4, ey - 4, 4, 2, '#f0b83a'); rf(ex + 4, ey, 5, 2, '#f0b83a'); ellF(ex + 2, ey - 24, 7, 7, function (nx, ny) { var d = nx * nx + ny * ny; return d < 0.22 ? null : nx + ny < -0.3 ? '#fff0a8' : '#e0a830'; });
    } else if (o.el === 'makas') {
      for (var mk2 = 0; mk2 < 16; mk2++) { rf(ex + 6 - (mk2 >> 1), ey - 6 - mk2, 2, 1, '#d8e0e6'); rf(ex + (mk2 >> 1), ey - 6 - mk2, 2, 1, '#a8b4bc'); } [[-3], [5]].forEach(function (q) { ellF(ex + 1 + q[0], ey - 2, 4, 4, function (nx, ny) { return nx * nx + ny * ny < 0.3 ? null : '#d8302a'; }); });
    } else if (o.el === 'tabak') {                    /* çubukta dönen tabaklar */
      [[-2, 24, '#e8483a'], [7, 33, '#3f9ad8'], [16, 22, '#ffc94a']].forEach(function (q) { for (var td2 = 0; td2 < q[1]; td2++) rf(ex + 2 + Math.round((q[0] - 2) * td2 / q[1]), ey - td2, 1, 1, '#c99a5a'); rf(ex + q[0] - 6, ey - q[1] - 2, 13, 2, q[2]); rf(ex + q[0] - 4, ey - q[1], 9, 1, dark(q[2], 0.25)); rf(ex + q[0] - 5, ey - q[1] - 2, 5, 1, '#ffffff'); });
    } else if (o.el === 'marakas') {
      rf(ex + 1, ey - 8, 2, 11, '#a8743a'); ellF(ex + 2, ey - 14, 5, 7, function (nx, ny) { return Math.abs(ny) < 0.16 ? '#ffc94a' : nx > 0.4 ? '#a8242c' : '#e8483a'; }); rf(ex + 9, ey - 5, 2, 8, '#a8743a'); ellF(ex + 11, ey - 10, 4, 6, function (nx, ny) { return Math.abs(ny) < 0.16 ? '#ffc94a' : nx > 0.4 ? '#1f6a4a' : '#3aa878'; });
    } else if (o.el === 'tava') {                     /* tavada hamsiler */
      rf(ex - 1, ey - 1, 9, 2, '#3a2a1c'); ellF(ex + 15, ey - 4, 10, 6, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.8 ? '#4a4e58' : '#24262e'; }); for (var tv = 0; tv < 3; tv++) { rf(ex + 9, ey - 7 + tv * 2, 9 + (tv & 1) * 2, 1, '#f0b050'); rf(ex + 9, ey - 6 + tv * 2, 9 + (tv & 1) * 2, 1, '#c87a24'); }
    } else if (o.el === 'flama') {                    /* 3. parti: rehber flaması */
      rf(ex + 2, ey - 34, 1, 38, '#d8d2c4'); for (var fm = 0; fm < 14; fm++) rf(ex + 3 + fm, ey - 34 + (fm >> 2), 1, 11 - (fm >> 1), fm % 5 === 4 ? '#fff4d0' : eC); rf(ex + 1, ey - 36, 3, 2, '#ffc94a');
    } else if (o.el === 'lolipop') {
      rf(ex + 2, ey - 12, 2, 15, '#f8f4ea'); ellF(ex + 3, ey - 20, 9, 9, function (nx, ny) { var d = Math.sqrt(nx * nx + ny * ny), a2 = Math.atan2(ny, nx) / 6.283; return (d * 1.8 + a2 + 3) % 0.5 < 0.25 ? '#ff6a9a' : d > 0.9 ? '#ffd0e0' : '#fff4f8'; });
    } else if (o.el === 'misir') {
      rf(ex + 1, ey - 3, 5, 6, '#7ab04a'); rf(ex - 1, ey - 7, 3, 7, '#8ac85a'); rf(ex + 5, ey - 7, 3, 7, '#5a9a3a'); for (var my = 0; my < 6; my++) for (var mx = 0; mx < 3; mx++) { rf(ex + mx * 2 + 1, ey - 17 + my * 2, 2, 2, (mx + my) & 1 ? '#ffd24a' : '#f0aa1e'); } rf(ex + 2, ey - 19, 3, 2, '#ffe48a');
    } else if (o.el === 'halter') {
      rf(ex - 19, ey - 4, 44, 2, '#c8d0d6'); rf(ex - 19, ey - 3, 44, 1, '#7a848c'); [[-22, 4, 18], [-17, 3, 12], [24, 4, 18], [20, 3, 12]].forEach(function (q) { rf(ex + q[0], ey - 3 - (q[2] >> 1), q[1], q[2], '#2f323a'); rf(ex + q[0], ey - 3 - (q[2] >> 1), 1, q[2], '#7a808a'); });
    } else if (o.el === 'vezir') {                    /* satranç veziri */
      rf(ex - 1, ey - 3, 10, 3, '#2a2a34'); rf(ex, ey - 5, 8, 2, '#4a4a58'); rf(ex + 2, ey - 14, 4, 9, '#2a2a34'); rf(ex + 2, ey - 14, 1, 9, '#6a6a7a'); rf(ex, ey - 16, 8, 2, '#4a4a58'); rf(ex - 1, ey - 21, 2, 5, '#2a2a34'); rf(ex + 3, ey - 22, 2, 6, '#2a2a34'); rf(ex + 7, ey - 21, 2, 5, '#2a2a34'); rf(ex, ey - 18, 8, 2, '#2a2a34'); pf(ex - 1, ey - 22, '#ffc94a'); pf(ex + 3, ey - 23, '#ffc94a'); pf(ex + 8, ey - 22, '#ffc94a');
    } else if (o.el === 'kepce') {                    /* böcek filesi, içinde kelebek */
      rf(ex + 2, ey - 20, 2, 26, '#a8743a'); ellF(ex + 4, ey - 28, 8, 8, function (nx, ny, x, y) { var d = nx * nx + ny * ny; return d > 0.72 ? '#8a929a' : (x + y) & 1 ? '#f4f8f0' : null; }); rf(ex + 1, ey - 30, 3, 4, '#ff8a2a'); rf(ex + 5, ey - 30, 3, 4, '#ffb04a'); rf(ex + 4, ey - 30, 1, 5, '#2a2a30');
    } else if (o.el === 'jonglor') {
      [[4, -11, '#e0403a'], [5, -22, '#ffc94a'], [14, -26, '#3f9ad8'], [18, -15, '#5ab052']].forEach(function (q) { ellF(ex + q[0], ey + q[1], 3, 3, shd(q[2])); });
    } else if (o.el === 'can') {
      rf(ex + 1, ey - 5, 3, 6, '#6a3a1a'); rf(ex, ey - 8, 5, 3, '#ffd24a'); rf(ex - 2, ey - 14, 9, 6, '#f0b83a'); rf(ex - 2, ey - 14, 2, 6, '#fff0a8'); rf(ex + 5, ey - 14, 2, 6, '#b8821c'); rf(ex - 4, ey - 17, 13, 3, '#f0b83a'); rf(ex - 4, ey - 17, 13, 1, '#a87a1c'); rf(ex + 1, ey - 19, 3, 2, '#7a5a14');
    } else if (o.el === 'terazi') {
      rf(ex + 2, ey - 2, 7, 2, '#c9952f'); rf(ex + 8, ey - 22, 2, 22, '#c9952f'); rf(ex + 8, ey - 22, 1, 22, '#fff0a8'); rf(ex + 1, ey - 21, 17, 2, '#e0a830'); [[1, 8], [16, 5]].forEach(function (q) { rf(ex + q[0] + 1, ey - 19, 1, q[1], '#c8bfa8'); rf(ex + q[0] - 3, ey - 19 + q[1], 9, 2, '#ffc94a'); rf(ex + q[0] - 2, ey - 17 + q[1], 7, 1, '#a87a1c'); });
    } else if (o.el === 'supurge') {
      rf(ex + 2, ey - 20, 2, 34, '#8a5a32'); rf(ex + 2, ey - 20, 1, 34, '#b88050'); for (var sp2 = 0; sp2 < 10; sp2++) rf(ex + 3 - (sp2 >> 1) - 1, ey - 32 + (10 - sp2) - 0, 2 + sp2 - (sp2 & 1), 1, '#c9a15e'); rf(ex - 2, ey - 34, 10, 12, '#d8b060'); for (sp2 = 0; sp2 < 5; sp2++) rf(ex - 2 + sp2 * 2, ey - 35 - (sp2 & 1), 1, 12, '#a87a34'); rf(ex, ey - 23, 6, 3, '#a8242c');
    } else if (o.el === 'kukla') {                    /* ipli kukla */
      rf(ex - 5, ey - 2, 16, 2, '#8a5a32'); rf(ex + 2, ey - 5, 2, 8, '#a8743a'); [[-4, 7], [3, 4], [9, 8]].forEach(function (q) { rf(ex + q[0], ey, 1, q[1], '#f4f0e6'); }); ellF(ex + 3, ey + 6, 3, 3, shd('#f0c8a0')); rf(ex, ey + 2, 7, 2, '#c8342a'); rf(ex, ey + 9, 7, 7, '#2f6ab8'); rf(ex - 4, ey + 8, 4, 2, '#2f6ab8'); rf(ex + 7, ey + 9, 4, 2, '#2f6ab8'); rf(ex, ey + 16, 2, 5, '#3a2a1c'); rf(ex + 5, ey + 16, 2, 5, '#3a2a1c'); pf(ex + 2, ey + 6, '#1a1a1e'); pf(ex + 5, ey + 6, '#1a1a1e');
    }
    handAt(ex, ey, fx > 0);
  }
  if (o.kol && !carrying && !raise) {
    if (o.kol === 'kaykay') {
      rf(hand.x + 1, hand.y - 11, 4, 22, eC); rf(hand.x + 1, hand.y - 11, 1, 22, lite(eC, 0.3)); rf(hand.x + 2, hand.y - 12, 2, 1, eC); rf(hand.x + 2, hand.y + 11, 2, 1, dark(eC, 0.2));
      rf(hand.x + 5, hand.y - 8, 2, 4, '#f4f0e6'); rf(hand.x + 5, hand.y + 5, 2, 4, '#f4f0e6'); rf(hand.x + 2, hand.y - 3, 2, 3, '#fff4b0');
    } else if (o.kol === 'top') {
      ellF(hand.x + 3, hand.y + 1, 5, 5, function (nx, ny, x, y) { return (x === 0 && y === 0) || (Math.abs(x) === 1 && y === 0) || (x === 0 && Math.abs(y) === 1) || (Math.abs(x) === 4 && Math.abs(y) < 2) || (Math.abs(y) === 4 && Math.abs(x) < 2) ? '#1a1a1e' : nx + ny > 0.7 ? '#c4c8cc' : '#f8f8f4'; });
    } else if (o.kol === 'raket') {                   /* v2.29.3: tenis raketi */
      rf(hand.x + 2, hand.y - 3, 2, 8, '#2a2a30'); ellF(hand.x + 3, hand.y + 11, 6, 7, function (nx, ny, x, y) { return nx * nx + ny * ny > 0.6 ? eC : (x + y) & 1 ? '#f8f4ea' : null; });
    } else if (o.kol === 'alet') {                    /* alet çantası */
      rf(hand.x - 1, hand.y + 1, 8, 1, '#8a929a'); rf(hand.x - 1, hand.y + 1, 1, 3, '#8a929a'); rf(hand.x + 6, hand.y + 1, 1, 3, '#8a929a'); rf(hand.x - 4, hand.y + 4, 14, 8, '#c8372a'); rf(hand.x - 4, hand.y + 4, 14, 1, '#f0705a'); rf(hand.x - 4, hand.y + 7, 14, 1, '#8a1f16'); rf(hand.x + 1, hand.y + 6, 4, 3, '#ffc94a');
    } else if (o.kol === 'sulama') {                  /* sulama kabı */
      rf(hand.x - 2, hand.y + 2, 10, 10, '#4a9a78'); rf(hand.x - 2, hand.y + 2, 1, 10, '#7ac8a4'); rf(hand.x + 6, hand.y + 3, 2, 9, '#2f6a52'); rf(hand.x - 1, hand.y, 8, 1, '#2f6a52'); for (var su = 0; su < 7; su++) rf(hand.x + 8 + su, hand.y + 9 - su, 2, 2, '#4a9a78'); rf(hand.x + 14, hand.y + 1, 3, 4, '#7ac8a4');
    } else if (o.kol === 'teyp') {                    /* kasetçalar */
      rf(hand.x - 4, hand.y, 15, 1, '#8a929a'); rf(hand.x - 4, hand.y, 1, 4, '#8a929a'); rf(hand.x + 10, hand.y, 1, 4, '#8a929a'); rf(hand.x - 6, hand.y + 3, 19, 11, '#34343e'); rf(hand.x - 6, hand.y + 3, 19, 1, '#7a7a8a'); ellF(hand.x - 2, hand.y + 9, 3, 3, function (nx, ny) { return nx * nx + ny * ny < 0.2 ? '#1a1a1e' : '#a8b0b8'; }); ellF(hand.x + 9, hand.y + 9, 3, 3, function (nx, ny) { return nx * nx + ny * ny < 0.2 ? '#1a1a1e' : '#a8b0b8'; }); rf(hand.x + 2, hand.y + 7, 4, 3, eC); rf(hand.x + 1, hand.y + 5, 6, 1, '#e5533d');
    } else if (o.kol === 'file') {                    /* portakal filesi */
      rf(hand.x + 1, hand.y, 3, 3, '#3a8a5a'); [[0, 6], [5, 6], [-1, 11], [3, 11], [7, 11], [2, 15], [5, 15]].forEach(function (q) { ellF(hand.x + q[0], hand.y + q[1], 2, 2, shd('#f0892a')); }); for (var fl2 = 0; fl2 < 13; fl2++) { pf(hand.x - 3 + (fl2 >> 1), hand.y + 4 + fl2, '#3a8a5a'); pf(hand.x + 8 - (fl2 >> 1), hand.y + 4 + fl2, '#3a8a5a'); }
    } else if (o.kol === 'kova') {                    /* midye kovası */
      rf(hand.x - 3, hand.y + 1, 1, 4, '#8a929a'); rf(hand.x + 9, hand.y + 1, 1, 4, '#8a929a'); rf(hand.x - 3, hand.y, 13, 1, '#8a929a'); rf(hand.x - 3, hand.y + 5, 13, 9, '#5a8fb8'); rf(hand.x - 3, hand.y + 5, 2, 9, '#8fc0e0'); rf(hand.x + 7, hand.y + 5, 3, 9, '#3f6a8c'); rf(hand.x - 3, hand.y + 12, 13, 1, '#3f6a8c'); [[-2, 3], [2, 2], [6, 3]].forEach(function (q) { rf(hand.x + q[0], hand.y + q[1], 4, 3, '#22242e'); rf(hand.x + q[0], hand.y + q[1], 3, 1, '#6a6e88'); });
    } else if (o.kol === 'mangalk') {                  /* 5. parti */
      rf(12, -17, 19, 5, '#3a3a42'); rf(12, -17, 19, 1, '#7a848c'); rf(13, -19, 17, 2, '#e8582a'); rf(16, -19, 3, 1, '#ffd24a'); rf(24, -19, 3, 1, '#ffd24a'); for (var mg3 = 0; mg3 < 12; mg3++) { rf(14 + (mg3 >> 2), -12 + mg3, 2, 1, '#5a5a64'); rf(27 - (mg3 >> 2), -12 + mg3, 2, 1, '#4a4a54'); } rf(14, -22, 6, 3, '#d88a34'); rf(22, -22, 6, 3, '#c87a24'); rf(14, -22, 6, 1, '#f4c070'); rf(22, -22, 6, 1, '#f4c070'); rf(17, -30, 2, 3, '#d8dce4'); rf(24, -33, 2, 4, '#c8ccd4');
    } else if (o.kol === 'kizak') {
      for (var kz2 = 0; kz2 < 10; kz2++) rf(hand.x + kz2, hand.y + Math.round(kz2 * 0.9), 1, 1, '#e8dcc0'); rf(13, -8, 20, 2, '#d8382a'); rf(13, -8, 20, 1, '#ff8a7a'); rf(15, -6, 2, 4, '#a8743a'); rf(27, -6, 2, 4, '#a8743a'); rf(11, -2, 22, 2, '#c8d0d6'); rf(10, -6, 2, 4, '#c8d0d6'); rf(10, -7, 4, 2, '#c8d0d6'); rf(20, -13, 9, 5, '#3f9ad8'); rf(20, -13, 9, 1, '#a8dcf4'); rf(24, -13, 2, 5, '#ffd24a');
    } else if (o.kol === 'kazma') {
      for (var kq2 = 0; kq2 < 30; kq2++) rf(hand.x + 1 + Math.round(kq2 * 0.15), hand.y + 12 - kq2, 2, 1, kq2 & 1 ? '#a8743a' : '#8a5a32'); for (kq2 = -11; kq2 < 12; kq2++) rf(hand.x + 6 + kq2, hand.y - 19 + Math.round(kq2 * kq2 * 0.05), 1, 3, kq2 < 0 ? '#c8d0d6' : '#8a949c');
    } else if (o.kol === 'balta') {
      for (var bt2 = 0; bt2 < 28; bt2++) rf(hand.x + 1, hand.y + 12 - bt2, 2, 1, bt2 & 1 ? '#a8743a' : '#8a5a32'); rf(hand.x + 3, hand.y - 17, 9, 9, '#a8b4bc'); rf(hand.x + 10, hand.y - 19, 3, 13, '#e8f0f4'); rf(hand.x - 2, hand.y - 16, 4, 6, '#7a848c'); rf(12, -5, 19, 5, '#8a5a32'); rf(12, -5, 19, 1, '#b8844a'); rf(14, -10, 16, 5, '#a86a3a'); rf(14, -10, 16, 1, '#d09a5a'); rf(29, -5, 3, 5, '#f0d8a8'); rf(28, -10, 3, 5, '#f0d8a8');
    } else if (o.kol === 'balik') {                   /* 4. parti: kuyruğundan tutulan koca balık */
      for (var bl = 0; bl < 21; bl++) { var bw = bl < 4 ? 3 - (bl >> 1) : Math.round(Math.sin((bl - 3) / 18 * 3) * 5) + 1; rf(hand.x + 3 - bw, hand.y + bl, bw, 1, '#5f89a8'); rf(hand.x + 3, hand.y + bl, bw, 1, '#dce8f0'); } rf(hand.x, hand.y - 3, 7, 3, '#466880'); rf(hand.x + 1, hand.y + 17, 2, 2, '#14141a');
    } else if (o.kol === 'cuval') {                   /* fındık çuvalı */
      ellF(hand.x + 5, -9, 9, 9, shd('#c8a468')); rf(hand.x - 1, -19, 12, 3, '#e0c08a'); [[0, -21], [4, -22], [8, -21], [2, -20], [6, -20]].forEach(function (q) { rf(hand.x + q[0], q[1], 3, 3, '#a8622a'); pf(hand.x + q[0], q[1], '#e8b070'); }); rf(hand.x + 2, -11, 6, 1, '#8a6a34'); rf(hand.x + 3, -8, 4, 1, '#8a6a34');
    } else if (o.kol === 'keci') {
      for (var kc = 0; kc < 12; kc++) pf(hand.x + kc, hand.y + 1 + Math.round(kc * 0.3), '#c99a5a'); rf(16, -14, 15, 8, '#f4f0e8'); rf(16, -14, 15, 1, '#ffffff'); rf(16, -7, 15, 1, '#c8c0b0'); rf(17, -6, 2, 6, '#d8d0c0'); rf(21, -6, 2, 6, '#b8b0a0'); rf(27, -6, 2, 6, '#d8d0c0'); rf(28, -21, 7, 7, '#f4f0e8'); rf(34, -18, 3, 3, '#e0d8c8'); rf(28, -25, 2, 4, '#8a7a5a'); rf(27, -27, 2, 3, '#8a7a5a'); rf(32, -19, 1, 2, '#1a1a1e'); rf(33, -14, 2, 3, '#d8d0c0'); rf(14, -16, 3, 3, '#f4f0e8'); rf(19, -13, 5, 4, '#8a6a4a');
    } else if (o.kol === 'skuter') {
      rf(12, -27, 7, 2, '#2a2a30'); rf(15, -27, 2, 22, eC); rf(15, -27, 1, 22, lite(eC, 0.35)); rf(-6, -4, 23, 2, eC); rf(-6, -3, 23, 1, dark(eC, 0.3)); ellF(17, -3, 3, 3, function (nx, ny) { return nx * nx + ny * ny < 0.25 ? '#d8e0e6' : '#2a2a30'; }); ellF(-6, -3, 3, 3, function (nx, ny) { return nx * nx + ny * ny < 0.25 ? '#d8e0e6' : '#2a2a30'; });
    } else if (o.kol === 'lahana') {                  /* kara lahana demeti */
      [[-4, 4, 5, '#2f6a3a'], [3, 3, 6, '#3f8a4a'], [10, 5, 5, '#2a5a34'], [1, 9, 6, '#4a9a54'], [7, 10, 5, '#357a40']].forEach(function (q) { ellF(hand.x + q[0], hand.y + q[1], q[2], q[2] - 1, function (nx, ny, x) { return x === 0 ? '#a8d8a0' : nx * nx + ny * ny > 0.75 ? lite(q[3], 0.25) : q[3]; }); }); rf(hand.x, hand.y, 5, 3, '#c8e0b8');
    } else if (o.kol === 'ag') {                      /* omuzdan sarkan ağ, mantarlar */
      for (var an3 = 0; an3 < 18; an3++) for (var am = 0; am < 13; am++) if ((an3 + am) % 4 === 0 || (an3 - am + 40) % 4 === 0) pf(hand.x - 3 + am, hand.y - 1 + an3, am & 1 ? '#3f8a7a' : '#5ab0a0'); for (an3 = 0; an3 < 4; an3++) rf(hand.x - 4 + an3 * 4, hand.y + 16, 3, 3, an3 & 1 ? '#e8b070' : '#d8482a'); rf(hand.x - 3, hand.y - 2, 13, 2, '#e8dcc0');
    } else if (o.kol === 'lastik') {
      ellF(hand.x + 5, hand.y + 5, 9, 9, function (nx, ny, x, y) { var d = nx * nx + ny * ny; return d < 0.16 ? '#8a949c' : d < 0.3 ? '#c8d0d6' : d > 0.8 && ((x + y) & 1) ? '#1a1a1e' : nx + ny < -0.6 ? '#4a4a54' : '#2c2c34'; });
    } else if (o.kol === 'kalkan') {
      for (var kl = 0; kl < 18; kl++) { var kw = kl < 9 ? 7 : 7 - ((kl - 8) >> 1) - ((kl - 9) >> 2); rf(hand.x + 2 - kw, hand.y - 8 + kl, kw * 2, 1, kl < 1 ? '#e8eef2' : eC); rf(hand.x + 2 - kw, hand.y - 8 + kl, 1, 1, '#e8eef2'); rf(hand.x + 1 + kw, hand.y - 8 + kl, 1, 1, '#8a929a'); } for (kl = 0; kl < 5; kl++) { rf(hand.x + 1 - kl, hand.y - 3 + kl, 2, 2, '#ffe08a'); rf(hand.x + 1 + kl, hand.y - 3 + kl, 2, 2, '#ffe08a'); }
    } else if (o.kol === 'kopek') {                   /* tasmalı köpek */
      for (var kp = 0; kp < 13; kp++) pf(hand.x + kp, hand.y + 1 + Math.round(kp * kp * 0.09), '#c8342a'); rf(17, -11, 13, 6, '#c98a4a'); rf(17, -11, 13, 1, '#e8b478'); rf(17, -6, 13, 1, '#9a6230'); rf(18, -5, 2, 5, '#b0763a'); rf(21, -5, 2, 5, '#8a5428'); rf(26, -5, 2, 5, '#b0763a'); rf(15, -15, 2, 6, '#f4e8d4'); rf(28, -17, 8, 7, '#d89a58'); rf(28, -17, 8, 1, '#f0c088'); rf(27, -17, 3, 6, '#7a4420'); rf(35, -14, 3, 3, '#f4e8d4'); rf(37, -14, 1, 1, '#1a1a1e'); rf(33, -15, 1, 2, '#1a1a1e'); rf(28, -11, 6, 1, '#c8342a'); rf(20, -9, 5, 3, '#f4e8d4');
    } else if (o.kol === 'kaz') {
      ellF(22, -8, 7, 5, shd('#fbf8f0')); rf(13, -12, 3, 4, '#e8e0d0'); rf(27, -21, 3, 12, '#fbf8f0'); rf(27, -21, 1, 12, '#ffffff'); rf(27, -25, 5, 5, '#fbf8f0'); rf(32, -23, 4, 2, '#ff9a2a'); rf(30, -24, 1, 1, '#1a1a1e'); rf(20, -3, 2, 3, '#ff9a2a'); rf(24, -3, 2, 3, '#ff9a2a'); rf(18, -9, 7, 3, '#dcd4c4');
    } else if (o.kol === 'basket' || o.kol === 'bowling') {
      var bsk = o.kol === 'basket'; ellF(hand.x + 3, hand.y + 2, 6, 6, function (nx, ny, x, y) { if (bsk) return x === 0 || y === 0 || Math.abs(Math.abs(x) - 4) + (Math.abs(y) >> 2) < 1 ? '#3a1a0a' : nx + ny < -0.6 ? '#ffb060' : '#e8762a'; return (x === 1 && y === -2) || (x === 3 && y === -2) || (x === 2 && y === 0) ? '#0a0a14' : nx + ny < -0.6 ? '#8ac0f0' : nx + ny > 0.8 ? '#1a2a5a' : '#2f4a9a'; });
    } else if (o.kol === 'sepet') {                   /* elma sepeti */
      for (var sq = 0; sq < 13; sq++) pf(hand.x - 3 + sq, hand.y + 4 - Math.round(Math.sin(sq / 12 * 3.14) * 5), '#8a5a32'); [[-2, 3], [2, 2], [6, 3], [0, 5], [5, 5]].forEach(function (q, qi) { ellF(hand.x + q[0], hand.y + q[1], 2, 2, shd(qi === 1 ? '#7ab84a' : '#d8302a')); }); rf(hand.x - 4, hand.y + 6, 15, 8, '#b0783a'); for (var sr3 = 0; sr3 < 4; sr3++) rf(hand.x - 4, hand.y + 6 + sr3 * 2, 15, 1, sr3 & 1 ? '#d8a868' : '#c98f48'); rf(hand.x + 8, hand.y + 6, 3, 8, '#8a5a28');
    } else if (o.kol === 'temizkova') {
      rf(hand.x - 3, hand.y, 13, 1, '#8a929a'); rf(hand.x - 4, hand.y + 5, 15, 9, '#3f9a8a'); rf(hand.x - 4, hand.y + 5, 2, 9, '#7ac8ba'); rf(hand.x + 8, hand.y + 5, 3, 9, '#2a6a5e'); [[-3, 3], [1, 1], [5, 2], [8, 4]].forEach(function (q) { rf(hand.x + q[0], hand.y + q[1], 4, 4, '#f4fcff'); pf(hand.x + q[0], hand.y + q[1], '#bfe4f4'); });
    } else if (o.kol === 'hortum') {                  /* itfaiye hortumu */
      ellF(hand.x + 3, hand.y + 7, 7, 7, function (nx, ny, x, y) { var d = nx * nx + ny * ny; return d < 0.22 ? null : Math.floor(Math.sqrt(d) * 7) & 1 ? '#d8b030' : '#a8821c'; }); rf(hand.x + 9, hand.y + 8, 5, 3, '#c8d0d6');
    }
    handAt(hand.x, hand.y - 1, fx > 0);
  }

  var freeHand = arm === 0 && !raise;                  /* v2.25: öndeki el boşta sarkıyor (baston, kılıç, çekiç) */
  if (o.sword && !carrying) {                         /* v2.25: kında kılıç — kalçadan arkaya çapraz, el kabzada */
    var swc = col(o.sword, '#9aa4ae'), swL = lite(swc, 0.38), swD = dark(swc, 0.32), swG = '#c9952f';
    var s0x = 6 + bo + L2, s0y = TB - 3;
    for (var si = 0; si < 17; si++) {
      var ssx = s0x - si, ssy = s0y + (si >> 1), band = si === 5 || si === 6 || si === 11;
      pf(ssx, ssy, band ? '#4a3020' : si > 14 ? swL : lite(swc, 0.12)); pf(ssx, ssy + 1, band ? '#2a1a10' : si > 14 ? swc : swD);
    }
    pf(s0x - 17, s0y + 9, swD);
    rf(s0x + 1, s0y - 2, 1, 5, swG); pf(s0x + 1, s0y - 2, lite(swG, 0.4)); pf(s0x + 1, s0y + 2, dark(swG, 0.3));   /* balçak */
    rf(s0x + 2, s0y - 1, 2, 1, '#5a3a20'); rf(s0x + 2, s0y, 2, 1, '#3a2414'); pf(s0x + 4, s0y - 2, '#5a3a20');     /* kabza */
    rf(s0x + 5, s0y - 3, 2, 2, swG); pf(s0x + 5, s0y - 3, lite(swG, 0.4));                                           /* topuz */
    if (freeHand) handAt(hand.x, hand.y, fx > 0);
  }
  if (o.cane && freeHand) {                           /* v2.25: baston — öndeki elde, kıvrık sap, yere değer */
    var cn = col(o.cane, '#6b4a2a'), cnL = lite(cn, 0.25), cnD = dark(cn, 0.3);
    var cnx = hand.x + 2, cny = hand.y - 2;
    rf(cnx, cny, 1, -cny - 2, cnL); rf(cnx + 1, cny, 1, -cny - 2, cn);
    rf(cnx, -3, 2, 3, '#2a2420'); rf(cnx, -3, 2, 1, '#4a4038');                                   /* lastik uç */
    rf(cnx, cny - 1, 4, 1, cnL); rf(cnx + 1, cny - 2, 3, 1, lite(cn, 0.4)); rf(cnx + 4, cny - 1, 1, 3, cnD); pf(cnx + 4, cny - 2, cn);   /* sap */
    handAt(hand.x, hand.y, fx > 0);
  }
  if (o.hammer && !carrying) {                        /* v2.25: savaş çekici — öndeki elde, başı aşağıda */
    var hmc = col(o.hammer, '#9aa4ae'), hmL = lite(hmc, 0.32), hmD = dark(hmc, 0.32);
    var hhx = hand.x + 1, hhy = hand.y;
    rf(hhx, hhy - 3, 2, 11, '#6a4424'); rf(hhx, hhy - 3, 1, 11, '#8a5a32');
    pf(hhx + 1, hhy + 4, '#3a2414'); pf(hhx + 1, hhy + 6, '#3a2414'); rf(hhx, hhy - 4, 2, 1, hmD);   /* sargı + dip */
    rf(hhx - 4, hhy + 8, 10, 6, hmc); rf(hhx - 4, hhy + 8, 10, 1, hmL); rf(hhx - 4, hhy + 9, 1, 4, hmL);
    rf(hhx + 5, hhy + 9, 1, 5, hmD); rf(hhx - 4, hhy + 13, 10, 1, hmD);
    rf(hhx - 2, hhy + 10, 6, 2, dark(hmc, 0.14)); rf(hhx - 2, hhy + 10, 6, 1, lite(hmc, 0.12));      /* ortadaki oyma */
    b.del(X(hhx - 4, 1), hhy + 8); b.del(X(hhx + 5, 1), hhy + 13);
    handAt(hand.x, hand.y, fx > 0);
  }
  if (o.keyboard && carrying) {                       /* v2.25: klavye — iki elle göğüs önünde */
    var kbc = col(o.keyboard, '#2a2a30'), kbL = lite(kbc, 0.22), kbK = lite(kbc, 0.5), kbD = dark(kbc, 0.4);
    var kx0 = -10 + lean, ky0 = TT + 6;
    r(kx0, ky0, 20, 4, kbc); r(kx0, ky0, 20, 1, kbL); r(kx0, ky0 + 3, 20, 1, kbD);
    for (var kk = 0; kk < 9; kk++) { p(kx0 + 2 + kk * 2, ky0 + 1, kbK); if (kk < 3 || kk > 6) p(kx0 + 1 + kk * 2, ky0 + 2, kbK); }
    r(kx0 + 7, ky0 + 2, 6, 1, kbK); p(kx0 + 16, ky0 + 1, '#ffd76a');                              /* boşluk tuşu + bir renkli tuş */
    r(kx0 - 1, ky0 + 1, 1, 2, kbD); r(kx0 + 20, ky0 + 1, 1, 2, kbD);
    pf(-12 + L2, ky0 + 4, '#1a1a1e'); pf(-13 + L2, ky0 + 5, '#1a1a1e'); pf(-13 + L2, ky0 + 6, '#1a1a1e'); pf(-12 + L2, ky0 + 7, '#1a1a1e');   /* sarkan kablo */
    handAt(-8 + lean, TT + 9, false, true); handAt(4 + lean, TT + 9, true, true);
  }
  if (o.gauntlet) {                                   /* v2.25: altın eldiven — öndeki el, biraz iri yumruk */
    var gt = col(o.gauntlet, '#e0b040'), gtL = lite(gt, 0.32), gtD = dark(gt, 0.3);
    var gx = hand.x - 1, gy = hand.y - 2;
    rf(gx, gy, 6, 2, gtD); rf(gx, gy, 6, 1, gt);                                                 /* bilek kafesi */
    rf(gx, gy + 2, 6, 4, gt); rf(gx, gy + 2, 6, 1, gtL); rf(gx, gy + 3, 1, 3, gtL); rf(gx + 5, gy + 3, 1, 3, gtD);
    rf(gx + 1, gy + 5, 4, 1, gtD); pf(gx + 2, gy + 4, gtD); pf(gx + 4, gy + 4, gtD);              /* parmak boğumları */
    pf(gx + 3, gy + 3, '#c02838'); pf(gx + 1, gy + 3, lite(gt, 0.55));
  }

  /* ---------- saç (arka katman) ---------- */
  var hs = o.hairStyle | 0;
  var hat = o.mask ? 'mask' : o.scarf ? 'scarf' : o.fez ? 'fez' : o.tophat ? 'tophat' : o.fedora ? 'fedora' : o.turban ? 'turban' : o.cap ? 'cap' :
    o.chefHat ? 'chef' : o.sunHat ? 'sun' : o.beanie ? 'beanie' : '';
  var backOK = !hat || hat === 'cap' || hat === 'beanie' || hat === 'tophat' || hat === 'fedora' || hat === 'sun';
  if (hat === 'scarf') {
    var scf = col(o.scarf, '#c8553d'), scD = dark(scf, 0.22), scL2 = lite(scf, 0.18);
    for (var yy = HY - 3; yy <= TT + 2; yy++) {
      var hw3 = yy === HY - 3 ? 5 : yy === HY - 2 ? 7 : yy < TT - 1 ? 8 : 9 + (yy - TT + 1);
      for (var xx = -hw3; xx < hw3; xx++) p(xx + hx, yy, xx >= hw3 - 3 ? scD : xx < -hw3 + 2 ? scL2 : scf);
    }
    rf(-11 + c, TT - 3, 4, 8, scD); rf(-11 + c, TT - 3, 1, 8, scf);                 /* düğüm ucu */
  } else if (backOK) {
    if (hs === 2) {                                   /* uzun saç: omuza dökülen perde */
      r(hx - 9, HY - 1, 5, 18, hair); r(hx + 4, HY - 1, 5, 18, hrD);
      r(hx - 9, HY + 1, 1, 15, hrL); r(hx - 7, HY + 4, 1, 12, hrD); r(hx + 6, HY + 4, 1, 12, dark(hair, 0.45));
      r(hx - 8, HY + 17, 3, 1, hair); r(hx + 5, HY + 17, 3, 1, hrD);
    } else if (hs === 3) {                            /* at kuyruğu: arka tarafta */
      rf(c - 13, HY + 3, 4, 4, hair); rf(c - 13, HY + 7, 3, 5, hair); rf(c - 12, HY + 12, 2, 3, hrD);
      rf(c - 13, HY + 3, 1, 8, hrL); rf(c - 10, HY + 6, 1, 5, hrD);
      rf(c - 10, HY + 1, 3, 3, '#c0392b');
    } else if (hs === 5 && !hat) {                    /* gür kıvırcık bulut */
      var cl = function (nx, ny, x, y) {
        var s = nx * 0.7 + ny * 0.7, cc = s < -0.5 ? hrL : s > 0.45 ? hrD : hair;
        if (((x * 3 + y * 5) % 7 + 7) % 7 === 0) cc = s > 0.2 ? hair : hrL;
        return cc;
      };
      ell(hx - 1, HY + 2, 10, 9, cl); ell(hx, HY + 2, 10, 9, cl);
      ell(hx - 9, HY + 7, 3, 3, cl); ell(hx + 8, HY + 7, 3, 3, cl);
      ell(hx - 5, HY - 6, 3, 2, cl); ell(hx + 4, HY - 6, 3, 2, cl);
    }
  }

  /* ---------- baş ---------- */
  r(hx - 6, HY, 12, 14, skin);
  r(hx - 6, HY + 1, 2, 12, skL);
  r(hx + 4, HY + 1, 2, 12, skS);
  r(hx - 5, HY + 13, 10, 1, skS);
  b.del(hx - 6, HY + 13); b.del(hx + 5, HY + 13); b.del(hx - 6, HY); b.del(hx + 5, HY);
  p(hx - 7, HY + 6, skin); p(hx - 7, HY + 7, skS); p(hx - 7, HY + 8, skin);      /* kulaklar */
  p(hx + 6, HY + 6, skS); p(hx + 6, HY + 7, skD); p(hx + 6, HY + 8, skS);

  var fpc = o.facePaint && !o.mask ? col(o.facePaint, '#b8352b') : null;
  if (fpc) { rf(c + 2, HY, 2, 14, fpc); pf(c + 2, HY + 13, dark(fpc, 0.2)); pf(c + 3, HY, lite(fpc, 0.15)); }   /* v2.25: yüz boyası — bir gözün üstünden aşağı */

  /* ---------- yüz (sağa bakış koordinatı, c = kafa kayması) ---------- */
  if (o.mask) {                                       /* v2.25: maske yüzü */
    var mkD = dark(skin, 0.4);
    if (o.maskFace) {                                 /* ön yüz plakası (altın) + parlayan göz yarıkları */
      var mf = col(o.maskFace, '#e0b040'), mfL = lite(mf, 0.32), mfD = dark(mf, 0.3), mgl = col(o.eyeC, '#eaf8ff');
      rf(c - 4, HY + 3, 10, 9, mf); rf(c - 3, HY + 12, 8, 1, mf); rf(c - 2, HY + 13, 6, 1, mfD);
      rf(c - 4, HY + 3, 10, 1, mfL); rf(c - 4, HY + 4, 1, 8, mfL); rf(c + 5, HY + 4, 1, 8, mfD); pf(c + 4, HY + 12, mfD);
      rf(c - 3, HY + 6, 3, 1, mgl); rf(c + 2, HY + 6, 3, 1, mgl); rf(c - 3, HY + 7, 3, 1, mfD); rf(c + 2, HY + 7, 3, 1, mfD);
      rf(c - 1, HY + 11, 4, 1, mfD); pf(c - 3, HY + 9, mfD); pf(c + 4, HY + 9, mfD); pf(c, HY + 4, lite(mf, 0.5));
    } else if (o.maskEye) {                           /* iri beyaz göz camları + ağ çizgileri */
      var mw = col(o.maskEye, '#ffffff'), web = dark(skin, 0.24);
      rf(c, HY + 1, 1, 13, web); rf(c - 6, HY + 11, 12, 1, web); rf(c - 6, HY + 2, 5, 1, web); rf(c + 2, HY + 2, 4, 1, web);
      var LE = ['kkkk.', 'kwwwk', 'kwwwk', '.kwwk', '..kk.'], RE = ['.kkkk', 'kwwwk', 'kwwwk', 'kwwk.', '.kk..'];
      for (var ly = 0; ly < 5; ly++) for (var lx = 0; lx < 5; lx++) {
        var lc = LE[ly][lx], rc = RE[ly][lx];
        if (lc !== '.') pf(c - 5 + lx, HY + 4 + ly, lc === 'k' ? mkD : (ly === 1 && lx === 1 ? '#ffffff' : mw));
        if (rc !== '.') pf(c + 1 + lx, HY + 4 + ly, rc === 'k' ? mkD : (ly === 1 && lx === 1 ? '#ffffff' : dark(mw, 0.06)));
      }
    } else {                                          /* düz maske: göz delikleri */
      rf(c - 4, HY + 5, 3, 3, mkD); rf(c + 2, HY + 5, 3, 3, mkD);
      rf(c - 3, HY + 6, 2, 1, '#f4f0e6'); rf(c + 3, HY + 6, 2, 1, '#f4f0e6');
    }
  } else {
  var brow = mix(hair, skin, 0.4), pup = o.eyeC ? col(o.eyeC, '#4fd6ff') : '#2a1810', ew = o.eyeC ? lite(pup, 0.55) : '#f4f0e6';
  var browY = o.glasses ? HY + 4 : HY + 5;
  if (mood === 1) {                                   /* kızgın kaşlar */
    rf(c - 4, browY - 1, 1, 1, brow); rf(c - 3, browY, 2, 1, brow);
    rf(c + 2, browY, 2, 1, brow); rf(c + 4, browY - 1, 1, 1, brow);
  } else { rf(c - 4, browY, 3, 1, brow); rf(c + 2, browY, 3, 1, brow); }
  if (!o.shades) {
    rf(c - 4, HY + 6, 1, 3, ew); rf(c - 3, HY + 6, 2, 3, pup); pf(c - 3, HY + 6, '#ffffff');
    rf(c + 2, HY + 6, 1, 3, ew); rf(c + 3, HY + 6, 2, 3, pup); pf(c + 3, HY + 6, '#ffffff');
    if (o.eyeC) for (var gi2 = 0; gi2 < 3; gi2++) {    /* v2.25: parlayan göz: üstte hafif ışıma */
      b.set(X(c - 4 + gi2, 1), HY + 5, pup, 0.4); b.set(X(c + 2 + gi2, 1), HY + 5, pup, 0.4);
      b.set(X(c - 5, 1), HY + 6 + gi2, pup, 0.25); b.set(X(c + 5, 1), HY + 6 + gi2, pup, 0.25);
    }
  }
  rf(c, HY + 8, 2, 2, skS); pf(c + 1, HY + 10, skD); pf(c, HY + 10, skS);        /* burun */
  b.set(X(c - 5, 2), HY + 10, '#f08070', 0.45); b.set(X(c - 5, 2) + 1, HY + 10, '#f08070', 0.45);   /* yanak */
  b.set(X(c + 3, 2), HY + 10, '#f08070', 0.4); b.set(X(c + 3, 2) + 1, HY + 10, '#f08070', 0.4);
  var lip = '#9a4a40', lipD = '#7a2e26';
  var mouthY = (o.thickMust) ? HY + 12 : HY + 11;
  if (mood === 3) { rf(c - 1, mouthY + 1, 3, 1, lipD); pf(c - 2, mouthY, lip); pf(c + 2, mouthY, lip); if (!o.thickMust) rf(c - 1, mouthY, 3, 1, '#c86a5a'); }
  else if (mood === 1) { rf(c - 1, mouthY, 3, 1, lipD); pf(c - 2, mouthY + 1, lipD); pf(c + 2, mouthY + 1, lipD); }
  else if (mood === 2) rf(c - 2, mouthY, 4, 1, lipD);
  else { rf(c - 1, mouthY, 3, 1, lip); rf(c - 1, mouthY - 1, 3, 1, mix(skin, skS, 0.5)); }

  if (o.beard) {                                      /* sakal: alt yüzü kaplar, ağız açıklığı */
    var bdT = function (x, y) { var cc = x >= 3 ? hrD : hair; if (((x * 5 + y * 3) & 7) === 0) cc = x >= 3 ? dark(hair, 0.45) : hrD; if (x <= -5 && y < HY + 12) cc = mix(hair, hrL, 0.5); return cc; };
    for (var by2 = HY + 8; by2 <= HY + 15; by2++) {
      var x0b = by2 < HY + 10 ? -6 : by2 < HY + 14 ? -6 : by2 === HY + 14 ? -5 : -3;
      var x1b = by2 < HY + 14 ? 5 : by2 === HY + 14 ? 4 : 2;
      for (var bx2 = x0b; bx2 <= x1b; bx2++) {
        if (by2 < HY + 10 && bx2 > -5 && bx2 < 4) continue;
        p(bx2 + hx, by2, bdT(bx2, by2));
      }
    }
    rf(c - 2, HY + 11, 4, 2, skS); rf(c - 1, HY + 12, 3, 1, mood === 1 ? lipD : lip);
  }
  if (o.must) {
    rf(c - 3, HY + 10, 6, 1, hair); pf(c - 3, HY + 11, hair); pf(c + 2, HY + 11, hrD); pf(c - 1, HY + 10, hrL);
  }
  if (o.thickMust) {
    rf(c - 4, HY + 10, 8, 2, hair); rf(c - 5, HY + 11, 2, 2, hair); rf(c + 3, HY + 11, 2, 2, hrD);
    rf(c - 3, HY + 10, 2, 1, hrL); pf(c + 1, HY + 10, hrL);
  }
  if (o.glasses) {                                    /* yuvarlak gözlük */
    var gf = '#3a3f48', gl = '#d8eef6';
    var lens = function (x0) {
      rf(x0 + 1, HY + 5, 3, 1, gf); rf(x0 + 1, HY + 9, 3, 1, gf); rf(x0, HY + 6, 1, 3, gf); rf(x0 + 4, HY + 6, 1, 3, gf);
    };
    lens(c - 5); lens(c + 1); pf(c, HY + 6, gf); pf(c - 6, HY + 6, gf);
    pf(c - 4, HY + 6, gl); pf(c + 2, HY + 6, gl); pf(c + 4, HY + 5, '#cfd8de');
  }
  if (o.shades) {                                     /* güneş gözlüğü */
    var sh1 = '#16161c', sh2 = '#2c2c38';
    rf(c - 5, HY + 6, 5, 3, sh1); rf(c + 1, HY + 6, 5, 3, sh1); rf(c - 5, HY + 6, 11, 1, sh2);
    pf(c, HY + 7, sh1); rf(c - 7, HY + 6, 2, 1, sh1);
    pf(c - 4, HY + 7, '#7a8a9a'); pf(c + 2, HY + 7, '#7a8a9a'); pf(c - 3, HY + 7, '#5a6a7a');
  }
  if (o.eyepatch) {                                   /* göz bandı */
    var ep = '#16161c';
    for (var ei = 0; ei < 8; ei++) pf(c - 7 + ei, HY + 2 + (ei >> 1), ep);
    rf(c + 1, HY + 5, 5, 5, ep); b.del(X(c + 1, 1), HY + 5); b.del(X(c + 5, 1), HY + 9); pf(c + 2, HY + 6, '#3a3a46');
    rf(c + 6, HY + 5, 1, 2, ep);
  }
  }                                                   /* maske değilse */

  /* ---------- saç / başlık (ön katman) ---------- */
  var sideHair = function () { r(hx - 7, HY + 1, 1, 2, hair); r(hx + 6, HY + 1, 1, 2, hrD); r(hx - 6, HY + 1, 1, 3, hair); r(hx + 5, HY + 1, 1, 3, hrD); };
  var shortHair = function () {
    r(hx - 5, HY - 3, 10, 1, hair); r(hx - 6, HY - 2, 12, 4, hair);
    r(hx - 7, HY - 1, 1, 6, hair); r(hx + 6, HY - 1, 1, 6, hrD);
    r(hx - 6, HY + 2, 2, 3, hair); r(hx + 4, HY + 2, 2, 3, hrD); r(hx + 3, HY - 2, 3, 4, mix(hair, hrD, 0.5));
    r(hx - 4, HY - 3, 4, 1, hrL); r(hx - 5, HY - 2, 3, 1, hrL);
    rf(c - 1, HY + 2, 3, 1, hair); pf(c + 2, HY + 2, hair); pf(c + 1, HY + 3, hair);   /* perçem yöne */
  };
  if (hat === 'mask') {                               /* v2.25: maske kubbesi — saçı tamamen örter */
    r(hx - 4, HY - 3, 8, 1, skin); r(hx - 5, HY - 2, 10, 1, skin); r(hx - 6, HY - 1, 12, 1, skin);
    r(hx - 6, HY - 1, 2, 1, skL); r(hx + 3, HY - 2, 2, 2, skS); p(hx + 5, HY - 1, skS);
    p(hx - 3, HY - 2, lite(skin, 0.4)); p(hx - 2, HY - 2, lite(skin, 0.4));
    if (o.maskEye) { var web2 = dark(skin, 0.24); rf(c, HY - 3, 1, 4, web2); rf(c - 4, HY - 1, 3, 1, web2); rf(c + 2, HY - 1, 3, 1, web2); }
    if (o.maskFace) { rf(c - 1, HY - 3, 2, 3, dark(skin, 0.2)); }
  } else if (hat === 'scarf') {
    var sf = col(o.scarf, '#c8553d'), sfD = dark(sf, 0.22), sfL = lite(sf, 0.2);
    r(hx - 5, HY - 3, 10, 1, sfL); r(hx - 6, HY - 2, 12, 5, sf); r(hx - 6, HY - 2, 12, 1, sfL); r(hx + 3, HY - 1, 3, 4, sfD);
    r(hx - 6, HY + 2, 12, 1, dark(sf, 0.12));
    r(hx - 6, HY + 3, 1, 10, sf); r(hx + 5, HY + 3, 1, 10, sfD); r(hx - 7, HY + 2, 1, 11, sfL); r(hx + 6, HY + 2, 1, 11, sfD);
    r(hx - 5, HY + 13, 10, 2, sf); r(hx + 1, HY + 13, 4, 2, sfD); r(hx - 5, HY + 13, 10, 1, dark(sf, 0.1));
    var dc = o.scarfDots ? col(o.scarfDots, '#f4e9d2') : null;
    if (dc) {
      for (var dx = -4; dx < 5; dx += 4) p(hx + dx, HY - 1, dc);
      p(hx - 2, HY + 1, dc); p(hx + 2, HY + 1, dc);
      p(hx - 7, HY + 6, dc); p(hx + 6, HY + 9, dc); p(hx - 3, HY + 14, dc); p(hx + 2, HY + 14, dc); p(hx - 8, TT + 1, dc); p(hx + 6, TT + 1, dc);
    }
  } else if (hat === 'fez') {
    var fz = '#a3231f', fzL = '#c23a2e', fzD = '#7d1915';
    for (var fy2 = 0; fy2 < 9; fy2++) {
      var fw = 5 + Math.round(fy2 / 8 * 2);
      for (var fx2 = -fw; fx2 < fw; fx2++) p(hx + fx2, HY - 9 + fy2, fx2 < -fw + 2 ? fzL : fx2 >= fw - 3 ? fzD : fz);
    }
    r(hx - 5, HY - 9, 10, 1, '#c84a3a'); r(hx - 7, HY - 2, 14, 2, '#8d1c19'); r(hx - 7, HY - 2, 14, 1, '#a62a24');
    sideHair();
    pf(c, HY - 10, '#1d1713'); pf(c - 1, HY - 10, '#1d1713');
    for (var tq = 0; tq < 4; tq++) pf(c - 2 - tq, HY - 10 + tq, '#1d1713');
    rf(c - 7, HY - 6, 2, 5, '#1d1713'); rf(c - 7, HY - 6, 1, 5, '#3a2a20');
  } else if (hat === 'tophat') {
    var tp = col(o.tophat, '#1a1a22'), tpL = lite(tp, 0.2), tpD = dark(tp, 0.25);
    r(hx - 6, HY - 14, 12, 12, tp); r(hx - 6, HY - 14, 2, 12, tpL); r(hx + 3, HY - 14, 3, 12, tpD);
    r(hx - 6, HY - 14, 12, 1, lite(tp, 0.32));
    r(hx - 6, HY - 6, 12, 2, lite(tp, 0.42)); r(hx + 3, HY - 6, 3, 2, lite(tp, 0.28));
    r(hx - 10, HY - 2, 20, 2, tp); r(hx - 10, HY - 2, 20, 1, tpL); b.del(hx - 10, HY - 1); b.del(hx + 9, HY - 1);
    sideHair();
  } else if (hat === 'fedora') {                    /* fötr şapka: tepesi çukur, bantlı, geniş kenarlı (Yeşilçam kötüsü) */
    var fd = col(o.fedora, '#3a3238'), fdL = lite(fd, 0.2), fdD = dark(fd, 0.28), fbd = col(o.fedoraBand, '#1a1418');
    r(hx - 6, HY - 9, 12, 8, fd); r(hx - 6, HY - 9, 2, 8, fdL); r(hx + 3, HY - 9, 3, 8, fdD);
    r(hx - 5, HY - 10, 10, 1, fdL); b.del(hx - 1, HY - 10); b.del(hx, HY - 10); r(hx - 1, HY - 9, 2, 1, fdD);   /* tepe çukuru */
    r(hx - 6, HY - 4, 12, 2, fbd); r(hx - 6, HY - 4, 12, 1, lite(fbd, 0.18));                                 /* bant */
    r(hx - 11, HY - 2, 22, 2, fd); r(hx - 11, HY - 2, 22, 1, fdL); r(hx + 5, HY - 1, 6, 1, fdD);               /* kenar */
    b.del(hx - 11, HY - 1); r(hx - 12, HY - 3, 2, 1, fd); r(hx + 10, HY - 3, 2, 1, fdD);                     /* kenar uçları kalkık */
    sideHair();
  } else if (hat === 'turban') {
    var tb = col(o.turban, '#e8e2d2'), tbL = lite(tb, 0.25), tbD = dark(tb, 0.22);
    for (var ty = HY - 10; ty <= HY + 1; ty++) {
      var tw = ty === HY - 10 ? 6 : ty === HY - 9 ? 8 : ty === HY + 1 ? 9 : 10;
      for (var tx2 = -tw; tx2 < tw; tx2++) {
        var tcc = tx2 < -tw + 3 ? tbL : tx2 >= tw - 3 ? tbD : tb;
        if (((tx2 + (ty - HY) * 2) % 6 + 6) % 6 === 0) tcc = dark(tcc, 0.14);
        p(hx + tx2, ty, tcc);
      }
    }
    r(hx - 10, HY - 4, 20, 1, dark(tb, 0.24));
    rf(c - 2, HY - 11, 4, 4, '#d9a441'); rf(c - 1, HY - 10, 2, 2, '#3f8a4a'); pf(c - 1, HY - 10, '#7fd08a');
    rf(c, HY - 15, 2, 4, '#f4f0e6'); pf(c + 1, HY - 15, '#d0ccc0');
    sideHair();
  } else if (hat === 'cap') {                         /* kasket */
    var cc2 = col(o.cap, '#14364a'), ccL = lite(cc2, 0.24), ccD = dark(cc2, 0.22);
    sideHair();
    r(hx - 7, HY - 4, 14, 5, cc2); r(hx - 7, HY - 4, 14, 1, ccL); r(hx - 7, HY - 3, 2, 4, lite(cc2, 0.1));
    r(hx - 5, HY - 6, 10, 2, cc2); r(hx - 5, HY - 6, 10, 1, ccL); r(hx + 3, HY - 4, 4, 5, ccD); r(hx + 2, HY - 6, 3, 2, ccD);
    r(hx - 7, HY, 14, 1, dark(cc2, 0.3));
    p(hx - 1, HY - 7, ccD); p(hx, HY - 7, ccD);
    rf(c + 5, HY + 1, 6, 2, dark(cc2, 0.32)); rf(c + 5, HY + 1, 6, 1, dark(cc2, 0.12)); rf(c + 3, HY + 1, 2, 1, dark(cc2, 0.32));   /* siperlik yöne */
  } else if (hat === 'chef') {
    var cw = '#f7f7f2', cwD = '#d8d6cc', cwL = '#ffffff';
    var puff = function (nx, ny) { var s = nx * 0.7 + ny * 0.7; return s < -0.5 ? cwL : s > 0.4 ? cwD : cw; };
    ell(hx - 1, HY - 10, 7, 5, puff); ell(hx, HY - 10, 7, 5, puff); ell(hx - 4, HY - 13, 3, 3, puff); ell(hx + 3, HY - 13, 3, 3, puff);
    r(hx - 7, HY - 5, 14, 5, cw); r(hx - 7, HY - 5, 14, 1, cwL); r(hx + 3, HY - 5, 4, 5, '#e6e4dc'); r(hx - 7, HY - 1, 14, 1, cwD);
    p(hx - 3, HY - 4, '#e4e2da'); p(hx - 3, HY - 3, '#e4e2da'); p(hx + 1, HY - 4, '#e4e2da'); p(hx + 1, HY - 3, '#e4e2da');
    sideHair();
  } else if (hat === 'sun') {
    var su = col(o.sunHat, '#f0ece0'), suL = lite(su, 0.2), suD = dark(su, 0.2), suB = dark(su, 0.4);
    r(hx - 5, HY - 9, 10, 1, suL); r(hx - 6, HY - 8, 12, 6, su); r(hx - 6, HY - 8, 2, 6, suL); r(hx + 3, HY - 8, 3, 6, suD);
    r(hx - 6, HY - 4, 12, 2, '#b3422f'); r(hx + 3, HY - 4, 3, 2, '#8a2f22');
    for (var sy2 = HY - 2; sy2 <= HY + 1; sy2++) {
      var sw2 = sy2 === HY - 2 || sy2 === HY + 1 ? 11 : 13;
      for (var sx2 = -sw2; sx2 < sw2; sx2++) {
        var scc2 = sy2 === HY - 2 ? suL : sy2 === HY + 1 ? suB : (sx2 > 6 ? suD : su);
        if (((sx2 + sy2) & 3) === 0 && sy2 < HY + 1) scc2 = dark(scc2, 0.08);
        p(hx + sx2, sy2, scc2);
      }
    }
    r(hx - 7, HY + 2, 1, 3, hair); r(hx + 6, HY + 2, 1, 3, hrD);
  } else if (hat === 'beanie') {                      /* balıkçı beresi */
    var bn = col(o.beanie, '#8d3423'), bnL = lite(bn, 0.24), bnD = dark(bn, 0.24);
    sideHair();
    r(hx - 4, HY - 7, 8, 1, bnL); r(hx - 6, HY - 6, 12, 1, bn); r(hx - 7, HY - 5, 14, 4, bn);
    r(hx - 7, HY - 5, 2, 4, bnL); r(hx - 4, HY - 6, 3, 1, bnL); r(hx + 3, HY - 6, 3, 5, bnD);
    for (var rb = -7; rb < 7; rb++) { p(hx + rb, HY - 1, (rb & 1) ? dark(bn, 0.32) : dark(bn, 0.16)); p(hx + rb, HY, (rb & 1) ? dark(bn, 0.4) : dark(bn, 0.22)); }
    r(hx - 2, HY - 9, 3, 2, lite(bn, 0.35)); p(hx + 1, HY - 8, bn);
  } else if (hs === 4) {                              /* kel: kubbe + yanlarda saç */
    r(hx - 4, HY - 3, 8, 1, skin); r(hx - 5, HY - 2, 10, 1, skin); r(hx - 6, HY - 1, 12, 1, skin);
    r(hx - 6, HY - 1, 2, 1, skL); r(hx + 3, HY - 2, 2, 2, skS); p(hx + 5, HY - 1, skS); p(hx + 5, HY, skS); p(hx - 6, HY, skL);
    p(hx - 3, HY - 2, lite(skin, 0.45)); p(hx - 2, HY - 2, lite(skin, 0.45));
    if (o.hair) { r(hx - 7, HY + 2, 2, 5, hair); r(hx + 5, HY + 2, 2, 5, hrD); p(hx - 7, HY + 6, skin); }   /* v2.25: saç rengi yoksa tam kel */
  } else {
    shortHair();
    if (hs === 5) {                                   /* kıvırcık bulutun ön kenarı */
      r(hx - 7, HY - 3, 14, 4, hair); r(hx - 6, HY + 1, 12, 1, hair);
      for (var q = -7; q < 7; q += 3) { p(hx + q, HY + 2, hair); p(hx + q + 1, HY - 2, hrL); }
      p(hx - 5, HY - 3, hrL); p(hx - 4, HY - 1, hrL);
    } else if (hs === 6) {                            /* topuz */
      var bun = function (nx, ny) { var s = nx * 0.7 + ny * 0.7; return s < -0.45 ? hrL : s > 0.45 ? hrD : hair; };
      ell(hx - 1, HY - 7, 4, 4, bun); ell(hx, HY - 7, 4, 4, bun);
      r(hx - 3, HY - 3, 6, 1, dark(hair, 0.4));
    } else if (hs === 1) {                            /* dalgalı */
      r(hx - 8, HY, 1, 5, hair); r(hx + 7, HY, 1, 5, hrD); p(hx - 8, HY + 5, hair); p(hx + 7, HY + 5, hrD);
      r(hx - 5, HY - 5, 4, 2, hair); r(hx + 1, HY - 5, 4, 2, hair); r(hx - 4, HY - 5, 2, 1, hrL); r(hx + 2, HY - 5, 2, 1, hrL);
      r(hx - 6, HY - 4, 12, 1, hair);
      rf(c + 1, HY + 3, 3, 1, hair);
    } else if (hs === 7) {                            /* mohikan */
      var shv = mix(hair, skin, 0.55);
      r(hx - 7, HY - 1, 4, 6, shv); r(hx + 3, HY - 1, 4, 6, mix(shv, skS, 0.5)); r(hx - 6, HY - 2, 3, 1, shv); r(hx + 3, HY - 2, 3, 1, shv);
      var spike = function (x0, h0) { for (var s1 = 0; s1 < h0; s1++) r(hx + x0, HY - 3 - s1, s1 < h0 - 2 ? 2 : 1, 1, s1 > h0 - 3 ? hrL : hair); };
      spike(-4, 4); spike(-2, 8); spike(0, 10); spike(2, 6);
    } else if (hs === 8) {                            /* kabarık perçem */
      rf(c - 6, HY - 6, 12, 4, hair); rf(c - 4, HY - 8, 10, 2, hair); rf(c + 1, HY - 10, 7, 2, hair);
      rf(c + 6, HY - 8, 3, 5, hair); rf(c + 7, HY - 3, 2, 2, hrD);
      rf(c - 3, HY - 7, 7, 1, hrL); rf(c + 2, HY - 9, 4, 1, hrL); rf(c + 3, HY - 5, 3, 3, hrD);
    } else if (hs === 2) {
      r(hx - 7, HY - 1, 1, 8, hair); r(hx + 6, HY - 1, 1, 8, hrD);
    }
  }
  if ((hat === 'cap' || hat === 'beanie' || hat === 'tophat' || hat === 'sun') && hs === 5) {
    r(hx - 9, HY, 3, 7, hair); r(hx + 6, HY, 3, 7, hrD);
  }
  if (o.headband && !o.mask) {                       /* saç bandı */
    var hbc = col(o.headband, '#f4f0e6');
    r(hx - 7, HY, 14, 2, hbc); r(hx - 7, HY, 14, 1, lite(hbc, 0.2)); r(hx + 4, HY, 3, 2, dark(hbc, 0.15));
    rf(c - 10, HY + 1, 3, 2, hbc); rf(c - 10, HY + 3, 2, 3, dark(hbc, 0.12));
  }
  if (fpc && hs === 4 && !hat) rf(c + 2, HY - 3, 2, 3, fpc);   /* boya kel kafada yukarı sürer */
  if (o.crown && !hat) {                              /* v2.25: taç — altın (3 sivri + taşlar) ya da buz (düzensiz sivri) */
    var crc = col(o.crown, '#e0b040'), crL = lite(crc, 0.38), crD = dark(crc, 0.3), crv = L.hx(crc);
    var cy0 = HY - 4 - (hs === 5 ? 3 : hs === 8 ? 5 : hs === 6 ? 1 : 0);
    if (crv[2] > crv[0] + 20) {                       /* buz tacı */
      var CH = [2, 4, 2, 6, 3, 8, 6, 3, 5, 2, 4, 1];
      for (var ci2 = 0; ci2 < 12; ci2++) {
        var top2 = cy0 - CH[ci2] + 1;
        for (var cy2 = top2; cy2 <= cy0 + 1; cy2++) {
          var ccr = cy2 === top2 ? '#ffffff' : cy2 === top2 + 1 ? crL : cy2 === cy0 + 1 ? crD : (ci2 >= 9 ? dark(crc, 0.16) : crc);
          p(hx - 6 + ci2, cy2, ccr);
        }
      }
      p(hx - 2, cy0, '#7fe0ff'); p(hx + 1, cy0, '#7fe0ff'); b.set(hx - 1, cy0 - 3, '#ffffff', 0.6);
    } else {
      var CR = ['o...oo...o', '#...##...#', '##.####.##', 'bbbbbbbbbb', 'dddddddddd'];
      for (var cry = 0; cry < 5; cry++) for (var crx = 0; crx < 10; crx++) {
        var ch2 = CR[cry][crx]; if (ch2 === '.') continue;
        var cc3 = ch2 === 'o' ? crL : ch2 === 'd' ? crD : crx >= 7 ? dark(crc, 0.16) : crx < 2 ? lite(crc, 0.16) : crc;
        p(hx - 5 + crx, cy0 - 3 + cry, cc3);
      }
      p(hx - 1, cy0, '#c02838'); p(hx, cy0, '#a01828'); p(hx - 4, cy0, '#3a6ad0'); p(hx + 3, cy0, '#2a5ab8');
      p(hx - 1, cy0 - 1, '#ff8090');
    }
  }
  if (o.pipe) {                                       /* pipo */
    rf(c + 1, HY + 12, 5, 1, '#5a3a1a'); rf(c + 6, HY + 9, 3, 4, '#6a4424'); rf(c + 6, HY + 9, 3, 1, '#2a1a10');
    rf(c + 6, HY + 10, 1, 3, '#8a5a32'); pf(c + 7, HY + 9, '#e07030');
  }
  if (o.phone) {                                      /* telefon kulakta */
    rf(hand.x + 1, HY + 3, 3, 7, '#1a1a1a'); rf(hand.x + 2, HY + 4, 1, 4, '#7fd3ff');
    handAt(hand.x, hand.y, fx > 0);
  }
  if (o.bird) {                                       /* omuzda kuş */
    var bd = col(o.bird, '#f4f4f0'), bdS = shd(bd);
    ellF(-12 + c, TT - 3, 4, 2, bdS); ellF(-9 + c, TT - 7, 2, 2, bdS);
    rf(-15 + c, TT - 3, 2, 2, dark(bd, 0.3)); rf(-14 + c, TT - 4, 4, 2, dark(bd, 0.22));
    rf(-7 + c, TT - 7, 2, 1, '#f0a030'); pf(-7 + c, TT - 6, '#c07818'); pf(-9 + c, TT - 8, '#141414');
    pf(-12 + c, TT, '#f0a030'); pf(-10 + c, TT, '#f0a030');
  }

  /* v2.29.1 — başta taşınanlar */
  if (o.burun) { rf(c + 3, HY + 7, 3, 3, '#e02828'); pf(c + 3, HY + 7, '#ff8a7a'); }
  if (o.bas === 'kulaklik') {
    r(hx - 7, HY - 7, 14, 2, '#2a2a30'); r(hx - 9, HY - 5, 2, 8, '#2a2a30'); r(hx + 7, HY - 5, 2, 8, '#1a1a1e');
    r(hx - 11, HY + 2, 4, 7, eC); r(hx - 11, HY + 2, 1, 7, lite(eC, 0.35)); r(hx + 7, HY + 2, 4, 7, dark(eC, 0.2));
  } else if (o.bas === 'kask') {                      /* baret */
    r(hx - 5, HY - 9, 10, 1, lite(eC, 0.3)); r(hx - 7, HY - 8, 14, 3, eC); r(hx - 8, HY - 5, 16, 5, eC); r(hx - 7, HY - 7, 3, 6, lite(eC, 0.35)); r(hx + 4, HY - 7, 4, 7, dark(eC, 0.18));
    r(hx - 1, HY - 10, 3, 9, lite(eC, 0.2)); rf(c - 9, HY, 20, 2, dark(eC, 0.25)); rf(c - 9, HY, 20, 1, lite(eC, 0.1));
  } else if (o.bas === 'viking') {
    r(hx - 5, HY - 8, 10, 2, '#c8d0d6'); r(hx - 7, HY - 6, 14, 5, '#9aa4ac'); r(hx - 6, HY - 6, 3, 4, '#d8e0e4'); r(hx + 4, HY - 6, 3, 5, '#6f7a82');
    r(hx - 8, HY - 1, 16, 2, '#c9952f'); for (var vk = -7; vk < 8; vk += 3) p(hx + vk, HY - 1, '#ffe9a8'); r(hx - 1, HY - 8, 2, 8, '#c9952f');
    r(hx - 11, HY - 6, 4, 4, '#f0e8d0'); r(hx - 13, HY - 10, 3, 5, '#f8f2e0'); r(hx - 13, HY - 13, 2, 3, '#d8c8a0'); r(hx + 7, HY - 6, 4, 4, '#d8ccb0'); r(hx + 10, HY - 10, 3, 5, '#f0e8d0'); r(hx + 11, HY - 13, 2, 3, '#c8b890');
  } else if (o.bas === 'kedi') {                      /* kedi kulaklı taç */
    for (var kd = 0; kd < 6; kd++) { r(hx - 9 + (kd >> 1), HY - 4 - kd, 6 - kd, 1, eC); r(hx + 3 + ((kd + 1) >> 1), HY - 4 - kd, 6 - kd, 1, dark(eC, 0.15)); }
    r(hx - 7, HY - 5, 2, 2, '#ffb8c8'); r(hx + 5, HY - 5, 2, 2, '#ffb8c8'); r(hx - 7, HY - 3, 14, 1, dark(eC, 0.3));
  } else if (o.bas === 'simit') {                     /* başta simit tablası */
    r(hx - 5, HY - 5, 10, 3, '#f4f0e6'); r(hx - 14, HY - 8, 28, 3, '#8a5a32'); r(hx - 14, HY - 8, 28, 1, '#b88050');
    for (var sr2 = 0; sr2 < 2; sr2++) for (var sm = 0; sm < 4 - sr2; sm++) {
      var six = hx - 13 + sm * 7 + sr2 * 3, siy = HY - 12 - sr2 * 4;
      r(six + 1, siy, 4, 4, '#b8641e'); r(six, siy + 1, 6, 2, '#b8641e'); r(six + 1, siy, 4, 1, '#e09a48'); r(six + 2, siy + 1, 2, 2, '#4a2a12'); p(six, siy + 1, '#ffe0a0'); p(six + 4, siy + 2, '#ffe0a0');
    }
  } else if (o.bas === 'snorkel') {
    r(hx - 8, HY - 4, 16, 6, eC); r(hx - 6, HY - 3, 12, 4, '#8fd8ec'); r(hx - 6, HY - 3, 5, 1, '#e8fbff'); r(hx - 1, HY - 3, 2, 4, eC);
    rf(c + 8, HY - 14, 2, 22, '#ff8a2a'); rf(c + 8, HY - 14, 2, 3, '#ffe04a'); rf(c + 5, HY + 8, 4, 2, '#2a2a30');
  } else if (o.bas === 'fanus') {                     /* astronot fanusu: saydam cam küre + boyun halkası */
    for (var fy2 = -12; fy2 <= 12; fy2++) for (var fx2 = -13; fx2 < 13; fx2++) {
      var fd2 = (fx2 + 0.5) * (fx2 + 0.5) / 169 + fy2 * fy2 / 144; if (fd2 > 1) continue;
      if (fd2 > 0.82) p(hx + fx2, HY + 4 + fy2, fx2 + fy2 < 0 ? '#f4fbff' : '#a8c4d4');
      else if (fd2 > 0.55 && fx2 < -5 && fy2 < -3) p(hx + fx2, HY + 4 + fy2, '#e8f8ff');
    }
    r(-10 + lean, TT - 2, 20, 3, '#d8dce0'); r(-10 + lean, TT, 20, 1, '#8a929a');
  } else if (o.bas === 'mezun') {                     /* v2.29.3: mezuniyet kepi */
    r(hx - 7, HY - 4, 14, 4, '#22222c'); r(hx - 13, HY - 7, 26, 3, '#2e2e3a'); r(hx - 10, HY - 8, 20, 1, '#3e3e4e'); r(hx - 13, HY - 5, 26, 1, '#15151c'); r(hx, HY - 8, 1, 1, '#ffc94a'); rf(c + 11, HY - 6, 1, 9, '#ffc94a'); rf(c + 10, HY + 2, 3, 4, '#e0a830');
  } else if (o.bas === 'parti') {                     /* parti külahı */
    for (var ph = 0; ph < 16; ph++) { var pw = Math.round(ph * 0.42); for (var pi2 = -pw; pi2 <= pw; pi2++) p(hx + pi2, HY - 17 + ph, ((pi2 + ph) >> 2) & 1 ? '#ffe04a' : pi2 > pw * 0.4 ? dark(eC, 0.2) : eC); }
    ell(hx, HY - 19, 3, 2, shd('#ff8ab0'));
  } else if (o.bas === 'pilot') {                     /* deri pilot başlığı */
    r(hx - 5, HY - 6, 10, 1, '#9a6a3a'); r(hx - 7, HY - 5, 14, 4, '#7a4e2a'); r(hx - 8, HY - 2, 16, 4, '#7a4e2a'); r(hx - 7, HY - 5, 3, 5, '#a8743a'); r(hx - 9, HY + 1, 3, 11, '#6a4224'); r(hx + 6, HY + 1, 3, 11, '#55341a');
    r(hx - 7, HY - 4, 6, 5, '#c9952f'); r(hx + 1, HY - 4, 6, 5, '#a87a1c'); r(hx - 6, HY - 3, 4, 3, '#9fdcf0'); r(hx + 2, HY - 3, 4, 3, '#7ac0d8'); p(hx - 6, HY - 3, '#fff'); r(hx - 1, HY - 3, 2, 1, '#5a3a20');
  } else if (o.bas === 'kovboy') {
    r(hx - 5, HY - 11, 4, 2, '#b07a44'); r(hx + 1, HY - 11, 4, 2, '#a06a38'); r(hx - 7, HY - 9, 14, 8, '#a8703c'); r(hx - 7, HY - 9, 3, 8, '#c89058'); r(hx + 4, HY - 9, 3, 8, '#7e5028'); r(hx - 7, HY - 3, 14, 2, '#3a2010'); r(hx - 1, HY - 3, 2, 2, '#ffd24a');
    r(hx - 14, HY - 1, 28, 2, '#a8703c'); r(hx - 16, HY - 3, 4, 2, '#b88048'); r(hx + 12, HY - 3, 4, 2, '#8e5c30'); r(hx - 12, HY + 1, 24, 1, '#6e4420');
  } else if (o.bas === 'itfaiye') {                   /* itfaiyeci başlığı */
    r(hx - 5, HY - 9, 10, 2, '#f0604a'); r(hx - 7, HY - 7, 14, 6, '#d8281e'); r(hx - 6, HY - 7, 3, 5, '#f88a70'); r(hx + 4, HY - 7, 3, 6, '#a01a12'); r(hx - 1, HY - 10, 2, 9, '#ffc94a'); rf(c - 13, HY - 1, 24, 3, '#d8281e'); rf(c - 13, HY + 1, 24, 1, '#8a140e'); rf(c + 1, HY - 6, 5, 5, '#ffe08a'); rf(c + 2, HY - 5, 3, 3, '#c9952f');
  } else if (o.bas === 'ari') {                       /* arıcı tülü */
    r(hx - 14, HY - 2, 28, 3, '#e8d8a8'); r(hx - 14, HY, 28, 1, '#b8a470'); r(hx - 7, HY - 8, 14, 6, '#f0e2b8'); r(hx + 4, HY - 8, 3, 6, '#cfbd88'); r(hx - 7, HY - 4, 14, 2, '#8a6a3a');
    for (var ay = 1; ay < 18; ay++) for (var ax2 = -11; ax2 < 11; ax2++) if (Math.abs(ax2 + 0.5) > 9.5 || ay > 16 || ((ax2 + ay) % 3 === 0 && Math.abs(ax2) > 5)) p(hx + ax2, HY + ay, '#3a3a34');
  } else if (o.bas === 'mantar') {                    /* mantar şapka */
    ell(hx, HY + 1, 15, 13, function (nx, ny, x, y) { if (ny > 0) return null; var sp = (x > -11 && x < -6 && y > -6 && y < -2) || (x > -3 && x < 3 && y > -12 && y < -7) || (x > 6 && x < 11 && y > -6 && y < -2) || (x > -2 && x < 2 && y > -4 && y < -1); return sp ? '#fff6ea' : nx > 0.45 ? '#a81e1a' : nx < -0.5 && ny < -0.3 ? '#f0605a' : '#d8302a'; }); r(hx - 13, HY + 1, 26, 2, '#f4e8d4'); r(hx - 13, HY + 2, 26, 1, '#cfbfa4');
  } else if (o.bas === 'balik') {                     /* balık şapka */
    ellF(c + 1, HY - 6, 11, 5, function (nx, ny) { return ny < -0.3 ? '#4f7f9e' : ny > 0.35 ? '#e8f2f8' : '#8fb4ca'; }); for (var bk = 0; bk < 6; bk++) rf(c - 11 - bk, HY - 7 - bk, 2, 3 + bk * 2, bk & 1 ? '#4f7f9e' : '#6a98b4'); rf(c + 7, HY - 8, 3, 3, '#fff'); rf(c + 8, HY - 7, 2, 2, '#14141a'); rf(c - 1, HY - 13, 5, 2, '#4f7f9e'); rf(c, HY - 12, 6, 1, '#3f6a86');
  } else if (o.bas === 'tavsan') {
    r(hx - 7, HY - 20, 5, 18, '#f8f4ee'); r(hx - 6, HY - 18, 3, 14, '#ffb8c8'); r(hx + 2, HY - 20, 5, 13, '#eae2d8'); r(hx + 3, HY - 18, 3, 10, '#f49ab0'); rf(c + 6, HY - 10, 5, 4, '#eae2d8'); r(hx + 2, HY - 7, 4, 5, '#eae2d8'); r(hx - 7, HY - 3, 14, 2, '#f8f4ee');
  } else if (o.bas === 'tilki') {
    for (var tk = 0; tk < 7; tk++) { r(hx - 9 + (tk >> 1), HY - 3 - tk, 7 - tk, 1, tk > 4 ? '#3a2014' : '#e0762a'); r(hx + 3 + ((tk + 1) >> 1), HY - 3 - tk, 7 - tk, 1, tk > 4 ? '#3a2014' : '#c05e1a'); } r(hx - 7, HY - 4, 2, 2, '#fff2dc'); r(hx + 5, HY - 4, 2, 2, '#fff2dc'); r(hx - 7, HY - 2, 14, 1, '#a84e14');
  } else if (o.bas === 'cicek') {                     /* çiçek taç */
    r(hx - 8, HY - 2, 16, 2, '#4a8a3a'); [[-8, '#f06a90'], [-4, '#ffd24a'], [0, '#f8f4ff'], [4, '#ff9a4a'], [7, '#b06ad8']].forEach(function (q) { r(hx + q[0] - 1, HY - 5, 4, 4, q[1]); r(hx + q[0], HY - 4, 2, 2, q[0] === -4 ? '#e06a2a' : '#ffe68a'); }); r(hx - 6, HY, 2, 1, '#6aaa4a'); r(hx + 3, HY, 2, 1, '#6aaa4a');
  } else if (o.bas === 'robot') {                     /* karton kutu baş */
    r(hx - 10, HY - 7, 20, 20, '#d0a268'); r(hx - 10, HY - 7, 20, 1, '#ecd09a'); r(hx - 10, HY - 7, 1, 20, '#e0bb82'); r(hx + 7, HY - 6, 3, 19, '#a88048'); r(hx - 1, HY - 13, 2, 6, '#8a929a'); r(hx - 2, HY - 16, 4, 3, '#e0403a');
    rf(c - 5, HY - 1, 5, 5, '#1a1a22'); rf(c + 3, HY - 1, 5, 5, '#1a1a22'); rf(c - 4, HY, 2, 2, '#7fe8ff'); rf(c + 4, HY, 2, 2, '#7fe8ff'); rf(c - 4, HY + 7, 11, 3, '#1a1a22'); for (var rb = 0; rb < 4; rb++) rf(c - 3 + rb * 3, HY + 7, 1, 3, '#d0a268');
  } else if (o.bas === 'hamsi') {                     /* hamsi maskotu başlığı: yüz açıkta */
    ell(hx, HY + 2, 13, 14, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; if (ny > 0.75) return '#dce8f0'; return nx > 0.45 ? '#44687f' : ny < -0.5 && nx < 0 ? '#8fb4cc' : '#5f89a8'; });
    r(hx - 10, HY - 9, 7, 7, '#ffffff'); r(hx + 4, HY - 9, 7, 7, '#eef4f8'); rf(c - 8, HY - 7, 3, 4, '#14141a'); rf(c + 6, HY - 7, 3, 4, '#14141a'); r(hx - 2, HY - 17, 4, 6, '#466880'); r(hx - 1, HY - 19, 2, 2, '#466880'); r(hx - 8, HY - 2, 16, 1, '#e88a7a');
  } else if (o.bas === 'kagit') {                     /* gazeteden külah şapka */
    for (var kg = 0; kg < 10; kg++) { r(hx - 2 - kg, HY - 11 + kg, 4 + kg * 2, 1, kg % 3 === 2 ? '#b8b4a8' : '#f4f0e6'); } r(hx - 12, HY - 1, 24, 3, '#e8e2d2'); r(hx - 12, HY + 1, 24, 1, '#b8b0a0'); r(hx - 1, HY - 10, 1, 10, '#c8c2b4');
  } else if (o.bas === 'kayakgoz') {                  /* kayak bonesi ve gözlüğü */
    r(hx - 7, HY - 6, 14, 5, eC); r(hx - 5, HY - 8, 10, 2, lite(eC, 0.2)); ell(hx, HY - 10, 3, 2, shd('#f4f0e6')); r(hx - 8, HY - 2, 16, 2, '#f4f0e6'); r(hx - 8, HY, 16, 5, '#2a2a30'); r(hx - 7, HY + 1, 14, 3, '#ff9a3a'); r(hx - 7, HY + 1, 5, 1, '#ffe0a0');
  } else if (o.bas === 'zurafa') {                  /* 5. parti */
    ell(hx, HY - 2, 10, 7, function (nx, ny, x, y) { return (x * 3 + y * 5 + 60) % 7 < 2 ? '#a8622a' : '#f4c04a'; }); r(hx - 4, HY - 24, 8, 18, '#f4c04a'); r(hx - 4, HY - 24, 2, 18, '#ffe08a'); r(hx - 2, HY - 21, 3, 3, '#a8622a'); r(hx + 1, HY - 16, 3, 3, '#a8622a'); r(hx - 4, HY - 12, 3, 3, '#a8622a'); rf(c - 5, HY - 32, 13, 8, '#f4c04a'); rf(c - 5, HY - 32, 13, 1, '#ffe08a'); rf(c + 5, HY - 29, 5, 5, '#f8dca0'); rf(c + 2, HY - 30, 2, 2, '#1a1a1e'); rf(c - 4, HY - 37, 2, 5, '#a8622a'); rf(c + 1, HY - 37, 2, 5, '#a8622a'); rf(c - 4, HY - 38, 2, 2, '#5a3216'); rf(c + 1, HY - 38, 2, 2, '#5a3216');
  } else if (o.bas === 'fil') {
    ell(hx, HY - 3, 11, 9, shd('#9aa6b4')); ell(hx - 13, HY + 1, 6, 9, function (nx, ny) { return nx * nx + ny * ny < 0.4 ? '#f0b0bc' : '#8a96a4'; }); ell(hx + 13, HY + 1, 6, 9, function (nx, ny) { return nx * nx + ny * ny < 0.4 ? '#e09aa8' : '#7a8694'; }); for (var fl = 0; fl < 13; fl++) rf(c + 5 + Math.round(Math.sin(fl / 4) * 3) + (fl >> 2), HY - 8 - fl, 4, 2, fl & 3 ? '#9aa6b4' : '#7a8694'); rf(c + 1, HY - 6, 2, 2, '#1a1a1e'); rf(c - 5, HY - 6, 2, 2, '#1a1a1e');
  } else if (o.bas === 'horoz') {
    ell(hx, HY - 2, 11, 8, shd('#f8f2e4')); [[-6, 6], [-2, 9], [2, 7], [6, 4]].forEach(function (q) { rf(c + q[0] - 1, HY - 9 - q[1], 4, q[1] + 2, '#e0342a'); rf(c + q[0] - 1, HY - 9 - q[1], 1, q[1], '#ff7a6a'); }); rf(c + 8, HY - 3, 6, 3, '#f0a82a'); rf(c + 8, HY - 1, 5, 2, '#c87a1a'); rf(c + 9, HY + 1, 3, 5, '#e0342a'); rf(c + 3, HY - 6, 2, 2, '#1a1a1e'); rf(c - 4, HY - 6, 2, 2, '#1a1a1e');
  } else if (o.bas === 'koyun') {
    [[-9, -2, 6], [-5, -8, 6], [1, -10, 7], [7, -7, 6], [10, -1, 5], [0, -4, 9]].forEach(function (q, qi) { ell(hx + q[0], HY + q[1], q[2], q[2] - 1, function (nx, ny) { return nx + ny < -0.5 ? '#ffffff' : nx + ny > 0.8 ? '#cfc8bc' : '#f4f0e6'; }); }); r(hx - 16, HY + 1, 5, 4, '#3a3238'); r(hx + 12, HY + 1, 5, 4, '#2a242a');
  } else if (o.bas === 'zebra') {
    ell(hx, HY - 3, 11, 9, function (nx, ny, x) { return (x + 40) % 5 < 2 ? '#22222a' : '#f8f6f0'; }); r(hx - 10, HY - 16, 4, 7, '#f8f6f0'); r(hx - 9, HY - 14, 2, 4, '#f0b0bc'); r(hx + 7, HY - 16, 4, 7, '#d8d4cc'); r(hx + 8, HY - 14, 2, 4, '#e09aa8'); for (var zb = 0; zb < 7; zb++) rf(c - 2 - zb, HY - 14 + (zb >> 1), 2, 5, zb & 1 ? '#f8f6f0' : '#22222a');
  } else if (o.bas === 'denizati') {
    ell(hx, HY - 2, 11, 6, shd('#f0a03a')); for (var da = 0; da < 20; da++) rf(c - 3 + Math.round(Math.sin(da / 5) * 4), HY - 6 - da, da < 4 ? 5 : 6, 1, da % 4 === 0 ? '#d87a1e' : '#f8b850'); ellF(2, HY - 28, 6, 5, shd('#f8b850')); rf(8, HY - 28, 7, 3, '#f0a03a'); rf(3, HY - 30, 2, 2, '#1a1a1e'); for (da = 0; da < 4; da++) rf(-5, HY - 32 + da * 5, 3, 3, '#e8583a');
  } else if (o.bas === 'denizanasi') {
    ell(hx, HY - 7, 13, 11, function (nx, ny) { return ny > 0.55 ? null : nx + ny < -0.6 ? '#ffe0f4' : ny > 0.3 ? '#c878d8' : nx * nx + ny * ny < 0.2 ? '#ffc0ec' : '#e89ae0'; }); for (var dn = 0; dn < 7; dn++) for (var dm = 0; dm < 15; dm++) if (dn < 2 || dn > 4 || dm < 2) r(hx - 12 + dn * 4 + Math.round(Math.sin(dm / 2 + dn) * 1.2), HY - 1 + dm, 1, 1, dm & 1 ? '#f4b8ee' : '#c878d8');
  } else if (o.bas === 'denizyildiz') {
    ell(hx, HY - 1, 10, 5, shd('#e86a3a')); for (var dy3 = 0; dy3 < 5; dy3++) { var ya = -1.57 + dy3 * 1.257; for (var yr = 0; yr < 13; yr++) { var yw = Math.max(1, 5 - (yr >> 1)); r(Math.round(hx + Math.cos(ya) * yr - yw / 2), Math.round(HY - 13 + Math.sin(ya) * yr - yw / 2), yw, yw, yr % 4 === 3 ? '#ffd0a0' : '#f4824a'); } } r(hx - 3, HY - 14, 2, 2, '#1a1a1e'); r(hx + 2, HY - 14, 2, 2, '#1a1a1e'); r(hx - 1, HY - 11, 3, 1, '#a83a1a');
  } else if (o.bas === 'inci') {
    for (var ic = 0; ic < 25; ic++) { var ih = Math.round(Math.sqrt(1 - Math.pow((ic - 12) / 12.5, 2)) * 13); r(hx - 12 + ic, HY - 5 - ih, 1, ih, ic % 4 === 0 ? '#b890c8' : ic < 8 ? '#f4e0f8' : '#dcc0e8'); } r(hx - 12, HY - 6, 25, 4, '#c8a0d8'); r(hx - 12, HY - 6, 25, 1, '#fbf0ff'); ell(hx, HY - 9, 5, 5, function (nx, ny) { return nx + ny < -0.5 ? '#ffffff' : nx + ny > 0.7 ? '#c8c0d0' : '#f4f0f4'; });
  } else if (o.bas === 'kulah') {
    ell(hx, HY - 3, 12, 6, shd('#f8a8c8')); r(hx - 10, HY + 1, 3, 5, '#f8a8c8'); r(hx + 6, HY + 1, 3, 3, '#e88ab0'); for (var kl3 = 0; kl3 < 22; kl3++) { var kw = Math.max(1, 9 - Math.round(kl3 * 0.42)); r(hx - kw, HY - 7 - kl3, kw * 2, 1, kl3 % 4 === 0 ? '#a8622a' : '#e0a050'); r(hx - kw, HY - 7 - kl3, 1, 1, '#f8d090'); } r(hx - 4, HY - 4, 2, 1, '#ffffff'); r(hx + 3, HY - 5, 2, 1, '#4aa0e0'); r(hx - 8, HY - 2, 2, 1, '#ffd24a');
  } else if (o.bas === 'hamburger') {
    r(hx - 12, HY - 2, 24, 3, '#d89a4a'); r(hx - 12, HY, 24, 1, '#a8682a'); r(hx - 13, HY - 5, 26, 3, '#6a3a20'); for (var hb = 0; hb < 7; hb++) r(hx - 14 + hb * 4, HY - 7 + (hb & 1), 4, 2, '#6cc454'); r(hx - 12, HY - 9, 24, 2, '#e8382a'); r(hx - 12, HY - 10, 24, 1, '#ffd24a'); ell(hx, HY - 11, 13, 9, function (nx, ny) { return ny > 0 ? null : nx + ny < -0.7 ? '#f8d090' : '#e0a050'; }); [[-6, -15], [-1, -18], [5, -15], [1, -13], [8, -12]].forEach(function (q) { r(hx + q[0], HY + q[1], 2, 1, '#fff4d8'); });
  } else if (o.bas === 'patlamis') {
    for (var pm = 0; pm < 13; pm++) for (var pn = 0; pn < 24 - (pm >> 2) * 2; pn++) r(hx - 12 + (pm >> 2) + pn, HY - 12 + pm, 1, 1, ((pn >> 2) & 1) ? '#e8382a' : '#fbf6e8'); [[-10, -15], [-5, -18], [0, -16], [5, -19], [9, -15], [-7, -14], [3, -14], [-1, -21]].forEach(function (q, qi) { ell(hx + q[0], HY + q[1], 4, 3, function (nx, ny) { return nx + ny < -0.4 ? '#ffffff' : nx + ny > 0.8 ? '#e8c050' : '#fff0b8'; }); });
  } else if (o.bas === 'kaktus') {
    ell(hx, HY - 9, 9, 15, function (nx, ny, x) { return ny > 0.6 ? null : (x + 40) % 5 === 0 ? '#2a7a3a' : nx < -0.5 ? '#7ad06a' : '#4aa84a'; }); r(hx - 16, HY - 14, 5, 9, '#4aa84a'); r(hx - 16, HY - 8, 9, 4, '#3a8a3e'); r(hx + 11, HY - 18, 5, 10, '#3a8a3e'); r(hx + 7, HY - 11, 9, 4, '#3a8a3e'); [[-5, -16], [3, -18], [-3, -9], [5, -11], [-14, -12], [13, -15]].forEach(function (q) { r(hx + q[0], HY + q[1], 1, 2, '#f8f8d8'); }); r(hx - 3, HY - 27, 6, 4, '#ff7ab0'); r(hx - 1, HY - 28, 2, 2, '#ffd24a');
  } else if (o.bas === 'aydede') {
    ell(hx - 1, HY - 10, 14, 14, function (nx, ny) { var ox = nx - 0.5, d = ox * ox + (ny + 0.05) * (ny + 0.05); return d < 0.5 ? null : nx + ny < -0.7 ? '#fffbe0' : (nx * nx + ny * ny) > 0.88 ? '#e0b850' : '#ffe48a'; }); r(hx - 9, HY - 12, 2, 2, '#5a4a2a'); r(hx - 10, HY - 6, 4, 1, '#c8923a'); r(hx + 7, HY - 18, 1, 5, '#ffffff'); r(hx + 5, HY - 16, 5, 1, '#ffffff'); ell(hx, HY - 1, 10, 4, shd('#3a3a78'));
  } else if (o.bas === 'yildizbas') {
    for (var yb = 0; yb < 5; yb++) { var yq = -1.57 + yb * 1.257; for (var yz = 0; yz < 16; yz++) { var yv = Math.max(1, 8 - (yz >> 1)); r(Math.round(hx + Math.cos(yq) * yz - yv / 2), Math.round(HY - 11 + Math.sin(yq) * yz - yv / 2), yv, yv, yz > 12 ? '#fff4b0' : '#ffd24a'); } } ell(hx, HY - 11, 6, 6, function (nx, ny) { return nx + ny < -0.4 ? '#fff4b0' : '#ffd24a'; }); r(hx - 4, HY - 13, 2, 3, '#1a1a1e'); r(hx + 2, HY - 13, 2, 3, '#1a1a1e'); r(hx - 2, HY - 8, 4, 1, '#a86a1a');
  } else if (o.bas === 'evsapka') {
    r(hx - 11, HY - 11, 22, 12, '#f4ead0'); for (var es = 0; es < 5; es++) r(hx - 11 + es * 5, HY - 11, 1, 12, '#8a5a32'); r(hx - 11, HY - 6, 22, 1, '#8a5a32'); r(hx - 9, HY - 10, 4, 4, '#5ab0d8'); r(hx + 5, HY - 10, 4, 4, '#ffd24a'); r(hx - 2, HY - 6, 5, 7, '#6a3a1c'); for (es = 0; es < 9; es++) r(hx - 14 + es, HY - 12 - es, 28 - es * 2, 1, es & 1 ? '#b8402e' : '#d8583e'); r(hx + 4, HY - 23, 4, 7, '#a89a8a'); r(hx + 4, HY - 24, 4, 1, '#ffffff'); r(hx + 5, HY - 28, 3, 3, '#e8ecf0'); r(hx + 8, HY - 31, 3, 3, '#d8dce4');
  } else if (o.bas === 'guguk') {
    r(hx - 9, HY - 18, 18, 18, '#8a5228'); r(hx - 9, HY - 18, 2, 18, '#b8783e'); for (var gk = 0; gk < 8; gk++) r(hx - 12 + gk, HY - 19 - gk, 24 - gk * 2, 1, gk & 1 ? '#5a3216' : '#7a4620'); ell(hx, HY - 9, 7, 7, function (nx, ny) { return nx * nx + ny * ny > 0.75 ? '#e0a830' : '#fbf6e8'; }); r(hx, HY - 14, 1, 6, '#1a1a1e'); r(hx, HY - 9, 4, 1, '#1a1a1e'); r(hx - 2, HY - 22, 4, 4, '#2a1a10'); rf(c, HY - 22, 6, 3, '#ffd24a'); rf(c + 6, HY - 21, 2, 1, '#e8583a'); r(hx - 7, HY, 1, 8, '#c9a15e'); r(hx - 8, HY + 8, 3, 4, '#8a5228'); r(hx + 6, HY, 1, 5, '#c9a15e'); r(hx + 5, HY + 5, 3, 4, '#8a5228');
  } else if (o.bas === 'tencerebas') {
    r(hx - 11, HY - 12, 22, 12, '#a8b4be'); r(hx - 11, HY - 12, 4, 12, '#e8f0f4'); r(hx + 7, HY - 12, 4, 12, '#6e7a86'); r(hx - 12, HY - 1, 24, 2, '#7e8a96'); r(hx - 16, HY - 9, 5, 2, '#3a3a42'); r(hx - 16, HY - 7, 2, 2, '#3a3a42'); r(hx + 11, HY - 9, 5, 2, '#3a3a42'); r(hx + 14, HY - 7, 2, 2, '#3a3a42'); r(hx - 10, HY - 14, 20, 2, '#c8d2da'); r(hx - 5, HY - 10, 1, 7, '#ffffff'); rf(c - 2, HY - 27, 2, 14, '#b0743a'); rf(c - 4, HY - 31, 6, 6, '#c98a4a');
  } else if (o.bas === 'timsah') {
    ell(hx, HY - 3, 11, 8, shd('#4a9a4a')); rf(c + 4, HY - 6, 15, 5, '#5ab052'); rf(c + 4, HY - 6, 15, 1, '#8ad07a'); rf(c + 6, HY - 1, 12, 2, '#3a7a3a'); for (var tm = 0; tm < 6; tm++) rf(c + 6 + tm * 2, HY - 1, 1, 2, '#ffffff'); rf(c + 17, HY - 8, 2, 2, '#3a7a3a'); [[-3], [4]].forEach(function (q) { rf(c + q[0], HY - 13, 5, 5, '#5ab052'); rf(c + q[0] + 1, HY - 12, 3, 3, '#ffe48a'); rf(c + q[0] + 2, HY - 12, 1, 3, '#1a1a1e'); }); for (tm = 0; tm < 4; tm++) rf(c - 11 + tm, HY - 9 + tm * 3, 3, 2, '#2a6a2a');
  } else if (o.bas === 'baykus') {                    /* 4. parti şapkalar */
    ell(hx, HY - 3, 11, 9, function (nx, ny, x, y) { return ny > 0.55 ? '#6a4424' : (x + y * 2 + 40) % 5 === 0 ? '#7a5230' : '#a8743a'; }); r(hx - 10, HY - 13, 4, 4, '#8a5a32'); r(hx + 6, HY - 13, 4, 4, '#6a4424'); ell(hx - 4, HY - 4, 4, 4, function (nx, ny) { return nx * nx + ny * ny < 0.25 ? '#1a1a1e' : '#ffe48a'; }); ell(hx + 4, HY - 4, 4, 4, function (nx, ny) { return nx * nx + ny * ny < 0.25 ? '#1a1a1e' : '#ffd24a'; }); r(hx - 1, HY - 2, 2, 3, '#f08a2a');
  } else if (o.bas === 'kurbaga') {
    ell(hx, HY - 2, 11, 7, shd('#5ab84a')); ell(hx - 6, HY - 9, 4, 4, function (nx, ny) { return nx * nx + ny * ny < 0.3 ? '#1a2a14' : nx * nx + ny * ny < 0.6 ? '#fff' : '#6cc858'; }); ell(hx + 6, HY - 9, 4, 4, function (nx, ny) { return nx * nx + ny * ny < 0.3 ? '#1a2a14' : nx * nx + ny * ny < 0.6 ? '#fff' : '#4aa03e'; }); rf(c - 5, HY - 2, 14, 1, '#2a6a24'); r(hx - 9, HY, 2, 1, '#ff9ab0'); r(hx + 7, HY, 2, 1, '#ff9ab0');
  } else if (o.bas === 'civciv') {
    ell(hx, HY - 3, 11, 9, shd('#ffd84a')); r(hx - 1, HY - 15, 2, 4, '#ffb82a'); r(hx + 1, HY - 14, 2, 3, '#ffd84a'); rf(c - 3, HY - 6, 2, 3, '#1a1a1e'); rf(c + 5, HY - 6, 2, 3, '#1a1a1e'); rf(c, HY - 3, 5, 3, '#f08a2a'); r(hx - 13, HY - 2, 3, 5, '#ffc42e'); r(hx + 10, HY - 2, 3, 5, '#e8a81e');
  } else if (o.bas === 'inek') {
    ell(hx, HY + 2, 11, 11, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; return x > 2 ? '#2a2628' : '#fbf8f0'; }); r(hx - 11, HY - 13, 3, 6, '#f0e0b8'); r(hx - 9, HY - 9, 3, 3, '#f0e0b8'); r(hx + 8, HY - 13, 3, 6, '#d8c490'); r(hx + 6, HY - 9, 3, 3, '#d8c490'); r(hx - 16, HY - 3, 5, 4, '#fbf8f0'); r(hx + 11, HY - 3, 5, 4, '#2a2628');
  } else if (o.bas === 'panda') {
    ell(hx - 8, HY - 8, 4, 4, function () { return '#22222a'; }); ell(hx + 8, HY - 8, 4, 4, function () { return '#16161c'; }); ell(hx, HY + 2, 12, 12, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; return nx > 0.5 ? '#d8d4cc' : '#fdfbf6'; }); r(hx - 6, HY - 6, 4, 4, '#22222a'); r(hx + 2, HY - 6, 4, 4, '#22222a'); r(hx - 5, HY - 5, 2, 2, '#fff'); r(hx + 3, HY - 5, 2, 2, '#fff');
  } else if (o.bas === 'aslan') {                     /* aslan yelesi */
    ell(hx, HY + 4, 16, 16, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; var d = nx * nx + ny * ny, g2 = Math.floor((Math.atan2(ny, nx) + 3.2) * 4.5) & 1; if (d > 0.82 && g2) return null; return g2 ? '#c8641e' : '#e88a2a'; }); r(hx - 9, HY - 7, 4, 4, '#ffc870'); r(hx + 5, HY - 7, 4, 4, '#e0a040');
  } else if (o.bas === 'kopekbal') {                  /* köpekbalığı başlığı */
    ell(hx, HY + 1, 13, 13, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; return ny > 0.7 ? '#e8f0f4' : nx > 0.45 ? '#5a6a7a' : '#7a8e9e'; }); for (var ks3 = 0; ks3 < 9; ks3++) rf(c - 5 + (ks3 >> 1), HY - 20 + ks3, 3 + (ks3 >> 1), 1, '#66788a'); for (ks3 = 0; ks3 < 5; ks3++) { r(hx - 8 + ks3 * 4, HY - 3, 2, 2, '#ffffff'); r(hx - 7 + ks3 * 4, HY - 1, 1, 1, '#ffffff'); } rf(c - 6, HY - 7, 2, 2, '#14141a'); rf(c + 7, HY - 7, 2, 2, '#14141a');
  } else if (o.bas === 'deniztac') {                  /* deniz kızı: yıldız ve inci */
    r(hx - 8, HY - 2, 16, 2, '#f4e8ff'); for (var dt = 0; dt < 5; dt++) r(hx - 7 + dt * 3, HY - 3, 2, 2, '#ffffff'); rf(c + 3, HY - 7, 3, 7, '#ff8a4a'); rf(c + 1, HY - 5, 7, 3, '#ff8a4a'); rf(c + 4, HY - 5, 1, 2, '#ffd0a0');
  } else if (o.bas === 'karpuzsap') {
    for (var kz2 = 0; kz2 < 12; kz2++) { var kzw = Math.round(Math.sqrt(144 - (11 - kz2) * (11 - kz2)) * 1.05); r(hx - kzw, HY - 13 + kz2, kzw * 2, 1, '#e8404a'); r(hx - kzw, HY - 13 + kz2, 2, 1, '#2f7a3a'); r(hx + kzw - 2, HY - 13 + kz2, 2, 1, '#2f7a3a'); } r(hx - 4, HY - 13, 8, 2, '#2f7a3a'); r(hx - 5, HY - 11, 10, 1, '#d8f0c0'); [[-6, -7], [0, -8], [5, -6], [-3, -4], [3, -3]].forEach(function (q) { r(hx + q[0], HY + q[1], 1, 2, '#2a1418'); }); r(hx - 13, HY - 1, 26, 2, '#a8242c');
  } else if (o.bas === 'cilek') {
    ell(hx, HY - 5, 11, 10, function (nx, ny, x, y) { return (x + 24) % 5 === 0 && (y + 24) % 4 === 0 ? '#ffe48a' : nx + ny < -0.7 ? '#ff7a6a' : nx > 0.5 ? '#b81e2c' : '#e02c3a'; }); for (var ck = 0; ck < 5; ck++) r(hx - 9 + ck * 4, HY - 15 + (ck & 1), 3, 4 + (ck & 1) * 2, ck & 1 ? '#3a8a3e' : '#5ab052'); r(hx - 1, HY - 18, 2, 4, '#3a8a3e');
  } else if (o.bas === 'muz') {                       /* muz kostümü */
    ell(hx, HY + 2, 12, 13, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; return nx > 0.45 ? '#e0a81e' : nx < -0.6 ? '#fff0a0' : '#ffd83a'; }); rf(c - 4, HY - 17, 8, 7, '#ffd83a'); rf(c - 2, HY - 22, 5, 6, '#f0c42e'); rf(c, HY - 25, 4, 3, '#6a4a1e'); rf(c - 4, HY - 17, 1, 7, '#fff0a0');
  } else if (o.bas === 'kek') {
    for (var kk3 = 0; kk3 < 8; kk3++) r(hx - 9 + (kk3 >> 2), HY - 8 + kk3, 18 - (kk3 >> 2) * 2, 1, '#c8783a'); for (kk3 = 0; kk3 < 5; kk3++) r(hx - 8 + kk3 * 4, HY - 8, 1, 8, '#8a4a1e'); ell(hx, HY - 10, 11, 4, shd('#ffb0cc')); ell(hx, HY - 14, 8, 4, shd('#ffc4da')); ell(hx, HY - 17, 5, 3, shd('#ffd8e6')); r(hx - 1, HY - 22, 3, 3, '#e02c3a'); [[-7, -11, '#5ab0e8'], [4, -10, '#ffe04a'], [-2, -14, '#7ee29a'], [5, -14, '#e8483a']].forEach(function (q) { r(hx + q[0], HY + q[1], 2, 1, q[2]); });
  } else if (o.bas === 'balikekmek') {                /* balık ekmek şapka */
    ell(hx, HY - 9, 14, 6, function (nx, ny) { return ny > 0.2 ? null : ny < -0.4 && nx < 0.2 ? '#f0c080' : '#d8954a'; }); r(hx - 13, HY - 8, 26, 2, '#6cc454'); r(hx - 11, HY - 7, 5, 2, '#e8483a'); r(hx + 2, HY - 7, 6, 2, '#e8483a'); rf(c - 12, HY - 6, 25, 3, '#8fb4ca'); rf(c - 12, HY - 6, 25, 1, '#c8dce8'); rf(c - 17, HY - 8, 5, 6, '#5f89a8'); rf(c + 10, HY - 6, 1, 1, '#14141a'); r(hx - 12, HY - 3, 24, 4, '#c8843a'); r(hx - 12, HY - 3, 24, 1, '#e8b070');
  } else if (o.bas === 'ufo') {
    ell(hx, HY - 9, 8, 7, function (nx, ny) { return ny > 0.2 ? null : nx < -0.3 ? '#e0fcff' : '#9ae4f4'; }); r(hx - 2, HY - 12, 4, 4, '#5ab84a'); r(hx - 2, HY - 12, 1, 2, '#14141a'); r(hx + 1, HY - 12, 1, 2, '#14141a'); ell(hx, HY - 5, 18, 4, shd('#a8b4c0')); for (var uf = 0; uf < 6; uf++) r(hx - 14 + uf * 5, HY - 5, 3, 2, uf & 1 ? '#ffe04a' : '#ff5a8a'); r(hx - 8, HY - 1, 16, 1, '#5a6672');
  } else if (o.bas === 'gunes') {
    ell(hx, HY + 3, 19, 19, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -3 && y < 11) return null; var d = nx * nx + ny * ny, g3 = Math.floor((Math.atan2(ny, nx) + 3.1416) * 2.55) & 1; if (d > 0.48 && g3) return null; return d > 0.48 ? '#ff9a2a' : nx > 0.3 ? '#ffc42e' : '#ffde5a'; });
  } else if (o.bas === 'bulut') {
    ell(hx - 7, HY - 6, 7, 6, shd('#f0f6fa')); ell(hx + 7, HY - 6, 7, 6, shd('#dce8f0')); ell(hx, HY - 10, 9, 8, shd('#fbfdff')); r(hx - 12, HY - 3, 24, 3, '#c8d8e4'); [[-10, 2], [11, 4], [-12, 7], [12, 11]].forEach(function (q) { r(hx + q[0], HY + q[1], 1, 3, '#5ab0e8'); });
  } else if (o.bas === 'agac') {
    ell(hx - 9, HY - 2, 9, 8, shd('#3f8a3e')); ell(hx + 9, HY - 2, 9, 8, shd('#2f7030')); ell(hx, HY - 10, 13, 10, shd('#4fa048')); [[-10, -5], [6, -12], [-3, -15], [11, -1], [-13, 1]].forEach(function (q) { r(hx + q[0], HY + q[1], 3, 3, '#e8483a'); p(hx + q[0], HY + q[1], '#ffb0a0'); });
  } else if (o.bas === 'dalgic') {                    /* eski dalgıç: pirinç miğfer */
    ell(hx, HY + 4, 14, 13, function (nx, ny, x, y) { return nx + ny < -0.6 ? '#ffe48a' : nx > 0.5 ? '#a87a1c' : '#e0a830'; }); ell(hx + (fx > 0 ? 2 : -2), HY + 5, 8, 7, function (nx, ny) { var d = nx * nx + ny * ny; return d > 0.68 ? '#8a6010' : nx + ny < -0.4 ? '#d8f4fc' : '#8accdf'; }); rf(c - 2, HY + 5, 2, 3, '#1a2a30'); rf(c + 5, HY + 5, 2, 3, '#1a2a30'); r(hx - 10, HY + 14, 20, 4, '#c9952f'); for (var dg = 0; dg < 5; dg++) r(hx - 9 + dg * 4, HY + 15, 2, 2, '#fff0a8'); r(hx - 2, HY - 12, 4, 4, '#c9952f');
  } else if (o.bas === 'ninja') {
    r(hx - 8, HY - 5, 16, 7, '#26262e'); r(hx - 6, HY - 7, 12, 2, '#3a3a46'); r(hx - 8, HY + 7, 16, 8, '#26262e'); r(hx - 8, HY - 5, 2, 20, '#3a3a46'); r(hx - 8, HY - 2, 16, 3, eC); for (var nj = 0; nj < 8; nj++) { rf(c - 9 - nj, HY - 2 + (nj >> 1), 2, 2, eC); rf(c - 8 - nj, HY + 1 + nj, 2, 2, dark(eC, 0.2)); }
  } else if (o.bas === 'mumya') {
    for (var mb = 0; mb < 8; mb++) { if (mb === 3) continue; r(hx - 8, HY - 6 + mb * 3, 16, 2, mb & 1 ? '#f0e8d4' : '#e0d4b8'); r(hx - 8, HY - 4 + mb * 3, 16, 1, '#b8a888'); } rf(c - 8, HY + 3, 3, 3, '#f0e8d4'); rf(c - 14, HY - 3, 6, 2, '#f0e8d4'); rf(c - 16, HY - 1, 4, 2, '#e0d4b8');
  } else if (o.bas === 'hayalet') {                   /* çarşaftan hayalet */
    ell(hx, HY + 6, 13, 14, function (nx, ny) { return nx > 0.5 ? '#d8dce8' : '#fbfcff'; }); r(-13 + lean, HY + 8, 26, -HY - 14, '#f4f6fc'); r(-13 + lean, HY + 8, 3, -HY - 14, '#ffffff'); r(8 + lean, HY + 8, 5, -HY - 14, '#d0d6e4'); for (var ha = 0; ha < 5; ha++) r(-13 + ha * 6 + lean, -7, 4, 3, ha > 3 ? '#d0d6e4' : '#f4f6fc'); rf(c - 4, HY + 2, 4, 5, '#22222c'); rf(c + 4, HY + 2, 4, 5, '#22222c'); rf(c, HY + 11, 4, 3, '#22222c'); r(-4 + lean, TT + 8, 1, 14, '#d8dce8'); r(3 + lean, TT + 5, 1, 17, '#c8cedc');
  } else if (o.bas === 'uzayli') {
    ell(hx, HY + 1, 13, 13, function (nx, ny) { return nx > 0.45 ? '#4aa858' : ny < -0.4 && nx < 0 ? '#b0f4b0' : '#7ad884'; }); ell(hx - 5, HY + 2, 4, 5, function (nx, ny) { return nx + ny < -0.6 ? '#8a8aa8' : '#16161e'; }); ell(hx + 5, HY + 2, 4, 5, function (nx, ny) { return nx + ny < -0.6 ? '#8a8aa8' : '#16161e'; }); r(hx - 2, HY + 10, 4, 1, '#2a6a34'); for (var uz = 0; uz < 7; uz++) { r(hx - 5 - (uz >> 1), HY - 11 - uz, 1, 1, '#4aa858'); r(hx + 5 + (uz >> 1), HY - 11 - uz, 1, 1, '#4aa858'); } ell(hx - 8, HY - 19, 2, 2, shd('#ff7ab8')); ell(hx + 9, HY - 19, 2, 2, shd('#ff7ab8'));
  } else if (o.bas === 'korkuluk') {                  /* çuval yüz, saman saç, yamalı şapka */
    r(hx - 8, HY - 3, 16, 17, '#d8b878'); r(hx - 8, HY - 3, 2, 17, '#ecd49c'); r(hx + 5, HY - 2, 3, 16, '#b09050'); rf(c - 4, HY + 2, 3, 3, '#2a1a10'); rf(c + 4, HY + 2, 3, 3, '#2a1a10'); rf(c - 4, HY + 9, 12, 1, '#5a3418'); for (var kr3 = 0; kr3 < 4; kr3++) rf(c - 3 + kr3 * 3, HY + 8, 1, 3, '#5a3418'); rf(c + 1, HY + 5, 2, 2, '#e8762a'); r(hx - 14, HY - 5, 28, 3, '#5a4a34'); for (kr3 = 0; kr3 < 9; kr3++) r(hx - 7 + (kr3 < 4 ? 4 - kr3 : 0), HY - 14 + kr3, 14 - (kr3 < 4 ? 8 - kr3 * 2 : 0), 1, '#6a5840'); r(hx + 1, HY - 11, 4, 4, '#c8342a'); for (kr3 = 0; kr3 < 4; kr3++) { r(hx - 11 + (kr3 & 1), HY - 1 + kr3 * 3, 3, 2, '#f0d060'); r(hx + 8 + (kr3 & 1), HY - 1 + kr3 * 3, 3, 2, '#d8b040'); }
  } else if (o.bas === 'defne') {
    for (var df = 0; df < 7; df++) { r(hx - 9 + df, HY + 1 - df, 3, 2, df & 1 ? '#6aa84a' : '#3f7a34'); r(hx + 6 - df, HY + 1 - df, 3, 2, df & 1 ? '#5a983e' : '#34682c'); } r(hx - 1, HY - 7, 2, 2, '#ffc94a');
  } else if (o.bas === 'bando') {                     /* bando başlığı, sorguç */
    r(hx - 7, HY - 14, 14, 14, eC); r(hx - 7, HY - 14, 3, 14, lite(eC, 0.25)); r(hx + 4, HY - 14, 3, 14, dark(eC, 0.2)); r(hx - 8, HY - 15, 16, 2, '#ffc94a'); r(hx - 8, HY - 3, 16, 2, '#ffc94a'); rf(c + 1, HY - 11, 6, 6, '#ffe08a'); rf(c + 2, HY - 1, 9, 2, '#1a1a22'); r(hx - 2, HY - 24, 5, 10, '#f8f4ea'); r(hx + 1, HY - 23, 2, 9, '#d0ccc0');
  } else if (o.bas === 'cadi') {                      /* 3. parti: sivri şapka */
    for (var cd = 0; cd < 17; cd++) { var cw = 1 + Math.round(cd * 0.4); rf(c + (cd < 6 ? -5 + cd : 0) - cw + 1, HY - 20 + cd, cw * 2, 1, cd > 12 && cd < 16 ? eC : '#2a2438'); rf(c + (cd < 6 ? -5 + cd : 0) - cw + 1, HY - 20 + cd, 1, 1, '#5a4a78'); } r(hx - 14, HY - 3, 28, 3, '#2a2438'); r(hx - 14, HY - 3, 28, 1, '#5a4a78'); rf(c, HY - 7, 4, 3, '#ffc94a');
  } else if (o.bas === 'sovalye') {
    r(hx - 8, HY - 5, 16, 18, '#a8b2ba'); r(hx - 6, HY - 7, 12, 2, '#d8e0e6'); r(hx - 8, HY - 5, 3, 18, '#dfe8ee'); r(hx + 5, HY - 4, 3, 17, '#727c84'); rf(c - 4, HY + 1, 13, 3, '#14161c'); rf(c + 2, HY + 5, 2, 7, '#5a636b'); for (var sv2 = 0; sv2 < 3; sv2++) rf(c + 5, HY + 6 + sv2 * 2, 3, 1, '#3a4048'); for (sv2 = 0; sv2 < 7; sv2++) rf(c - 3 - sv2, HY - 14 + (sv2 >> 1), 4, 7, sv2 & 1 ? dark(eC, 0.15) : eC);
  } else if (o.bas === 'soytari') {
    r(hx - 8, HY - 5, 8, 6, '#c8202c'); r(hx, HY - 5, 8, 6, '#2f8a4a'); for (var sy3 = 0; sy3 < 9; sy3++) { r(hx - 7 - sy3, HY - 7 - (sy3 < 6 ? sy3 : 11 - sy3), 5, 5, '#c8202c'); r(hx + 2 + sy3, HY - 7 - (sy3 < 6 ? sy3 : 11 - sy3), 5, 5, '#2f8a4a'); } r(hx - 2, HY - 14, 4, 10, '#e8b030'); [[-17, -5], [14, -5], [-1, -17]].forEach(function (q) { r(hx + q[0], HY + q[1], 4, 4, '#ffd24a'); r(hx + q[0] + 1, HY + q[1] + 2, 2, 1, '#8a6010'); }); r(hx - 8, HY, 16, 1, '#f4e0a0');
  } else if (o.bas === 'sombrero') {
    r(hx - 4, HY - 13, 8, 2, '#f0d890'); r(hx - 6, HY - 11, 12, 9, '#e0c070'); r(hx - 6, HY - 11, 2, 9, '#fbeab0'); r(hx + 4, HY - 11, 2, 9, '#b89444'); r(hx - 7, HY - 5, 14, 3, eC); for (var so = -6; so < 7; so += 3) r(hx + so, HY - 4, 1, 1, '#fff4d0'); ell(hx, HY, 20, 4, function (nx, ny) { return ny > 0.35 ? '#b89444' : nx * nx + ny * ny > 0.86 ? eC : '#ecd088'; });
  } else if (o.bas === 'ananas') {
    ell(hx, HY - 7, 8, 8, function (nx, ny, x, y) { return (x + y + 40) % 4 === 0 || (x - y + 40) % 4 === 0 ? '#b87414' : nx < -0.4 ? '#ffe070' : nx > 0.5 ? '#d89a1e' : '#f4b82a'; }); [[-6, -19, 3, 6], [-2, -23, 4, 10], [3, -19, 3, 6], [-8, -16, 3, 4], [6, -16, 3, 4]].forEach(function (q, qi) { r(hx + q[0], HY + q[1], q[2], q[3], qi & 1 ? '#5ab052' : '#3a8a3e'); }); r(hx - 8, HY - 1, 16, 2, '#b87414');
  } else if (o.bas === 'ahtapot') {
    ell(hx, HY - 6, 11, 10, shd('#b85ac8')); rf(c - 4, HY - 9, 5, 5, '#ffffff'); rf(c + 3, HY - 9, 5, 5, '#ffffff'); rf(c - 2, HY - 8, 3, 3, '#1a1a22'); rf(c + 5, HY - 8, 3, 3, '#1a1a22'); for (var ah = 0; ah < 4; ah++) { var axx = [-13, -10, 7, 10][ah]; r(hx + axx, HY, 3, 7 + (ah & 1) * 3, ah < 2 ? '#c86ad8' : '#9a42aa'); r(hx + axx + (ah < 2 ? -2 : 2), HY + 6 + (ah & 1) * 3, 3, 2, ah < 2 ? '#c86ad8' : '#9a42aa'); r(hx + axx + 1, HY + 3, 1, 1, '#ffd0f8'); } r(hx - 8, HY, 16, 2, '#9a42aa');
  } else if (o.bas === 'yengec') {
    ell(hx, HY - 4, 11, 6, shd('#e0482e')); r(hx - 5, HY - 13, 1, 5, '#b8321e'); r(hx + 4, HY - 13, 1, 5, '#b8321e'); r(hx - 6, HY - 15, 3, 3, '#ffffff'); r(hx + 3, HY - 15, 3, 3, '#ffffff'); rf(c - 4, HY - 14, 1, 2, '#1a1a22'); rf(c + 5, HY - 14, 1, 2, '#1a1a22'); [[-1, -17], [1, 12]].forEach(function (q) { var kx2 = q[1]; r(hx + kx2, HY - 13, 5, 7, q[0] < 0 ? '#f06a4a' : '#c83a22'); r(hx + kx2 + 2, HY - 13, 1, 4, '#3a0e06'); r(hx + (q[0] < 0 ? -12 : 10), HY - 8, 3, 3, '#c83a22'); }); for (var yg = 0; yg < 3; yg++) { r(hx - 13 + yg, HY - 1 + yg, 3, 1, '#c83a22'); r(hx + 10 - yg, HY - 1 + yg, 3, 1, '#a82e18'); }
  } else if (o.bas === 'vapur') {                     /* vapur şapka */
    for (var vp = 0; vp < 6; vp++) rf(c - 14 + vp, HY - 6 + vp, 29 - vp * 2, 1, vp < 1 ? '#f4f0e6' : vp < 3 ? '#22304a' : '#a8242c'); rf(c - 9, HY - 11, 18, 5, '#f8f6ee'); rf(c - 9, HY - 11, 18, 1, '#ffffff'); for (vp = 0; vp < 5; vp++) rf(c - 7 + vp * 3, HY - 9, 2, 2, '#4a7a9a'); rf(c - 5, HY - 14, 11, 3, '#e8e4d8'); rf(c - 2, HY - 21, 5, 7, '#ffc42e'); rf(c - 2, HY - 21, 5, 2, '#22222c'); ellF(c - 4, HY - 25, 3, 2, shd('#e8ecf0')); ellF(c - 9, HY - 28, 4, 3, shd('#f4f6f8'));
  } else if (o.bas === 'fenerkule') {                 /* deniz feneri şapka */
    for (var fk2 = 0; fk2 < 16; fk2++) { var fkw = 4 + (fk2 >> 2); r(hx - fkw, HY - 17 + fk2, fkw * 2, 1, (fk2 >> 2) & 1 ? '#e0403a' : '#f8f6ee'); r(hx + fkw - 2, HY - 17 + fk2, 2, 1, (fk2 >> 2) & 1 ? '#a82a24' : '#cfccc0'); } r(hx - 6, HY - 19, 12, 2, '#3a4048'); r(hx - 4, HY - 25, 8, 6, '#ffe88a'); r(hx - 1, HY - 25, 2, 6, '#ffffff'); r(hx - 5, HY - 27, 10, 2, '#a82a24'); r(hx - 3, HY - 29, 6, 2, '#e0403a'); r(hx - 9, HY - 1, 18, 3, '#8a8474');
  } else if (o.bas === 'demlik') {                    /* çaydanlık şapka */
    r(hx - 9, HY - 8, 18, 9, '#c8d0d8'); r(hx - 9, HY - 8, 3, 9, '#f4f8fa'); r(hx + 5, HY - 7, 4, 8, '#8a949c'); r(hx - 10, HY - 9, 20, 2, '#98a2aa'); r(hx - 6, HY - 17, 12, 8, '#d8302a'); r(hx - 6, HY - 17, 3, 8, '#ff8a78'); r(hx + 3, HY - 16, 3, 7, '#9a1a18'); r(hx - 7, HY - 19, 14, 2, '#e8ecf0'); r(hx - 1, HY - 22, 3, 3, '#2a2a30'); for (var dm = 0; dm < 5; dm++) rf(c + 6 + dm, HY - 12 - dm, 2, 3, '#d8302a'); rf(c - 10, HY - 16, 2, 7, '#2a2a30'); rf(c - 10, HY - 16, 4, 1, '#2a2a30'); rf(c + 12, HY - 21, 1, 2, '#f4f6f8'); rf(c + 13, HY - 24, 1, 2, '#f4f6f8');
  } else if (o.bas === 'dino') {
    ell(hx, HY + 2, 12, 12, function (nx, ny, x, y) { if (Math.abs(x) < 8 && y > -2 && y < 11) return null; return nx > 0.4 ? '#3a8a3e' : ny < -0.4 && nx < 0.1 ? '#84cc6c' : '#5ab052'; }); rf(c - 3, HY - 8, 16, 5, '#5ab052'); rf(c - 3, HY - 8, 16, 1, '#84cc6c'); for (var dn = 0; dn < 4; dn++) rf(c + 2 + dn * 3, HY - 3, 2, 2, '#ffffff'); rf(c + 11, HY - 7, 1, 1, '#1f4a22'); rf(c + 1, HY - 13, 4, 5, '#f8f8f0'); rf(c + 3, HY - 12, 2, 3, '#1a1a22'); for (dn = 0; dn < 3; dn++) rf(c - 6 - dn * 3, HY - 14 + dn * 4, 4, 4, '#ffb03a');
  } else if (o.bas === 'anten') {                     /* arı, salyangoz: iki duyarga */
    r(hx - 8, HY - 5, 16, 5, eC); r(hx - 6, HY - 7, 12, 2, lite(eC, 0.2)); r(hx - 8, HY - 5, 3, 5, lite(eC, 0.3)); r(hx + 5, HY - 5, 3, 5, dark(eC, 0.2)); for (var an2 = 0; an2 < 8; an2++) { r(hx - 4 - (an2 >> 1), HY - 7 - an2, 1, 1, '#2a2420'); r(hx + 3 + (an2 >> 1), HY - 7 - an2, 1, 1, '#2a2420'); } ell(hx - 8, HY - 16, 2, 2, shd('#ffc42e')); ell(hx + 7, HY - 16, 2, 2, shd('#ffc42e'));
  } else if (o.bas === 'penguen') {
    ell(hx, HY + 2, 12, 12, function (nx, ny, x, y) { if (Math.abs(x) < 7 && y > -2 && y < 11) return null; return ny > -0.3 && Math.abs(x) < 10 && ny < 0.6 ? '#fbfaf4' : nx < -0.3 && ny < 0 ? '#4a5670' : '#2a3242'; }); rf(c - 5, HY - 7, 3, 3, '#ffffff'); rf(c + 4, HY - 7, 3, 3, '#ffffff'); rf(c - 4, HY - 6, 2, 2, '#0e1018'); rf(c + 5, HY - 6, 2, 2, '#0e1018'); rf(c - 1, HY - 4, 8, 3, '#ff9a2a'); rf(c - 1, HY - 4, 8, 1, '#ffc060');
  } else if (o.bas === 'kardan') {
    ell(hx, HY + 2, 12, 12, function (nx, ny, x, y) { if (Math.abs(x) < 7 && y > -2 && y < 11) return null; return nx > 0.5 ? '#c4d4e4' : '#f8fbff'; }); r(hx - 11, HY - 9, 22, 2, '#22222c'); r(hx - 7, HY - 18, 14, 9, '#22222c'); r(hx - 7, HY - 18, 2, 9, '#4a4a5a'); r(hx - 7, HY - 12, 14, 3, eC); rf(c + 5, HY + 5, 8, 2, '#ff8a2a'); rf(c + 5, HY + 5, 5, 1, '#ffb060');
  } else if (o.bas === 'kabak') {
    ell(hx, HY + 3, 13, 11, function (nx, ny, x) { return Math.abs((x + 26) % 6 - 3) < 1 ? '#c8601a' : nx < -0.4 && ny < 0 ? '#ffac50' : nx > 0.55 ? '#c8601a' : '#f08a2a'; }); r(hx - 2, HY - 12, 4, 5, '#5a8a3a'); rf(c + 1, HY - 13, 4, 2, '#5a8a3a'); rf(c - 6, HY, 5, 4, '#3a1606'); rf(c + 3, HY, 5, 4, '#3a1606'); rf(c - 5, HY + 1, 3, 2, '#ffe04a'); rf(c + 4, HY + 1, 3, 2, '#ffe04a'); rf(c - 6, HY + 7, 14, 4, '#3a1606'); rf(c - 5, HY + 8, 12, 2, '#ffe04a'); rf(c - 3, HY + 7, 2, 2, '#f08a2a'); rf(c + 3, HY + 9, 2, 2, '#f08a2a');
  } else if (o.bas === 'ampul') {                     /* mucit: ampullü kask, mercekli gözlük */
    r(hx - 8, HY - 5, 16, 5, '#b8743a'); r(hx - 8, HY - 5, 16, 1, '#e0a868'); r(hx - 6, HY - 7, 12, 2, '#a86430'); r(hx - 2, HY - 9, 4, 2, '#8a929a'); ell(hx, HY - 14, 5, 6, function (nx, ny) { return nx * nx + ny * ny < 0.25 ? '#ffffff' : nx > 0.4 ? '#f0b83a' : '#ffe88a'; }); [[-9, -15], [8, -15], [-7, -21], [6, -21], [-1, -23]].forEach(function (q) { r(hx + q[0], HY + q[1], 2, 2, '#ffd24a'); }); rf(c - 6, HY - 2, 7, 7, '#c9952f'); rf(c + 2, HY - 2, 7, 7, '#a87a1c'); rf(c - 5, HY - 1, 5, 5, '#9fe8d8'); rf(c + 3, HY - 1, 5, 5, '#7accc0'); rf(c - 4, HY, 2, 2, '#1a2a2a'); rf(c + 5, HY, 2, 2, '#1a2a2a');
  }

  b.outline(0.62);
  builds++;
  return b.toSprite();
}

var NOBLINK = { robot: 1, kayakgoz: 1, snorkel: 1, ari: 1, sovalye: 1, kabak: 1, ampul: 1, dalgic: 1, hayalet: 1, uzayli: 1, korkuluk: 1, mumya: 1 };
function lid(sk, fx) {
  return L.sprite('kapak|' + sk + (fx > 0 ? 1 : 0), function (b) {
    var c = col(sk, PAL.skin[0]), d = dark(c, 0.4), x1 = fx > 0 ? -4 : 1, x2 = fx > 0 ? 2 : -5;
    b.rect(x1, -38, 3, 2, c); b.rect(x1, -36, 3, 1, d); b.rect(x2, -38, 3, 2, c); b.rect(x2, -36, 3, 1, d);
  });
}
/* v2.31 — EL ARABASI: depo hamalı (mavi), sevkiyatçı (yeşil) ve hal hamalı (kırmızı) malı kucağında değil arabada taşır;
   yüzleri yığının arkasında kalmaz, uzaktan renginden tanınırlar. İki tekerlek karesi. */
var CARTC = { depocu: ['#3a86b0', '#2a5f80'], sevkiyat: ['#4f9a78', '#346a52'], halhamal: ['#c4553d', '#8e3425'] };
function cartSpr(role, fx, k) {
  return L.sprite('araba|' + role + (fx > 0 ? 1 : 0) + k, function (b) {
    var c = CARTC[role], i, w;
    function r(x, y, ww, h, cl) { b.rect(fx > 0 ? x : -x - ww + 1, y, ww, h, cl); }
    for (i = 0; i < 16; i++) { r(-17 - (i >> 2), -9 - i, 2, 1, '#8a5a33'); }                                   /* tutamak */
    r(-24, -26, 6, 2, '#5a3a22'); r(-24, -26, 6, 1, '#7a5230');
    r(-17, -11, 34, 2, '#c99a5e'); r(-17, -11, 34, 1, '#e2bc82'); r(-17, -9, 34, 3, c[0]); r(-17, -7, 34, 1, c[1]);  /* kasa */
    for (i = -13; i < 16; i += 7) r(i, -11, 1, 2, '#a87a45');
    r(16, -18, 2, 12, c[0]); r(16, -18, 2, 1, '#f4ead6');                                                       /* ön siper */
    for (w = -10; w <= 10; w += 20) {
      var wx = fx > 0 ? w : -w; b.circ(wx, -3, 4, '#20242a'); b.circ(wx, -3, 2, '#9aa4ae'); b.set(wx, -3, '#20242a');
      if (k) { b.set(wx - 1, -4, '#20242a'); b.set(wx + 1, -2, '#20242a'); } else { b.set(wx + 1, -4, '#20242a'); b.set(wx - 1, -2, '#20242a'); }
    }
    b.outline(0.55);
  });
}
/* ---------------- kanca: drawPerson ---------------- */
HKA.drawPerson = function (a, o) {
  var H = G();
  if (H.K !== 2) return false;
  init();
  var R = Math.round;
  var sx = R(H.pX(a.x, a.y)), sy = R(H.pY(a.x, a.y, a.z || 0));
  var moving = Math.hypot(a.vx || 0, a.vy || 0) > 0.05 || o.walk;
  var working = (a.act || 0) > 0.05;
  var fx = o.face > 0 ? 1 : -1;
  var t = a.bob || 0;
  var wf = moving ? (Math.floor(t * 0.16 * ANIM.walkFps) & 3) : 0;
  var idle = moving ? 0 : (Math.sin(t * 0.9) > 0.6 ? 1 : 0);
  var bodyOff = moving ? WALK[wf].body : 0;
  gShadow(a.x, a.y, 0.62);
  var carrying = a.carry && a.carry.length;
  var arm = (carrying || o.hold || o.keyboard) ? 1 : working ? 2 + (Math.floor((H.t + (a.x + a.y) * 0.37) * ANIM.workFps) & 1) : 0;
  var pose = moving ? (wf === 0 ? 0 : wf === 2 ? 2 : 1) : 3 + idle;
  var m = o.mood, mood = m === undefined ? 0 : m < 0.28 ? 1 : m < 0.55 ? 2 : 3;
  var idx = ((pose * 4 + arm) * 2 + (fx > 0 ? 1 : 0)) * 4 + mood;
  var slots = outfitSlots(o);
  var wv = o.wave && !moving && !arm && !o.noArms ? o.wave : 0;
  if (wv) { pose = 3; idx = 160 + (wv - 1) * 8 + (fx > 0 ? 4 : 0) + mood; }                                                /* selam kareleri: 160–175 */
  var spr = slots[idx] || (slots[idx] = build(o, pose, arm, fx, mood, wv));
  L.blit(spr, sx, sy + bodyOff);
  /* göz kırpma: 3–5 sn'de bir 0,13 sn; yalnız ten rengi iki küçük kapak (kişi başına yeni sprite üretilmez) */
  if (!moving && !working && !o.mask && !o.shades && !o.eyepatch && !(o.bas && NOBLINK[o.bas])) {
    var sd = a._bk || (a._bk = 3 + Math.random() * 2.4);
    if ((H.t + sd * 7) % sd < 0.13) { var up = pose === 4 ? -1 : 0, tl = o.tall ? 8 : o.short ? -4 : 0; L.blit(lid(o.skin, fx), sx, sy + bodyOff + (up - tl) / H.K); }
  }
  if (a.role && CARTC[a.role] && o.el !== 'cay') {
    var cd = fx * 16 / 24, ck = moving ? Math.floor(t * 0.9) & 1 : 0;
    gShadow(a.x + cd, a.y - cd + 0.1, 0.5); L.blit(cartSpr(a.role, fx, ck), sx + fx * 16, sy + 1);
    if (carrying) gStack(a.x + cd, a.y - cd, a.carry, 5, 3);
  } else if (carrying) gStack(a.x, a.y, a.carry, 16 + bodyOff - idle, 3.4);
  return true;
};

/* =====================================================================
   KÜÇÜK CANLANDIRMALAR (v2.29.3): kılığa göre başın ya da elin yanında uçuşan minik parçalar. Her parça bir kez çizilip saklanır,
   karede kişi başına en çok iki kopyalama. kind: nota, ari, kelebek, yildiz, buhar, damla, kalp, kar, flas, isik
   ===================================================================== */
function ufak(kind, n) {
  return L.sprite('ufak|' + kind + n, function (b) {
    function r(x, y, w, h, c) { b.rect(x, y, w, h, c); }
    if (kind === 'nota') { var nc = ['#fff4c8', '#9fe0ff', '#ffb0c8'][n % 3]; if (n & 1) { r(-2, 1, 3, 3, nc); r(0, -5, 1, 7, nc); r(1, -5, 2, 2, nc); } else { r(-4, 1, 3, 3, nc); r(2, 0, 3, 3, nc); r(-2, -5, 1, 7, nc); r(4, -6, 1, 7, nc); r(-2, -6, 7, 2, nc); } b.outline(0, '#1a2a3a'); return; }
    if (kind === 'ari') { r(-2, -1, 5, 3, '#ffc94a'); r(-1, -1, 1, 3, '#2a1a0c'); r(1, -1, 1, 3, '#2a1a0c'); r(3, 0, 1, 1, '#2a1a0c'); r(-1, n ? -3 : -4, 3, n ? 2 : 3, '#eaf6ff'); return; }
    if (kind === 'kelebek') { var kc = '#ff9ac0', kd = '#c04a90'; if (n) { r(-3, -3, 3, 3, kc); r(1, -3, 3, 3, kc); r(-2, 0, 2, 2, kd); r(1, 0, 2, 2, kd); } else { r(-1, -4, 1, 4, kc); r(1, -4, 1, 4, kc); r(-1, 0, 1, 2, kd); r(1, 0, 1, 2, kd); } r(0, -2, 1, 4, '#3a2030'); return; }
    if (kind === 'yildiz') { var q = n ? 3 : 2; r(-q, 0, q * 2 + 1, 1, '#fff4c8'); r(0, -q, 1, q * 2 + 1, '#fff4c8'); r(-1, -1, 3, 3, '#ffd24a'); r(0, 0, 1, 1, '#ffffff'); return; }
    if (kind === 'buhar') { var bc = '#ffffff'; b.rect(-1, 2, 2, 2, bc, 0.55); b.rect(0, 0, 2, 2, bc, 0.45); b.rect(-1, -2, 2, 2, bc, 0.35); b.rect(0, -4, 2, 2, bc, 0.2); return; }
    if (kind === 'damla') { r(0, -2, 1, 1, '#c8ecff'); r(-1, -1, 3, 3, '#7fc8f0'); r(-1, -1, 1, 1, '#ffffff'); return; }
    if (kind === 'kalp') { r(-3, -2, 3, 3, '#ff7a90'); r(1, -2, 3, 3, '#e85a74'); r(-2, 1, 5, 1, '#e85a74'); r(-1, 2, 3, 1, '#e85a74'); r(0, 3, 1, 1, '#e85a74'); r(-2, -1, 1, 1, '#ffe0e8'); return; }
    if (kind === 'kar') { r(0, -2, 1, 5, '#ffffff'); r(-2, 0, 5, 1, '#ffffff'); r(-1, -1, 1, 1, '#d8eefc'); r(1, 1, 1, 1, '#d8eefc'); r(1, -1, 1, 1, '#d8eefc'); r(-1, 1, 1, 1, '#d8eefc'); return; }
    if (kind === 'flas') { for (var i = 0; i < 9; i++) { b.set(i - 4, 0, '#ffffff'); b.set(0, i - 4, '#ffffff'); if (i > 1 && i < 7) { b.set(i - 4, i - 4, '#fff8d8'); b.set(4 - i, i - 4, '#fff8d8'); } } b.circ(0, 0, 2, '#ffffff'); return; }
    if (kind === 'isik') { b.circ(0, 0, 2, n ? '#ff6a4a' : '#5a1a14'); if (n) b.set(-1, -1, '#ffd0c0'); }
  });
}
/* mevsim taneleri (ekran koordinatı): kar 3 boy, yaprak/çiçek yaprağı 4 dönüş karesi */
HKA.yagan = function (id, i, x, y, t, near) {
  var f = id === 'kis' ? (near ? 2 : i & 1) : Math.floor(t * 3 + i * 1.7) & 3, c = i % 3;
  L.blit(L.sprite('yagan|' + id + f + (id === 'kis' ? '' : c), function (b) {
    function r(x, y, w, h, q) { b.rect(x, y, w, h, q); }
    if (id === 'kis') { if (f === 0) r(0, 0, 2, 2, '#ffffff'); else if (f === 1) { r(0, 0, 3, 3, '#ffffff'); r(2, 2, 1, 1, '#c8dcea'); } else { r(-1, 0, 5, 3, '#ffffff'); r(0, -1, 3, 5, '#ffffff'); r(2, 2, 2, 1, '#c8dcea'); r(1, 3, 2, 1, '#c8dcea'); } return; }
    var A = id === 'son' ? ['#d9862c', '#c4622a', '#e2ad3a'][c] : ['#ffc4d4', '#ffe6ee', '#ff9ab8'][c], B = dark(A, 0.25);
    if (f === 0) { r(0, 0, 5, 2, A); r(1, 2, 3, 1, B); } else if (f === 1) { r(1, -1, 2, 4, A); r(3, 0, 1, 3, B); } else if (f === 2) { r(0, 1, 5, 1, A); r(1, 0, 3, 1, B); } else { r(0, 0, 3, 3, A); r(2, 2, 2, 2, B); }
    if (id === 'son') r(f === 1 ? 2 : -1, f === 1 ? 3 : 1, 1, 1, '#6a3a1a');
  }), x, y);
};
/* a: kişi, fx: yön, H2: boy farkı (ince piksel), sd: kişiye özgü sayı */
HKA.perAnim = function (a, kind, fx, tall, short) {
  var H = G(); if (H.K !== 2) return; init();
  var sd = a._bk || (a._bk = 3 + Math.random() * 2.4), t = H.t + sd * 5, x = H.pX(a.x, a.y), y = H.pY(a.x, a.y, a.z || 0) - (tall ? 4 : short ? -2 : 0), i, p, s;
  if (kind === 'nota') for (i = 0; i < 2; i++) { p = (t * 0.42 + i * 0.5) % 1; L.blit(ufak('nota', (Math.floor(t * 0.42 + i * 0.5) + i) % 6), x + fx * (8 + Math.sin(p * 7 + i) * 2.5), y - 17 - p * 17, p < 0.12 ? p / 0.12 : p > 0.7 ? (1 - p) / 0.3 : 1); }
  else if (kind === 'ari' || kind === 'kelebek') { s = kind === 'ari' ? 2.6 : 1.5; L.blit(ufak(kind, Math.floor(t * (kind === 'ari' ? 18 : 6)) & 1), x + Math.cos(t * s) * 11, y - 23 + Math.sin(t * s * 1.7) * 5); }
  else if (kind === 'yildiz') for (i = 0; i < 2; i++) { p = (t * 0.7 + i * 0.5) % 1; s = Math.floor(t * 0.7 + i * 0.5) * 2.4 + i; if (p < 0.55) L.blit(ufak('yildiz', p > 0.15 && p < 0.4 ? 1 : 0), x + Math.sin(s * 3.1) * 11, y - 16 + Math.cos(s * 5.3) * 10); }
  else if (kind === 'buhar') { p = (t * 0.6) % 1; L.blit(ufak('buhar', 0), x + fx * 7.5 + Math.sin(p * 6) * 0.8, y - 13 - p * 7, 1 - p); }
  else if (kind === 'damla') { p = (t * 0.8) % 1; L.blit(ufak('damla', 0), x + (Math.floor(t * 0.8) % 2 ? -5 : 5), y - 12 + p * p * 11, p > 0.85 ? (1 - p) / 0.15 : 1); }
  else if (kind === 'kalp') { p = (t * 0.32) % 1; if (p < 0.6) L.blit(ufak('kalp', 0), x + fx * 5 + Math.sin(p * 12), y - 14 - p * 16, p > 0.4 ? (0.6 - p) / 0.2 : 1); }
  else if (kind === 'kar') for (i = 0; i < 2; i++) { p = (t * 0.35 + i * 0.5) % 1; L.blit(ufak('kar', 0), x + Math.sin(t + i * 3) * 9, y - 29 + p * 24, p > 0.8 ? (1 - p) / 0.2 : 1); }
  else if (kind === 'flas') { p = t % 3.4; if (p < 0.16) L.blit(ufak('flas', 0), x + fx * 8, y - 18); }
  else if (kind === 'isik') L.blit(ufak('isik', Math.floor(t * 1.6) & 1), x, y - 30.5);
};

/* =====================================================================
   DUYGU BALONU (24×22 ince piksel)
   ===================================================================== */
function buildEmote(kind) {
  var b = L.buf(), P = PAL, edge = P.edge || '#0a1a27', cr = P.cream || '#ede4cf';
  function r(x, y, w, h, c) { b.rect(x, y, w, h, c); }
  function p(x, y, c) { b.set(x, y, c); }
  /* balon: yuvarlak köşeli krem, koyu kenar, alt-solda kuyruk */
  r(-10, -11, 20, 18, cr); r(-11, -10, 22, 16, cr);
  r(-10, -11, 20, 1, lite(cr, 0.5)); r(-11, -10, 1, 15, lite(cr, 0.4));
  r(-10, 6, 20, 1, dark(cr, 0.14)); r(10, -10, 1, 16, dark(cr, 0.12));
  r(-4, 7, 4, 2, cr); r(-4, 9, 2, 2, cr); p(-4, 11, cr); r(-1, 7, 1, 2, dark(cr, 0.14));
  if (kind === 'love') {
    var hc = P.madder || '#a83d2b', hl = '#e0604a';
    var rows = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
    for (var j = 0; j < rows.length; j++) for (var i = 0; i < 9; i++) if (rows[j][i] === '#') p(-5 + i, -8 + j, j < 3 && i < 4 ? hl : (i > 5 && j > 1 ? hc : '#c84a36'));
    p(-4, -7, '#ffd0c0'); p(-3, -7, '#ffb0a0'); p(-4, -6, '#ffb0a0');
  } else if (kind === 'angry') {
    var rd = P.red || '#e5533d', rD = dark(rd, 0.25);
    /* öfke damarı (💢): dört kıvrık köşe */
    var ar = ['##.....##', '.##...##.', '..#...#..', '.........', '..#...#..', '.........', '...###...', '..#...#..', '.#.....#.'];
    for (var aj = 0; aj < 9; aj++) for (var ai = 0; ai < 9; ai++) if (ar[aj][ai] === '#') p(-5 + ai, -8 + aj, aj === 4 ? '#5a1a14' : (ai > 5 ? rD : rd));
  } else if (kind === 'wait') {
    var br = P.brass || '#c9952f', sf = P.saffron || '#d9a441';
    r(-5, -8, 10, 2, br); r(-5, 3, 10, 2, br); r(-5, -8, 10, 1, lite(br, 0.3));
    r(-4, -6, 8, 1, '#cfe6ee'); r(-3, -5, 6, 1, '#cfe6ee'); r(-2, -4, 4, 1, '#cfe6ee'); r(-1, -3, 2, 2, '#cfe6ee');
    r(-2, -1, 4, 1, '#cfe6ee'); r(-3, 0, 6, 1, '#cfe6ee'); r(-4, 1, 8, 2, '#cfe6ee');
    r(-3, -5, 6, 1, sf); r(-2, -4, 4, 1, sf); r(-1, -3, 2, 2, sf); r(-3, 1, 6, 2, sf); r(-1, 0, 2, 1, sf);
    p(-4, -6, '#ffffff'); r(-6, -6, 1, 9, dark(br, 0.2)); r(5, -6, 1, 9, dark(br, 0.2));
  } else if (kind === 'ucuz' || kind === 'pahali') {      /* v2.29.3: fiyat etiketine tepki — gülen ya da kaşı kalkık yüz */
    var ok2 = kind === 'ucuz', yz = ok2 ? '#ffd24a' : '#f0a860';
    b.circ(-1, -2, 7, dark(yz, 0.3)); b.circ(-1, -2, 6, yz); r(-5, -7, 5, 1, lite(yz, 0.5));
    if (ok2) { r(-5, -4, 2, 2, '#2b1a0c'); r(1, -4, 2, 2, '#2b1a0c'); r(-5, 0, 8, 1, '#2b1a0c'); r(-4, 1, 6, 2, '#a83d2b'); r(-3, 1, 4, 1, '#fff'); }
    else { r(-5, -6, 3, 1, '#2b1a0c'); r(1, -5, 3, 1, '#2b1a0c'); r(-4, -3, 2, 2, '#2b1a0c'); r(1, -3, 2, 2, '#2b1a0c'); r(-3, 2, 4, 1, '#2b1a0c'); p(1, 1, '#2b1a0c'); r(5, -8, 2, 3, '#8fd0ee'); p(5, -9, '#8fd0ee'); }
  } else if (kind === 'coin') {
    var cb = P.brass || '#c9952f', cl = P.brassLite || '#e6be59';
    b.circ(-1, -2, 6, cb); b.circ(-1, -2, 4, cl); r(-2, -5, 2, 7, cb); p(-3, -5, '#fff2b0'); p(-4, -4, '#fff2b0');
  } else if (kind === 'que') {
    var ic = P.indigo || '#2a4c7d';
    r(-3, -8, 6, 2, ic); r(2, -7, 2, 4, ic); r(-4, -7, 2, 2, ic); r(0, -4, 2, 2, ic); r(-1, -2, 2, 2, ic); r(-1, 2, 2, 2, ic);
    p(-2, -8, lite(ic, 0.4));
  }
  b.outline(0, edge);
  return b.toSprite();
}
HKA.drawEmote = function (x, y, z, kind) {
  var H = G(); if (H.K !== 2) return false;
  init();
  var k = String(kind), s = EMO.get(k);
  if (!s) { s = buildEmote(k); EMO.set(k, s); }
  L.blit(s, Math.round(H.pX(x, y)), Math.round(H.pY(x, y, z)));
  return true;
};

/* =====================================================================
   KEDİ: oturan / yürüyen (2 kare + kuyruk) / uyuyan (zZ)
   ===================================================================== */
function buildCat(cc, d, st, f1, f2) {
  var b = L.buf(), cL = lite(cc, 0.22), cD = dark(cc, 0.26), cD2 = dark(cc, 0.4);
  var eye = L.hx(cc)[0] + L.hx(cc)[1] < 200 ? '#e8d24a' : '#4a8a3a';
  function p(x, y, c) { b.set(d > 0 ? x : -x - 1, y, c); }
  function r(x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) p(x + i, y + j, c); }
  var sh = function (nx, ny) { var s = nx * 0.6 + ny * 0.8; return s < -0.45 ? cL : s > 0.5 ? cD : cc; };
  function el(cx, cy, rx, ry) {
    for (var y = -ry; y <= ry; y++) for (var x = -rx; x <= rx; x++)
      if ((x * x) / (rx * rx + 0.35) + (y * y) / (ry * ry + 0.35) <= 1) p(cx + x, cy + y, sh(x / rx, y / ry));
  }
  if (st === 'sleep') {                               /* kıvrılmış somun */
    r(-12, -5, 6, 2, cD); r(-12, -6, 2, 1, cc);
    el(0, -5, 9, 4);
    el(7, -6, 3, 3); p(5, -9, cc); p(9, -9, cc); p(6, -10, cD); p(9, -10, cD);
    r(6, -6, 2, 1, cD2); r(9, -6, 1, 1, cD2);
    r(-6, -2, 6, 1, cD);
  } else {
    var walk = st === 'walk';
    var bob = walk && f1 ? -1 : 0;
    /* kuyruk */
    var tl = walk && f2 ? -2 : 0;
    r(-11, -16 + tl + bob, 2, 7 - tl, cc); r(-12, -18 + tl + bob, 2, 3, cc); r(-11, -9 + bob, 3, 2, cc); p(-12, -18 + tl + bob, cL);
    if (walk) {
      el(0, -8 + bob, 7, 4);
      var la = f1 ? 1 : -1;
      r(-6 + la, -4, 2, 4, cD); r(-3 - la, -4, 2, 4, cc); r(3 + la, -4, 2, 4, cD); r(5 - la, -4, 2, 4, cc);
      r(-6 + la, -1, 2, 1, cD2); r(5 - la, -1, 2, 1, cD);
      var hy = -13 + bob;
      el(8, hy, 4, 3);
      r(5, hy - 5, 2, 2, cc); p(5, hy - 6, cc); r(10, hy - 5, 2, 2, cD); p(11, hy - 6, cD); p(6, hy - 4, '#e8a0a0'); p(10, hy - 4, '#c88080');
      r(8, hy - 1, 2, 2, eye); p(9, hy, '#141414'); r(11, hy - 1, 1, 2, eye); p(12, hy + 1, '#e8a0a0');
    } else {                                          /* oturan: dik gövde */
      el(-1, -6, 6, 5); el(1, -10, 4, 3);
      r(1, -4, 2, 4, cL); r(4, -3, 2, 3, cc); r(1, -1, 5, 1, cD);
      var hy2 = -16;
      el(3, hy2, 4, 3);
      r(0, hy2 - 5, 2, 2, cc); p(0, hy2 - 6, cc); r(5, hy2 - 5, 2, 2, cD); p(6, hy2 - 6, cD); p(1, hy2 - 4, '#e8a0a0'); p(5, hy2 - 4, '#c88080');
      r(1, hy2 - 1, 2, 2, eye); p(2, hy2, '#141414'); r(5, hy2 - 1, 2, 2, eye); p(6, hy2, '#141414'); p(4, hy2 + 1, '#e8a0a0');
    }
  }
  b.outline(0.55);
  if (st === 'sleep' && f1) {                         /* zZ */
    var z1 = '#f4eedd';
    p(-8, -12, z1); p(-7, -12, z1); p(-7, -11, z1); p(-8, -10, z1); p(-7, -10, z1);
    p(-11, -17, z1); p(-10, -17, z1); p(-9, -17, z1); p(-10, -16, z1); p(-11, -15, z1); p(-10, -15, z1); p(-9, -15, z1);
  }
  /* yumuşak gölge (konturdan sonra, boş yerlere) */
  for (var j = -2; j <= 1; j++) for (var i = -10; i <= 10; i++) {
    if ((i * i) / 100 + (j * j) / 4 > 1) continue;
    if (!b.has(i, j)) b.set(i, j, '#14303c', 0.22);
  }
  return b.toSprite();
}
HKA.drawCat = function (c) {
  var H = G(); if (H.K !== 2) return false;
  var gt = H.t, d = c.dir > 0 ? 1 : -1, st = c.st === 'sleep' ? 'sleep' : c.st === 'walk' ? 'walk' : 'sit';
  var f1 = st === 'walk' ? H.phase2(gt, 6) : st === 'sleep' ? H.phase2(gt, 0.5) : 0;
  var f2 = st === 'walk' ? H.phase2(gt, 3) : 0;
  var cc = col(c.col, '#3b332c');
  var k = cc + d + st + f1 + f2, s = CATS.get(k);
  if (!s) { s = buildCat(cc, d, st, f1, f2); CATS.set(k, s); }
  L.blit(s, Math.round(H.pX(c.x, c.y)), Math.round(H.pY(c.x, c.y, 0)));
  return true;
};

/* avludaki müşterinin alışveriş torbası (mimar ekledi: game.js drawShopBag kancası) — kâğıt torba, sap, kontur */
var BAG = null;
HKA.drawShopBag = function (f) {
  var H = G(); if (H.K !== 2) return false;
  if (!BAG) BAG = L.sprite('kr:bag', function (b) {
    b.rect(0, 0, 6, 7, '#e8dcc0'); b.rect(0, 0, 1, 7, '#f6eedc'); b.rect(4, 0, 2, 7, '#cbbd98');
    b.rect(0, 0, 6, 1, '#a8966f'); b.set(1, -1, '#7a6a48'); b.set(4, -1, '#7a6a48'); b.rect(2, -2, 2, 1, '#7a6a48');
    b.rect(1, 3, 4, 1, '#c2492f'); b.outline(0.55);
  });
  L.blit(BAG, Math.round(H.pX(f.x, f.y)) + f.face * 4 - 1, Math.round(H.pY(f.x, f.y, 0)) - 9);
  return true;
};

/* =====================================================================
   EVCİL HAYVANLAR (v2.18-deneme): kedi (tekir, kara, sarman, boz) ve Karabaş
   o: {k, x, y, dir, st, own, stray, coat, tabby, n, t, carry, love, sulk}
   Ölçü (ince piksel, çapa = ayak ortası, yüz sağa): kedi oturuş ~28, köpek oturuş ~36 yükseklik
   (klasik drawPet'in 2 katı). Kalp / ad / HAV oyun tarafında çizilir.
   ===================================================================== */
var PETS = new Map(), PETS_MAX = 400;
HKA.onReset(function () { PETS.clear(); BOWL = null; });
var PET_RED = '#c62828', PET_REDL = '#e2483a', PET_REDD = '#8a1414', PET_TAG = '#e6be59', PET_TAGL = '#fff2b0';
var PINK = '#e8a0a0', PINKD = '#c47878', NOSE_C = '#d98a8a';
var DOG = { a: '#2a2320', L: '#4a3f37', L2: '#5e5249', D: '#171111', t: '#b06a32', tL: '#cf8a4a', tD: '#7e4720', nose: '#120c0c', eye: '#3a2216' };

function petBuf(d) {
  var b = L.buf();
  var o = {
    b: b,
    p: function (x, y, c) { b.set(d > 0 ? x : -x - 1, y, c); },
    del: function (x, y) { b.del(d > 0 ? x : -x - 1, y); },
    r: function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) b.set(d > 0 ? x + i : -(x + i) - 1, y + j, c); },
    /* gölgeli elips: f(nx, ny) → renk; nx ekran yönünde (ışık hep sol üstten) */
    el: function (cx, cy, rx, ry, f) {
      for (var y = -ry; y <= ry; y++) for (var x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx + 0.35) + (y * y) / (ry * ry + 0.35) > 1) continue;
        var nx = (d > 0 ? x : -x) / (rx || 1), c = typeof f === 'function' ? f(nx, y / (ry || 1), x, y) : f;
        if (c) o.p(cx + x, cy + y, c);
      }
    },
    /* nokta listesi (kalın çizgi): [[x, y], …], w kalınlık */
    path: function (pts, w, c) { for (var i = 0; i < pts.length; i++) o.r(pts[i][0], pts[i][1], w, w, typeof c === 'function' ? c(i, pts.length) : c); }
  };
  return o;
}
function shader(base, lt, dk) {
  var l = lite(base, lt || 0.22), dd = dark(base, dk || 0.26);
  return function (nx, ny) { var s = nx * 0.6 + ny * 0.8; return s < -0.45 ? l : s > 0.5 ? dd : base; };
}
/* ağızdaki / yerdeki küçük balık (yatay, baş sağda) */
function petFish(q, cx, cy, f, lying) {
  var F = (G().FISH && (G().FISH[f] || G().FISH.hamsi)) || { col: '#7f97a6', bel: '#dfe8ec' };
  var col = F.col || '#7f97a6', bel = F.bel || '#dfe8ec', back = dark(col, 0.2);
  var len = 12;
  for (var i = 0; i < len; i++) {
    var t = i / (len - 1), hh = t < 0.15 || t > 0.85 ? 0 : 1;
    var X = cx - 6 + i, Y = cy + (lying ? 0 : (i < 3 || i > 9 ? 1 : 0));   /* ağızda: iki ucu hafif sarkar */
    q.p(X, Y - hh, back); q.p(X, Y, i > 1 && i < 10 ? lite(col, 0.3) : col);
    if (hh) q.p(X, Y + 1, bel);
  }
  /* kuyruk (solda) ve göz (sağda) */
  var ty = cy + (lying ? 0 : 1);
  q.p(cx - 7, ty - 1, dark(col, 0.1)); q.p(cx - 7, ty + 1, dark(col, 0.1)); q.p(cx - 8, ty - 2, dark(col, 0.1)); q.p(cx - 8, ty + 2, dark(col, 0.1));
  q.p(cx + 4, ty - 1, '#16222b');
}

/* ---------------- KEDİ ---------------- */
function buildPetCat(o, d, st, f, carryF) {
  var q = petBuf(d), p = q.p, r = q.r, el = q.el;
  var a = col(o.coat, '#8b8f96'), A = L.hx(a), lum = A[0] * 0.3 + A[1] * 0.59 + A[2] * 0.11, darkCoat = lum < 90;
  var cL = lite(a, 0.24), cD = dark(a, 0.26), cD2 = dark(a, 0.42), st2 = dark(a, darkCoat ? 0.5 : 0.36);
  var chest = darkCoat ? lite(a, 0.14) : lite(a, 0.5), chestD = darkCoat ? a : lite(a, 0.28);
  var eye = darkCoat ? '#e8d24a' : (A[0] > A[2] + 40 ? '#c89a2a' : '#6aa04a'), pupil = '#141414';
  var sh = shader(a), tab = !!o.tabby, own = !!o.own, sulk = !!o.sulk, happy = o.love > 0 && !sulk, stray = !!o.stray && !own;
  /* kulak: (cx, y0) tepe; flat → yana yatık (küs) */
  function ear(cx, y0, far, flat) {
    var c1 = far ? cD : a, c2 = far ? cD2 : cD;
    if (flat) { r(cx - 2, y0 + 2, 4, 1, c1); r(cx - 3, y0 + 3, 5, 1, c1); p(cx - 1, y0 + 3, PINKD); return; }
    p(cx, y0, c1); r(cx - 1, y0 + 1, 2, 1, c1); p(cx + 1, y0 + 1, c2); r(cx - 1, y0 + 2, 3, 1, c1); p(cx, y0 + 2, far ? PINKD : PINK);
    if (!far && stray) q.del(cx, y0);                                   /* sokak kedisi: kesik kulak ucu */
  }
  function eyes(ex, ey, closed) {                                            /* ex: yakın göz sol sütunu */
    if (closed || happy) { p(ex, ey + 1, cD2); p(ex + 1, ey, cD2); p(ex - 3, ey + 1, cD2); if (happy) { p(ex + 2, ey + 1, cD2); p(ex - 2, ey, cD2); } return; }
    if (sulk) { r(ex, ey, 2, 1, cD2); r(ex, ey + 1, 2, 1, eye); p(ex + 1, ey + 1, pupil); p(ex - 3, ey + 1, eye); p(ex - 3, ey, cD2); return; }
    r(ex, ey, 2, 2, eye); p(ex + 1, ey, pupil); p(ex + 1, ey + 1, pupil); p(ex, ey, lite(eye, 0.6));
    p(ex - 3, ey, eye); p(ex - 3, ey + 1, pupil);
  }
  if (st === 'sleep') {                                                      /* kıvrılmış somun, nefes alır */
    var by = f ? -6 : -5, ry = f ? 5 : 4;
    el(-1, by, 9, ry, sh);
    if (tab) for (var s = -6; s <= 3; s += 3) { r(s, by - ry + 1, 1, 3, st2); }
    el(7, -5, 4, 3, sh);                                                     /* baş, patilerin üstünde */
    ear(5, -10, true, false); ear(9, -10, false, false);
    el(10, -3, 2, 1, chest);
    p(7, -5, cD2); p(8, -5, cD2); p(10, -5, cD2); p(12, -4, NOSE_C);
    if (tab) { p(6, -8, st2); p(8, -8, st2); }
    r(-9, -2, 14, 2, a); r(-9, -1, 14, 1, cD); r(3, -2, 3, 2, cL); p(5, -2, chest);   /* kuyruk önden sarılır */
    r(8, -1, 4, 1, chest);                                                   /* pati */
    if (own) { p(4, -6, PET_RED); p(4, -5, PET_RED); p(4, -4, PET_TAG); }
    q.b.outline(0.55);
    return q.b;
  }
  if (st === 'walk' || st === 'eat') {
    var eat = st === 'eat', bob = !eat && (f & 1) ? -1 : 0;
    var LO = eat ? [0, 0] : [[1, -1], [0, 0], [-1, 1], [0, 0]][f];          /* çapraz adım */
    var lift = eat ? [0, 0, 0, 0] : f === 1 ? [0, 1, 1, 0] : f === 3 ? [1, 0, 0, 1] : [0, 0, 0, 0];
    /* kuyruk: sırttan yukarı kıvrık, ucu sallanır */
    var sw = eat ? 0 : (f === 1 ? 1 : f === 3 ? -1 : 0), tb = bob;
    var tail = sulk ? [[-9, -11], [-11, -10], [-13, -9], [-15, -8], [-17, -7]] :
      [[-9, -12], [-10, -13], [-11, -14], [-12, -16], [-12, -18], [-12 + sw, -20], [-11 + sw, -22]];
    for (var ti = 0; ti < tail.length; ti++) r(tail[ti][0], tail[ti][1] + tb, 2, 2, ti === tail.length - 1 ? cL : (ti > 2 ? a : cD));
    /* uzak bacaklar (koyu) */
    r(-6 + LO[1], -7 + bob, 2, 7 - lift[0] - bob, cD); r(-6 + LO[1], -1 - lift[0], 2, 1, cD2);
    r(3 + LO[0], -7 + bob, 2, 7 - lift[2] - bob, cD); r(3 + LO[0], -1 - lift[2], 2, 1, cD2);
    el(0, -10 + bob, 8, 4, sh);                                              /* gövde */
    r(-5, -7 + bob, 10, 1, chestD);
    if (tab) for (var s2 = -5; s2 <= 4; s2 += 3) r(s2, -14 + bob, 1, 3, st2);
    /* yakın bacaklar */
    r(-3 - LO[1], -7 + bob, 2, 7 - lift[1] - bob, a); r(-3 - LO[1], -1 - lift[1], 2, 1, chest);
    r(6 - LO[0], -7 + bob, 2, 7 - lift[3] - bob, a); r(6 - LO[0], -1 - lift[3], 2, 1, chest);
    /* baş */
    var hx = eat ? 12 : 10, hy = (eat ? -7 : sulk ? -13 : -15) + bob;
    if (!eat) { r(6, hy + 2, 3, 5, a); }                                     /* boyun */
    el(hx, hy, 5, 4, sh);
    ear(hx - 3, hy - 7, true, sulk); ear(hx + 1, hy - 7, false, sulk);
    el(hx + 3, hy + 2, 2, 2, chest);
    eyes(hx + 1, hy - 1, eat);
    p(hx + 5, hy + 1, NOSE_C);
    if (tab) { p(hx - 1, hy - 4, st2); p(hx + 1, hy - 4, st2); p(hx - 3, hy - 1, st2); }
    if (own) { r(hx - 4, hy + 1, 2, 4, PET_RED); p(hx - 4, hy + 1, PET_REDL); p(hx - 3, hy + 5, PET_TAG); }
    if (carryF) petFish(q, eat ? hx + 4 : hx + 4, eat ? 0 : hy + 4, carryF, eat);
    q.b.outline(0.55);
    return q.b;
  }
  /* oturuş */
  var tw = f & 1, hd = sulk ? 2 : 0, blink = f & 2;
  var tl = sulk ? [[-9, -3], [-11, -3], [-13, -3], [-15, -2]] :
    [[-9, -3], [-11, -4], [-12, -6], [-12, -8], [-12, -10], [-11 - tw * 2, -12], [-10 - tw * 3, -13]];
  for (var k = 0; k < tl.length; k++) r(tl[k][0], tl[k][1], 2, 2, k === tl.length - 1 ? cL : k < 2 ? cD : a);
  el(-3, -6, 7, 5, sh);                                                      /* kalça */
  el(0, -12, 5, 6, sh);                                                      /* gövde (dik) */
  el(3, -11, 2, 5, function (nx, ny) { return ny > 0.5 ? chestD : chest; });   /* göğüs */
  if (tab) { r(-5, -15, 3, 1, st2); r(-6, -12, 3, 1, st2); r(-7, -9, 3, 1, st2); p(-9, -6, st2); p(-8, -5, st2); }
  r(5, -6, 2, 6, cD); r(5, -1, 3, 1, cD2);                                   /* uzak ön ayak */
  r(1, -7, 2, 7, a); r(1, -7, 1, 7, cL); r(0, -1, 4, 1, chest);              /* yakın ön ayak */
  r(-5, -2, 4, 2, a); r(-5, -1, 4, 1, chest);                                /* arka pati */
  var hy2 = -21 + hd;
  el(4, hy2, 6, 5, sh);                                                      /* baş */
  ear(1, hy2 - 8 + (sulk ? 1 : 0), true, sulk); ear(7, hy2 - 8 + (sulk ? 1 : 0), false, sulk);
  el(8, hy2 + 3, 3, 2, chest);                                               /* ağız çevresi */
  eyes(7, hy2 - 1, blink);
  p(10, hy2 + 2, NOSE_C); p(9, hy2 + 3, cD2);
  if (tab) { p(3, hy2 - 4, st2); p(5, hy2 - 4, st2); p(4, hy2 - 3, st2); p(0, hy2, st2); }
  if (own) { r(1, -16 + hd, 7, 1, PET_REDL); r(1, -15 + hd, 7, 1, PET_RED); r(5, -14 + hd, 2, 2, PET_TAG); p(5, -14 + hd, PET_TAGL); }
  if (carryF) petFish(q, 12, hy2 + 5, carryF, false);
  q.b.outline(0.55);
  return q.b;
}

/* ---------------- KÖPEK: Karabaş (siyah sırt, kahve bacak / ağız / kaş, düşük kulak, kıvrık kuyruk) ---------------- */
function buildPetDog(o, d, st, f, carryF) {
  var q = petBuf(d), p = q.p, r = q.r, el = q.el, C = DOG;
  var sh = shader(C.a, 0.16, 0.3), tanS = shader(C.t, 0.2, 0.24);
  var own = !!o.own, sulk = !!o.sulk, happy = o.love > 0 && !sulk;
  function shine(nx, ny) { var s = nx * 0.6 + ny * 0.8; return s < -0.62 ? C.L2 : s < -0.3 ? C.L : s > 0.55 ? C.D : C.a; }
  /* baş: (hx, hy) kafa merkezi; up: ağız açık (havlama); low: küs */
  function head(hx, hy, mouth, lidClosed) {
    /* düşük kulak (başın arkasında sarkık) */
    if (sulk) { el(hx - 5, hy - 1, 3, 2, function (nx) { return nx < -0.3 ? C.L : C.D; }); }
    el(hx, hy, 6, 5, shine);
    /* ağız (kahve) */
    if (mouth) {
      el(hx + 7, hy, 3, 2, tanS); r(hx + 10, hy - 1, 1, 2, C.nose); p(hx + 10, hy - 1, '#5a4a40');
      r(hx + 5, hy + 3, 5, 2, '#6a1a14'); p(hx + 6, hy + 4, '#e07a7a'); p(hx + 7, hy + 4, '#e07a7a');      /* açık ağız, dil */
      r(hx + 4, hy + 5, 5, 2, C.tD); r(hx + 4, hy + 5, 5, 1, C.t);                                       /* alt çene */
    } else {
      el(hx + 7, hy + 2, 3, 2, tanS); r(hx + 10, hy, 2, 2, C.nose); p(hx + 10, hy, '#5a4a40');
      r(hx + 6, hy + 4, 4, 1, C.tD);
      if (happy) { p(hx + 7, hy + 5, '#e07a7a'); p(hx + 8, hy + 5, '#e07a7a'); p(hx + 7, hy + 6, '#c85a5a'); }
    }
    /* kaş lekeleri ve gözler */
    p(hx + 2, hy - 4, C.tL); p(hx + 3, hy - 4, C.t); p(hx - 2, hy - 4, C.tD);
    var ey = hy - 2;
    if (lidClosed || happy) { p(hx + 2, ey + 1, C.tL); p(hx + 3, ey, C.tL); p(hx + 4, ey + 1, C.tL); p(hx - 2, ey + 1, C.tD); }
    else if (sulk) { r(hx + 2, ey, 2, 1, C.D); r(hx + 2, ey + 1, 2, 1, C.eye); p(hx - 2, ey + 1, C.eye); }
    else { r(hx + 2, ey, 2, 2, C.eye); p(hx + 2, ey, '#f4eedd'); p(hx - 2, ey, C.eye); p(hx - 2, ey + 1, C.eye); }
    /* yanak / yakın kulak: sarkık, kahve kenarlı */
    if (!sulk) {
      el(hx - 2, hy + 1, 2, 4, function (nx, ny) { return nx < -0.4 ? C.L : ny > 0.6 ? C.D : '#211a17'; });
      p(hx - 2, hy + 5, C.tD);
    } else { r(hx - 6, hy - 2, 4, 2, '#211a17'); p(hx - 7, hy - 1, C.L); }
  }
  if (st === 'sleep') {                                                      /* kıvrılmış, başı patilerinde (Zzz yok) */
    var by = f ? -8 : -7, ry = f ? 7 : 6;
    r(-14, -3, 6, 3, C.a); r(-15, -2, 2, 2, C.L);                             /* kuyruk arkadan */
    el(-1, by, 12, ry, shine);
    for (var ax = -10; ax <= 5; ax++) {                                       /* sırt parıltısı: kıvrımı okutur */
      var ay = Math.round(by - ry * Math.sqrt(Math.max(0, 1 - (ax + 1) * (ax + 1) / 150)) + 1);
      p(ax, ay, ax < -2 ? C.L2 : C.L);
    }
    r(-6, by + 1, 7, 1, C.L); p(-7, by + 2, C.L);                             /* iç kıvrım çizgisi */
    r(-8, -2, 5, 2, C.t); r(-8, -2, 5, 1, C.tL);                              /* arka pati */
    r(2, -2, 10, 2, C.t); r(2, -2, 10, 1, C.tL); p(7, -2, C.tD);              /* ön patiler */
    el(8, -6, 5, 4, shine);                                                   /* baş */
    el(13, -4, 3, 2, tanS); r(16, -6, 2, 2, C.nose);
    r(9, -7, 2, 1, C.tL); p(11, -8, C.tL); p(9, -9, C.t); p(10, -9, C.t);     /* kapalı göz, kaş */
    el(5, -5, 2, 3, function (nx) { return nx < -0.4 ? C.L : '#211a17'; });  /* kulak */
    if (own) { r(3, -3, 2, 2, PET_RED); p(4, -1, PET_TAG); }
    q.b.outline(0.6);
    return q.b;
  }
  if (st === 'walk' || st === 'eat') {
    var eat = st === 'eat', bob = !eat && (f & 1) ? -1 : 0;
    var LO = eat ? [0, 0] : [[2, -2], [0, 0], [-2, 2], [0, 0]][f];
    var lift = eat ? [0, 0, 0, 0] : f === 1 ? [0, 2, 2, 0] : f === 3 ? [2, 0, 0, 2] : [0, 0, 0, 0];
    /* kuyruk: sırtın üstüne kıvrık (çoban köpeği), salınır; küsken aşağıda */
    var wg = (f & 1) ? 1 : 0;
    var tail = sulk ? [[-11, -18], [-13, -16], [-14, -14], [-15, -12], [-15, -10]] :
      [[-10, -20], [-12, -22], [-13, -24], [-13 + wg, -26], [-12 + wg, -28], [-10 + wg, -29], [-8 + wg, -28]];
    for (var ti = 0; ti < tail.length; ti++) r(tail[ti][0], tail[ti][1] + bob, 3, 3, ti < 2 ? C.a : ti === tail.length - 1 ? C.tD : (ti === 3 ? C.L : C.a));
    /* bacak: üstte kalın (but / omuz), altta ince, arka bacakta diz (hock) kırığı, 3 px pati */
    function leg(x, lift, near, back) {
      var c = near ? C.t : C.tD, top = -13 + bob, bot = -2 - lift;
      for (var y = top; y <= bot; y++) {
        var lw = y < top + 5 ? 3 : 2, ox = back && y > top + 7 ? -1 : back ? 0 : (y < top + 5 ? 0 : 1);
        r(x + ox, y, lw, 1, c);
        if (near) p(x + ox, y, y < top + 4 ? C.a : C.tL);
      }
      r(x + (back ? -1 : 0), bot + 1, 3, 1, near ? C.tL : dark(C.tD, 0.25));
    }
    leg(-9 + LO[1], lift[0], false, true); leg(3 + LO[0], lift[2], false, false);
    el(-1, -17 + bob, 10, 6, shine);                                          /* gövde */
    r(-8, -12 + bob, 3, 2, '#211a17');                                        /* kalça gölgesi */
    el(0, -12 + bob, 6, 1, C.tD);                                             /* kahve karın */
    leg(-6 - LO[1], lift[1], true, true); leg(6 - LO[0], lift[3], true, false);
    if (eat) {
      el(9, -16, 3, 4, shine);                                               /* boyun öne eğik */
      head(14, -10, false, true);
    } else {
      el(8, -21 + bob, 4, 4, shine);                                         /* boyun */
      head(12, (sulk ? -22 : -26) + bob, false, false);
    }
    if (own) {
      if (eat) { r(10, -14, 2, 5, PET_RED); p(10, -14, PET_REDL); p(11, -9, PET_TAG); }
      else { r(8, (sulk ? -20 : -24) + bob, 2, 6, PET_RED); p(8, (sulk ? -20 : -24) + bob, PET_REDL); p(9, (sulk ? -14 : -18) + bob, PET_TAG); p(10, (sulk ? -14 : -18) + bob, PET_TAGL); }
    }
    if (carryF) petFish(q, eat ? 22 : 21, eat ? 0 : (sulk ? -16 : -20) + bob, carryF, eat);
    q.b.outline(0.6);
    return q.b;
  }
  /* oturuş / havlama */
  var bark = st === 'bark' && (f & 1), wag = !sulk && st !== 'bark' && (f & 1), blink = f & 2;
  var tl = sulk ? [[-12, -3], [-15, -2], [-18, -2]] : wag ? [[-12, -4], [-15, -5], [-17, -7], [-18, -9]] : [[-12, -3], [-15, -3], [-18, -4], [-19, -6]];
  for (var k = 0; k < tl.length; k++) r(tl[k][0], tl[k][1], 3, 3, k === tl.length - 1 ? C.tD : C.a);
  el(-6, -8, 7, 7, shine);                                                    /* kalça */
  r(-7, -2, 6, 2, C.t); r(-7, -2, 6, 1, C.tL);                                /* arka pati */
  el(0, -15, 6, 9, shine);                                                    /* dik gövde */
  el(3, -14, 3, 6, tanS);                                                     /* kahve göğüs */
  r(5, -9, 3, 3, C.tD); r(6, -6, 2, 5, C.tD); r(5, -1, 4, 1, dark(C.tD, 0.3));          /* uzak ön ayak */
  r(1, -11, 3, 4, C.t); r(2, -7, 2, 6, C.t); p(1, -11, C.tL); r(2, -7, 1, 6, C.tL); r(1, -1, 4, 1, C.tL);   /* yakın ön ayak */
  var hu = bark ? -2 : sulk ? 3 : 0;
  head(6, -28 + hu, bark, blink && !bark);
  if (own) { r(1, -22 + Math.max(0, hu), 9, 1, PET_REDL); r(1, -21 + Math.max(0, hu), 9, 1, PET_RED); r(6, -20 + Math.max(0, hu), 2, 2, PET_TAG); p(6, -20 + Math.max(0, hu), PET_TAGL); }
  if (carryF) petFish(q, 17, -21 + hu, carryF, false);
  q.b.outline(0.6);
  return q.b;
}

/* mama kabı (çapa: kabın alt ortası) */
var BOWL = null;
function bowlSpr() {
  return BOWL || (BOWL = L.sprite('kr:bowl|' + G().K, function (b) {
    b.rect(-6, -4, 12, 4, '#c9952f'); b.rect(-5, 0, 10, 1, '#8a6420');
    b.rect(-6, -4, 12, 1, '#e6be59'); b.rect(-6, -3, 2, 3, '#e0b048'); b.rect(4, -3, 2, 3, '#a87a24');
    b.rect(-5, -6, 10, 2, '#8a5a30');                                          /* mama */
    b.set(-3, -6, '#b07a42'); b.set(0, -7, '#b07a42'); b.set(2, -6, '#6a4220'); b.set(-1, -6, '#d89a5a'); b.set(3, -7, '#8a5a30'); b.set(-4, -7, '#8a5a30');
    b.outline(0.55);
  }));
}

HKA.drawPet = function (o) {
  var H = G(); if (H.K !== 2 || !o) return false;
  init();
  var dog = o.k === 'dog', d = o.dir > 0 ? 1 : -1;
  var st = o.st === 'walk' || o.st === 'sleep' || o.st === 'eat' ? o.st : (o.st === 'bark' && dog ? 'bark' : 'sit');
  var t = typeof o.t === 'number' ? o.t : H.t, f = 0;
  if (st === 'walk') f = Math.floor(t * 8) & 3;
  else if (st === 'sleep') f = H.phase2(t, 0.6);
  else if (st === 'eat') f = 0;
  else if (st === 'bark') f = H.phase2(t, 5);
  else {                                                                       /* oturuş: kuyruk / göz kırpma */
    f = dog ? H.phase2(t, 4) : H.phase2(t, 1.2);
    if ((t % 3.7) < 0.14) f |= 2;
  }
  var bowl = o.carry && o.carry.k === 'bowl', carryF = o.carry && !bowl ? (o.carry.f || 'hamsi') : '';
  var sulk = !!o.sulk, happy = o.love > 0 && !sulk;
  var key = (dog ? 'd' : 'c' + (o.coat || '') + (o.tabby ? 't' : '')) + '|' + d + st + f + (o.own ? 'o' : '') + (o.stray ? 's' : '') + (sulk ? 'k' : '') + (happy ? 'h' : '') + '|' + carryF;
  var s = PETS.get(key);
  if (!s) {
    if (PETS.size >= PETS_MAX) PETS.clear();
    s = (dog ? buildPetDog : buildPetCat)(o, d, st, f, carryF).toSprite(); PETS.set(key, s);
  }
  var R = Math.round, sx = R(H.pX(o.x, o.y)), sy = R(H.pY(o.x, o.y, 0));
  gShadow(o.x, o.y, dog ? 0.5 : 0.36);
  var hop = st === 'bark' && f ? 1 : 0;                                       /* havlarken hafif sıçrama */
  L.blit(s, sx, sy - hop);
  if (bowl) L.blit(bowlSpr(), sx + d * (dog ? 11 : 9), sy);
  if (st === 'sleep' && !dog && H.phase2(H.t, 0.5)) {                          /* kedi: küçük z (koy kedileri gibi) */
    var zc = '#f4eedd', zx = sx - d * 6, zy = sy - 10;
    L.fr(zx, zy, 0, 0, 4, 1, zc); L.fr(zx, zy, 2, 1, 1, 1, zc); L.fr(zx, zy, 1, 2, 1, 1, zc); L.fr(zx, zy, 0, 3, 4, 1, zc);
  }
  return true;
};

/* =====================================================================
   GAZETECİ ÇOCUK (v2.16): ince kişi + kısa pantolon (dizler açık), çapraz askılı gazete çantası, elde katlı gazete
   ===================================================================== */
var NB = new Map(), nbF = null;
HKA.onReset(function () { NB.clear(); nbF = null; });
function buildNewsOver(o, f, lf, lb, act, hold) {
  var b = L.buf(), skin = col(o.skin, '#e0a878'), skS = dark(skin, 0.2);
  function r(x, y, w, h, c) { b.rect(f > 0 ? x : -x - w, y, w, h, c); }
  function p(x, y, c) { b.set(f > 0 ? x : -x - 1, y, c); }
  /* dizler (kısa pantolon): bacaklar aynalanmaz, kişi çiziminin bacak sütunları */
  b.rect(-7, -8 - lf, 6, 3, skin); b.rect(-7, -8 - lf, 1, 3, lite(skin, 0.15)); b.rect(-7, -8 - lf, 6, 1, dark(skin, 0.3));
  b.rect(1, -8 - lb, 6, 3, skS); b.rect(1, -8 - lb, 6, 1, dark(skin, 0.4));
  /* askı: ön omuzdan arka kalçaya */
  for (var i = 0; i < 13; i++) { p(5 - i, -26 + i, '#4a3322'); p(5 - i, -25 + i, '#6a4a32'); }
  /* çanta (arka kalça) */
  r(-15, -21, 9, 3, '#e8dcc0'); r(-14, -22, 3, 1, '#f6eedc'); r(-10, -23, 3, 2, '#d8ccb0'); r(-14, -21, 7, 1, '#2c231a');   /* taşan gazeteler */
  r(-16, -18, 11, 10, '#8a6a3c'); r(-16, -18, 11, 2, '#a8834e'); r(-16, -18, 1, 10, '#9a784a'); r(-6, -16, 1, 8, '#6a4e2a');
  r(-16, -9, 11, 1, '#5a4024'); r(-12, -15, 3, 2, P2().brass || '#c9952f'); p(-12, -15, '#e6be59');
  /* elde katlı gazete */
  if (hold) {
    var hy = act ? -29 : -21;
    r(8, hy, 6, 8, '#e8dcc0'); r(8, hy, 6, 2, '#2c231a'); r(9, hy + 3, 4, 1, '#8f7a57'); r(9, hy + 5, 3, 1, '#8f7a57');
    p(12, hy + 5, '#a8281e'); r(13, hy, 1, 8, '#c9bc9c');
  }
  b.outline(0.55);
  return b.toSprite();
}
function P2() { return PAL || G().PAL; }
HKA.drawNewsboy = function (bb) {
  var H = G(); if (H.K !== 2) return false;
  init();
  if (!nbF) nbF = { look: H.v('GZ_LOOK'), at: H.v('drawPersonAt'), T: H.v('T'), say: H.v('GZ_SAY') };
  var o = {}; for (var k in nbF.look) o[k] = nbF.look[k];
  var moving = Math.abs(bb.vx) + Math.abs(bb.vy) > 0;
  o.face = bb.face; o.walk = moving;
  nbF.at(bb, o, function () {
    var R = Math.round, sx = R(H.pX(bb.x, bb.y)), sy = R(H.pY(bb.x, bb.y, 0)), f = bb.face > 0 ? 1 : -1;
    var wf = moving ? (Math.floor((bb.bob || 0) * 0.16 * ANIM.walkFps) & 3) : 0, W = moving ? WALK[wf] : null;
    var Wk = W && (wf === 0 || wf === 2) ? W : null, lf = Wk && Wk.fl > 0 ? 2 : 0, lb = Wk && Wk.bl > 0 ? 2 : 0;
    var hold = bb.ph !== 'out', act = !!bb.act;
    var key = f + '|' + lf + lb + '|' + (act ? 1 : 0) + (hold ? 1 : 0), s = NB.get(key);
    if (!s) { s = buildNewsOver(o, f, lf, lb, act, hold); NB.set(key, s); }
    L.blit(s, sx, sy + (W ? W.body : 0));
  });
  var uiQ = H.v('uiQ'), T = nbF.T;
  var say = (bb.ph === 'in' ? bb.t % 6 < nbF.say : bb.sayT < nbF.say) ? T(bb.morn ? 'gzYellMorn' : 'gzYell') : null;
  if (say) uiQ.push({ t: 4, x: bb.x, y: bb.y, z: 42, s: '“' + say + '”', c: '#ffe2c8', a: 1 });
  if (bb.ph !== 'out') uiQ.push({ t: 4, x: bb.x, y: bb.y, z: 29, s: '📰 ' + T('gzBoy'), c: '#ffc94a', a: 0.95 });
  return true;
};

/* v2.22-sanat — TELLAL (İlan Bürosu): fesli, yelekli, göbekli; ağzında teneke megafon, boyundan askılı kırmızı davul,
   arkadaki elde tokmak. Kollar karakter sprite'ında çizilmez (o.noArms), burada kareye göre çizilir.
   Vuruş döngüsü game.js tellalBeat: 0 kalkık → 1 iniyor → 2 VURUŞ (deri parlar + titrer) → 3 sekme.
   Efekt: vuruştan sonra davuldan yayılan "DUM" halkası + kıvılcım çizgileri; bağırırken (o.say) megafon ağzından ses halkaları.
   o: {x, y, z, face, walk, bob, vx, vy, say, t, bell}. Replik + ad etiketi klasikteki gibi uiQ'ya. */
var TLF = null;
HKA.onReset(function () { TLF = null; });
HKA.drawTellal = function (o) {
  var H = G(); if (H.K !== 2) return false;
  init();
  if (!TLF) TLF = { look: H.v('TELLAL_LOOK'), at: H.v('drawPersonAt'), beat: H.v('tellalBeat'), ut: H.v('uiText') };
  if (!TLF.look || !TLF.at || !TLF.beat) return false;
  var l = {}, k, j; for (k in TLF.look) l[k] = TLF.look[k];
  l.face = o.face; l.walk = o.walk; l.noArms = 1;
  TLF.at(o, l);
  var R = Math.round, f = o.face > 0 ? 1 : -1, bt = TLF.beat(o.t || H.t), hit = bt.fr === 2;
  var wf = o.walk ? (Math.floor((o.bob || 0) * 0.16 * ANIM.walkFps) & 3) : 0, W = o.walk ? WALK[wf] : null;
  var sx = R(H.pX(o.x, o.y)), sy = R(H.pY(o.x, o.y, o.z || 0)) + (W ? W.body : 0);
  var skin = l.skin, skD = dark(skin, 0.18), sv = l.coat2, svD = dark(sv, 0.22);
  function q(dx, dy, w, h, c) { L.fr(sx, sy, f > 0 ? dx : -dx - w, dy, w, h, c); }
  function ln(x0, y0, x1, y1, c) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (var i = 0; i <= n; i++) q(R(x0 + (x1 - x0) * i / n), R(y0 + (y1 - y0) * i / n), 1, 1, c); }
  /* arkadaki kol + tokmak: omuzdan gövdenin önüne uzanır; el göğüs hizasında kalkar, davul derisine iner */
  var MK = [[-5, -35, -11, -45], [-3, -33, 3, -36], [-2, -31, 5, -32], [-4, -34, -9, -41]][bt.fr], hx = MK[0], hy = MK[1];   /* kalk (geriye-yukarı) → in → vur → sek */
  for (j = 0; j < 3; j++) ln(-11 + j, -28 + (j === 2 ? 1 : 0), hx + j - 1, hy + 2, j === 2 ? svD : sv);
  ln(-11, -27, hx - 1, hy + 3, svD);
  ln(hx + 2, hy + 1, MK[2] + 1, MK[3] + 2, '#8a5a32'); ln(hx + 2, hy + 2, MK[2] + 2, MK[3] + 3, '#5a3a22');
  q(hx, hy, 3, 3, skin); q(hx, hy + 2, 3, 1, skD);
  q(MK[2], MK[3], 4, 4, '#f4ead6'); q(MK[2], MK[3] + 3, 4, 1, '#c9b48a'); q(MK[2], MK[3], 1, 1, '#ffffff');
  /* askı kayışı: boyundan çapraz davula */
  ln(-5, -31, 1, -25, '#5a3a22'); ln(-4, -31, 2, -25, '#7a5232'); ln(5, -31, 8, -27, '#5a3a22');
  /* davul: göbeğin önünde, yan görünüş */
  var d0 = hit ? 1 : 0;
  q(1, -25, 16, 11, '#b8322a'); q(1, -25, 2, 11, '#d9533f'); q(15, -25, 2, 11, '#8a2420');
  for (j = 0; j < 4; j++) { ln(2 + j * 4, -23, 4 + j * 4, -17, '#f4e9d2'); ln(4 + j * 4, -17, 6 + j * 4, -23, '#e2d2b0'); }
  q(1, -26, 16, 2, '#c9952f'); q(1, -26, 16, 1, '#f0cf6a'); q(1, -15, 16, 2, '#a8862e'); q(2, -13, 14, 1, '#4a2f1c');
  for (j = 0; j < 4; j++) q(3 + j * 4, -25, 1, 1, '#6a4a18');
  q(3, -29 + d0, 12, 1, hit ? '#fffaf0' : '#f4e9d2'); q(2, -28 + d0, 14, 2, hit ? '#fff2d4' : '#e6d5b0'); q(4, -27 + d0, 10, 1, '#d4c095');
  if (hit) { for (j = 0; j < 3; j++) q(4 + j * 5, -33 - (j & 1), 1, 2 + (j & 1), 'rgba(255,240,190,.9)'); }
  /* öndeki kol yukarıda: el megafonun sapında */
  q(10, -29, 4, 6, sv); q(13, -29, 1, 6, svD); q(10, -31, 4, 3, skin); q(10, -29, 4, 1, skD);
  /* megafon: ağızlık + açılan teneke huni, kırmızı bant, koyu ağız kenarı */
  q(6, -35, 2, 3, '#5d666e');
  for (j = 0; j < 14; j++) {
    var hh = R(2 + j * 0.45), xx = 8 + j;
    q(xx, -34 - hh, 1, hh * 2, j === 4 || j === 5 ? '#c4553d' : '#c9d0d6');
    q(xx, -34 - hh, 1, 1, j === 4 || j === 5 ? '#e5735a' : '#f2f6f8'); q(xx, -34 + hh - 1, 1, 1, '#8b949c');
  }
  q(22, -42, 1, 16, '#5d666e'); q(21, -41, 1, 14, '#3c444b');
  /* DUM halkası: son vuruştan beri büyüyen yarım elips */
  if (bt.s < 0.8) {
    var r0 = 7 + bt.s * 18, al = ((1 - bt.s / 0.8) * 0.75).toFixed(2), cc = 'rgba(255,224,138,' + al + ')';
    for (var an = -2.9; an <= 0.5; an += 0.16) q(R(9 + Math.cos(an) * r0 * 1.2), R(-20 + Math.sin(an) * r0 * 0.7), 2, 1, cc);
  }
  /* bağırırken megafon ağzından ses halkaları */
  if (o.say) for (var ri = 0; ri < 2; ri++) {
    var ph = ((o.t || H.t) * 2.2 + ri * 0.5) % 1, rr = 4 + ph * 14, ca = 'rgba(255,241,184,' + ((1 - ph) * 0.9).toFixed(2) + ')';
    for (var a2 = -0.9; a2 <= 0.91; a2 += 0.15) q(R(23 + Math.cos(a2) * rr), R(-34 + Math.sin(a2) * rr * 1.1), 1, 2, ca);
  }
  var uiQ = H.v('uiQ'), tr = H.v('lang') !== 'en';
  if (TLF.ut && bt.s < 0.7 && (bt.n & 1) === 0) TLF.ut(o.x, o.y, 14 + bt.s * 14, (bt.n & 2) ? '♪' : 'DUM', '#ffd76a', 7, 1 - bt.s / 0.7, f * 12, 0, true);
  if (uiQ) {
    if (o.say) uiQ.push({ t: 4, x: o.x, y: o.y, z: 42, s: '“' + o.say + '”', c: '#ffe2c8', a: 1 });
    uiQ.push({ t: 4, x: o.x, y: o.y, z: 29, s: '📣 ' + (tr ? 'Tellal' : 'Crier'), c: '#ffc94a', a: 0.9 });
  }
  return true;
};

/* v2.26: ŞEMSİYE (ince) — yağmurda müşterinin başının üstünde. Kubbe önbellekli sprite (renk başına): dört dilim, solda ışık,
   sağda gölge, telden kaburgalar, fistolu kenar; sap ince piksel, ucu J kıvrık. Rüzgârla yarım piksel sallanır, kenardan damla süzülür. */
var UMBF = null;
HKA.drawUmbrella = function (cu, ol) {
  var H = G(); if (H.K !== 2) return false;
  init();
  if (!UMBF) UMBF = { col: H.v('umbCol'), wx: H.v('WX') };
  if (!UMBF.col) return false;
  var R = Math.round, t = H.t, c = UMBF.col(cu), wind = UMBF.wx ? UMBF.wx.wind : 0.4;
  var w = cu.state !== 'wait' ? WALK[(Math.floor((cu.bob || 0) * 0.16 * ANIM.walkFps)) & 3] : null;
  var sx = R(H.pX(cu.x, cu.y)), sy = R(H.pY(cu.x, cu.y, cu.z || 0)) + (w ? w.body : 0), f = cu.face > 0 ? 1 : -1;
  var top = sy - 34 + (ol && ol.tall ? -4 : ol && ol.short ? 2 : 0), hx = sx + f * 4;
  var sw = R((Math.sin(t * 6 + (cu.bob || 0)) * 0.7 + wind) * 2);           /* ince piksel */
  var spr = L.sprite('umb26|' + c, function (b) {
    var T0 = L.tone(c), li = lite(c, 0.35), j, i;
    for (j = 0; j <= 10; j++) {
      var q = (10.5 - j) / 10.5, rw = R(17 * Math.sqrt(Math.max(0, 1 - q * q * q)));
      for (i = -rw; i <= rw; i++) {
        var u = i / 17, panel = Math.floor((u + 1) * 2), k = (u + 1) * 2 - panel;
        var cc = u < -0.35 ? (k < 0.5 ? li : T0.l) : u > 0.35 ? T0.d : (panel & 1 ? T0.m : T0.l);
        b.set(i, j + 1, cc);
      }
    }
    for (j = 1; j <= 11; j++) { var rr = 17 * j / 11; b.set(R(-rr * 0.5), j, T0.d); b.set(R(rr * 0.5), j, T0.o); }   /* kaburgalar */
    for (i = -17; i <= 17; i++) if (((i + 17) % 6) < 3) b.set(i, 12, T0.d);    /* fistolu kenar */
    b.outline(0.55);
    b.set(0, -1, '#3a2a1e'); b.set(0, -2, '#3a2a1e'); b.set(0, 0, '#5a4430');                                       /* tepe ucu */
  });
  L.blit(spr, hx + f * 2 + sw / 2, top);
  L.fr(hx, top, 0, 13, 1, 30, '#3a2a1e'); L.fr(hx, top, 1, 13, 1, 30, '#5a4430');                                  /* sap */
  L.fr(hx, top, -f * 1 + (f > 0 ? -1 : 1), 42, 2, 1, '#3a2a1e'); L.fr(hx, top, -f * 3 + (f > 0 ? 0 : 1), 41, 1, 2, '#3a2a1e');   /* J kıvrımı */
  if (UMBF.wx && UMBF.wx.vis > 0.2) for (var d = 0; d < 2; d++) {                                                 /* kenardan süzülen damla */
    var ph = (t * 1.6 + (cu.bob || 0) * 0.37 + d * 0.5) % 1, ex = (d ? 15 : -16) + sw;
    L.fr(hx, top, ex, 14 + R(ph * 16), 1, 2, 'rgba(214,236,248,' + (0.85 * (1 - ph)).toFixed(2) + ')');
  }
  return true;
};

/* test / tanı */
HKA.karakterStats = function () { return { outfits: OUT.size + OUT0.size, builds: builds, cats: CATS.size, emotes: EMO.size, pets: PETS.size }; };
})();
