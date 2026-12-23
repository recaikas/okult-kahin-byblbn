/* =====================================================================
   GİRİŞİM MOTORU 1.0 — oyundan bağımsız girişim yatırımı benzetimi (motor.js'in kardeşi; tek başına da çalışır)
   Biri fikriyle gelir (sunum). Kasasına, masrafına, gelirine, kurucusuna ve istediği paraya bakıp girer ya da geçersin.
   Para bitince yeni tur açılır; koymazsan payın küçülür. Çoğu batar, bazısını büyük bir şirket alır, tutan halka arz olur.
   Yapay zeka yok, sabit kurallar; aynı tohum + aynı kararlar = aynı sonuç. Kayıt düz JSON.
     var g = GirisimMotoru.kur({ fikirler: [...], kurucular: [...], ayar: {...} }, { tohum: 7, kayit: null });
     g.kasa = { kac: fn, al: fn, ver: fn };  g.gunIleri({ talep: 0.2 });  g.al() → olaylar
   Olaylar: sunum, gec (sunum süresi doldu), girdi, haber, tur, turBit, batti, satildi, arz
   ===================================================================== */
(function (kok, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else kok.GirisimMotoru = fab(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var AYAR = {
  sunumAra: [2, 5],       /* iki sunum arası gün */
  sunumSon: 2,            /* sunum kaç gün bekler */
  turSon: 2,              /* tur kaç gün açık kalır */
  enCok: 4,               /* aynı anda en çok kaç girişimde pay */
  olcek: 1,               /* bütün para tutarlarını çarpar */
  buyume: 0.055,          /* iyi girişimin günlük gelir büyümesi */
  enTur: 3,               /* bu kadar turdan sonra yeni para bulunmaz */
  arzDeger: 100000, satDeger: 55000
};
/* günlük olaylar: gelir ve masraf çarpanı, kasaya etki (masraf cinsinden), güven */
var OLAY = [
  { id: 'siparis', g: 1.18, w: 1.2 }, { id: 'unlu', g: 1.3, w: 0.5 }, { id: 'iade', g: 0.86, w: 1 }, { id: 'ariza', k: -2.5, w: 1 }, { id: 'odul', k: 3, w: 0.5 },
  { id: 'rakip', g: 0.8, w: 0.7 }, { id: 'ekip', g: 1.06, m: 1.08, w: 0.8 }, { id: 'kavga', g: 0.93, u: -8, w: 0.6 }, { id: 'kira', m: 1.1, w: 0.7 }, { id: 'usta', m: 0.93, u: 4, w: 0.6 }
];
function kis(v, a, b) { return v < a ? a : v > b ? b : v; }
function Girisim(veri, sec) { sec = sec || {}; this.veri = veri; this.ayar = {}; var k; for (k in AYAR) this.ayar[k] = AYAR[k]; for (k in (veri.ayar || {})) this.ayar[k] = veri.ayar[k]; this.olaylar = []; this.kasa = sec.kasa || null; this.d = { v: 1, gun: 1, tohum: (sec.tohum === undefined ? Math.random() * 4294967296 : sec.tohum) | 0, nakit: 0, sunum: null, bekle: 1, gir: [], son: [], say: { bat: 0, sat: 0, arz: 0, koy: 0, al: 0 } }; if (sec.kayit) this._yukle(sec.kayit); }
var P = Girisim.prototype;
P._r = function () { var d = this.d, t; d.tohum = (d.tohum + 0x6D2B79F5) | 0; t = Math.imul(d.tohum ^ (d.tohum >>> 15), d.tohum | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
P._ar = function (a, b) { return a + (b - a) * this._r(); };
P._n = function () { return (this._r() + this._r() + this._r() - 1.5) * 2; };
P._sec = function (L) { return L[Math.floor(this._r() * L.length)]; };
P._olay = function (t, o) { o = o || {}; o.t = t; o.gun = this.d.gun; this.olaylar.push(o); return o; };
P.al = function () { var L = this.olaylar; this.olaylar = []; return L; };
P._kac = function () { return this.kasa ? this.kasa.kac() : this.d.nakit; };
P._para = function (v) { if (this.kasa) { if (v >= 0) this.kasa.ver(v); else this.kasa.al(-v); } else this.d.nakit += v; };
P.bul = function (id) { var L = this.d.gir, i; for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; };
P.fikir = function (id) { var L = this.veri.fikirler, i; for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; };
P._yuv = function (v) { var k = v < 2000 ? 50 : v < 20000 ? 100 : 500; return Math.max(k, Math.round(v / k) * k); };
/* piyasanın biçtiği değer: gelir, büyüme ve kasa; güçlü gösteriye bir miktar hayranlık payı */
P._deger = function (q) { return Math.max(500, q.gelir * (26 + 260 * kis(q.ivme, 0, 0.09)) + q.kasa * 0.8 + q.taban); };

/* ---- sunum ---- */
P._sunum = function () {
  var d = this.d, ben = this, A = this.ayar, L = this.veri.fikirler.filter(function (f) { return !ben.bul(f.id) && d.son.every(function (s) { return s.id !== f.id || s.ne !== 'arz' && d.gun - s.gun > 25; }); }), K = this.veri.kurucular, f, k, m, g, usta, q, dg;
  if (!L.length) return; f = this._sec(L); k = this._sec(K.filter(function (x) { return d.gir.every(function (y) { return y.kur !== x.id; }); }) || K) || K[0];
  usta = k.usta || Math.ceil(this._r() * 5);                                    /* 1..5 yıldız: işi ne kadar bildiği */
  q = kis(0.16 + usta * 0.085 + (f.sans || 0) + this._n() * 0.17, 0.03, 0.97);   /* gizli yetenek: tutar mı tutmaz mı */
  m = this._ar(180, 620) * A.olcek * (f.masraf || 1); g = m * this._ar(0.15, 0.6);
  dg = this._yuv((g * 40 + m * 30) * this._ar(0.8, 1.5)); var iste = this._yuv(m * this._ar(11, 17));
  d.sunum = { id: f.id, kur: k.id, usta: usta, ilgi: kis(Math.round(q * 5 + 0.5 + this._n() * 0.9), 1, 5), q: Math.round(q * 1000) / 1000, kasa: Math.round(m * this._ar(2, 6)), masraf: Math.round(m), gelir: Math.round(g), iste: iste, pay: kis(Math.round(iste / (dg + iste) * 100) / 100, 0.08, 0.45), son: d.gun + A.sunumSon, paz: 0, ol: A.olcek };
  this._olay('sunum', { id: f.id });
};
/* istenen paraya daha çok pay iste: bir kez; kurucu ustaysa zor razı olur, kızıp gidebilir. Dönen: 'oldu' | 'olmadi' | 'gitti' */
P.pazarlik = function () { var s = this.d.sunum, r; if (!s || s.paz) return null; s.paz = 1; r = this._r(); if (r < 0.62 - s.usta * 0.06) { s.pay = Math.round(s.pay * 125) / 100; return 'oldu'; } if (r > 0.9) { this.d.sunum = null; this.d.bekle = Math.round(this._ar(this.ayar.sunumAra[0], this.ayar.sunumAra[1])); return 'gitti'; } return 'olmadi'; };
P.gec = function () { if (!this.d.sunum) return false; this.d.sunum = null; this.d.bekle = Math.round(this._ar(this.ayar.sunumAra[0], this.ayar.sunumAra[1])); return true; };
P.gir = function () {
  var s = this.d.sunum, q; if (!s) return { ok: false, neden: 'yok' }; if (this.d.gir.length >= this.ayar.enCok) return { ok: false, neden: 'cok' }; if (this._kac() < s.iste) return { ok: false, neden: 'para' };
  this._para(-s.iste); this.d.say.koy += s.iste; q = { id: s.id, kur: s.kur, usta: s.usta, ilgi: s.ilgi, q: s.q, kasa: s.kasa + s.iste, masraf: s.masraf, gelir: s.gelir, pay: s.pay, koy: s.iste, asama: 1, guven: 60, ivme: 0.02, taban: s.iste * 0.6, odak: 'urun', yas: 0, tur: null, gec: [], hab: [], bas: this.d.gun, ol: s.ol || 1 };
  q.deger = Math.round(this._deger(q)); q.gec.push(q.deger); this.d.gir.push(q); this.gec(); this._olay('girdi', { id: q.id, v: s.iste, pay: q.pay }); return { ok: true, q: q };
};
/* öğüt: 'urun' (yavaş ama sağlam), 'reklam' (gelir hızlı artar, masraf da), 'tasarruf' (masraf düşer, büyüme yavaşlar) */
P.odak = function (id, o) { var q = this.bul(id); if (!q || ['urun', 'reklam', 'tasarruf'].indexOf(o) < 0) return false; if (q.odak !== o) { q.odak = o; q.guven = kis(q.guven - 4, 0, 100); } return true; };
/* tura para koy: oran 1 payını korur; başka yatırımcı yoksa bütün turu sen kapatırsın */
P.turKoy = function (id) {
  var q = this.bul(id), t = q && q.tur, v; if (!t || t.koydu) return { ok: false, neden: 'yok' }; v = t.senin; if (this._kac() < v) return { ok: false, neden: 'para' };
  this._para(-v); this.d.say.koy += v; q.koy += v; t.koydu = 1; q.guven = kis(q.guven + 10, 0, 100); return { ok: true, v: v };
};
P._turAc = function (q) {
  var A = this.ayar, iste = this._yuv(q.masraf * this._ar(12, 17)), baska, senin; q.deger = Math.round(this._deger(q));
  baska = this._r() < kis(0.18 + q.ivme * 9 + (q.asama - 1) * 0.1, 0.1, 0.95) ? 1 : 0;       /* büyüyen işe başka yatırımcı da girer */
  senin = baska ? this._yuv(iste * q.pay) : iste; q.tur = { iste: iste, senin: senin, baska: baska, deger: q.deger, sonra: Math.round((baska ? q.pay * q.deger / (q.deger + iste) : (q.pay * q.deger + iste) / (q.deger + iste)) * 1000) / 1000, son: this.d.gun + A.turSon, koydu: 0 };
  this._olay('tur', { id: q.id, iste: iste, senin: senin, baska: baska });
};
P._turBit = function (q) {
  var t = q.tur, gelen = 0, eski = q.pay, d0 = t.deger; q.tur = null;
  if (t.baska) { gelen = t.iste; q.pay = (q.pay * d0 + (t.koydu ? t.senin : 0)) / (d0 + t.iste); }
  else if (t.koydu) { gelen = t.iste; q.pay = kis((q.pay * d0 + t.iste) / (d0 + t.iste), 0, 0.9); }
  if (gelen) { q.kasa += gelen; q.asama++; q.masraf *= 1.22; q.taban += gelen * 0.35; } q.pay = Math.round(q.pay * 1000) / 1000; this._olay('turBit', { id: q.id, gelen: gelen, eski: eski, pay: q.pay });
};
P._bitir = function (q, ne, v, o) { var d = this.d; d.gir.splice(d.gir.indexOf(q), 1); v = Math.round(v); if (v) this._para(v); d.say[ne === 'batti' ? 'bat' : ne === 'satildi' ? 'sat' : 'arz']++; d.say.al += v; d.son.unshift({ id: q.id, kur: q.kur, ne: ne, gun: d.gun, koy: q.koy, al: v, pay: q.pay, deger: Math.round(q.deger) }); if (d.son.length > 30) d.son.pop(); o = o || {}; o.id = q.id; o.v = v; o.koy = q.koy; o.pay = q.pay; o.deger = Math.round(q.deger); this._olay(ne, o); };
P._gun = function (q, eko) {
  var A = this.ayar, o = q.odak, uy = 0.5 + q.guven / 200, b = A.buyume * (q.q - 0.49) * 2.1 + eko * 0.006, m = 1.002, i, e, w, top = 0;
  if (o === 'urun') q.q = kis(q.q + 0.0028 * uy, 0, 0.98); if (o === 'reklam') { b += 0.022 * uy; m += 0.014; } if (o === 'tasarruf') { b -= 0.012; m -= 0.02 * uy; }
  b -= Math.max(0, Math.log(q.gelir / (3500 * q.ol))) * 0.03;                 /* çok büyüyen yavaşlar */
  q.gelir = Math.max(5, q.gelir * Math.exp(b + this._n() * 0.05)); q.masraf = Math.max(40 * q.ol, q.masraf * m); q.guven = kis(q.guven + (60 - q.guven) * 0.03, 0, 100);
  if (this._r() < 0.16) { OLAY.forEach(function (z) { top += z.w; }); w = this._r() * top; for (i = 0; i < OLAY.length; i++) { w -= OLAY[i].w; if (w <= 0) break; } e = OLAY[Math.min(i, OLAY.length - 1)]; if (e.g) q.gelir *= e.g; if (e.m) q.masraf *= e.m; if (e.k) q.kasa += e.k * q.masraf; if (e.u) q.guven = kis(q.guven + e.u, 0, 100); q.hab.unshift([this.d.gun, e.id]); if (q.hab.length > 4) q.hab.pop(); this._olay('haber', { id: q.id, ne: e.id, iyi: (e.g || 1) >= 1 && !(e.k < 0) && !(e.m > 1 && !e.g) && !(e.u < 0) ? 1 : 0 }); }
  q.ivme += (b - q.ivme) * 0.25; q.kasa += q.gelir - q.masraf; q.yas++; q.deger = Math.round(this._deger(q)); q.gec.push(q.deger); if (q.gec.length > 30) q.gec.shift();
  if (q.tur && this.d.gun >= q.tur.son) this._turBit(q);
  if (q.kasa < 0) { this._bitir(q, 'batti', 0); return; }
  if (q.deger > A.arzDeger * q.ol && q.asama >= 2 && q.gelir > q.masraf * 0.9 && !q.tur) { this._bitir(q, 'arz', 0, { sek: (this.fikir(q.id) || {}).sek, gelir: Math.round(q.gelir), kar: Math.round(Math.max(q.gelir * 0.12, q.gelir - q.masraf)) }); return; }
  if (q.deger > A.satDeger * q.ol && q.yas > 7 && this._r() < 0.03) { w = this._ar(0.8, 1.45); this._bitir(q, 'satildi', q.deger * w * q.pay, { kat: Math.round(w * 100) / 100, sek: (this.fikir(q.id) || {}).sek }); return; }
  if (!q.tur && q.asama <= A.enTur && q.kasa < q.masraf * 3.2 && q.gelir < q.masraf) this._turAc(q);
};
/* bir gün: eko.talep -1..1 (isteğe bağlı) */
P.gunIleri = function (eko) {
  var d = this.d, ben = this, t = eko && +eko.talep || 0; d.gun++; d.gir.slice().forEach(function (q) { ben._gun(q, t); });
  if (d.sunum) { if (d.gun >= d.sunum.son) { this._olay('gec', { id: d.sunum.id }); this.gec(); } } else if (--d.bekle <= 0) this._sunum(); return this;
};
P.toplam = function () { return Math.round(this.d.gir.reduce(function (a, q) { return a + q.deger * q.pay; }, 0)); };
P.kaydet = function () { var d = JSON.parse(JSON.stringify(this.d)); d.gir.forEach(function (q) { ['kasa', 'masraf', 'gelir', 'taban', 'guven'].forEach(function (k) { q[k] = Math.round(q[k] * 100) / 100; }); q.ivme = Math.round(q.ivme * 1e5) / 1e5; q.q = Math.round(q.q * 1e4) / 1e4; }); return d; };
P._yukle = function (k) { var y = this.d, d = JSON.parse(JSON.stringify(k)), q, ben = this; for (q in y) if (d[q] === undefined || typeof d[q] !== typeof y[q] && q !== 'sunum') d[q] = y[q]; d.gir = (Array.isArray(d.gir) ? d.gir : []).filter(function (g) { return g && ben.fikir(g.id) && g.masraf > 0 && isFinite(g.kasa) && g.pay > 0; }); d.gir.forEach(function (g) { g.gec = Array.isArray(g.gec) ? g.gec : []; g.hab = Array.isArray(g.hab) ? g.hab : []; }); d.son = Array.isArray(d.son) ? d.son : []; if (d.sunum && !this.fikir(d.sunum.id)) d.sunum = null; this.d = d; };
return { surum: '1.0', AYAR: AYAR, OLAY: OLAY, kur: function (veri, sec) { return new Girisim(veri, sec); } };
});
