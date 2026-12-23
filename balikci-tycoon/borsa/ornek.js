/* Çalıştır: node ornek.js — motorun başka bir oyuna nasıl bağlandığını gösterir (uzay istasyonu, 12 gün). */
'use strict';
const BorsaMotoru = require('./motor'), VERI = require('./ornek-veri');
const oyun = { kredi: 20000 };                                   /* oyunun kendi kasası */
let b = BorsaMotoru.kur(VERI, { tohum: 2150 });
const kasa = { kac: () => oyun.kredi, al: v => { oyun.kredi -= v; }, ver: v => { oyun.kredi += v; } };
b.hesapAc('oyuncu', { kasa });

for (let gun = 1; gun <= 12; gun++) {
  b.gunAc();
  if (gun === 1) {
    b.emir('oyuncu', { id: 'ISTASYON', yon: 'al', n: 50 });                                         /* endeks fonu */
    b.emir('oyuncu', { id: 'HAVA', yon: 'al', n: 60, karAl: 72, zararDur: 58 });                    /* kâr al + zarar durdur */
    b.emir('oyuncu', { id: 'TITAN', yon: 'al', n: 80, tip: 'limit', f: 40.5, sure: 'iptal' });      /* fiyatını yaz, bekle */
  }
  if (gun === 6) {                                               /* oyunu kaydet, kapat, yeniden aç */
    const dosya = JSON.stringify(b.kaydet());
    b = BorsaMotoru.ac(VERI, JSON.parse(dosya)); b.hesapAc('oyuncu', { kasa });
  }
  b.gunKapat();
  const olay = b.al().filter(o => o.t === 'dolum' || o.t === 'temettu' || o.t === 'devre' || o.t === 'arzPay').map(o => o.t + ' ' + o.id + (o.n ? ' ' + o.n + ' pay' : '') + (o.f ? ' @' + o.f : ''));
  console.log('Gün ' + String(gun).padStart(2) + '  endeks ' + b.d.end.deger.toFixed(0) + '  kasa ' + oyun.kredi.toFixed(0) + '  hisse ' + b.portfoy('oyuncu').deger.toFixed(0) + (olay.length ? '  | ' + olay.join(', ') : ''));
}
const x = b.bilanco('GUNES'); console.log('GUNES: F/K ' + x.fk.toFixed(1) + ', borç/öz ' + x.borcOran.toFixed(2) + ', sonraki bilanço gün ' + x.rapor);
