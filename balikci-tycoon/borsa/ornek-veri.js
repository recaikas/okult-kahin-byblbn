/* Hamsi Koyu ile ilgisi olmayan küçük bir oyun: uzay istasyonunda maden borsası. Yalnız veri; kod yok. */
(function (kok, v) { if (typeof module === 'object' && module.exports) module.exports = v; else kok.ORNEK_VERI = v; })(typeof self !== 'undefined' ? self : this, {
  ayar: { adim: 20, ceyrek: 8, marj: 0.2 },
  sektorler: { maden: { faiz: 0.8, talep: 1.4, yakit: 0.6 }, tasima: { faiz: 1, talep: 1, yakit: 1.2 }, enerji: { faiz: 0.6, talep: 0.7, yakit: -1 }, yasam: { faiz: 0.5, talep: 0.3, yakit: 0 } },
  sirketler: [
    { id: 'TITAN', sek: 'maden', fiyat: 42, risk: 62, fk: 7, borc: 0.4 },
    { id: 'KUYRUK', sek: 'maden', fiyat: 11.5, risk: 85, fk: 5, borc: 0.6, div: 0.3 },
    { id: 'MEKIK', sek: 'tasima', fiyat: 88, risk: 40, fk: 9, borc: 0.3 },
    { id: 'ROKET', sek: 'tasima', fiyat: 24, risk: 70, fk: 6, borc: 0.7 },
    { id: 'GUNES', sek: 'enerji', fiyat: 130, risk: 30, fk: 11, borc: 0.2, div: 1.4 },
    { id: 'HAVA', sek: 'yasam', fiyat: 64, risk: 18, fk: 10, borc: 0.1, div: 1.6 },
    { id: 'KUBBE', sek: 'yasam', fiyat: 35, risk: 45, fk: 8, borc: 0.5, arz: true }
  ],
  fonlar: [{ id: 'ISTASYON' }],
  haberler: [
    { id: 'gocuk', sek: 'maden', lo: -12, hi: -5 }, { id: 'damar', sek: 'maden', lo: 4, hi: 11 }, { id: 'firtina', sek: 'tasima', lo: -9, hi: -3 },
    { id: 'anlasma', lo: 4, hi: 10 }, { id: 'ariza', lo: -10, hi: -4 }
  ]
});
