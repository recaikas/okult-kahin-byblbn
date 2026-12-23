/* HAMSİ KOYU — denizde av: seferin ortasında oynanan kısa oyun, tek parmak, ceza yok.
   Her takım başka oynanır:
     uz  (uzatma ağı) : ağı parmakla yukarı aşağı gezdir, geçen balıklar ağa takılır
     par (paraketa)   : beş kanca; şamandıra batınca dokun, balık yukarı gelir
     gir (gırgır)     : tekneyi sürünün etrafında dolaştır, çember kapanınca içindekiler ağda
   Balık türü davranışı değiştirir (hamsi sürüyle, uskumru zikzak, palamut hızlı, levrek kararsız, somon kavisli, orkinos iri).
   Oyun mantığı (adim) çizimden (ciz) ayrıdır; testler adim'i kendisi yürütür. Para, sefer ve kayıt game.js'te. */
(function () {
'use strict';
var L = window.HKA && window.HKA.lib; if (!L) return;
var W = 256, H = 300, SU = 58, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, round = Math.round, rnd = Math.random;
function G() { return window.HKG; }
function kis(v, a, b) { return v < a ? a : v > b ? b : v; }
function ara(a, b) { return a + rnd() * (b - a); }

/* ---------- balıklar ---------- */
/* boy, en, renkler [sırt, yan, karın, ışık], p: puan */
var TUR = {
  hamsi:   { b: 15, e: 0.21, r: ['#3f6f8c', '#8fb3c6', '#dfeef4', '#ffffff'], p: 1 },
  uskumru: { b: 21, e: 0.23, r: ['#1f6a6a', '#4f9c96', '#d5ebe4', '#ffffff'], p: 2 },
  palamut: { b: 27, e: 0.29, r: ['#2f5476', '#7fa0b8', '#e2edf3', '#ffffff'], p: 3 },
  levrek:  { b: 29, e: 0.29, r: ['#6b7a80', '#b3bfc4', '#f1f4f2', '#ffffff'], p: 3 },
  somon:   { b: 34, e: 0.27, r: ['#54707a', '#e0926a', '#f8d6bc', '#fff4e6'], p: 4 },
  ton:     { b: 46, e: 0.33, r: ['#1c3f63', '#4f7fa4', '#c9dbe6', '#ffffff'], p: 6 }
};
function boy(u) { return u < 0.34 ? Math.pow(u / 0.34, 0.62) : 1 - Math.pow((u - 0.34) / 0.52, 1.7) * 0.84; }   /* u: 0 burun, 0.86 kuyruk sapı */
function balikYaz(b, f, kare, k) {
  var T = TUR[f], B = round(T.b * (k || 1)), h = B * T.e / 2, x, y, u, c, eg = [0, 1, 0, -1][kare], iz = {};
  function koy(x, y, c) { x = round(x); y = round(y); b.set(x, y, c); iz[x + ',' + y] = 1; }
  function kay(u) { return u < 0.45 ? 0 : eg * Math.pow((u - 0.45) / 0.55, 1.6) * max(1, B * 0.055); }
  var bx = B / 2;
  /* sırt ve anüs yüzgeci */
  for (x = 0; x < B * 0.24; x++) { u = 0.32 + x / B; var q0 = x / (B * 0.24); y = -h * boy(u) - (q0 < 0.35 ? 0.3 + q0 * 2 : 1 - (q0 - 0.35) / 0.65) * h * 0.72; for (var j = y; j < 0; j++) koy(bx - u * B, j + kay(u), T.r[0]); }
  for (x = 0; x < B * 0.13; x++) { u = 0.58 + x / B; y = h * boy(u) + (1 - x / (B * 0.13)) * h * 0.55; for (j = 0; j < y; j++) koy(bx - u * B, j + kay(u), T.r[1]); }
  /* çatal kuyruk */
  for (x = 0; x <= B * 0.17; x++) { u = 0.84 + x / B; var a = x / (B * 0.17), ust = h * (0.25 + a * 0.85), ic = a > 0.45 ? h * (a - 0.45) * 1.25 : 0; for (y = -ust; y <= ust; y += 0.5) if (abs(y) >= ic) koy(bx - u * B, y + kay(u), T.r[0]); }
  /* gövde */
  for (x = 0; x <= B * 0.87; x++) {
    u = x / B; var hh = max(0.8, h * boy(u));
    for (y = -Math.ceil(hh); y <= Math.ceil(hh); y++) {
      if (abs(y) > hh + 0.2) continue; var v = y / hh;
      c = v < -0.35 ? T.r[0] : v < 0.2 ? T.r[1] : T.r[2];
      if (f === 'hamsi' && abs(v) < 0.2 && u > 0.2) c = T.r[3];
      if (f === 'uskumru' && v < -0.05 && u > 0.2 && (x + (y & 1)) % 4 < 1) c = '#123f45';
      if (f === 'palamut' && v < 0 && u > 0.25 && (x + y + 40) % 5 === 0) c = '#1d3a55';
      if (f === 'levrek' && v < 0 && u > 0.25 && L.hash(x, y + 9) > 0.86) c = '#4a575d';
      if (f === 'somon' && v < 0.1 && u > 0.22 && L.hash(x + 3, y + 5) > 0.88) c = '#4a3a38';
      if (f === 'ton' && v > 0.2 && v < 0.5) c = '#9fbdd0';
      koy(bx - x, y + kay(u), c);
    }
  }
  if (f === 'ton') for (x = 0; x < 4; x++) { u = 0.62 + x * 0.06; koy(bx - u * B, -h * boy(u) - 1 + kay(u), '#ffd24a'); koy(bx - u * B, h * boy(u) + 1 + kay(u), '#ffd24a'); }
  /* solungaç, göz */
  var g = max(1, round(h * 0.4)); for (y = -g; y <= g; y++) koy(bx - B * 0.2, y, L.dark ? L.dark(T.r[1], 0.25) : T.r[0]);
  if (B > 18) { koy(bx - B * 0.08 - 1, -h * 0.25, '#ffffff'); koy(bx - B * 0.08, -h * 0.25, '#ffffff'); koy(bx - B * 0.08 - 1, -h * 0.25 - 1, '#ffffff'); } koy(bx - B * 0.08 - (B > 18 ? 0 : 0), -h * 0.25, '#0b1a24');
  /* ince koyu kenar */
  Object.keys(iz).forEach(function (q) { var p = q.split(','), X = +p[0], Y = +p[1]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (!iz[(X + d[0]) + ',' + (Y + d[1])]) b.set(X + d[0], Y + d[1], '#12344a'); }); });
}
function balik(f, kare, k) { k = k || 1; return L.sprite('av|' + f + kare + '|' + k, function (b) { balikYaz(b, f, kare, k); }); }
function golge(f, kare) {                                  /* üstten bakışta su altındaki balık */
  return L.sprite('av|g' + f + kare, function (b) {
    var B = max(8, round(TUR[f].b * 0.62)), h = B * 0.17, x, y, eg = kare ? 1 : -1;
    for (x = 0; x <= B; x++) { var u = x / B, hh = u < 0.82 ? max(0.6, h * boy(u)) : h * (0.2 + (u - 0.82) * 5), s = u > 0.5 ? eg * (u - 0.5) * 2 : 0; for (y = -hh; y <= hh; y += 0.5) b.set(B / 2 - x, y + s, y < -hh * 0.2 ? '#0f3f5c' : '#17506f'); if (u > 0.12 && u < 0.6) b.set(B / 2 - x, -hh * 0.4, '#7fb6cc'); }
  });
}

