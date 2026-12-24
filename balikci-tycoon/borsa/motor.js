/* =====================================================================
   BORSA MOTORU 1.0 — oyundan bağımsız borsa benzetimi (tek dosya, bağımlılık yok)
   Çizim, arayüz, metin ve oyun bilgisi içermez. Şirketler, sektörler, haberler, fonlar ve ayarlar veri olarak verilir.
   Aynı tohum + aynı emirler = aynı sonuç; kayıt düz JSON'dur. Tarayıcıda window.BorsaMotoru, Node'da require('./motor').
   Kullanım: README.md • Testler: test.js • Hamsi Koyu dışı örnek: ornek.js

   İşleyiş (Borsa İstanbul Pay Piyasası'nın kurallarından sadeleştirildi):
     gunAc()    haberler, bilançolar, ekonomi verileri açıklanır; açılış tek fiyatla olur (bekleyen emirler o fiyattan eşleşir)
     adimAt()   sürekli işlem: fiyat-zaman önceliği, emir defteri, günlük marj, devre kesici, durdurma emirleri
     gunKapat() kapanış, günlük emirlerin iptali, temettü, faiz, teminat denetimi
   ===================================================================== */
(function (kok, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else kok.BorsaMotoru = fab(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';

var AYAR = {
  adim: 30,               /* bir günde kaç fiyat adımı */
  komisyon: 0.002,        /* alım ve satımda işlem tutarının payı */
  marj: 0.15,             /* bir günde en çok bu kadar oynar (önceki kapanışa göre) */
  devre: 0.075,           /* son referanstan bu kadar uzaklaşınca işlem durur */
  devreAdim: 2,           /* kaç adım durur; sonra tek fiyatla açılır */
  ceyrek: 10,             /* bilanço aralığı (gün) */
  temettuGun: 2,          /* bilançodan kaç gün sonra hak günü */
  faizAra: 8,             /* faiz kararı aralığı (gün); enflasyon verisi tam ortasında */
  haber: [1, 3],          /* günde kaç haber */
  soylenti: 0.22,         /* haberin söylenti olma olasılığı */
  soylentiDogru: 0.55,
  arzAra: 9,              /* halka arzlar arası (gün) */
  arzGun: 2,              /* talep toplama süresi */
  derinlik: 0.007,       /* bir fiyat kademesinde bekleyen pay (halka açık kısmın oranı); 0: piyasa yapıcı yok, yalnız hesapların emirleri eşleşir */
  oynaklik: 1,            /* hepsini çarpar */
  buyume: 0.0011,         /* şirketlerin ortalama günlük büyümesi */
  hal: 1,                 /* hisselerin ruh halleri: 0 kapalı, 1 olağan, 2 iki kat güçlü */
  dagitim: 0.45,          /* kârın temettü payı (şirketin kendi oranıyla çarpılır) */
  bolunme: 500,           /* bu fiyatı aşan hisse bölünür */
  rapor: { bedel: 0.0003, gun: 6, isabet: 0.8 },   /* analist raporu: piyasa değerine oranla bedel, kaç gün geçerli, bilanço tahmininin tutma olasılığı */
  aciga: { teminat: 0.5, cagri: 0.3, ucret: 0.0012 },
  gecmis: 60,             /* kaç günlük mum saklanır */
  haberGec: 60,           /* kaç haber saklanır */
  sekGec: 30              /* sektör endekslerinin geçmişi */
};
/* ruh hali: [gün, günlük eğilim, dalga, sonraki haller]. Eğilim, değerin üstüne binen duyguyu iter; hal bitince duygu söner, fiyat değerine döner */
var HAL = {
  sakin: [[4, 9], 0, 0.55, ['yavasU', 'yavasD', 'karisik', 'sakin']],
  yavasU: [[5, 10], 0.009, 0.85, ['sakin', 'sertU', 'yavasD']],
  yavasD: [[5, 10], -0.009, 0.85, ['sakin', 'sertD', 'yavasU']],
  sertU: [[2, 4], 0.03, 1.3, ['sertD', 'karisik', 'sakin']],
  sertD: [[2, 4], -0.03, 1.3, ['sertU', 'karisik', 'sakin']],
  karisik: [[3, 6], 0, 1.8, ['sertU', 'sertD', 'sakin', 'yavasU']]
};
var ADIMLAR = [[20, 0.01], [50, 0.02], [100, 0.05], [250, 0.1], [500, 0.25], [1000, 0.5], [2500, 1], [1e12, 2.5]];

function kis(v, a, b) { return v < a ? a : v > b ? b : v; }
function kopya(o) { return JSON.parse(JSON.stringify(o)); }
function tik(f) { for (var i = 0; i < ADIMLAR.length; i++) if (f < ADIMLAR[i][0]) return ADIMLAR[i][1]; return 1; }
function yuv(f, yon) { var t = tik(f), k = f / t; k = yon > 0 ? Math.ceil(k - 1e-9) : yon < 0 ? Math.floor(k + 1e-9) : Math.round(k); return Math.max(t, Math.round(k * t * 100) / 100); }
/* rastgelelik tüketmeyen karma: emir defterinin kademeleri durumdan türer, kayda yazılmaz */
function karma(a, b, c) { var h = Math.imul(a ^ 0x9E3779B1, 0x85EBCA6B) ^ Math.imul(b + 0x3C6EF372, 0xC2B2AE35) ^ Math.imul(c + 77, 0x27D4EB2F); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; }

function Borsa(veri, sec) {
  sec = sec || {}; this.veri = veri; this.ayar = {}; var k;
  for (k in AYAR) this.ayar[k] = AYAR[k]; for (k in (veri.ayar || {})) this.ayar[k] = veri.ayar[k]; for (k in (sec.ayar || {})) this.ayar[k] = sec.ayar[k];
  this.tan = {}; this.olaylar = []; var ben = this;
  veri.sirketler.forEach(function (s, i) { ben.tan[s.id] = s; s._i = i; });
  (veri.fonlar || []).forEach(function (f, i) { ben.tan[f.id] = f; f._i = 1000 + i; f.fon = true; });
  if (sec.kayit) this._yukle(sec.kayit); else this._yeni(sec.tohum);
}
var P = Borsa.prototype;

/* ---------------------------------------------------------------- rastgelelik */
P._r = function () { var d = this.d, t; d.tohum = (d.tohum + 0x6D2B79F5) | 0; t = Math.imul(d.tohum ^ (d.tohum >>> 15), d.tohum | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
P._ar = function (a, b) { return a + (b - a) * this._r(); };
P._n = function () { return (this._r() + this._r() + this._r() + this._r() - 2) * 1.732; };   /* yaklaşık normal, ±3,5 ile sınırlı */
P._sec = function (L) { return L[Math.floor(this._r() * L.length)]; };
P._olay = function (t, o) { o = o || {}; o.t = t; o.gun = this.d.gun; this.olaylar.push(o); if (this.olaylar.length > 400) this.olaylar.shift(); return o; };
/* birikmiş olayları verir ve kuyruğu boşaltır */
P.al = function () { var L = this.olaylar; this.olaylar = []; return L; };

/* ---------------------------------------------------------------- kuruluş */
P._yeni = function (tohum) {
  var ben = this, V = this.veri, A = this.ayar, d;
  d = this.d = { v: 1, gun: 1, adim: 0, acik: 0, tohum: (tohum === undefined ? Math.random() * 4294967296 : tohum) | 0, no: 1,
    eko: { evre: 'normal', kalan: 6, faiz: 0.12, enf: 0.08, talep: 0, yakit: 1, bek: 0.12, sonF: 0, sonE: 0 }, sek: {}, co: [], fon: [], haber: [], bekleyen: [], arz: null, arzSon: 0, ek: [], end: { deger: 1000, onceki: 1000, tg: 1000, gecmis: [1000], gun: [1000] }, hes: {} };
  Object.keys(V.sektorler).forEach(function (s) { d.sek[s] = { iv: 0, yarin: 0, deger: 1000, onceki: 1000, gecmis: [1000] }; });
  V.sirketler.forEach(function (s, i) { d.co.push(ben._sirket(s, i)); });
  (V.fonlar || []).forEach(function (f) { d.fon.push({ id: f.id, fiyat: f.fiyat || 100, onceki: f.fiyat || 100, acilis: f.fiyat || 100, gecmis: [f.fiyat || 100], gun: [f.fiyat || 100] }); });
  this._yarinCek(); return this;
};
P._sirket = function (s, i) {
  var A = this.ayar, adet = s.adet || 10000, deg = s.fiyat * adet, fk = s.fk || 7, kar = deg / fk / 4, marj = s.marj || 0.12, borc = deg * (s.borc === undefined ? 0.25 : s.borc);
  return { id: s.id, lis: s.arz ? 0 : 1, fiyat: s.fiyat, ref: s.fiyat, onceki: s.fiyat, acilis: s.fiyat, yuk: s.fiyat, dus: s.fiyat, hac: 0, dref: s.fiyat, dur: 0, ye: [0, 0],
    mum: [], gun: [s.fiyat], adet: adet, halka: Math.round(adet * (s.halka || 0.5)),
    kar: kar, kar0: kar, ciro: kar / marj, marj: marj, oz: deg / (s.pddd || 1.6), borc: borc, buy: s.buyume === undefined ? 0 : s.buyume,      /* son açıklanan çeyrek */
    gkar: kar, tah: kar, son: [], carp: fk, ilgi: 0, eg: 0, rap: 1 + 1 + (i * 7 % A.ceyrek), tem: 0, temG: 0, sonT: 0, hed: s.fiyat, oner: 0, tk: [0, 0, 0], dg: s.fiyat, hal: 'sakin', halS: 1 + (i * 3) % 7, duy: 0 };
};
P.sirket = function (id) { var L = this.d.co, i; for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; L = this.d.fon; for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; };
P.fonMu = function (id) { return !!(this.tan[id] && this.tan[id].fon); };

/* ---------------------------------------------------------------- değer */
P._sekT = function (c) { return this.veri.sektorler[this.tan[c.id].sek] || {}; };
P._risk = function (c) { return (this.tan[c.id].risk === undefined ? 50 : this.tan[c.id].risk) / 100; };
/* kârdan ve öz sermayeden değer; faiz yükselince çarpan düşer, hızlı büyüyenin çarpanı daha çok düşer */
P._deger = function (c, kar) {
  var e = this.d.eko, S = this._sekT(c), b = c.buy || 0, x = Math.exp(-(e.faiz - 0.12) * (1.6 + 3 * Math.max(0, b)) * (S.faiz === undefined ? 1 : S.faiz) + e.talep * 0.05 * (S.talep === undefined ? 1 : S.talep) - (e.yakit - 1) * 0.16 * (S.yakit || 0));
  return Math.max(1, (0.75 * Math.max(0, kar) * 4 * c.carp + 0.25 * c.oz * (this.tan[c.id].pddd || 1.6)) * x / c.adet);
};
/* piyasanın bildiği değer (beklenen kâr) ve gerçek değer (henüz açıklanmamış kâr) */
P.adil = function (id) { var c = this.sirket(id); return this._deger(c, c.tah); };
P._gercek = function (c) { return this._deger(c, c.gkar); };

/* ---------------------------------------------------------------- emir defteri
   Piyasa yapıcının kademeleri referans fiyattan ve gün/adım karmasından türetilir; hesapların bekleyen limit emirleri araya girer.
   ye[0]/ye[1]: bu adımda satış/alış tarafından yenen pay. */
P._kademe = function (c, yon, k) {                /* yon 1: satıcılar (yukarı), -1: alıcılar (aşağı) */
  var A = this.ayar, o = this._oyn(c), t = tik(c.ref), ara = Math.max(t * 0.5, c.ref * (0.0008 + 0.045 * o * o + 0.018 * o)), ad = Math.max(t, c.ref * (0.0011 + 0.022 * o));
  var f = yuv(c.ref + yon * (ara + ad * k), yon), n = Math.max(1, Math.round(Math.max(c.halka, c.adet * 0.2) * A.derinlik * (0.55 + 0.16 * k) * (0.6 + 0.8 * karma(this.d.gun * 97 + this.d.adim, this.tan[c.id]._i * 31 + (yon > 0 ? 500 : 0), k))));
  return { f: f, n: n };
};
P._oyn = function (c) { return (0.012 + 0.038 * this._risk(c)) * (this.ayar.hal ? (HAL[c.hal] || HAL.sakin)[2] : 1); };   /* günlük oynaklık */
P._sinir = function (c) { return [yuv(c.onceki * (1 - this.ayar.marj), 1), yuv(c.onceki * (1 + this.ayar.marj), -1)]; };
/* bir tarafın sırası: [{f, n, e(emir), h(hesap)}], fiyat sonra zaman önceliğiyle */
P._sira = function (c, yon, en) {
  var L = [], k, q, S = this._sinir(c), ye = c.ye[yon > 0 ? 0 : 1], d = this.d, h; en = this.ayar.derinlik > 0 ? en || 26 : 0;
  for (k = 0; k < en; k++) { q = this._kademe(c, yon, k); if (q.f < S[0] || q.f > S[1]) break; if (ye >= q.n) { ye -= q.n; continue; } q.n -= ye; ye = 0; if (L.length && L[L.length - 1].f === q.f) L[L.length - 1].n += q.n; else L.push(q); }
  for (h in d.hes) d.hes[h].emir.forEach(function (e) { if (e.id === c.id && e.tip === 'limit' && !e.uyku && (e.yon === 'sat') === (yon > 0)) L.push({ f: e.f, n: e.n - e.dol, e: e, h: h }); });
  return L.sort(function (a, b) { return yon * (a.f - b.f) || (a.e ? a.e.no : 0) - (b.e ? b.e.no : 0); });
};
/* gösterilecek defter: iki taraf, kademe başına toplam pay ve hesabın kendi payı */
P.defter = function (id, kac, hes) {
  var c = this.sirket(id), ben = this, o = { alis: [], satis: [] }; if (!c) return o;
  if (this.fonMu(id)) { o.satis = [{ f: this._fonF(c, 1), n: 1e6, sen: 0 }]; o.alis = [{ f: this._fonF(c, -1), n: 1e6, sen: 0 }]; return o; }
  [[1, 'satis'], [-1, 'alis']].forEach(function (q) { ben._sira(c, q[0]).forEach(function (s) { var L = o[q[1]], z = L[L.length - 1]; if (!z || z.f !== s.f) { if (L.length >= (kac || 5)) return; L.push(z = { f: s.f, n: 0, sen: 0 }); } z.n += s.n; if (s.h && s.h === hes) z.sen += s.n; }); });
  return o;
};
P._fonF = function (c, yon) { return yuv(c.fiyat * (1 + yon * 0.001), yon); };
/* n payın hemen alım/satım bedeli: ortalama fiyat, tutar, komisyon, fiyatı ne kadar iter, defterde yeter mi */
P.maliyet = function (id, yon, n) {
  var c = this.sirket(id), kal = n, tut = 0, son = 0, L, i, m, K = this.ayar.komisyon; if (!c || !(n > 0)) return { n: 0, ort: 0, tut: 0, kom: 0, etki: 0, son: 0 };
  if (this.fonMu(id)) { son = this._fonF(c, yon === 'al' ? 1 : -1); tut = son * n; return { n: n, ort: son, tut: tut, kom: tut * K, etki: 0, son: son }; }
  L = this._sira(c, yon === 'al' ? 1 : -1);
  for (i = 0; i < L.length && kal > 0; i++) { m = Math.min(kal, L[i].n); tut += m * L[i].f; kal -= m; son = L[i].f; }
  return { n: n - kal, ort: n > kal ? tut / (n - kal) : 0, tut: tut, kom: tut * K, etki: son ? son / c.fiyat - 1 : 0, son: son };
};

/* ---------------------------------------------------------------- hesaplar
   nakit bir alan ya da oyunun kasasına bağlı get/set olabilir: borsa.hesapAc('oyuncu', { kasa: { al: fn, ver: fn, kac: fn } }) */
P.hesapAc = function (ad, o) {
  o = o || {}; this.kasa = this.kasa || {};
  var h = this.d.hes[ad]; if (!h) h = this.d.hes[ad] = { nakit: o.nakit || 0, poz: {}, emir: [], son: [], hak: [], kur: [], rap: {}, gk: 0, tem: 0, kom: 0, aciga: o.aciga ? 1 : 0 };
  if (o.kasa) this.kasa[ad] = o.kasa; if (o.aciga !== undefined) h.aciga = o.aciga ? 1 : 0; return h;
};
P._kac = function (ad) { var k = this.kasa && this.kasa[ad]; return k ? k.kac() : this.d.hes[ad].nakit; };
P._para = function (ad, v) { var k = this.kasa && this.kasa[ad]; if (k) { if (v >= 0) k.ver(v); else k.al(-v); } else this.d.hes[ad].nakit += v; };
P._poz = function (ad, id) { var p = this.d.hes[ad].poz; return p[id] || (p[id] = { n: 0, mal: 0, tem: 0, gun: this.d.gun }); };
/* bir dolumu hesaba işle. Eksi pay = açığa satış: satış bedeli ve teminat blokede (poz.tem) durur */
P._dol = function (ad, id, yon, n, f, e) {
  if (!(n > 0)) return 0;
  var h = this.d.hes[ad], p = this._poz(ad, id), K = this.ayar.komisyon, tut = n * f, kom = tut * K, k = 0, a, b, T = this.ayar.aciga;
  h.kom += kom;
  if (yon === 'al') {
    if (p.n < 0) { a = Math.min(n, -p.n); b = a / -p.n; var iade = p.tem * b; k = p.mal * b - a * f - kom * a / n; this._para(ad, iade - a * f - kom * a / n); p.tem -= iade; p.mal -= p.mal * b; p.n += a; if (n > a) { this._para(ad, -(n - a) * f - kom * (n - a) / n); p.mal = (n - a) * f + kom * (n - a) / n; p.n = n - a; p.gun = this.d.gun; } }
    else { this._para(ad, -tut - kom); p.mal += tut + kom; p.n += n; p.gun = this.d.gun; }
  } else {
    if (p.n > 0) { a = Math.min(n, p.n); b = a / p.n; k = a * f - kom * a / n - p.mal * b; this._para(ad, a * f - kom * a / n); p.mal -= p.mal * b; p.n -= a; if (n > a) this._acSat(ad, p, n - a, f, kom * (n - a) / n); }
    else this._acSat(ad, p, n, f, kom);
  }
  if (!p.n) { p.mal = 0; if (p.tem) { this._para(ad, p.tem); p.tem = 0; } delete h.poz[id]; }
  h.gk += k; h.son.unshift([this.d.gun, id, yon === 'al' ? 1 : -1, n, Math.round(f * 100) / 100, Math.round(k)]); if (h.son.length > 24) h.son.pop();
  this._olay('dolum', { hes: ad, id: id, yon: yon, n: n, f: f, kom: kom, kar: k, no: e ? e.no : 0, tip: e ? e.tip0 || e.tip : 'piyasa' });
  return n;
};
P._acSat = function (ad, p, n, f, kom) { var t = n * f * this.ayar.aciga.teminat; this._para(ad, -t - kom); p.tem += t + n * f; p.mal += n * f - kom; p.n -= n; p.gun = this.d.gun; };
/* hesap şu an n payı f fiyattan işleyebilir mi; işleyebileceği pay */
P._yeter = function (ad, id, yon, n, f) {
  var h = this.d.hes[ad], p = h.poz[id], var0 = p ? p.n : 0, K = 1 + this.ayar.komisyon, para = this._kac(ad), kap;
  if (this.tan[id].enCok && yon === 'al') n = Math.max(0, Math.min(n, this.tan[id].enCok - var0));
  if (yon === 'al') { kap = var0 < 0 ? Math.min(n, -var0) : 0; if (kap >= n) return n; return kap + Math.max(0, Math.min(n - kap, Math.floor((para + 1e-6) / (f * K)))); }
  if (var0 >= n) return n; var0 = Math.max(0, var0);
  if (!h.aciga || this.fonMu(id)) return var0;
  return var0 + Math.max(0, Math.min(n - var0, Math.floor(para / (f * (this.ayar.aciga.teminat + this.ayar.komisyon)))));
};

/* ---------------------------------------------------------------- emirler
   emir(hesap, { id, yon: 'al'|'sat', n, tip, f, tet, yuzde, sure, karAl, zararDur })
     piyasa  hemen, en iyi fiyatlardan; karşılanmayan kısım iptal olur. Borsa kapalıyken açılışı bekler.
     limit   f fiyatından ya da daha iyisinden; sure: 'gun' (akşam düşer) ya da 'iptal' (iptal edilene kadar)
     stop    fiyat tet'e gelince piyasa emrine döner (satışta düşerken, alışta yükselirken)
     izle    en iyi fiyatın yuzde kadar gerisinden gelen stop
     yay     günün kalan adımlarına bölünerek işlenir (büyük emir fiyatı az iter); gün bitince kalanı düşer
   karAl / zararDur: alım dolunca birbirini iptal eden iki satış emri kurulur (biri dolarsa öteki düşer). Sonuç: { ok, no, dolan, neden } */
P.emir = function (ad, o) {
  var h = this.d.hes[ad], c = this.sirket(o.id), fon = this.fonMu(o.id), n = Math.floor(o.n), tip = o.tip || 'piyasa', e, f, S, ben = this;
  function yok(x) { return { ok: false, neden: x, dolan: 0 }; }
  if (!h || !c) return yok('yok'); if (!fon && !c.lis) return yok('liste'); if (!(n > 0)) return yok('adet'); if (o.yon !== 'al' && o.yon !== 'sat') return yok('yon');
  if (fon && tip !== 'piyasa') return yok('fon'); if (h.emir.length >= 40) return yok('cok');
  if (tip === 'limit') { f = yuv(o.f); if (!(f > 0)) return yok('fiyat'); S = this._sinir(c); if (f < S[0] * 0.6 || f > S[1] * 1.6) return yok('fiyat'); }
  if (tip === 'stop' && !(o.tet > 0)) return yok('fiyat'); if (tip === 'izle' && !(o.yuzde > 0 && o.yuzde < 0.6)) return yok('fiyat');
  if (tip === 'stop' && (o.yon === 'sat' ? o.tet >= c.fiyat : o.tet <= c.fiyat)) return yok('tetik');
  if (tip !== 'stop' && tip !== 'izle') { var y = this._yeter(ad, o.id, o.yon, n, tip === 'limit' ? f : fon ? this._fonF(c, o.yon === 'al' ? 1 : -1) : this._sira(c, o.yon === 'al' ? 1 : -1, 1).length ? this._sira(c, o.yon === 'al' ? 1 : -1, 3)[0].f : c.fiyat); if (y < 1) return yok(o.yon === 'al' ? 'para' : 'hisse'); if (tip === 'piyasa') n = Math.min(n, y); else if (y < n) return yok(o.yon === 'al' ? 'para' : 'hisse'); }
  else if (o.yon === 'sat' && !h.aciga && !(h.poz[o.id] && h.poz[o.id].n >= n)) return yok('hisse');
  e = { no: this.d.no++, id: o.id, yon: o.yon, tip: tip, n: n, dol: 0, f: f || 0, tet: tip === 'stop' ? yuv(o.tet) : 0, yz: tip === 'izle' ? o.yuzde : 0, sure: o.sure === 'iptal' || tip === 'stop' || tip === 'izle' ? 'iptal' : 'gun', gun: this.d.gun, es: 0 };
  if (o.karAl) e.ka = yuv(o.karAl); if (o.zararDur) e.zd = yuv(o.zararDur);
  if (tip === 'izle') { e.uc = c.fiyat; e.tet = this._izTet(e); }
  if (tip === 'piyasa') {
    if (this.d.acik && !c.dur || fon) { n = this._vur(ad, c, e); this._ikili(ad, e); for (S in this.d.hes) this._temizle(S); return n ? { ok: true, no: e.no, dolan: n } : yok('defter'); }
    h.emir.push(e); return { ok: true, no: e.no, dolan: 0, bekler: true };
  }
  h.emir.push(e);
  if (tip === 'limit' && this.d.acik && !c.dur) this._karsi(ad, c, e);
  for (S in this.d.hes) this._temizle(S); return { ok: true, no: e.no, dolan: e.dol, bekler: e.dol < e.n };
};
P._izTet = function (e) { return yuv(e.uc * (1 + (e.yon === 'sat' ? -e.yz : e.yz))); };
P.iptal = function (ad, no) { var h = this.d.hes[ad], i; for (i = 0; i < h.emir.length; i++) if (h.emir[i].no === no) { var e = h.emir[i], es = e.es; h.emir.splice(i, 1); if (es) h.emir.forEach(function (q) { if (q.no === es) q.es = 0; }); return true; } return false; };
/* piyasa emri: karşı tarafın sırasını yürür */
P._vur = function (ad, c, e, sinir) {
  var fon = this.fonMu(c.id), y = e.yon === 'al' ? 1 : -1, L, i, m, f, top = 0, son = 0;
  if (fon) { f = this._fonF(c, y); m = this._yeter(ad, c.id, e.yon, e.n - e.dol, f); if (m) { this._dol(ad, c.id, e.yon, m, f, e); e.dol += m; } return m; }
  L = this._sira(c, y);
  for (i = 0; i < L.length && e.dol < e.n; i++) {
    f = L[i].f; if (sinir && y * (f - sinir) > 1e-9) break; if (L[i].h === ad) continue;                      /* kendi emriyle eşleşmez */
    m = this._yeter(ad, c.id, e.yon, Math.min(e.n - e.dol, L[i].n, y > 0 && !L[i].e ? Math.max(0, c.halka) : 1e12), f); if (m < 1) break;
    if (L[i].e) { m = this._bekDol(c, L[i], m, 1); if (!m) continue; } else { c.ye[y > 0 ? 0 : 1] += m; c.halka -= y * m; }
    this._dol(ad, c.id, e.yon, m, f, e); e.dol += m; top += m; son = f;
  }
  if (son) this._iz(c, son, top, y);
  return top;
};
P._emirDol = function (ad, e, m, f) {
  this._dol(ad, e.id, e.yon, m, f, e); e.dol += m; if (e.dol >= e.n) this._ikili(ad, e);
  if (e.es) { var L = this.d.hes[ad].emir, i; for (i = 0; i < L.length; i++) if (L[i].no === e.es) { L[i].n -= m; if (L[i].n <= L[i].dol) this.iptal(ad, e.es); break; } }     /* ikilinin öteki yarısı o kadar küçülür */
};
/* defterde bekleyen hesap emrini doldurur; parası ya da payı kalmadıysa emir düşer */
P._bekDol = function (c, q, n, ic) {
  var m = this._yeter(q.h, c.id, q.e.yon, Math.min(n, q.e.n - q.e.dol), q.f); if (m) { this._emirDol(q.h, q.e, m, q.f); if (!ic) c.halka += q.e.yon === 'al' ? -m : m; } else { this.iptal(q.h, q.e.no); this._olay('dustu', { hes: q.h, no: q.e.no, id: c.id, dol: q.e.dol, neden: q.e.yon === 'al' ? 'para' : 'hisse' }); } return m;
};
/* işlem izi: son fiyat, hacim ve kalıcı etki (referans, işlemin gittiği yere doğru kayar) */
P._iz = function (c, f, n, y) { c.fiyat = f; c.hac += n; if (f > c.yuk) c.yuk = f; if (f < c.dus) c.dus = f; if (y) c.ref += (f - c.ref) * 0.45; };
P._karsi = function (ad, c, e) { this._vur(ad, c, e, e.f); if (e.dol) this._ikili(ad, e); };
/* alımla birlikte istenen kâr al + zarar durdur ikilisi */
P._ikili = function (ad, e) {
  if (e.dol < 1 || !(e.ka || e.zd) || e.yon !== 'al') return; var h = this.d.hes[ad], a = null, b = null, n = e.dol, d = this.d;
  if (e.dol < e.n && e.tip === 'limit') return;
  if (e.ka) h.emir.push(a = { no: d.no++, id: e.id, yon: 'sat', tip: 'limit', n: n, dol: 0, f: e.ka, tet: 0, yz: 0, sure: 'iptal', gun: d.gun, es: 0 });
  if (e.zd) h.emir.push(b = { no: d.no++, id: e.id, yon: 'sat', tip: 'stop', n: n, dol: 0, f: 0, tet: e.zd, yz: 0, sure: 'iptal', gun: d.gun, es: 0 });
  if (a && b) { a.es = b.no; b.es = a.no; } e.ka = e.zd = 0;
};
/* otomatik al/sat kuralı: fiyat al'a inince n pay alır, sat'a çıkınca satar, istenirse baştan başlar.
   kural(hesap, { id, n, al, sat, zd, tekrar }): al ya da sat boş bırakılabilir (yalnız al / elindekini sat); zd: bu fiyatın altında sat ve dur */
P.kural = function (ad, o) {
  var h = this.d.hes[ad], c = this.sirket(o.id), n = Math.floor(o.n), al = o.al > 0 ? yuv(o.al) : 0, sat = o.sat > 0 ? yuv(o.sat) : 0, zd = o.zd > 0 ? yuv(o.zd) : 0, q;
  if (!h || !c || this.fonMu(o.id) || !c.lis) return { ok: false, neden: 'yok' }; if (!(n > 0)) return { ok: false, neden: 'adet' }; if (!al && !sat || al && sat && sat <= al * (1 + 2 * this.ayar.komisyon) || zd && zd >= (al || c.fiyat)) return { ok: false, neden: 'fiyat' };
  h.kur = h.kur || []; if (h.kur.length >= 12) return { ok: false, neden: 'cok' }; if (!al && !(h.poz[o.id] && h.poz[o.id].n >= n)) return { ok: false, neden: 'hisse' };
  h.kur.push(q = { no: this.d.no++, id: o.id, n: n, al: al, sat: sat, zd: zd, tek: o.tekrar && al && sat ? 1 : 0, el: al ? 0 : n, mal: 0, tur: 0, kar: 0, acik: 1 }); return { ok: true, no: q.no };
};
P.kuralSil = function (ad, no) { var h = this.d.hes[ad], i; for (i = 0; i < (h.kur || []).length; i++) if (h.kur[i].no === no) { h.kur.splice(i, 1); return true; } return false; };
P.kuralAc = function (ad, no, ac) { var h = this.d.hes[ad], i; for (i = 0; i < (h.kur || []).length; i++) if (h.kur[i].no === no) { h.kur[i].acik = ac ? 1 : 0; return true; } return false; };
P._kurallar = function (c) {
  var d = this.d, h, L, i, q, m, b, ben = this, f = c.fiyat, ver = function (yon, n, sinir) { var e = { no: q.no, yon: yon, tip: 'kural', n: n, dol: 0 }, g = d.hes[h].gk, p = d.hes[h].poz[c.id], m0 = p ? p.mal : 0; ben._vur(h, c, e, sinir); p = d.hes[h].poz[c.id]; e.mal = (p ? p.mal : 0) - m0; e.kar = d.hes[h].gk - g; return e; };
  for (h in d.hes) { L = d.hes[h].kur; if (!L || !L.length) continue;
    for (i = L.length - 1; i >= 0; i--) { q = L[i]; if (q.id !== c.id || !q.acik) continue; b = d.hes[h].poz[c.id]; if (q.el && (!b || b.n < q.el)) q.el = Math.max(0, b ? b.n : 0);     /* oyuncu elden sattıysa */
      if (q.el && q.zd && f <= q.zd) { m = ver('sat', q.el, 0); q.el -= m.dol; q.kar += m.kar; if (!q.el) { this._olay('kural', { hes: h, id: c.id, no: q.no, ne: 'zarar', kar: q.kar }); L.splice(i, 1); } }
      else if (q.el && q.sat && f >= q.sat) { m = ver('sat', q.el, q.sat); q.el -= m.dol; q.kar += m.kar; if (!q.el) { q.tur++; this._olay('kural', { hes: h, id: c.id, no: q.no, ne: 'sat', kar: m.kar }); q.dol = 0; if (!q.tek) L.splice(i, 1); } }
      else if (q.al && f <= q.al && (q.dol || 0) < q.n && !(q.tur && !q.tek)) { m = ver('al', q.n - (q.dol || 0), q.al); if (m.dol) { q.dol = (q.dol || 0) + m.dol; q.el += m.dol; this._olay('kural', { hes: h, id: c.id, no: q.no, ne: 'al', n: m.dol, f: f }); if (!q.sat && q.dol >= q.n) L.splice(i, 1); } }
    } }
};
P._yay = function (c) {
  var d = this.d, h, L, i, e, k, m; for (h in d.hes) {
    L = d.hes[h].emir.filter(function (q) { return q.tip === 'yay' && q.id === c.id; });
    for (i = 0; i < L.length; i++) { e = L[i]; k = Math.ceil((e.n - e.dol) / Math.max(1, this.ayar.adim - d.adim + 1)); m = { no: e.no, yon: e.yon, tip: 'yay', n: k, dol: 0 }; this._vur(h, c, m); e.dol += m.dol; if (!m.dol && this._yeter(h, c.id, e.yon, 1, c.fiyat) < 1) this.iptal(h, e.no); }
    this._temizle(h);
  }
};
P._temizle = function (ad) { var h = this.d.hes[ad], p = h.poz; h.emir = h.emir.filter(function (e) { return e.dol < e.n; }); };
/* durdurma emirleri: fiyat değdiyse piyasa emrine döner */
P._stoplar = function (c) {
  var d = this.d, h, i, L, e, m, ben = this;
  for (h in d.hes) {
    L = d.hes[h].emir.filter(function (q) { return q.id === c.id && (q.tip === 'stop' || q.tip === 'izle'); });
    for (i = 0; i < L.length; i++) {
      e = L[i];
      if (e.tip === 'izle') { if (e.yon === 'sat' ? c.fiyat > e.uc : c.fiyat < e.uc) { e.uc = c.fiyat; e.tet = ben._izTet(e); } }
      if (e.yon === 'sat' ? c.fiyat > e.tet : c.fiyat < e.tet) continue;
      ben._olay('tetik', { hes: h, id: c.id, no: e.no, tet: e.tet, f: c.fiyat }); e.tip0 = e.tip; e.tip = 'piyasa'; if (e.es) { ben.iptal(h, e.es); e.es = 0; }
      m = ben._vur(h, c, e); if (e.dol < e.n && m) e.n = e.dol; else if (!m) { ben.iptal(h, e.no); }
    }
    ben._temizle(h);
  }
};

/* ---------------------------------------------------------------- gün açılışı */
P._sektorSok = function (sek, v, ne) { if (this.d.sek[sek]) this.d.sek[sek].iv += v; };
/* oyundan gelen dış etki (mevsim, fırtına, savaş...): guc ±0.10 gibi; yüzde olarak sektörün ya da şirketin beklentisine işler */
P.etki = function (o) { var ben = this; this.d.co.forEach(function (c) { var s = ben.tan[c.id]; if (o.id ? c.id === o.id : !o.sek || s.sek === o.sek) { c.gkar *= 1 + o.guc * 0.6; c.tah *= 1 + o.guc * 0.6; c.ilgi = kis(c.ilgi + o.guc * 0.4, -0.25, 0.25); } }); if (o.haber) this._haberYaz({ id: o.haber, sek: o.sek || null, co: o.id ? [o.id] : null, guc: o.guc }); };
/* oyundan verilen düzenli iş (günlük ciro): marjı kadarı şirketin kazancına girer, iş bitince çıkar. Tek müşteri kazancı en çok %6 oynatır */
P.isVer = function (id, gunluk) { var c = this.sirket(id), e, y, f; if (!c || !this.tan[id]) return 0; e = c.isk || 0; y = Math.min(Math.max(0, gunluk) * this.ayar.ceyrek * c.marj * 0.25, Math.max(0, c.gkar - e) * 0.06); y = Math.round(y); f = y - e; if (!f) return y; c.isk = y; c.gkar = Math.max(1, c.gkar + f); c.tah = Math.max(1, c.tah + f * 0.5); c.ilgi = kis(c.ilgi + (f > 0 ? 0.012 : -0.012), -0.25, 0.25); return y; };
P._haberYaz = function (o) { var ben = this, co = o.co || o.tur === 'eko' && [] || this.d.co.filter(function (c) { return c.lis && (!o.sek || ben.tan[c.id].sek === o.sek); }).map(function (c) { return c.id; }); var h = { gun: this.d.gun, id: o.id, tur: o.tur || 'haber', sek: o.sek || null, co: co, guc: Math.round(o.guc * 1000) / 1000 }; if (o.ek) h.ek = o.ek; this.d.haber.unshift(h); if (this.d.haber.length > this.ayar.haberGec) this.d.haber.pop(); this._olay('haber', { haber: h }); return h; };
P._yarinCek = function () { var ben = this, S = Object.keys(this.d.sek); S.forEach(function (s) { ben.d.sek[s].yarin = 0; }); ben.d.sek[ben._sec(S)].yarin += ben._ar(0.008, 0.03); ben.d.sek[ben._sec(S)].yarin -= ben._ar(0.008, 0.03); };
P._ekonomi = function () {
  var d = this.d, e = d.eko, A = this.ayar, E = { genis: [0.9, 0.17, 1.12], normal: [0.1, 0.12, 1], dar: [-0.9, 0.09, 0.9], topar: [0.3, 0.08, 0.95] }, sira = ['genis', 'normal', 'dar', 'topar'], T, s, bk, ye;
  if (--e.kalan <= 0) { e.evre = sira[(sira.indexOf(e.evre) + 1) % 4]; e.kalan = Math.round(this._ar(7, 14)); this._olay('evre', { evre: e.evre }); }
  T = E[e.evre];
  e.talep = kis(e.talep + (T[0] - e.talep) * 0.12 + this._n() * 0.05, -1.4, 1.4); e.yakit = kis(e.yakit + (T[2] - e.yakit) * 0.06 + this._n() * 0.022, 0.6, 1.7);
  e.enf = kis(e.enf + (0.08 + e.talep * 0.035 + (e.yakit - 1) * 0.1 - (e.faiz - 0.12) * 0.25 - e.enf) * 0.08 + this._n() * 0.002, 0.01, 0.3);
  if (d.gun % A.faizAra === 0) {                                               /* faiz kararı: beklenti herkesçe bilinir, sapma fiyatlanır */
    bk = Math.round(e.bek * 200) / 200; ye = Math.round(kis(0.04 + e.enf * (1 + this._ar(-0.08, 0.1)) + this._n() * 0.006, 0.02, 0.4) * 200) / 200;
    ye = Math.round((e.faiz + kis(ye - e.faiz, -0.025, 0.025)) * 200) / 200; s = ye - bk; e.sonF = d.gun; e.onF = e.faiz; e.faiz = ye; e.bek = ye;
    this._haberYaz({ id: '_faiz', tur: 'eko', guc: -s * 2.2, ek: [bk, ye] }); d.co.forEach(function (c) { c.ilgi -= s * 1.2; });
  } else if (d.gun % A.faizAra === A.faizAra >> 1) { bk = e.onE || 0.08; e.sonE = d.gun; s = e.enf - bk; this._haberYaz({ id: '_enf', tur: 'eko', guc: -s * 0.8, ek: [Math.round(bk * 1000) / 1000, Math.round(e.enf * 1000) / 1000] }); e.onE = e.enf; e.bek = kis(0.04 + e.enf, e.faiz - 0.025, e.faiz + 0.025); d.co.forEach(function (c) { c.ilgi -= s * 0.5; }); }
};
P._hal = function (c) {
  var H = HAL[c.hal] || HAL.sakin, k = this.ayar.hal; if (!k) { c.duy = 0; return; }
  if (this.d.gun >= c.halS) { c.hal = this._sec(H[3]); H = HAL[c.hal]; c.halS = this.d.gun + Math.round(this._ar(H[0][0], H[0][1])); this._olay('hal', { id: c.id, hal: c.hal }); }
  c.duy = kis(H[1] ? c.duy + H[1] * k * this._ar(0.5, 1.5) : c.duy * 0.72, -0.18, 0.18);
};
P._temel = function (c) {                                                       /* şirketin gerçek işi her gün biraz değişir; piyasa ancak bilançoda öğrenir */
  var S = this._sekT(c), e = this.d.eko, A = this.ayar, q = this.d.sek[this.tan[c.id].sek], r = this._risk(c), dol = Math.log(Math.max(0.05, c.gkar / c.kar0)), g;
  c.buy = kis(c.buy + (0 - c.buy) * 0.02 + this._n() * 0.02, -0.6, 0.8);
  g = A.buyume * (1 + 2 * c.buy) + e.talep * 0.0022 * (S.talep === undefined ? 1 : S.talep) - (e.yakit - 1) * 0.004 * (S.yakit || 0) - (e.faiz - 0.12) * 0.012 * c.borc / Math.max(1, c.oz) + q.iv * 0.10 + this._n() * (0.004 + 0.012 * r);
  g -= dol > 2.6 ? (dol - 2.6) * 0.01 : dol < -1 ? (dol + 1) * 0.02 : 0;        /* sonsuza dek büyümez, dibe vuran toparlanır */
  c.gkar *= Math.exp(g); c.tah *= Math.exp(A.buyume + (Math.log(c.gkar / c.tah) - A.buyume) * 0.045);          /* bilgi yavaş yavaş sızar */
};
P._bilanco = function (c) {
  var A = this.ayar, bek = c.tah, ger = c.gkar, s = ger / Math.max(1e-9, bek) - 1, s0 = this.tan[c.id], t, od;
  od = s0.div === undefined ? 1 : s0.div; c.son.unshift([this.d.gun, Math.round(bek), Math.round(ger)]); if (c.son.length > 6) c.son.pop();
  c.marj = kis(c.marj * Math.exp(s * 0.4), 0.01, 0.6); c.ciro = ger / c.marj; c.kar = ger; c.tah = ger; c.rap = this.d.gun + A.ceyrek;
  t = ger * A.dagitim * od; if (c.borc > c.oz * 1.4) t *= 0.4; c.oz += ger - t; c.borc = Math.max(0, c.borc * (1 + this._n() * 0.05) - (ger - t) * 0.25);
  if (t / c.adet >= 0.01) { c.tem = Math.round(t / c.adet * 100) / 100; c.temG = this.d.gun + A.temettuGun; }
  c.ilgi = kis(c.ilgi + s * 0.35, -0.25, 0.25);
  var hh = this._haberYaz({ id: s >= 0.03 ? '_bilU' : s <= -0.03 ? '_bilD' : '_bilN', tur: 'bilanco', co: [c.id], guc: s * 0.75, ek: [Math.round(bek), Math.round(ger), c.tem && c.temG > this.d.gun ? c.tem : 0] }); this._analist(c); return hh;
};
P._analist = function (c) { var v = this._gercek(c) * Math.exp(this._n() * 0.05) * 0.7 + this._deger(c, c.tah) * 0.3, x = v / c.fiyat - 1; c.hed = yuv(v); c.oner = x > 0.09 ? 1 : x < -0.09 ? -1 : 0; };
P._sermaye = function (c) {                                                    /* bölünme, bedelli artırım, geri alım */
  var A = this.ayar, r = this._r(), ben = this, h, k, x, f, d = this.d;
  if (c.fiyat > A.bolunme) { this.bol(c.id, 2); return; }
  if (r < 0.006 && c.borc > c.oz * 0.9 && !c.bed) {                             /* bedelli: ortaklara indirimli yeni pay hakkı */
    x = 0.2; f = yuv(c.fiyat * 0.6); c.bed = { oran: x, f: f, son: d.gun + 2 };
    for (h in d.hes) { k = d.hes[h].poz[c.id]; if (k && k.n >= 5) d.hes[h].hak.push({ id: c.id, n: Math.floor(k.n * x), f: f, son: d.gun + 2 }); }
    this._haberYaz({ id: '_bedelli', tur: 'sermaye', co: [c.id], guc: -0.03, ek: [x, f, d.gun + 2] }); this._olay('bedelli', { id: c.id, f: f, oran: x });
  } else if (r > 0.994 && c.oz > c.borc * 2.5 && c.halka > c.adet * 0.15) { k = Math.round(c.halka * this._ar(0.02, 0.05)); c.halka -= k; c.adet -= k; c.oz -= k * c.fiyat; c.oz = Math.max(c.oz, c.adet * c.fiyat * 0.2); c.ilgi += 0.02; this._haberYaz({ id: '_gerial', tur: 'sermaye', co: [c.id], guc: 0.03, ek: [k] }); }
};
/* var olan bir kayıttan ya da oyundan şirketi kur: { fiyat, adet, halka (pay sayısı), onceki, gecmis: [kapanışlar] } */
P.degistir = function (id, o) {
  var c = this.sirket(id), s = {}, t = this.tan[id], k, y; if (!c || this.fonMu(id)) return c; for (k in t) s[k] = t[k]; s.arz = false; if (o.fiyat > 0) s.fiyat = o.fiyat; if (o.adet > 0) s.adet = o.adet; y = this._sirket(s, t._i); for (k in y) if (k !== 'rap') c[k] = y[k];
  if (o.halka >= 0) c.halka = Math.round(o.halka); if (o.onceki > 0) c.onceki = o.onceki; if (Array.isArray(o.gecmis)) c.mum = o.gecmis.filter(function (v) { return v > 0; }).slice(-this.ayar.gecmis).map(function (v) { return [v, v, v, v, 0]; }); return c;
};
/* oyun sürerken yeni şirket (girişim, birleşme...): tanım veri.sirketler satırıyla aynı; kayda da yazılır */
P.sirketEkle = function (t) {
  if (this.sirket(t.id)) return this.sirket(t.id); var c; t = kopya(t); t.arz = false; t._i = 500 + this.d.ek.length; this.tan[t.id] = t; this.d.ek.push(t); c = this._sirket(t, t._i); c.rap = this.d.gun + this.ayar.ceyrek; if (this.d.acik) c.gun = [c.fiyat, c.fiyat]; this.d.co.push(c); this._olay('yeni', { id: t.id, f: c.fiyat }); return c;
};
/* bedelsiz bölünme: her pay k olur; pozisyonlar, emirler ve geçmiş birlikte ölçeklenir */
P.bol = function (id, k) {
  var c = this.sirket(id), h, p, y = function (v) { return Math.round(v / k * 100) / 100; };
  ['fiyat', 'ref', 'onceki', 'acilis', 'yuk', 'dus', 'dref', 'hed', 'dg', 'tem', 'sonT'].forEach(function (q) { c[q] = y(c[q]); }); c.gun = c.gun.map(y); c.mum = c.mum.map(function (m) { return [y(m[0]), y(m[1]), y(m[2]), y(m[3]), m[4] * k]; });
  c.adet *= k; c.halka *= k; for (h in this.d.hes) { p = this.d.hes[h].poz[id]; if (p) p.n *= k; this.d.hes[h].emir.forEach(function (e) { if (e.id === id) { e.n *= k; e.dol *= k; e.f = e.f ? yuv(e.f / k) : 0; e.tet = e.tet ? yuv(e.tet / k) : 0; if (e.uc) e.uc /= k; if (e.ka) e.ka = yuv(e.ka / k); if (e.zd) e.zd = yuv(e.zd / k); } }); this.d.hes[h].hak.forEach(function (q) { if (q.id === id) { q.n *= k; q.f = y(q.f); } }); (this.d.hes[h].kur || []).forEach(function (q) { if (q.id === id) { ['n', 'el', 'dol'].forEach(function (z) { if (q[z]) q[z] *= k; }); ['al', 'sat', 'zd'].forEach(function (z) { if (q[z]) q[z] = yuv(q[z] / k); }); } }); p = (this.d.hes[h].rap || {})[id]; if (p) { p.alt = y(p.alt); p.ust = y(p.ust); } }
  if (c.bed) c.bed.f = y(c.bed.f); this._haberYaz({ id: '_bol', tur: 'sermaye', co: [id], guc: 0, ek: [k] }); this._olay('bolunme', { id: id, k: k });
};
/* bedelli hakkını kullan (öde, yeni payı al). Kullanılmayan hak son gün piyasa değerinden satılır */
P.hakKullan = function (ad, id) { var h = this.d.hes[ad], i, q, p; for (i = 0; i < h.hak.length; i++) if (h.hak[i].id === id) { q = h.hak[i]; if (this._kac(ad) < q.n * q.f) return false; this._para(ad, -q.n * q.f); p = this._poz(ad, id); p.n += q.n; p.mal += q.n * q.f; h.hak.splice(i, 1); this._olay('hak', { hes: ad, id: id, n: q.n, f: q.f }); return true; } return false; };
P._bedelliBit = function (c) {
  var d = this.d, b = c.bed, h, i, L, v, yeni, ben = this; if (!b || d.gun < b.son) return;
  for (h in d.hes) { L = d.hes[h].hak; for (i = L.length - 1; i >= 0; i--) if (L[i].id === c.id) { v = Math.max(0, L[i].n * (c.fiyat - b.f) / (1 + b.oran)); this._para(h, v); this._olay('hakSat', { hes: h, id: c.id, n: L[i].n, v: v }); L.splice(i, 1); } }
  yeni = Math.round(c.adet * b.oran); var ef = (c.adet * c.fiyat + yeni * b.f) / (c.adet + yeni) / c.fiyat; c.borc = Math.max(0, c.borc - yeni * b.f); c.oz += yeni * b.f * 0.6; c.adet += yeni; c.halka += Math.round(yeni * 0.8); c.bed = null; this._kay(c, ef);
};
/* fiyatı işlem olmadan kaydırır (temettü hak günü, bedelli): önceki kapanış ve grafik tabanı da kayar */
P._kay = function (c, k) { c.fiyat = yuv(c.fiyat * k); c.ref = c.fiyat; c.onceki = yuv(c.onceki * k); c.dref = c.fiyat; };
P._temettu = function (c) {
  var d = this.d, h, p, v, t; if (!c.tem || c.temG !== d.gun) return; t = c.tem; c.tem = 0; c.sonT = t;
  for (h in d.hes) { p = d.hes[h].poz[c.id]; if (!p || !p.n) continue; v = p.n * t; if (p.n > 0) { this._para(h, v); d.hes[h].tem += v; } else p.tem += v, p.mal += v; this._olay('temettu', { hes: h, id: c.id, n: p.n, v: v, t: t }); }
  this._kay(c, Math.max(0.5, 1 - t / c.fiyat)); c.sonTG = d.gun;
};
/* ---- halka arz: talep toplama → dağıtım → ilk işlem günü */
P._arz = function () {
  var d = this.d, A = this.ayar, ben = this, a = d.arz, c, L, h, v, kat, al;
  if (a && d.gun >= a.son) {
    c = this.sirket(a.id); kat = a.kat;
    for (h in d.hes) { if (!a.tlp[h]) continue; al = Math.min(a.tlp[h], Math.max(Math.min(a.tlp[h], 5), Math.floor(a.tlp[h] / Math.max(1, kat / (a.onc && a.onc[h] || 1))))); this._para(h, (a.tlp[h] - al) * a.f); var p = this._poz(h, a.id); p.n += al; p.mal += al * a.f; c.halka -= al; this._olay('arzPay', { hes: h, id: a.id, iste: a.tlp[h], n: al, f: a.f, iade: (a.tlp[h] - al) * a.f }); }
    c.lis = 1; c.fiyat = c.ref = c.onceki = c.acilis = c.yuk = c.dus = c.dref = c.dg = a.f; c.gun = [a.f]; c.mum = []; c.ilgi = kis(Math.log(Math.max(0.3, kat)) * 0.05, -0.08, 0.12); c.rap = d.gun + A.ceyrek; c.tah = c.gkar;
    this._haberYaz({ id: '_arzIlk', tur: 'arz', co: [a.id], guc: 0.0, ek: [a.f, Math.round(kat * 10) / 10] }); d.arz = null; d.arzSon = d.gun; return;
  }
  if (a) return; L = this.veri.sirketler.filter(function (s) { return s.arz && !ben.sirket(s.id).lis; }); if (!L.length || d.gun - d.arzSon < A.arzAra) return;
  c = this.sirket(L[0].id); v = this._gercek(c); a = d.arz = { id: c.id, f: yuv(v * this._ar(0.82, 1.06)), son: d.gun + A.arzGun, tlp: {}, kat: 1 }; a.kat = Math.max(0.6, Math.round(Math.exp((v / a.f - 0.98) * 9 + this._n() * 0.35 + d.eko.talep * 0.3) * 10) / 10);
  this._haberYaz({ id: '_arz', tur: 'arz', co: [c.id], guc: 0, ek: [a.f, a.son] });
};
/* oncelik: 1 herkesle eşit, 2 iki kat pay (şirketle arası iyi olana) */
P.arzTalep = function (ad, n, oncelik) { var a = this.d.arz, c; n = Math.floor(n); if (a && oncelik > 1) (a.onc = a.onc || {})[ad] = oncelik; if (!a || !(n > 0) || this.d.gun >= a.son) return false; c = this.sirket(a.id); n = Math.min(n, Math.floor(c.adet * 0.05) - (a.tlp[ad] || 0)); if (n < 1 || this._kac(ad) < n * a.f) return false; this._para(ad, -n * a.f); a.tlp[ad] = (a.tlp[ad] || 0) + n; return n; };

P.gunAc = function () {
  var d = this.d, A = this.ayar, ben = this, i, c, n, H, x, L, v, gap, h; if (d.acik) return this;
  d.acik = 1; d.adim = 0;
  this._ekonomi();
  Object.keys(d.sek).forEach(function (s) { var q = d.sek[s]; q.iv = q.yarin; }); this._yarinCek();
  L = d.co.filter(function (q) { return q.lis; });
  /* dünkü söylentilerin sonucu */
  d.bekleyen = d.bekleyen.filter(function (b) { if (b.gun > d.gun) return true; b.co.forEach(function (id) { var c1 = ben.sirket(id); if (b.dog) { c1.gkar *= 1 + b.guc * 0.7; c1.tah *= 1 + b.guc * 0.7; c1.ilgi += b.guc * 0.15; } else c1.ilgi -= b.guc * 0.75; }); ben._haberYaz({ id: b.id, tur: b.dog ? 'dogru' : 'yalan', co: b.co, guc: b.dog ? b.guc * 0.4 : -b.guc * 0.6 }); return false; });
  /* haberler */
  n = this.veri.haberler && this.veri.haberler.length ? Math.round(this._ar(A.haber[0] - 0.49, A.haber[1] + 0.49)) : 0;
  for (i = 0; i < n; i++) {
    H = this._sec(this.veri.haberler); L = H.sek ? d.co.filter(function (q) { return q.lis && ben.tan[q.id].sek === H.sek; }) : [this._sec(d.co.filter(function (q) { return q.lis; }))]; if (!L.length) continue;
    x = this._ar(H.lo, H.hi) / 100;
    if (!H.sek && this._r() < A.soylenti && Math.abs(x) > 0.03) { d.bekleyen.push({ gun: d.gun + 1, id: H.id, co: [L[0].id], guc: x, dog: this._r() < A.soylentiDogru ? 1 : 0 }); L[0].ilgi += x * 0.6; this._haberYaz({ id: H.id, tur: 'soylenti', co: [L[0].id], guc: x }); continue; }
    L.forEach(function (q) { q.gkar *= 1 + x * 0.55; q.tah *= 1 + x * 0.55; q.ilgi = kis(q.ilgi + x * 0.45, -0.25, 0.25); }); this._haberYaz({ id: H.id, sek: H.sek || null, co: L.map(function (q) { return q.id; }), guc: x });
  }
  this._arz();
  for (i = 0; i < d.co.length; i++) {
    c = d.co[i]; this._temel(c); if (!c.lis) continue; this._hal(c); c.ilgi = kis(c.ilgi + d.sek[this.tan[c.id].sek].iv * 0.9, -0.25, 0.25);
    if (d.gun >= c.rap) this._bilanco(c); else if ((d.gun + i) % 5 === 0) this._analist(c);
    this._sermaye(c); this._bedelliBit(c); this._temettu(c);
    /* açılış: tek fiyat. Gece birikenin bir kısmı açılışta fiyata girer */
    v = this._deger(c, c.tah) * Math.exp(c.ilgi + c.duy); x = Math.log(v / c.fiyat); gap = kis(x * 0.42 + this._n() * this._oyn(c) * 0.22 * A.oynaklik, -A.marj * 0.8, A.marj * 0.8);
    c.ye = [0, 0]; c.yuk = 0; c.dus = 1e12; c.hac = 0; c.tk = [0, 0, 0]; c.dur = 0; this._tekFiyat(c, kis(yuv(c.fiyat * Math.exp(gap)), this._sinir(c)[0], this._sinir(c)[1])); c.acilis = c.fiyat; c.dref = c.fiyat; c.gun = [c.onceki, c.fiyat];
  }
  d.fon.forEach(function (f) { f.gun = [f.onceki]; }); this._endeks(true); d.fon.forEach(function (f) { f.acilis = f.fiyat; f.gun.push(f.fiyat); });
  for (h in d.hes) this._fonEmir(h);
  this._olay('acilis', {}); return this;
};
P._fonEmir = function (h) { var ben = this, H = this.d.hes[h]; H.emir.slice().forEach(function (e) { if (ben.fonMu(e.id)) { ben._vur(h, ben.sirket(e.id), e); if (!e.dol) ben.iptal(h, e.no); else e.n = e.dol; } }); this._temizle(h); };
/* tek fiyat eşleşmesi (açılış ve devre kesici sonrası): kesişen bütün emirler aynı fiyattan */
P._tekFiyat = function (c, f) {
  var d = this.d, h, L, i, e, m, ben = this, al = 0;
  c.ref = f; c.ye = [0, 0]; this._iz(c, f, Math.round(c.halka * 0.006 * (0.5 + karma(d.gun, this.tan[c.id]._i, 9))), 0);
  for (h in d.hes) {
    L = d.hes[h].emir.filter(function (q) { return q.id === c.id && (q.tip === 'piyasa' || q.tip === 'limit' && (q.yon === 'al' ? q.f >= f : q.f <= f)); });
    for (i = 0; i < L.length; i++) { e = L[i]; if (e.dol >= e.n || d.hes[h].emir.indexOf(e) < 0) continue; m = this._yeter(h, c.id, e.yon, Math.min(e.n - e.dol, Math.max(1, Math.round(c.halka * 0.03))), f); if (m) { c.halka += e.yon === 'al' ? -m : m; al += e.yon === 'al' ? m : -m; this._emirDol(h, e, m, f); } if (e.tip === 'piyasa' && e.dol < e.n) { if (e.dol) { e.n = e.dol; this._ikili(h, e); } else this.iptal(h, e.no); } }
    this._temizle(h);
  }
  if (al) c.ref *= 1 + kis(al / Math.max(1, c.halka) * 0.6, -0.03, 0.03); this._stoplar(c);
};

/* ---------------------------------------------------------------- sürekli işlem */
P.adimAt = function (kac) {
  var d = this.d, A = this.ayar; kac = kac || 1;
  while (kac-- > 0 && d.acik && d.adim < A.adim) { d.adim++; this._adim(); if (d.adim >= A.adim) break; }
  return this;
};
P._adim = function () {
  var d = this.d, A = this.ayar, ben = this, kk = 1 / Math.sqrt(A.adim), zg = this._n(), zs = {}, i, c, x, m, o, z, y, S, v, b, f, L, k, q, hac, w, once;
  Object.keys(d.sek).forEach(function (s) { zs[s] = ben._n(); });
  for (i = 0; i < d.co.length; i++) {
    c = d.co[i]; if (!c.lis) continue; once = c.fiyat;
    if (c.dur > 0) { if (--c.dur === 0) { v = this._deger(c, c.tah) * Math.exp(c.ilgi + c.duy); S = this._sinir(c); this._tekFiyat(c, kis(yuv(c.ref * Math.exp(kis(Math.log(v / c.ref) * 0.3, -0.05, 0.05))), S[0], S[1])); c.dref = c.fiyat; this._olay('devam', { id: c.id, f: c.fiyat }); } c.gun.push(c.fiyat); continue; }
    c.ye = [0, 0]; o = this._oyn(c) * A.oynaklik; b = this.tan[c.id].beta === undefined ? 0.4 : this.tan[c.id].beta * 0.4;
    v = this._deger(c, c.tah) * Math.exp(c.ilgi + c.duy); x = Math.log(v / c.ref);
    /* üç yatırımcı kümesi: fonlar değere bakar, küçük yatırımcı hareketin peşinden gider, yabancı piyasanın genel havasına göre girer çıkar */
    w = [x * 0.055, kis(Math.log(c.ref / c.dg) * 0.012, -0.004, 0.004), o * kk * (b * zg + 0.35 * zs[this.tan[c.id].sek])]; z = o * kk * 0.85 * this._n(); m = kis(w[0] + w[1] + w[2] + z, -0.035, 0.035);
    for (k = 0; k < 3; k++) c.tk[k] += w[k] + z * [0.15, 0.6, 0.25][k];
    y = m >= 0 ? 1 : -1; S = this._sinir(c); f = kis(yuv(c.ref * Math.exp(m), y > 0 ? -1 : 1), S[0], S[1]);
    /* akış karşı tarafın sırasını f'ye kadar yer; araya giren hesap emirleri de dolar */
    L = this._sira(c, y); hac = 0;
    for (k = 0; k < L.length && y * (f - L[k].f) >= -1e-9; k++) { q = L[k]; if (q.h) hac += this._bekDol(c, q, q.n); else hac += q.n; }
    /* iki yönlü küçük işlemler: en iyi fiyatta bekleyen hesap emri sıranın gerisinden payını alır */
    v = Math.round(c.halka * A.derinlik * this._ar(0.2, 1.1)); hac += v; this._kucuk(c, 1, v >> 1); this._kucuk(c, -1, v >> 1);
    this._iz(c, f, hac, 0); c.ref = f; c.dg += (f - c.dg) * 0.02;
    for (k in d.hes) this._temizle(k);
    this._yay(c);
    this._stoplar(c); this._kurallar(c);
    if (Math.abs(c.fiyat / c.dref - 1) >= A.devre) { c.dur = A.devreAdim; c.dref = c.fiyat; this._olay('devre', { id: c.id, f: c.fiyat, yon: c.fiyat > c.onceki ? 1 : -1 }); }
    c.gun.push(c.fiyat);
  }
  this._endeks(false);
};
P._kucuk = function (c, yon, n) { var L = this._sira(c, yon, 3), k = 0, m, q; while (n > 0 && k < L.length && k < 4) { q = L[k++]; m = Math.min(n, q.n); if (q.h) this._bekDol(c, q, m); n -= m; } };
/* endeksler: halka açık piyasa değeriyle ağırlıklı; tg temettüyü de sayar (fonun değeri oradan yürür) */
P._endeks = function (acilis) {
  var d = this.d, ben = this, T = 0, T0 = 0, S = {}, tm = 0, e = d.end, onc, r;
  d.co.forEach(function (c) { if (!c.lis) return; var w = c.adet, s = ben.tan[c.id].sek; T += w * c.fiyat; T0 += w * c.onceki; S[s] = S[s] || [0, 0]; S[s][0] += w * c.fiyat; S[s][1] += w * c.onceki; if (acilis && c.sonTG === d.gun) tm += w * c.sonT; });
  onc = e.deger; e.deger = Math.round(e.onceki * T / Math.max(1, T0) * 100) / 100; if (!acilis || e.gun.length < 2) { }
  if (acilis) e.gun = [e.onceki, e.deger]; else e.gun.push(e.deger);
  Object.keys(S).forEach(function (s) { var q = d.sek[s]; q.deger = Math.round(q.onceki * S[s][0] / Math.max(1, S[s][1]) * 100) / 100; });
  r = e.deger / onc * (tm ? 1 + tm / T0 : 1); e.tg *= r;
  d.fon.forEach(function (f) { var t = ben.tan[f.id], x = r; if (t.sek) { x = d.sek[t.sek].deger / (f._s || d.sek[t.sek].onceki); f._s = d.sek[t.sek].deger; } f.ham = (f.ham || f.fiyat) * x * (1 - (t.ucret === undefined ? 0.001 : t.ucret) / A_(ben)); f.fiyat = Math.round(f.ham * 100) / 100; if (!acilis) f.gun.push(f.fiyat); });
};
function A_(b) { return b.ayar.adim + 1; }

/* ---------------------------------------------------------------- kapanış */
P.gunKapat = function () {
  var d = this.d, A = this.ayar, ben = this, h, id, p, c, v, u, ek = [];
  if (!d.acik) this.gunAc(); this.adimAt(A.adim - d.adim);
  d.co.forEach(function (c) { if (!c.lis) { c.ilgi *= 0.6; return; } c.mum.push([c.acilis, c.yuk, c.dus, c.fiyat, c.hac]); if (c.mum.length > A.gecmis) c.mum.shift(); c.onceki = c.fiyat; c.ilgi *= 0.62; c.dur = 0; });
  d.fon.forEach(function (f) { f.gecmis.push(f.fiyat); if (f.gecmis.length > A.gecmis) f.gecmis.shift(); f.onceki = f.fiyat; delete f._s; });
  d.end.gecmis.push(d.end.deger); if (d.end.gecmis.length > A.gecmis) d.end.gecmis.shift(); d.end.onceki = d.end.deger;
  Object.keys(d.sek).forEach(function (s) { var q = d.sek[s]; q.onceki = q.deger; q.gecmis.push(q.deger); while (q.gecmis.length > A.sekGec) q.gecmis.shift(); });
  d.acik = 0;
  for (h in d.hes) {
    d.hes[h].emir = d.hes[h].emir.filter(function (e) { if (e.sure === 'gun') { if (e.dol && (e.ka || e.zd)) ek.push([h, e]); ben._olay('dustu', { hes: h, no: e.no, id: e.id, dol: e.dol }); return false; } return true; }); ek.forEach(function (q) { q[1].n = q[1].dol; ben._ikili(q[0], q[1]); }); ek.length = 0;
    for (id in d.hes[h].poz) {                                                /* açığa satış: günlük ücret ve teminat tamamlama */
      p = d.hes[h].poz[id]; if (p.n >= 0) continue; c = this.sirket(id); u = -p.n * c.fiyat * A.aciga.ucret; this._para(h, -u); p.mal -= u;
      v = p.tem + p.n * c.fiyat; if (v < -p.n * c.fiyat * A.aciga.cagri) { this._olay('teminat', { hes: h, id: id, n: -p.n }); this._zorla(h, c, -p.n); }
    }
  }
  this._olay('kapanis', { endeks: d.end.deger, fark: d.end.gecmis.length > 1 ? d.end.deger / d.end.gecmis[d.end.gecmis.length - 2] - 1 : 0 }); d.gun++; return this;
};
P._zorla = function (h, c, n) { var L = this._sira(c, 1), i, m, f; for (i = 0; i < 40 && n > 0; i++) { f = L[i] ? L[i].f : yuv(c.fiyat * 1.03); if (L[i] && L[i].h) continue; m = Math.min(n, L[i] ? L[i].n : n); this._dol(h, c.id, 'al', m, f); c.halka -= m; n -= m; } };
P.gunIleri = function (k) { k = k || 1; while (k-- > 0) this.gunKapat(); return this; };

/* ---------------------------------------------------------------- bilgi ekranları için */
P.portfoy = function (ad) { var h = this.d.hes[ad], o = { deger: 0, maliyet: 0, liste: [] }, id, p, c, v; for (id in h.poz) { p = h.poz[id]; c = this.sirket(id); v = p.n >= 0 ? p.n * c.fiyat : p.tem + p.n * c.fiyat; o.deger += v; o.maliyet += p.n >= 0 ? p.mal : p.tem - (p.mal); o.liste.push({ id: id, n: p.n, ort: Math.abs(p.mal / p.n), deger: v, kar: p.n >= 0 ? v - p.mal : p.mal + p.n * c.fiyat, gun: p.n * (c.fiyat - c.onceki) }); } return o; };
/* parayla açılan analist raporu: ruh hali, ne kadar süreceği, değer aralığı ve sıradaki bilançonun tahmini (her zaman tutmaz) */
P.raporBedel = function (id) { var c = this.sirket(id); return Math.max(50, Math.round(c.fiyat * c.adet * this.ayar.rapor.bedel / 10) * 10); };
P.raporAl = function (ad, id) {
  var c = this.sirket(id), h = this.d.hes[ad], A = this.ayar.rapor, b, v, s, y; if (!c || this.fonMu(id) || !c.lis) return null; b = this.raporBedel(id); if (this._kac(ad) < b) return null;
  this._para(ad, -b); v = this._gercek(c) * Math.exp(this._n() * 0.02); s = c.gkar / c.tah - 1; y = s > 0.03 ? 1 : s < -0.03 ? -1 : 0; if (this._r() > A.isabet) y = this._sec([1, 0, -1]);
  h.rap = h.rap || {}; return (h.rap[id] = { gun: this.d.gun, son: this.d.gun + A.gun, hal: c.hal, kalan: Math.max(1, Math.round((c.halS - this.d.gun) * this._ar(0.75, 1.25))), alt: yuv(v * 0.95), ust: yuv(v * 1.05), bil: y, bedel: b });
};
P.rapor = function (ad, id) { var h = this.d.hes[ad], q = h && h.rap && h.rap[id]; return q && q.son >= this.d.gun ? q : null; };
/* fiyatı ne itiyor: haber, değer (ucuz mu), beklenti (kâr artışı), ekonomi, eğilim; hepsi -1..1 */
P.neden = function (id) {
  var c = this.sirket(id), e = this.d.eko, S = this._sekT(c), v = this._deger(c, c.tah) * Math.exp((karma(this.d.gun >> 2, this.tan[id]._i, 5) - 0.5) * 0.3);   /* herkese açık bilgi bulanıktır; netini analist raporu verir */
  return { haber: kis(c.ilgi * 12, -1, 1), deger: kis(Math.log(v / c.fiyat) * 6, -1, 1), beklenti: kis(Math.log(c.tah / c.kar) * 6 + c.buy * 0.4, -1, 1),
    ekonomi: kis((e.talep * 0.5 * (S.talep === undefined ? 1 : S.talep) - (e.faiz - 0.12) * 5 * (S.faiz === undefined ? 1 : S.faiz) - (e.yakit - 1) * 1.6 * (S.yakit || 0)) + this.d.sek[this.tan[id].sek].iv * 18, -1, 1), egilim: kis(Math.log(c.fiyat / c.dg) * 10, -1, 1) };
};
P.bilanco = function (id) {
  var c = this.sirket(id), yk = c.kar * 4, pd = c.fiyat * c.adet;
  return { ciro: Math.round(c.ciro), kar: Math.round(c.kar), marj: c.marj, borc: Math.round(c.borc), oz: Math.round(c.oz), hbk: c.kar / c.adet, bekHbk: c.tah / c.adet, bekKar: Math.round(c.tah), pd: pd, fk: yk > 0 ? pd / yk : 0, pddd: pd / Math.max(1, c.oz), borcOran: c.borc / Math.max(1, c.oz), verim: c.sonT ? c.sonT * (40 / this.ayar.ceyrek) / c.fiyat : 0,
    rapor: c.rap, temettu: c.temG >= this.d.gun ? c.tem : 0, temettuGun: c.temG, son: c.son.slice(), hedef: c.hed, oneri: c.oner, takas: this._takas(c) };
};
P._takas = function (c) { var t = Math.abs(c.tk[0]) + Math.abs(c.tk[1]) + Math.abs(c.tk[2]) || 1; return { fon: c.tk[0] / t, kucuk: c.tk[1] / t, yabanci: c.tk[2] / t }; };
/* sağlık 0..100: borç, kârlılık ve gidişattan */
P.saglik = function (id) { var c = this.sirket(id); return Math.round(kis(62 + (c.oz - c.borc) / Math.max(1, c.oz) * 22 + Math.log(Math.max(0.05, c.kar / c.kar0)) * 12 + (c.marj - 0.1) * 60 - 8, 3, 100)); };
/* yaklaşan olaylar: bilanço, temettü, faiz, enflasyon, halka arz */
P.takvim = function (gun) {
  var d = this.d, A = this.ayar, o = [], g, son = d.gun + (gun || 6), b = d.acik ? d.gun + 1 : d.gun;
  for (g = b; g <= son; g++) { if (g % A.faizAra === 0) o.push({ gun: g, tur: 'faiz', bek: d.eko.bek }); if (g % A.faizAra === A.faizAra >> 1) o.push({ gun: g, tur: 'enf', bek: d.eko.onE || 0.08 }); }
  d.co.forEach(function (c) { if (!c.lis) return; if (c.rap >= b && c.rap <= son) o.push({ gun: c.rap, tur: 'bilanco', id: c.id }); if (c.tem && c.temG >= b && c.temG <= son) o.push({ gun: c.temG, tur: 'temettu', id: c.id, v: c.tem }); });
  if (d.arz && d.arz.son >= b) o.push({ gun: d.arz.son, tur: 'arz', id: d.arz.id }); return o.sort(function (x, y) { return x.gun - y.gun; });
};
P.degisim = function (id) { var c = this.sirket(id); return c.onceki ? c.fiyat / c.onceki - 1 : 0; };

/* ---------------------------------------------------------------- kayıt */
/* mumlar kayıtta kısa yazılır: kapanış, sonra açılış/yüksek/düşük farkı (kuruş) ve hacim, 36 tabanında */
function mumYaz(L) { return L.map(function (m) { var c = Math.round(m[3] * 100); return [c, Math.round(m[0] * 100) - c, Math.round(m[1] * 100) - c, c - Math.round(m[2] * 100), Math.round(m[4])].map(function (v) { return v.toString(36); }).join(' '); }).join(','); }
function mumOku(s) { return s ? s.split(',').map(function (q) { var v = q.split(' ').map(function (x) { return parseInt(x, 36); }); return [(v[0] + v[1]) / 100, (v[0] + v[2]) / 100, (v[0] - v[3]) / 100, v[0] / 100, v[4]]; }).filter(function (m) { return m.every(isFinite); }) : []; }
P.kaydet = function () { var d = kopya(this.d); d.co.forEach(function (c) { c.mum = mumYaz(c.mum); c.tk = c.tk.map(function (v) { return Math.round(v * 1e4) / 1e4; }); ['kar', 'kar0', 'ciro', 'gkar', 'tah', 'oz', 'borc'].forEach(function (k) { c[k] = Math.round(c[k] * 100) / 100; }); ['marj', 'buy', 'ilgi', 'dg', 'duy'].forEach(function (k) { c[k] = Math.round(c[k] * 1e5) / 1e5; }); }); return d; };
P._yukle = function (k) {
  this._yeni(1); var ben = this, y = this.d; (Array.isArray(k.ek) ? k.ek : []).forEach(function (t) { if (t && t.id && !ben.tan[t.id] && y.sek[t.sek]) { t = kopya(t); ben.tan[t.id] = t; y.co.push(ben._sirket(t, t._i || 500)); } });
  var d = kopya(k), q, i;
  for (q in y) if (d[q] === undefined || d[q] === null && q !== 'arz' || typeof d[q] !== typeof y[q] && q !== 'arz') d[q] = y[q];
  /* veri sonradan büyüdüyse yeni şirket, sektör ve fonlar eklenir; bozuk satır yenisiyle değişir */
  d.co = y.co.map(function (c) { var e = (Array.isArray(d.co) ? d.co : []).filter(function (z) { return z && z.id === c.id && z.fiyat > 0 && z.adet > 0; })[0], a; if (!e) return c; if (typeof e.mum === 'string') e.mum = mumOku(e.mum); for (a in c) if (e[a] === undefined || typeof e[a] !== typeof c[a] || typeof c[a] === 'number' && !isFinite(e[a])) e[a] = c[a]; return e; });
  d.fon = y.fon.map(function (c) { var e = (Array.isArray(d.fon) ? d.fon : []).filter(function (z) { return z && z.id === c.id && z.fiyat > 0; })[0]; return e || c; });
  for (q in y.sek) if (!d.sek[q]) d.sek[q] = y.sek[q]; for (q in y.eko) if (typeof d.eko[q] !== typeof y.eko[q]) d.eko[q] = y.eko[q];
  for (q in d.hes) { var h = d.hes[q]; if (!h || typeof h !== 'object') { delete d.hes[q]; continue; } h.poz = h.poz || {}; h.emir = Array.isArray(h.emir) ? h.emir : []; h.son = Array.isArray(h.son) ? h.son : []; h.hak = Array.isArray(h.hak) ? h.hak : []; h.kur = Array.isArray(h.kur) ? h.kur.filter(function (e) { return e && ben.tan[e.id] && e.n > 0; }) : []; h.rap = h.rap || {}; ['nakit', 'gk', 'tem', 'kom'].forEach(function (a) { h[a] = +h[a] || 0; }); for (i in h.poz) if (!ben.tan[i] || !(Math.abs(h.poz[i].n) >= 1)) delete h.poz[i]; h.emir = h.emir.filter(function (e) { return e && ben.tan[e.id] && e.n > 0; }); }
  this.d = d; return this;
};

return { surum: '1.1', AYAR: AYAR, HAL: HAL, kur: function (veri, sec) { return new Borsa(veri, sec); }, ac: function (veri, kayit, sec) { sec = sec || {}; sec.kayit = kayit; return new Borsa(veri, sec); }, tik: tik, yuvarla: yuv };
});
