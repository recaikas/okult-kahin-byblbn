/* =====================================================================
   TEDARİK HATTI MOTORU 1.0 — oyundan bağımsız ticaret hattı benzetimi (motor.js ve girisim.js'in kardeşi; tek başına da çalışır)
   Hat beş halkadır: balık, işleme, soğutma, taşıma, alıcı. Günde en zayıf halkası kadar kasa taşır.
   İlk dört halka şirketlerden günlük kirayla tutulur (kira kapasiteye ödenir, boş kalsa da). Alıcının istediği miktar aşamayla büyür.
   Her aşamada bir ek seçilir. Balığın piyasa fiyatı her gün oynar: sabit fiyatla satan, balık pahalanınca zarar eder.
   Alıcı üst üste iki gün aç kalırsa hat bir aşama düşer. Yapay zeka yok, aynı tohum + aynı kararlar = aynı sonuç. Kayıt düz JSON.
     var h = TedarikHatti.kur({ sirketler: fn(halka) → [{ id, saglik, iliski, pay }] }, { tohum: 7, kayit: null });
     h.kasa = { kac: fn, al: fn, ver: fn };  h.stok = { deger: fn, al: fn(deger) → alınan };
     h.baslat(alici, renk, amblem);  h.gunBasla({ firtina: 0.. });  h.sefer(i);  h.gunBitir();  h.al() → olaylar
   Olaylar: sefer, gun, dustu, hazir, bitti (sözleşme), aksama, fiyat, is (şirkete verilen günlük iş değişti)
   ===================================================================== */