/* ---------- sahne (oyun başına bir kez boyanır) ---------- */
var GOK = [['#f7c58c', '#f9dcae', '#fbeccb'], ['#7cc3e4', '#a5d8ee', '#d3eef5'], ['#d9705c', '#ef9a6c', '#f8c88e']];
var DIP = { koy: ['#4fb3c4', '#1d6484'], kaya: ['#46a6bc', '#1a5674'], kum: ['#3f9dbb', '#1b5a7c'], aki: ['#3590b0', '#144a6b'], der: ['#2f84a8', '#0c2f4c'], sog: ['#5aaec4', '#1a4f72'] };
function tuval() { var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
function boya(id, seg, ust) {
  var c = tuval(), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, D = DIP[id] || DIP.koy, x, y, N = 9, R = [], k, h = L.hash;
  for (k = 0; k < N; k++) R.push(L.hx(L.mix(D[0], D[1], k / (N - 1))));
  function nk(x, y, q) { if (x < 0 || y < 0 || x >= W || y >= H) return; var i = (y * W + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; }
  function pk(X, Y, w, hh, col) { var q = L.hx(col), a, b; for (a = 0; a < hh; a++) for (b = 0; b < w; b++) nk(round(X) + b, round(Y) + a, q); }
  function gec(t, x, y) { t = kis(t, 0, 0.999) * (N - 1); k = floor(t); if (t - k > L.bayer[y & 3][x & 3]) k++; return R[k]; }
  if (ust) {                                                /* üstten bakış: deniz yüzü */
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) nk(x, y, gec(0.32 + 0.14 * sin(x * TAU / W + y * 0.011) + 0.09 * sin(y * 0.03 - x * TAU / W * 2), x, y));
    for (k = 0; k < 90; k++) { x = floor(h(k, 3) * (W - 12)); y = floor(h(k, 7) * H); pk(x, y, 4 + floor(h(k, 9) * 7), 1, L.mix(D[0], '#ffffff', 0.28)); if (h(k, 11) > 0.5) pk(x + 2, y + 1, 3, 1, L.mix(D[0], '#ffffff', 0.12)); }
  } else {
    var S = GOK[seg].map(function (q) { return L.hx(q); });
    for (y = 0; y < SU; y++) for (x = 0; x < W; x++) { var t = y / SU * 2.2, q = floor(t); if (t - q > L.bayer[y & 3][x & 3]) q++; nk(x, y, S[min(2, q)]); }
    var gx = seg === 1 ? 40 : seg ? 28 : 58, gy = seg === 1 ? 14 : 34, r = seg === 1 ? 7 : 9;                    /* güneş */
    for (y = -r; y <= r; y++) for (x = -r; x <= r; x++) if (x * x + y * y <= r * r + 2) nk(gx + x, gy + y, L.hx(seg === 1 ? '#fff6cf' : '#fff0b8'));
    for (x = 0; x < W; x++) { var t1 = 12 + sin(x * 0.035 + 1) * 5 + sin(x * 0.09) * 2, t2 = 6 + sin(x * 0.05 + 4) * 3; pk(x, SU - t1, 1, t1, seg === 1 ? '#8fb9c0' : '#b9917f'); pk(x, SU - t2, 1, t2, seg === 1 ? '#7aa59a' : '#a37a70'); }   /* uzak kıyı */
    for (y = SU; y < H; y++) for (x = 0; x < W; x++) nk(x, y, gec((y - SU) / (H - SU) * 1.05, x, y));
    for (k = 0; k < 5; k++) {                               /* suya inen ışık: seyrek noktalı bantlar */
      var bx = 20 + k * 52, bw = 10 + (k * 7) % 12;
      for (y = SU; y < SU + 130 - k % 3 * 26; y++) for (x = 0; x < bw; x++) if (((x + y) & 1) === 0 && L.bayer[y & 3][(x + k) & 3] > 0.35 + (y - SU) / (130 - k % 3 * 26) * 0.65) nk(bx + x - floor((y - SU) * 0.35), y, R[max(0, floor((y - SU) / (H - SU) * (N - 1)) - 1)]);
    }
    var zemin = id === 'der' ? 0 : id === 'aki' ? 12 : 18;
    if (zemin) for (x = 0; x < W; x++) { var z = zemin + round(sin(x * 0.04) * 4 + sin(x * 0.11 + 2) * 2), ku = L.mix(D[1], id === 'kaya' || id === 'aki' ? '#6f7f78' : '#e6d29a', 0.42); pk(x, H - z, 1, z, ku); pk(x, H - z, 1, 1, L.mix(ku, '#ffffff', 0.2)); if (h(x, 5) > 0.8) pk(x, H - z + 4 + floor(h(x, 2) * 8), 2, 1, L.mix(ku, D[1], 0.35)); }
    function kaya(X, w, hh) { for (x = 0; x < w; x++) { var yy = round(hh * Math.sqrt(max(0, 1 - Math.pow((x - w / 2) / (w / 2), 2)))); if (!yy) continue; pk(X + x, H - 10 - yy, 1, yy + 10, L.mix('#4d5f68', D[1], 0.3)); pk(X + x, H - 10 - yy, 1, 2, L.mix('#90a3a8', D[1], 0.25)); } }
    if (id === 'kaya') { kaya(6, 46, 34); kaya(40, 34, 18); kaya(196, 52, 30); kaya(120, 30, 14); }
    if (id === 'aki') { kaya(210, 44, 46); kaya(0, 26, 22); }
    if (id === 'koy' || id === 'kaya' || id === 'kum') for (k = 0; k < (id === 'kum' ? 5 : 11); k++) { var ox = 10 + floor(h(k, 21) * (W - 20)), oy = 12 + floor(h(k, 23) * 22); for (y = 0; y < oy; y++) pk(ox + round(sin(y * 0.35 + k) * 2), H - 14 - y, 2, 1, y % 5 < 2 ? '#3f8a62' : '#2f6f55'); }
    if (id === 'sog') for (k = 0; k < 4; k++) { if (k === 1 || k === 2) continue; ox = 53 + k * 47 - (k > 1 ? 0 : 1); oy = 17; pk(ox, SU - 5, oy, 5, '#f4fbfe'); pk(ox + 3, SU - 9, oy - 9, 4, '#ffffff'); for (y = 0; y < 14; y++) pk(ox + 2 + y * 0.6, SU + y, max(2, oy - 4 - y * 1.2), 1, L.mix('#bfe6f2', R[0] ? D[0] : D[0], y / 16)); }
  }
  g.putImageData(im, 0, 0); return c;
}
/* oyuncu kendi kılığıyla güvertede (kasket, eşarp ya da bere; saç, sakal, mont, önlük renkleri heroOutfit'ten) */
function oyuncuSpr(o) {
  return L.sprite('av|oy' + [o.coat, o.apron, o.skin, o.hair, o.cap, o.scarf, o.beanie, o.must, o.beard, o.hairStyle].join(), function (b) {
    b.rect(-3, -9, 7, 9, o.coat); b.rect(-3, -9, 1, 9, o.coat2); b.rect(-1, -6, 4, 6, o.apron); b.rect(-1, -9, 1, 3, o.apron); b.rect(2, -9, 1, 3, o.apron); b.rect(-5, -7, 2, 2, o.coat); b.rect(-7, -7, 2, 2, o.skin);
    b.rect(-3, -15, 6, 6, o.skin); b.rect(2, -15, 1, 6, L.dark(o.skin, 0.18)); b.rect(-2, -13, 1, 2, '#1a1418'); b.rect(0, -13, 1, 2, '#1a1418');
    if (o.beard) b.rect(-3, -11, 6, 2, o.hair); else if (o.must) b.rect(-3, -11, 4, 1, o.hair);
    if (o.scarf) { b.rect(-3, -17, 7, 2, o.scarf); b.rect(3, -15, 1, 6, o.scarf); }
    else { b.rect(-3, -16, 7, 1, o.hair); b.rect(3, -15, 1, 3, o.hair); var q = o.cap || o.beanie; if (q) { b.rect(-3, -18, 7, 2, q); b.rect(-2, -19, 5, 1, q); if (o.cap) b.rect(-5, -17, 3, 1, q); } else b.rect(-2, -17, 5, 1, o.hair); }
    b.outline(0, '#12344a');
  });
}
/* oyundaki teknenin kendisi (takım ve tayfasıyla) bir kez küçük tuvale alınır */
function tekneAl(lv, gr, kap, tayfa, oyn) {
  var H0 = G(), c = document.createElement('canvas'), g; c.width = 96; c.height = 84; g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  try { H0.withCtx(g, 2, function () { g.setTransform(2, 0, 0, 2, 48, 66); H0.v('drawBoat')({ x: 0, y: 0, r: 0, s: 1, w: 1, a: 1 }); H0.v('drawBoatGear')({ x: 0, y: 0, r: 0, s: 1, w: 1, a: 1 }, lv, false, true, gr, kap, tayfa); }); if (oyn) { g.setTransform(1, 0, 0, 1, 0, 0); var o = oyuncuSpr(oyn); g.drawImage(o.cv, 57 + o.x0, 51 + o.y0); } } catch (e) { }
  return c;
}

/* ---------- durum ---------- */
var O = null, EK = {}, AYAR = {     /* EK: art/sefer.js'in eklediği aşamalar (sur, at, cek) */
  sure: { uz: 24, par: 24, gir: 25 }, hedef: { uz: 0.86, par: 0.92, gir: 1.9 },   /* tam puan için yakalanması gereken pay */
  ag: 44, agHiz: 460, lup: 430, hiz: 150
};
function yeni(q) {
  var ek = EK[q.takim]; H = round(kis(q.h || 300, 260, 480)); SU = 58 + round((H - 300) * 0.16);
  O = { q: q, tk: q.takim, t: 0, sure: (ek ? ek.sure : AYAR.sure[q.takim]) + (ek ? 0 : q.ek || 0), basla: 0, bit: 0, bt: 0, puan: 0, olasi: 0, av: [], uc: [], dam: [], yazi: [], bal: [], px: 190, py: 170, bas: false, sira: 0.2, ses: 0,
    fon: boya(q.yer, q.saat, ek ? !ek.yan : q.takim === 'gir'), tekne: tekneAl(q.lv, q.gr === undefined ? { uz: 0, par: 1, gir: 2 }[q.takim] : q.gr, q.kaptan, q.tayfa, q.oyuncu), sal: 0 };
  if (ek) { ek.kur(O); return O; }
  if (O.tk === 'uz') { O.agY = H * 0.56; O.agH = AYAR.ag + 5 * (q.lv - 1); O.son = O.agY; O.agda = 0; }
  if (O.tk === 'par') { O.kanca = []; for (var i = 0; i < 5; i++) O.kanca.push({ x: 40 + i * 47, d: round(SU + [78, 148, 100, 168, 86][i] * (H - SU - 24) / 218), h: 0, t: 0.5 + i * 0.35, f: null, s: 0 }); }
  if (O.tk === 'gir') { O.tx = 128; O.ty = H - 38; O.yon = -1; O.iz = []; O.sur = []; O.px = O.tx; O.py = O.ty + 20; for (i = 0; i < 3; i++) suruKur(i); O.cek = []; O.hedefP = 0; O.sur.forEach(function (s) { O.hedefP += s.b.length * TUR[s.f].p; }); O.hedefP *= AYAR.hedef.gir; }
  return O;
}
function ses(ad) { if (O.q.ses) O.q.ses(ad); }
function damla(x, y, n, v) { for (var i = 0; i < n && O.dam.length < 60; i++) O.dam.push({ x: x, y: y, vx: ara(-1, 1) * v, vy: -ara(0.4, 1.3) * v, t: 0, s: rnd() < 0.4 ? 2 : 1 }); }
function yaz(x, y, m, iri) { O.yazi.push({ x: x, y: y, m: m, t: 0, i: iri }); }
function yakala(f, x, y, k, puan) {                         /* balık ağdan tekneye uçar */
  O.puan += puan; O.av.push({ f: f, k: k }); O.uc.push({ f: f, k: k, x: x, y: y, x0: x, y0: y, t: 0 });
}
function varis() { return O.tk === 'gir' ? [O.tx, O.ty - 14] : O.tk === 'uz' ? [196, SU - 12] : [128, SU - 10]; }

/* uzatma: grup grup balık soldan gelir, ağ x = AGX'te */
var AGX = 172, GRUP = { hamsi: [6, 88], uskumru: [3, 112], palamut: [3, 158], levrek: [2, 100], somon: [2, 118], ton: [1, 190] };
function grupKur() {
  var f = O.q.sec(), g = GRUP[f], i, y, iri = rnd() < 0.1, n = iri ? 1 : g[0], v = g[1] * ara(0.92, 1.1) * (1 + 0.25 * O.t / O.sure);
  do { y = ara(SU + 40, H - 52); } while (abs(y - O.son) > 118 || abs(y - O.son) < 26 || abs(y - O.agY) < 30); O.son = y;                /* bir sonrakine yetişilebilir */
  for (i = 0; i < n; i++) O.bal.push({ f: f, k: iri ? 1.4 : 1, x: -24 - (f === 'hamsi' ? (i % 3) * 17 + (i > 2 ? 8 : 0) : i * (TUR[f].b + 8)) - (f === 'ton' ? 90 : 0), y0: y + (f === 'hamsi' ? (i > 2 ? 9 : 0) : f === 'levrek' ? i * 16 - 8 : 0), y: y, v: v, fz: rnd() * 6, gr: f === 'levrek' ? (y > 175 ? -1 : 1) * ara(34, 56) : 0, p: TUR[f].p * (iri ? 3 : 1), iri: iri });
  O.sira = (f === 'ton' ? 1.1 : ara(0.6, 0.85) + (f === 'hamsi' ? 0.2 : 0)) * (1.1 - 0.25 * O.t / O.sure);
}
function uzAdim(dt) {
  var hy = kis(O.py, SU + 14 + O.agH / 2, H - 20 - O.agH / 2), d = hy - O.agY, i, b; O.agV = kis(d * 14, -AYAR.agHiz, AYAR.agHiz); O.agY += O.agV * dt; if (abs(hy - O.agY) < 0.6) O.agY = hy;
  O.agda = max(0, O.agda - dt * 2.2);
  if (O.t < O.sure - 1.6) { O.sira -= dt; if (O.sira <= 0) grupKur(); }
  for (i = O.bal.length - 1; i >= 0; i--) {
    b = O.bal[i]; var x0 = b.x; b.x += b.v * dt;
    b.y = b.y0 + (b.f === 'uskumru' ? sin(b.x * 0.075) * 17 : b.f === 'somon' ? -44 * sin(kis(b.x / AGX, 0, 1) * Math.PI) : b.f === 'hamsi' ? sin(b.x * 0.03) * 7 : b.f === 'levrek' ? b.gr * kis((b.x - 62) / 34, 0, 1) : sin(O.t * 3 + b.fz) * 1.5);
    var bu = b.x + TUR[b.f].b * b.k / 2;
    if (!b.ge && bu >= AGX) {
      b.ge = 1; O.olasi += b.p;
      if (abs(b.y - O.agY) < O.agH / 2 + 5) { O.agda = min(6, O.agda + 1); yakala(b.f, b.x, b.y, b.k, b.p); damla(AGX, b.y, 3, 40); if (b.iri) { yaz(AGX - 6, b.y - 14, '+' + b.p, 1); ses('iri'); } else ses('al'); O.seri = (O.seri | 0) + 1; O.bal.splice(i, 1); continue; } O.seri = 0;
    }
    if (b.x > W + 40) O.bal.splice(i, 1);
  }
}

/* paraketa: h 0 boş, 1 yaklaşıyor, 2 kıpırtı, 3 VURDU (dokun), 4 yukarı çekiliyor */
var PEN = { hamsi: 1.15, uskumru: 1.0, palamut: 0.9, levrek: 0.95, somon: 0.95, ton: 1.7 };
function parAdim(dt) {
  O.kanca.forEach(function (k, i) {
    k.t -= dt; k.s = max(0, k.s - dt * 4);
    if (k.h === 0 && k.t <= 0 && O.t < O.sure - 2) { k.f = O.q.sec(); k.iri = rnd() < 0.12; k.yon = -1; k.h = 1; k.t = k.t0 = ara(0.7, 1.1); }
    else if (k.h === 1 && k.t <= 0) { k.h = 2; k.t = k.t0 = k.f === 'levrek' ? ara(0.8, 1.5) : ara(0.35, 0.8); }
    else if (k.h === 2 && k.t <= 0) {
      if (O.kanca.filter(function (z) { return z.h === 3; }).length >= 2) { k.t = 0.3; return; }
      k.h = 3; k.t = k.t0 = PEN[k.f] * (0.9 - 0.3 * O.t / O.sure); k.vur = k.f === 'ton' ? 3 : 1; O.olasi += TUR[k.f].p * (k.iri ? 2 : 1); damla(k.x, SU + 2, 4, 45); ses('vur');
    }
    else if (k.h === 3 && k.t <= 0) { k.h = 5; k.t = k.t0 = 0.6; }
    else if (k.h === 4 && k.t <= 0) { yakala(k.f, k.x, SU + 8, k.iri ? 1.4 : 1, TUR[k.f].p * (k.iri ? 2 : 1)); damla(k.x, SU, 7, 70); ses(k.iri ? 'iri' : 'al'); if (k.iri) yaz(k.x, SU + 4, '+' + TUR[k.f].p * 2, 1); k.h = 0; k.t = ara(0.3, 0.9); }
    else if (k.h === 5 && k.t <= 0) { k.h = 0; k.t = ara(0.6, 1.4); }
  });
}
function parDokun(x) {
  var k = O.kanca[kis(round((x - 40) / 47), 0, 4)]; k.s = 1;
  if (k.h === 3) { if (--k.vur > 0) { k.t = max(k.t, 0.7); damla(k.x, SU + 2, 3, 40); ses('cek'); return true; } k.h = 4; k.t = k.t0 = 0.34 + k.d / 900; ses('cek'); return true; }
  if (k.h === 2 || k.h === 1) { k.h = 5; k.t = k.t0 = 0.6; }                                         /* erken çekti: balık ürker */
  return false;
}

/* gırgır: tekne parmağı izler, arkasında mantar izi bırakır */
var KAL = { hamsi: 14, uskumru: 10, palamut: 7, levrek: 6, somon: 5, ton: 3 };
function suruKur(i) {
  var f = O.q.sec(), n = KAL[f], s = { f: f, x: 62 + i % 3 * 66 + ara(-6, 6), y: ara(60, H - 100), a: rnd() * TAU, v: { hamsi: 14, uskumru: 26, palamut: 34, levrek: 18, somon: 28, ton: 40 }[f], b: [], t: rnd() * 9, g: 0 }, k;
  for (k = 0; k < n; k++) { var a = k * 2.4, r = 5 + Math.sqrt(k) * (f === 'ton' ? 15 : f === 'somon' || f === 'levrek' ? 9 : 6.4); s.b.push({ dx: cos(a) * r, dy: sin(a) * r * 0.7, z: rnd() * 6 }); }
  O.sur.push(s);
}
function icinde(P, x, y) { for (var i = 0, j = P.length - 1, c = false; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
function girAdim(dt) {
  var dx = O.px - O.tx, dy = O.py - 20 - O.ty,   /* tekne parmağın az üstünde gider, altında kaybolmaz */
     d = Math.hypot(dx, dy), i, k, b, s, hz = O.bas ? min(AYAR.hiz + 8 * (O.q.lv - 1), d * 9) : 0;
  if (hz > 6) {
    O.tx = kis(O.tx + dx / d * hz * dt, 24, W - 24); O.ty = kis(O.ty + dy / d * hz * dt, 26, H - 8); if (abs(dx) > 3) O.yon = dx > 0 ? 1 : -1;
    var z = O.iz[O.iz.length - 1]; if (!z || Math.hypot(O.tx - z[0], O.ty - z[1]) >= 4) { O.iz.push([O.tx, O.ty]); while (O.iz.length * 4 > AYAR.lup + 40 * (O.q.lv - 1)) O.iz.shift(); kapan(); }
  }
  for (i = O.sur.length - 1; i >= 0; i--) {
    s = O.sur[i]; s.g = min(1, s.g + dt * 1.4); s.t += dt; s.a += sin(s.t * (s.f === 'uskumru' ? 2.6 : 0.9) + i * 2) * dt * (s.f === 'levrek' ? 3 : 1.6);
    var ux = s.x - O.tx, uy = s.y - O.ty, ud = Math.hypot(ux, uy), kac = ud < 46 ? (46 - ud) / 46 : 0;
    s.x += (cos(s.a) * s.v + ux / (ud || 1) * kac * 34) * dt; s.y += (sin(s.a) * s.v * 0.7 + uy / (ud || 1) * kac * 26) * dt;
    if (s.x < 56 || s.x > W - 56) { s.a = Math.PI - s.a; s.x = kis(s.x, 56, W - 56); } if (s.y < 58 || s.y > H - 70) { s.a = -s.a; s.y = kis(s.y, 58, H - 70); }
    if (!s.b.length) { O.sur.splice(i, 1); suruKur(floor(rnd() * 3)); }
  }
  for (i = O.cek.length - 1; i >= 0; i--) {                 /* çember tekneye toplanır */
    k = O.cek[i]; k.t += dt; if (k.t < 0.7) { if (rnd() < 0.5) { b = k.b[floor(rnd() * k.b.length)]; if (b) damla(b.x, b.y, 1, 40); } continue; }
    k.b.forEach(function (b) { yakala(k.f[b.i], O.tx + (b.x - O.tx) * 0.35, O.ty + (b.y - O.ty) * 0.35, 1, TUR[k.f[b.i]].p); }); if (k.b.length) { yaz(O.tx, O.ty - 34, '+' + k.b.length, k.b.length > 8); ses(k.b.length > 8 ? 'iri' : 'al'); } O.cek.splice(i, 1);
  }
}
function kapan() {
  var n = O.iz.length, i, P, al = 0, a = O.iz[n - 1]; if (n < 24) return;
  for (i = 0; i < n - 22; i++) if (Math.hypot(O.iz[i][0] - a[0], O.iz[i][1] - a[1]) < 9) break;
  if (i >= n - 22) return; P = O.iz.slice(i); for (var j = 0, m = P.length - 1; j < P.length; m = j++) al += (P[m][0] + P[j][0]) * (P[m][1] - P[j][1]); if (abs(al / 2) < 700) return;
  var c = { P: P, t: 0, b: [], f: [] };
  O.sur.forEach(function (s) { s.b = s.b.filter(function (b) { var x = s.x + b.dx, y = s.y + b.dy; if (s.g < 0.5 || !icinde(P, x, y)) return true; c.b.push({ x: x, y: y, i: c.f.length }); c.f.push(s.f); return false; }); if (s.b.length && s.b.length < 3) s.b.length = 0; });
  O.cek.push(c); O.iz = []; O.olasi = 1; ses('kapan');
}

function skor() { if (!O) return 0; if (EK[O.tk]) return kis(EK[O.tk].skor(O), 0, 1); var t = O.tk === 'gir' ? O.hedefP : O.olasi * AYAR.hedef[O.tk]; return t > 0 ? kis(O.puan / t, 0, 1) : 0; }
function yildizSay(k) { return k >= 0.9 ? 3 : k >= 0.7 ? 2 : k >= 0.5 ? 1 : 0;   /* bir yıldız = av eksilmedi */ }
function adim(dt) {
  if (!O) return; O.sal += dt; var i, q, v;
  for (i = O.uc.length - 1; i >= 0; i--) { q = O.uc[i]; q.t += dt * 2.4; v = varis(); var e = min(1, q.t); q.x = q.x0 + (v[0] - q.x0) * e; q.y = q.y0 + (v[1] - q.y0) * e - sin(e * Math.PI) * 26; if (q.t >= 1) O.uc.splice(i, 1); }
  for (i = O.dam.length - 1; i >= 0; i--) { q = O.dam[i]; q.t += dt; q.vy += 190 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t > 0.55) O.dam.splice(i, 1); }
  for (i = O.yazi.length - 1; i >= 0; i--) if ((O.yazi[i].t += dt) > 0.95) O.yazi.splice(i, 1);
  if (O.bit) { O.bt += dt; return; }
  if (!O.basla) return;                                     /* süre ilk dokunuşta başlar */
  O.t += dt; if (EK[O.tk]) { EK[O.tk].adim(O, dt); if (O.t >= O.sure) bitir(); return; } if (O.tk === 'uz') uzAdim(dt); else if (O.tk === 'par') parAdim(dt); else girAdim(dt);
  if (O.t >= O.sure && !(O.cek && O.cek.length)) bitir();
}
function bitir() { if (!O || O.bit) return; O.uc.length = 0; if (EK[O.tk] && EK[O.tk].bitir) EK[O.tk].bitir(O); O.bit = 1; O.bt = 0; O.skor = skor(); if (O.q.bitti) O.q.bitti(O.skor, O.av); }

/* ---------- çizim ---------- */
var RK = { '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '.##', '..#', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'], '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'], '+': ['...', '.#.', '###', '.#.', '...'] };
function sayi(m, c) { return L.sprite('av|s' + m + c, function (b) { var x0 = -m.length * 4, i, x, y; for (i = 0; i < m.length; i++) for (y = 0; y < 5; y++) for (x = 0; x < 3; x++) if (RK[m[i]][y][x] === '#') b.rect(x0 + i * 8 + x * 2, y * 2 - 5, 2, 2, c); b.outline(0, '#12344a'); }); }
function bas(g, s, x, y, ters) { if (!s || !s.cv) return; x = round(x); y = round(y); if (ters) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(s.cv, s.x0, y + s.y0); g.restore(); } else g.drawImage(s.cv, x + s.x0, y + s.y0); }
function P(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); }
function kareNo(z, hz) { return floor(O.sal * (hz || 9) + (z || 0)) & 3; }
function dalgaCiz(g, a, y) { for (var i = 0; i < 26; i++) P(g, i * 10 + sin(O.sal * 1.8 + i) * 2, y + sin(O.sal * 2.2 + i * 0.8), 7, 1, a); }
function agSpr(h) { return L.sprite('av|ag' + h, function (b) { for (var y = 0; y <= h; y++) for (var x = 0; x < 13; x++) if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) b.set(x, y - h / 2, '#f0e6c8', 0.85); b.rect(-1, -h / 2 - 1, 15, 2, '#c9a35c'); b.rect(-1, h / 2, 15, 2, '#8a93a0'); for (x = 0; x < 3; x++) b.rect(x * 5, -h / 2 - 3, 4, 3, '#ff7a4a'); }); }
function samSpr(k) { return L.sprite('av|sam' + k, function (b) { b.rect(-4, -4, 9, 4, k ? '#ff5a3c' : '#ff8a4a'); b.rect(-5, -2, 11, 3, k ? '#e04428' : '#ee6c34'); b.rect(-3, 1, 7, 2, '#f6f0dc'); b.rect(-3, -4, 2, 1, '#ffd0a8'); b.rect(0, -8, 1, 4, '#5a3a22'); b.outline(0, '#12344a'); }); }
function kancaSpr() { return L.sprite('av|kanca', function (b) { b.rect(0, -6, 1, 9, '#e8eef2'); b.rect(-3, 3, 4, 1, '#e8eef2'); b.rect(-4, 1, 1, 2, '#e8eef2'); b.rect(-3, 0, 1, 1, '#e8eef2'); b.rect(-2, 4, 4, 3, '#d9826a'); b.outline(0, '#12344a'); }); }
function ciz(g) {
  if (!O) return; g.imageSmoothingEnabled = false; g.drawImage(O.fon, 0, 0); var i, b, y;
  if (O.bit && (!EK[O.tk] || EK[O.tk].son)) return sonuc(g); if (EK[O.tk]) EK[O.tk].ciz(g, O); else if (O.tk === 'uz') uzCiz(g); else if (O.tk === 'par') parCiz(g); else girCiz(g);
  for (i = 0; i < O.uc.length; i++) { b = O.uc[i]; bas(g, balik(b.f, kareNo(i, 14), b.k), b.x, b.y); }
  for (i = 0; i < O.dam.length; i++) { b = O.dam[i]; P(g, b.x, b.y, b.s, b.s, b.t < 0.3 ? '#f4fbff' : '#a9d8ea'); }
  for (i = 0; i < O.yazi.length; i++) { b = O.yazi[i]; bas(g, sayi(b.m, b.i ? '#ffd24a' : '#ffffff'), b.x, b.y - 22 * Math.sqrt(b.t)); }
  if (O.bit && EK[O.tk]) yildizlar(g, H * 0.36);
  if (!O.basla && !O.bit) el(g);
}
function tekneCiz(g, x, y, ters) { var s = O.tekne, b = round(sin(O.sal * 1.6) * 1.4); if (ters) { g.save(); g.translate(round(x), 0); g.scale(-1, 1); g.drawImage(s, -48, round(y) - 66 + b); g.restore(); } else g.drawImage(s, round(x) - 48, round(y) - 66 + b); }
function uzCiz(g) {
  var i, b, y0 = O.agY - O.agH / 2;
  for (i = 0; i < O.bal.length; i++) { b = O.bal[i]; if (b.f === 'ton' && b.x < -10) for (var k = 0; k < 3; k++) P(g, 2 + k * 5 + (O.sal * 20) % 5, b.y - 1, 3, 2, '#ffffff'); bas(g, balik(b.f, kareNo(b.fz, 9), b.k), b.x, b.y); if (b.iri && floor(O.sal * 6) % 2) { P(g, b.x + 8, b.y - 12, 1, 5, '#fff6c8'); P(g, b.x + 6, b.y - 10, 5, 1, '#fff6c8'); } }
  tekneCiz(g, 206, SU + 4);
  for (i = SU - 14; i < y0 - 3; i += 5) P(g, AGX + 6 + sin(i * 0.05 + O.sal * 2) * 1.2, i, 1, min(5, y0 - 3 - i), '#efe4c4');
  bas(g, agSpr(O.agH), AGX, O.agY); dalgaCiz(g, 'rgba(226,246,252,.85)', SU);
}
function parCiz(g) {
  var y = SU + 1, i; tekneCiz(g, 128, SU + 3);
  for (i = 0; i < W; i++) if (i % 2 === 0) P(g, i, y + 3 + abs(sin((i - 40) / 47 * Math.PI)) * 3, 1, 1, '#efe4c4');
  O.kanca.forEach(function (k, n) {
    var vur = k.h === 3, dip = vur ? 7 + sin(O.sal * 26) * 1.5 : k.h === 2 ? abs(sin(O.sal * 11)) * 2 : sin(O.sal * 2 + n) * 0.8, u = k.h === 4 ? 1 - k.t / k.t0 : 0, hy = k.d + (SU + 10 - k.d) * u, sx = vur ? sin(O.sal * 24) * 2 : 0, j, B, bx;
    for (j = y + 6 + dip; j < hy - 6; j += 7) P(g, k.x + (vur ? sx * (j - y) / (hy - y) : sin(j * 0.05 + O.sal * 2 + n) * 1.2 * (k.h === 4 ? 0 : 1)), j, 1, min(7, hy - 6 - j), vur ? '#ffd24a' : '#cfe0e6');
    bas(g, samSpr(vur ? 1 : 0), k.x, y + 2 + dip);
    if (k.h !== 4) bas(g, kancaSpr(), k.x + sx, hy);
    if (k.f && k.h) {
      B = TUR[k.f].b * (k.iri ? 1.4 : 1) / 2; j = 1 - k.t / k.t0;
      bx = k.h === 1 ? k.x + k.yon * (B + 4 + (1 - j) * 120) : k.h === 5 ? k.x + k.yon * (B + 4 + j * 140) : k.h === 2 ? k.x + k.yon * (B + 4 + abs(sin(O.sal * 7)) * 5) : k.x + k.yon * (B - 3) + sx;
      if (k.h === 4) { g.save(); g.translate(round(k.x), round(hy)); g.rotate(-Math.PI / 2); bas(g, balik(k.f, kareNo(n, 18), k.iri ? 1.4 : 1), -B + 2, 0); g.restore(); }
      else bas(g, balik(k.f, kareNo(n * 2, vur ? 16 : 8), k.iri ? 1.4 : 1), bx, hy + 4 + (vur ? sin(O.sal * 20) * 2 : 0), k.h === 5 ? k.yon < 0 : k.yon > 0);
    }
    if (vur) { j = floor(O.sal * 8) % 2; P(g, k.x - 3, SU - 34 - j, 7, 14, '#12344a'); P(g, k.x - 2, SU - 33 - j, 5, 8, '#ffd24a'); P(g, k.x - 2, SU - 24 - j, 5, 3, '#ffd24a'); B = k.t / k.t0; P(g, k.x - 13, SU + 14, 27, 5, '#12344a'); P(g, k.x - 12, SU + 15, 25 * B, 3, B > 0.4 ? '#7ee29a' : '#ff8a4a'); }
  });
  dalgaCiz(g, 'rgba(226,246,252,.85)', SU);
}
function girCiz(g) {
  var i, k, b;
  O.sur.forEach(function (s, n) { g.globalAlpha = 0.95 * s.g; s.b.forEach(function (b, j) { bas(g, golge(s.f, kareNo(b.z, 7) & 1), s.x + b.dx + sin(O.sal * 2 + b.z) * 1.5, s.y + b.dy + cos(O.sal * 1.7 + b.z), cos(s.a) < 0); }); g.globalAlpha = 1; });
  for (i = 0; i < O.iz.length - 1; i++) { b = O.iz[i]; k = min(1, i / 8); if (i % 2 === 0) P(g, b[0], b[1], 2, 1, 'rgba(240,248,252,' + 0.55 * k + ')'); if (i % 3 === 0) { P(g, b[0] - 2, b[1] - 1, 4, 4, '#12344a'); P(g, b[0] - 1, b[1] - 1, 3, 3, i % 6 ? '#fff0d0' : '#ff7a4a'); } }
  if (O.iz.length > 24) { b = O.iz[0]; k = 5 + sin(O.sal * 8) * 1.5; g.strokeStyle = '#ffd24a'; g.lineWidth = 1; g.strokeRect(round(b[0] - k) + 0.5, round(b[1] - k) + 0.5, round(k * 2), round(k * 2)); }
  O.cek.forEach(function (c) { var u = kis(c.t / 0.7, 0, 1); u = u * u * 0.8; g.fillStyle = 'rgba(240,230,200,.20)'; g.beginPath(); c.P.forEach(function (p, j) { var x = p[0] + (O.tx - p[0]) * u, y = p[1] + (O.ty - p[1]) * u; if (j) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill();
    c.P.forEach(function (p, j) { if (j % 3) return; P(g, p[0] + (O.tx - p[0]) * u - 1, p[1] + (O.ty - p[1]) * u - 1, 3, 3, j % 6 ? '#fff0d0' : '#ff7a4a'); });
    c.b.forEach(function (b, j) { bas(g, balik(c.f[b.i], kareNo(j, 16)), b.x + (O.tx - b.x) * u, b.y + (O.ty - b.y) * u - abs(sin(c.t * 14 + j)) * 7, j % 2); }); });
  for (i = 0; i < 3; i++) { k = (O.sal * 0.9 + i / 3) % 1; if (O.bas) P(g, O.tx - O.yon * (22 + k * 16), O.ty - 1 + i * 2, 6, 1, 'rgba(236,248,252,' + 0.7 * (1 - k) + ')'); }
  tekneCiz(g, O.tx, O.ty + 4, O.yon > 0);
}
/* başlamadan önce parmak ne yapacağını gösterir */
function el(g) {
  var t = O.sal, x, y, i; g.fillStyle = 'rgba(8,26,40,.28)'; g.fillRect(0, 0, W, H);
  if (EK[O.tk]) { var e = EK[O.tk].el(g, O, t); x = e[0]; y = e[1]; }
  else if (O.tk === 'uz') { x = 120; y = H * 0.58 + sin(t * 2.4) * 52; O.py = y; O.agY += (y - O.agY) * 0.2; }
  else if (O.tk === 'par') { i = floor(t / 1.1) % 5; x = 40 + i * 47; y = 120 + max(0, 1 - (t / 1.1 % 1) * 4) * 10; }
  else { x = 128 + cos(t * 2) * 52; y = H / 2 + 20 + sin(t * 2) * 38; for (i = 0; i < 22; i++) P(g, 128 + cos(t * 2 - i * 0.24) * 52, H / 2 + sin(t * 2 - i * 0.24) * 38, 3, 3, 'rgba(255,240,208,' + (0.8 - i * 0.034) + ')'); }
  bas(g, elSpr(), x, y);
}
function elSpr() {
  return L.sprite('av|el', function (b) { ['...##.....', '..#oo#....', '..#oo#....', '..#oo###..', '..#oo#o##.', '.##oo#o#o#', '#o#ooooo o'.replace(' ', 'o'), '#oooooooo#', '.#ooooooo#', '..#ooooo#.', '..#######.'].forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (r[i] !== '.') b.rect(i * 2 - 7, j * 2, 2, 2, r[i] === '#' ? '#12344a' : '#fff4e0'); }); });
}
/* sonuç: av kasaya dökülür */
function kasaSpr(on) { return L.sprite('av|kasa' + on, function (b) { var x, y; if (!on) { b.rect(-76, -30, 152, 34, '#6d4526'); b.rect(-72, -26, 144, 26, '#dff1f7'); for (x = 0; x < 60; x++) b.rect(-72 + L.hash(x, 1) * 140, -26 + L.hash(x, 2) * 24, 3, 2, L.hash(x, 3) > 0.5 ? '#ffffff' : '#b9dcea'); return; } for (y = 0; y < 3; y++) { b.rect(-80, 2 + y * 14, 160, 13, ['#b98652', '#a97645', '#9a693b'][y]); b.rect(-80, 2 + y * 14, 160, 2, '#d3a26b'); b.rect(-80, 14 + y * 14, 160, 1, '#6d4526'); for (x = 0; x < 14; x++) b.rect(-76 + L.hash(x, y + 9) * 146, 6 + y * 14 + L.hash(x, y) * 6, 9, 1, '#8c5d33'); } b.rect(-84, -2, 10, 46, '#8a5a33'); b.rect(74, -2, 10, 46, '#8a5a33'); b.rect(-84, -2, 10, 2, '#c08d58'); b.rect(74, -2, 10, 2, '#c08d58'); b.outline(0, '#2a1a10'); }); }
function sonuc(g) {
  g.fillStyle = 'rgba(8,26,40,.45)'; g.fillRect(0, 0, W, H); var A = O.av, n = min(26, A.length), i, cy = round(EK[O.tk] ? H - 58 : H * 0.74);
  bas(g, kasaSpr(0), 128, cy);
  if (!O.dizi) { O.dizi = A.slice().sort(function (a, b) { return TUR[b.f].b * b.k - TUR[a.f].b * a.k; }).slice(0, n).sort(function () { return rnd() - 0.5; }).map(function (q, i) { return { f: q.f, k: q.k, x: 72 + L.hash(i, 5) * 112, y: cy - 4 - floor(i / 7) * 8 - L.hash(i, 8) * 5, s: rnd() < 0.5 }; }); }
  for (i = 0; i < O.dizi.length; i++) { var q = O.dizi[i], u = kis((O.bt - i * 0.045) / 0.3, 0, 1); if (u <= 0) continue; if (u === 1 && !q.d) { q.d = 1; if (i % 3 === 0) ses('dus'); } bas(g, balik(q.f, u < 1 ? kareNo(i, 16) : 0, q.k), q.x, -30 + (q.y + 30) * u * u, q.s); }
  bas(g, kasaSpr(1), 128, cy);
  yildizlar(g, EK[O.tk] ? 34 : H * 0.22);
}
function yildizlar(g, y) { var y3 = yildizSay(O.skor), i;
  for (i = 0; i < 3; i++) { var dol = i < y3 && O.bt > 0.35 + i * 0.22, z = dol ? kis((O.bt - 0.35 - i * 0.22) / 0.16, 0, 1) : 1; bas(g, yildiz(dol), 78 + i * 50, round(y) - (i === 1 ? 10 : 0) - (dol ? (1 - z) * 14 : 0)); if (dol && !O['y' + i]) { O['y' + i] = 1; ses('yildiz'); } }
}
function yildiz(d) { return L.sprite('av|y' + d, function (b) { for (var y = -19; y <= 19; y++) for (var x = -19; x <= 19; x++) { var a = Math.atan2(x, -y), r = Math.hypot(x, y), k = abs(((a / TAU * 5 % 1) + 1.5) % 1 - 0.5) * 2, R = 8 + (1 - k) * 10; if (r <= R) b.set(x, y, d ? (x + y < -4 ? '#ffe98a' : r > R - 3 && x + y > 2 ? '#e09a22' : '#ffc93c') : '#27465a'); } b.outline(0, '#12344a'); }); }