(function (kok, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else kok.TedarikHatti = fab(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var HALKA = ['bal', 'isl', 'sog', 'tas'];
var AYAR = {
  sefer: 4,                                        /* günde kaç kamyon kalkar */
  talep: [30, 45, 66, 100, 132],                   /* alıcının günde istediği kasa */
  taban: [55, 62, 70, 82, 100],                    /* bir kasa balığın olağan fiyatı */
  sat: 1.72,                                       /* alıcı kasaya balığın kaç katını öder */
  gec: 0.55,                                       /* balık fiyatının ne kadarı satışa yansır */
  kira: { isl: 0.15, sog: 0.11, tas: 0.17 },       /* kasa başı günlük kira, balık fiyatının payı */
  kur: 2500, buyut: [0, 3000, 8000, 22000, 60000],
  iyi: [2, 3, 4, 5],                               /* büyümek için gereken dolu gün */
  dolu: 0.9, ac: 0.7,                              /* dolu gün, aç gün sınırı */
  gunluk: 1.18,                                    /* sözleşmesi biten halka günlük kirayla sürer, bu kadar pahalı */
  sure: [5, 9], oyna: 0.095, tampon: 0.5
};
/* aşama başına ekler; k: motorun okuduğu etkiler */
var EK = [
  { id: 'hizli', st: 1, c: 700, k: { tas: 0.25, fiyat: 0.01 } }, { id: 'parti', st: 1, c: 700, k: { talep: 0.25 } }, { id: 'ozel', st: 1, c: 900, k: { fiyat: 0.03 } },
  { id: 'sabit', st: 2, c: 1900, k: { gec: 0, fiyat: 0.05 } }, { id: 'endeks', st: 2, c: 1900, k: { gec: 1, fiyat: 0.015 } }, { id: 'vade', st: 2, c: 1700, k: { vade: 3, fiyat: 0.035 } },
  { id: 'marka', st: 3, c: 4800, k: { fiyat: 0.035 } }, { id: 'mense', st: 3, c: 4400, k: { kendi: 0.2, fiyat: 0.01 } }, { id: 'ilan', st: 3, c: 4800, k: { fiyat: 0.01, akin: 0.03 } },
  { id: 'buzluk', st: 4, c: 12500, k: { tampon: 1, sog: 0.2, fiyat: 0.015 } }, { id: 'gece', st: 4, c: 13500, k: { isl: 0.15, sog: 0.15, tas: 0.15 } }, { id: 'oncelik', st: 4, c: 13500, k: { kira: -0.14 } }, { id: 'guvence', st: 4, c: 11500, k: { guvence: 1, fiyat: 0.015 } },
  { id: 'prim', st: 5, c: 34000, k: { prim: 0.05 } }, { id: 'uzun', st: 5, c: 30000, k: { sure: 2, kira: -0.1 } }, { id: 'ihrac', st: 5, c: 36000, k: { fiyat: 0.06, sogYuk: 0.25 } }, { id: 'kar', st: 5, c: 32000, k: { ortak: 0.5, fiyat: 0.025 } }
];
function kis(v, a, b) { return v < a ? a : v > b ? b : v; }
function sayi(v, a, b, y) { v = +v; return isFinite(v) ? kis(v, a, b) : (y === undefined ? a : y); }
function Hat(veri, sec) {
  sec = sec || {}; this.veri = veri || {}; this.ayar = {}; var k; for (k in AYAR) this.ayar[k] = AYAR[k]; for (k in (this.veri.ayar || {})) this.ayar[k] = this.veri.ayar[k];
  this.olaylar = []; this.kasa = sec.kasa || null; this.stok = null;
  this.d = { v: 1, on: 0, tohum: (sec.tohum === undefined ? Math.random() * 4294967296 : sec.tohum) | 0, gun: 0, st: 1, en: 1, renk: 0, amb: 0, ali: '', bal: 1, yon: 0, balG: [1], h: {}, tek: {}, ek: {}, var: {}, kendi: 1, buz: 0, iyi: 0, kot: 0, alis: 0, alac: [], g: null, gec: [], top: 0, kar: 0, nakit: 0 };
  if (sec.kayit) this._yukle(sec.kayit);
}
var P = Hat.prototype;
P._r = function () { var d = this.d, t; d.tohum = (d.tohum + 0x6D2B79F5) | 0; t = Math.imul(d.tohum ^ (d.tohum >>> 15), d.tohum | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
P._ar = function (a, b) { return a + (b - a) * this._r(); };
P._n = function () { return (this._r() + this._r() + this._r() - 1.5) * 2; };
P._olay = function (t, o) { o = o || {}; o.t = t; this.olaylar.push(o); return o; };
P.al = function () { var L = this.olaylar; this.olaylar = []; return L; };
P._para = function (v) { if (!v) return; if (this.kasa) { if (v > 0) this.kasa.ver(v); else this.kasa.al(-v); } else this.d.nakit += v; };
P._kac = function () { return this.kasa ? this.kasa.kac() : this.d.nakit; };
/* ---- ekler ---- */
P.ekTan = function (id) { for (var i = 0; i < EK.length; i++) if (EK[i].id === id) return EK[i]; return null; };
P.ekVar = function (id) { return this.d.var[id] ? 1 : 0; };
P.ekler = function () { var o = [], i, id; for (i = 1; i <= this.d.st; i++) if ((id = this.d.ek[i])) o.push(id); return o; };          /* çalışan ekler: aşama düşünce üsttekiler uyur */
P._k = function (k) { var v = 0, L = this.ekler(), i, e; for (i = 0; i < L.length; i++) { e = this.ekTan(L[i]).k[k]; if (e) v += e; } return v; };
P.gecis = function () { var L = this.ekler(), i, e; for (i = 0; i < L.length; i++) { e = this.ekTan(L[i]).k; if (e.gec !== undefined) return e.gec; } return this.ayar.gec; };
P.ekFiyat = function (id) { var t = this.ekTan(id); return this.ekVar(id) ? 0 : t.c; };
P.ekSec = function (id) { var t = this.ekTan(id), c; if (!t || !this.d.on || t.st > this.d.st || this.d.ek[t.st] === id) return { ok: false, neden: 'yok' }; c = this.ekFiyat(id); if (this._kac() < c) return { ok: false, neden: 'para' }; this._para(-c); if (!this.d.var[id]) this.d.var[id] = [1, 0]; this.d.ek[t.st] = id; return { ok: true, c: c }; };
P.gorunus = function (id, v) { if (v === undefined) return this.d.var[id] ? this.d.var[id][1] : 0; if (this.d.var[id]) this.d.var[id][1] = kis(v | 0, 0, 2); };
/* ---- halkalar ---- */
P.taban = function () { return this.ayar.taban[this.d.st - 1]; };
P.talep = function () { return Math.round(this.ayar.talep[this.d.st - 1] * (1 + this._k('talep'))); };
P.kap = function (h) {                                                    /* halkanın bugün taşıyabildiği kasa */
  var q = this.d.h[h], v; if (h === 'ali') return this.talep(); if (!q) return 0;
  v = q.kap * (q.ak ? (this._k('guvence') ? 0.8 : 0.5) : 1);
  if (h !== 'bal') v *= 1 + this._k(h); if (h === 'sog') v /= 1 + this._k('sogYuk');
  return Math.floor(v);
};
P.kendiKap = function () { return this.d.kendi && this.stok ? Math.floor(this.stok.deger() / this.taban()) : 0; };
P.halkalar = function () { var ben = this, o = {}; HALKA.concat('ali').forEach(function (h) { o[h] = ben.kap(h); }); o.bal += this.kendiKap(); return o; };
P.akis = function () { var o = this.halkalar(), m = 1e9, d = '', k; for (k in o) if (o[k] < m) { m = o[k]; d = k; } return { n: m, dar: d, h: o }; };
P.balF = function () { var q = this.d.h.bal; return Math.round(this.taban() * (q && q.sab ? q.sab : this.d.bal) * 10) / 10; };             /* tedarikçiden bir kasa balık */
P.satF = function () { var A = this.ayar; return Math.round(this.taban() * (A.sat + this.gecis() * (this.d.bal - 1)) * (1 + this._k('fiyat')) * 10) / 10; };
P.kira = function (h) { var q = this.d.h[h]; return q && q.kira ? Math.round(q.kira * (q.gl ? this.ayar.gunluk : 1) * (1 + this._k('kira')) * (q.ak && this._k('guvence') ? 0 : 1)) : 0; };
P.kiraTop = function () { return this.kira('isl') + this.kira('sog') + this.kira('tas'); };
/* bir günün tahmini: akış böyle giderse */
P.tahmin = function () { var a = this.akis(), n = a.n, ken = Math.min(n, this.kendiKap()), sat = this.satF(), bal = this.balF(), v = n * sat - (n - ken) * bal - this.kiraTop(); return { n: n, dar: a.dar, sat: sat, bal: bal, kira: this.kiraTop(), kar: Math.round(v) }; };
P._indirim = function (s) { return 1 - (s.iliski >= 80 ? 0.1 : s.iliski >= 40 ? 0.05 : 0) - (s.pay >= 0.05 ? 0.08 : 0); };
P._teklif = function (h) {                                                /* halka başına üç teklif: dar ve ucuz, tam, geniş */
  var ben = this, L = (this.veri.sirketler ? this.veri.sirketler(h) : []).slice(), N = this.talep(), b = this.taban(), o = [], bo = [this._ar(0.75, 0.95), this._ar(1.02, 1.2), this._ar(1.4, 1.75)], i, s, kap, su, c = this.d.h[h] && this.d.h[h].co;
  L = L.filter(function (x) { return x.id !== c || L.length < 4; });
  for (i = 0; i < 3 && L.length; i++) {
    s = L.splice(Math.floor(this._r() * L.length), 1)[0]; kap = Math.round(N * bo[i]); su = Math.round(this._ar(this.ayar.sure[0], this.ayar.sure[1])) * (1 + (this._k('sure') ? 1 : 0));
    var zayif = kis((62 - s.saglik) / 60, 0, 0.5), q = { co: s.id, kap: kap, kira: 0, sab: 0, gun: su, ris: zayif > 0.22 ? 2 : zayif > 0.06 ? 1 : 0 };
    if (h === 'bal') { if (this._r() < 0.6) q.sab = Math.round(kis(this.d.bal * this._ar(1.0, 1.09) * ben._indirim(s) * (1 - zayif * 0.12), 0.6, 1.8) * 100) / 100; }
    else q.kira = Math.max(1, Math.round(kap * b * this.ayar.kira[h] * [1.03, 1, 0.93][i] * this._ar(0.93, 1.07) * ben._indirim(s) * (1 - zayif * 0.3)));
    o.push(q);
  }
  return o;
};
P.teklifYenile = function () { var ben = this; HALKA.forEach(function (h) { ben.d.tek[h] = ben._teklif(h); }); };
P._is = function (co) { var v = 0, ben = this; HALKA.forEach(function (h) { var q = ben.d.h[h]; if (q && q.co === co) v += h === 'bal' ? Math.min(q.kap, ben.talep()) * ben.balF() : ben.kira(h); }); return Math.round(v); };
P.isVeren = function (co) { return this.d.on ? this._is(co) : 0; };
P.tut = function (h, i) {                                                 /* teklifi kabul et; süresi dolmamış sözleşmeyi bozmak bir günlük kira */
  var q = this.d.tek[h] && this.d.tek[h][i], e = this.d.h[h], c; if (!q) return { ok: false, neden: 'yok' };
  c = this.boz(h); if (this._kac() < c) return { ok: false, neden: 'para' }; this._para(-c);
  this.d.h[h] = { co: q.co, kap: q.kap, kira: q.kira || 0, sab: q.sab || 0, gun: q.gun, ris: q.ris, gl: 0, ak: 0 }; this.d.tek[h].splice(i, 1);
  if (e) this._olay('is', { id: e.co }); this._olay('is', { id: q.co }); return { ok: true, c: c };
};
P.boz = function (h) { var q = this.d.h[h]; return !q || q.gl ? 0 : h === 'bal' ? Math.round(q.kap * this.taban() * 0.08) : this.kira(h); };
/* ---- kuruluş ve büyüme ---- */
P.aliciAday = function (n) { var L = (this.veri.sirketler ? this.veri.sirketler('ali') : []).slice(), o = []; while (o.length < (n || 3) && L.length) o.push(L.splice(Math.floor(this._r() * L.length), 1)[0].id); return o; };
P.baslat = function (ali, renk, amb) {
  var d = this.d, ben = this, i, v; if (d.on || !ali) return false; d.on = 1; d.ali = ali; d.renk = renk | 0; d.amb = amb | 0; d.st = 1; d.en = 1; d.alis = 1; this.teklifYenile();
  HALKA.forEach(function (h) { var q = d.tek[h][h === 'tas' ? 0 : 1]; if (!q) return; d.h[h] = { co: q.co, kap: h === 'sog' ? Math.round(q.kap * 0.95) : q.kap, kira: q.kira || 0, sab: q.sab || 0, gun: q.gun, ris: q.ris, gl: 0, ak: 0 }; ben._olay('is', { id: q.co }); });
  for (d.balG = [], i = 0, v = 0; i < 10; i++) { v = v * 0.8 + this._n() * this.ayar.oyna; d.balG.push(Math.round(kis(Math.exp(v), 0.65, 1.75) * 100) / 100); } d.bal = Math.round(kis(Math.exp(v * 0.4), 0.8, 1.2) * 100) / 100; d.balG.push(d.bal);
  this.teklifYenile(); this._gunYeni(); return true;
};
P.buyuBedel = function () { var d = this.d; return d.st >= 5 ? 0 : Math.round(this.ayar.buyut[d.st] * (d.en > d.st ? 0.3 : 1)); };
P.buyuEksik = function () { var d = this.d; return d.st >= 5 ? { son: 1 } : { ek: d.ek[d.st] ? 0 : 1, gun: Math.max(0, this.ayar.iyi[d.st - 1] - d.iyi), bedel: this.buyuBedel() }; };
P.buyut = function () {
  var d = this.d, e = this.buyuEksik(); if (e.son || e.ek || e.gun) return { ok: false, neden: 'eksik' }; if (this._kac() < e.bedel) return { ok: false, neden: 'para' };
  this._para(-e.bedel); d.st++; d.en = Math.max(d.en, d.st); d.iyi = 0; d.kot = 0; d.alis = 2; this.teklifYenile(); return { ok: true };
};
/* ---- gün ---- */
P._gunYeni = function () { this.d.g = { n: this.talep(), t: 0, s: 0, cir: 0, bal: 0, kira: 0, ken: 0, kar: 0, ba: {} }; };
P.gunBasla = function (o) {
  var d = this.d, ben = this, e = d.bal, y; if (!d.on) return; o = o || {}; d.gun++;
  y = d.yon * 0.05; d.bal = Math.round(kis(d.bal * Math.exp(y + (0 - Math.log(d.bal)) * 0.16 + this._n() * this.ayar.oyna + (o.firtina || 0) * 0.09 + (o.sok || 0)), 0.65, 1.75) * 100) / 100;
  d.balG.push(d.bal); if (d.balG.length > 15) d.balG.shift(); d.yon = [-1, 0, 0, 1][Math.floor(this._r() * 4)];
  if (Math.abs(d.bal / e - 1) >= 0.12) this._olay('fiyat', { p: d.bal / e - 1 });
  HALKA.forEach(function (h) {
    var q = d.h[h], s; if (!q) return; q.ak = 0;
    if (!q.gl && --q.gun <= 0) { q.gl = 1; q.gun = 0; q.sab = 0; ben._olay('bitti', { h: h, id: q.co }); ben._olay('is', { id: q.co }); }
    s = 0.025 + [0, 0.05, 0.13][q.ris] + (h === 'bal' ? (o.firtina || 0) * 0.25 : 0); if (d.gun > 2 && ben._r() < s) { q.ak = 1; ben._olay('aksama', { h: h, id: q.co }); }
  });
  this.teklifYenile(); this._gunYeni();
};
P._pay = function (v, i) { var S = this.ayar.sefer; return Math.floor(v * i / S) - Math.floor(v * (i - 1) / S); };                       /* v'yi güne eşit dağıtır */
/* günün i. kamyonu (1..sefer): en dar halka kadar kasa yükler, parayı o anda işler */
P.sefer = function (i) {
  var d = this.d, g = d.g, ben = this, m, dar = 'ali', ken = 0, al, v, r = { i: i, n: 0 }, kt; if (!d.on || !g || g.s >= i) return null; g.s = i;
  m = Math.max(0, Math.floor(g.n * i / this.ayar.sefer) - g.t);           /* geride kalan kasa sonraki kamyona biner */
  ['isl', 'sog', 'tas'].forEach(function (h) { var k = Math.floor(ben.kap(h) * i / ben.ayar.sefer) - (g.ba[h] || 0), y = Math.max(0, k); if (y < m) { m = y; dar = h; } });
  var ted = Math.min(m, Math.max(0, Math.floor(this.kap('bal') * i / this.ayar.sefer) - (g.ba.bal || 0))), kv = this.taban() * 1;
  if (d.kendi && this.stok) { ken = Math.min(m, Math.floor(this.stok.deger() / kv)); if (ken) ken = Math.floor(this.stok.al(ken * kv) / kv + 1e-6); }
  al = Math.min(m - ken, ted); if (ken + al < m && d.buz && this._k('tampon')) { v = Math.min(d.buz, m - ken - al); d.buz -= v; r.buz = v; } else v = 0;
  if (ken + al + v < m) { m = ken + al + v; dar = 'bal'; }
  ['isl', 'sog', 'tas'].forEach(function (h) { g.ba[h] = (g.ba[h] || 0) + m; }); g.ba.bal = (g.ba.bal || 0) + al;
  r.n = m; r.dar = dar; r.ken = ken; r.cir = Math.round(m * this.satF() + ken * this.satF() * this._k('kendi')); r.bal = Math.round(al * this.balF()); kt = this.kiraTop(); r.kira = this._pay(kt, i);
  if (this._k('tampon') && i === this.ayar.sefer) { v = Math.min(Math.max(0, this.kap('bal') - g.ba.bal), Math.round(this.talep() * this.ayar.tampon) - d.buz, Math.ceil(this.talep() * 0.15)); if (v > 0) { d.buz += v; r.bal += Math.round(v * this.balF()); } }
  g.t += m; g.ken += ken; g.cir += r.cir; g.bal += r.bal; g.kira += r.kira;
  if (this._k('vade')) { this._para(-(r.bal + r.kira)); r.vade = 1; } else this._para(r.cir - r.bal - r.kira);
  this._olay('sefer', r); return r;
};
P.gunBitir = function () {
  var d = this.d, g = d.g, A = this.ayar, i, o, x; if (!d.on || !g) return null; for (i = g.s + 1; i <= A.sefer; i++) this.sefer(i);
  if (this._k('prim') && g.t >= g.n * 0.95) { x = Math.round(g.cir * this._k('prim')); g.cir += x; g.prim = x; this._para(x); }
  g.kar = g.cir - g.bal - g.kira; if (g.kar < 0 && this._k('ortak')) { x = Math.round(-g.kar * this._k('ortak')); g.ort = x; g.kar += x; this._para(x); }
  if (this._k('vade')) { d.alac.push(g.cir); if (d.alac.length >= this._k('vade')) this._tahsil(); } else if (d.alac.length) this._tahsil();
  o = g.t / Math.max(1, g.n); d.top += g.t; d.kar += g.kar; g.st = d.st; g.o = o;
  if (o >= A.dolu) { d.kot = 0; d.iyi++; if (d.st < 5 && d.iyi === A.iyi[d.st - 1]) this._olay('hazir', {}); } else if (o < A.ac) { if (d.alis > 0) g.af = 1; else d.kot++; } else d.kot = 0;
  if (d.alis > 0) d.alis--;
  d.gec.push([d.gun, g.t, g.n, g.kar, d.st, Math.round(d.bal * 100)]); if (d.gec.length > 14) d.gec.shift();
  this._olay('gun', { n: g.t, ist: g.n, cir: g.cir, bal: g.bal, kira: g.kira, kar: g.kar, ken: g.ken, o: o });
  if (d.kot >= 2) { d.kot = 0; d.iyi = 0; if (d.st > 1) { d.st--; d.alis = 1; this._olay('dustu', { st: d.st }); } }
  return g;
};
P._tahsil = function () { var v = this.d.alac.reduce(function (a, b) { return a + b; }, 0); this.d.alac = []; if (v) { this._para(v); this._olay('tahsil', { v: v }); } };
/* ---- kayıt ---- */
P.kaydet = function () { if (!this.d.on) return null; var k = JSON.parse(JSON.stringify(this.d)), g = k.g || {}, o = {}; ['n', 't', 's', 'cir', 'bal', 'kira', 'ken', 'ba'].forEach(function (a) { o[a] = g[a]; }); k.g = o; return k; };
P._yukle = function (x) {
  var d = this.d, S, i, ben = this; if (!x || typeof x !== 'object' || !x.on || typeof x.ali !== 'string') return; var id = function (s) { return typeof s === 'string' && /^[a-z0-9_]{1,24}$/i.test(s); }; if (!id(x.ali)) return;
  S = function (q, tek) { if (!q || !id(q.co)) return null; var o = { co: q.co, kap: Math.round(sayi(q.kap, 0, 2000)), kira: Math.round(sayi(q.kira, 0, 1e6)), sab: q.sab ? sayi(q.sab, 0.5, 2) : 0, gun: Math.round(sayi(q.gun, 0, 60)), ris: sayi(q.ris, 0, 2) | 0 }; if (!tek) { o.gl = q.gl ? 1 : 0; o.ak = q.ak ? 1 : 0; } return o; };
  d.on = 1; d.ali = x.ali; d.tohum = x.tohum | 0; d.gun = sayi(x.gun, 0, 1e6) | 0; d.st = sayi(x.st, 1, 5) | 0; d.en = Math.max(d.st, sayi(x.en, 1, 5) | 0); d.renk = sayi(x.renk, 0, 9) | 0; d.amb = sayi(x.amb, 0, 9) | 0; d.bal = sayi(x.bal, 0.65, 1.75, 1); d.yon = sayi(x.yon, -1, 1, 0) | 0;
  if (Array.isArray(x.balG) && x.balG.length) d.balG = x.balG.slice(-15).map(function (v) { return sayi(v, 0.65, 1.75, 1); });
  HALKA.forEach(function (h) { var q = x.h && S(x.h[h]); if (q) d.h[h] = q; d.tek[h] = (x.tek && Array.isArray(x.tek[h]) ? x.tek[h] : []).map(function (t) { return S(t, 1); }).filter(Boolean).slice(0, 3); });
  EK.forEach(function (e) { var q = x.var && x.var[e.id]; if (Array.isArray(q)) d.var[e.id] = [1, sayi(q[1], 0, 2) | 0]; }); for (i = 1; i <= 5; i++) { var t = x.ek && ben.ekTan(x.ek[i]); if (t && t.st === i && d.var[t.id]) d.ek[i] = t.id; }
  d.kendi = x.kendi === 0 ? 0 : 1; d.buz = sayi(x.buz, 0, 500) | 0; d.iyi = sayi(x.iyi, 0, 999) | 0; d.kot = sayi(x.kot, 0, 2) | 0; d.alis = sayi(x.alis, 0, 3) | 0; d.top = sayi(x.top, 0, 1e9) | 0; d.kar = Math.round(sayi(x.kar, -1e12, 1e12, 0));
  if (Array.isArray(x.alac)) d.alac = x.alac.slice(0, 3).map(function (v) { return Math.round(sayi(v, 0, 1e8)); });
  if (Array.isArray(x.gec)) d.gec = x.gec.filter(function (q) { return Array.isArray(q) && q.length === 6; }).slice(-14).map(function (q) { return q.map(function (v) { return Math.round(sayi(v, -1e9, 1e9, 0)); }); });
  this._gunYeni(); if (x.g) { ['t', 's', 'cir', 'bal', 'kira', 'ken'].forEach(function (k) { d.g[k] = Math.round(sayi(x.g[k], 0, 1e8)); }); d.g.s = Math.min(d.g.s, this.ayar.sefer); d.g.n = Math.max(1, Math.round(sayi(x.g.n, 1, 1000))); if (x.g.ba) for (i in { isl: 1, sog: 1, tas: 1, bal: 1 }) if (x.g.ba[i] !== undefined) d.g.ba[i] = Math.round(sayi(x.g.ba[i], 0, 2000)); }
};
return { kur: function (veri, sec) { return new Hat(veri, sec); }, HALKA: HALKA, EK: EK, AYAR: AYAR };
});