/* ---------- dokunma ---------- */
function dokun(x, y) { if (!O || O.bit) return; O.basla = 1; O.bas = true; O.px = x; O.py = y; if (EK[O.tk]) { if (EK[O.tk].dokun) EK[O.tk].dokun(O, x, y); } else if (O.tk === 'par') parDokun(x); }
function surukle(x, y) { if (!O || O.bit || !O.bas) return; O.px = x; O.py = y; }
function birak() { if (!O) return; if (O.bas && !O.bit && EK[O.tk] && EK[O.tk].birak) EK[O.tk].birak(O); O.bas = false; }
function hud() { return EK[O.tk] ? EK[O.tk].hud(O) : ['hdTut', { n: O.av.length }, 'hdSn', { s: Math.max(0, Math.ceil(O.sure - O.t)) }, O.t / O.sure]; }
window.HKA.av = { W: W, su: function () { return SU; }, hud: hud, basla: function () { if (O) O.basla = 1; }, boy: function () { return H; }, EK: EK, ic: { L: L, TUR: TUR, bas: bas, P: P, kis: kis, ara: ara, damla: damla, yaz: yaz, ses: ses, tekneCiz: tekneCiz, kareNo: kareNo, sayi: sayi, golge: golge, balik: balik, elSpr: elSpr, bitir: bitir, DIP: DIP }, tur: TUR, balik: balik, golge: golge, ayar: AYAR, ac: function (q) { return yeni(q); }, kapat: function () { O = null; }, durum: function () { return O; }, adim: adim, ciz: ciz, dokun: dokun, surukle: surukle, birak: birak, bitir: bitir, skor: skor, yildiz: yildizSay };
})();
