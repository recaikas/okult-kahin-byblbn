# Borsa motoru

Oyundan bağımsız borsa benzetimi. Tek dosya (`motor.js`), bağımlılığı yok; çizim, metin ve oyun bilgisi içermez.
Tarayıcıda `<script src="borsa/motor.js">` sonrası `window.BorsaMotoru`, Node'da `require('./motor')`.

`node test.js` testleri (iki motorun da), `node ornek.js` başka bir oyunun (uzay istasyonu) bu motoru nasıl kullandığını çalıştırır.

## Başka bir oyuna takma

1. `motor.js` dosyasını kopyala.
2. `ornek-veri.js` gibi bir veri yaz: sektörler, şirketler, fonlar, haberler, ayarlar.
3. Oyunun günü başlayınca `gunAc()`, gün içinde ara ara `adimAt()`, gün bitince `gunKapat()` çağır.
4. Her çağrıdan sonra `al()` ile olayları alıp kendi dilinde göster.

```js
const b = BorsaMotoru.kur(VERI, { tohum: 42 });
b.hesapAc('oyuncu', { kasa: { kac: () => oyun.para, al: v => oyun.para -= v, ver: v => oyun.para += v } });
b.gunAc();
b.emir('oyuncu', { id: 'TITAN', yon: 'al', n: 20 });                              // hemen al
b.emir('oyuncu', { id: 'TITAN', yon: 'al', n: 20, tip: 'limit', f: 40, sure: 'iptal' }); // 40'a inerse al
b.adimAt(5); b.gunKapat();
b.al().forEach(o => goster(o));
kayit.borsa = b.kaydet();                                                        // düz JSON
const b2 = BorsaMotoru.ac(VERI, kayit.borsa);                                    // sonra hesapAc ile kasayı yeniden bağla
```

## Veri

| Alan | Anlamı |
|---|---|
| `sektorler[ad]` | `faiz`, `talep`, `yakit`: ekonomiye duyarlık (0 etkilenmez, 1 normal, eksi ters yönde) |
| `sirketler[]` | `id`, `sek`, `fiyat`; isteğe bağlı `adet`, `halka` (halka açık oran), `risk` 0-100, `fk`, `pddd`, `marj`, `borc` (piyasa değerine oran), `div` (temettü iştahı), `buyume`, `arz: true` (sonradan halka arz olur) |
| `fonlar[]` | `id`, `fiyat`; `sek` verilirse sektör fonu, verilmezse genel endeks fonu; `ucret` günlük |
| `haberler[]` | `id`, `lo`, `hi` (yüzde etki); `sek` verilirse bütün sektör, verilmezse tek şirket |
| `ayar` | `motor.js` başındaki `AYAR` listesindeki her değer ezilebilir |

Haber metinlerini motor bilmez: olaydaki `haber.id` ile kendi metnini bulursun. `_` ile başlayanlar motorun kendi haberleridir:
`_bilU _bilD _bilN` (bilanço; `ek` = beklenen kâr, gerçek kâr, temettü), `_faiz _enf` (`ek` = beklenti, gerçek), `_bol _bedelli _gerial _arz _arzIlk`.

## Emirler

| `tip` | Ne yapar |
|---|---|
| `piyasa` | En iyi fiyatlardan hemen; borsa kapalıysa açılışı bekler |
| `limit` | `f` fiyatından ya da daha iyisinden; `sure: 'gun'` akşam düşer, `'iptal'` bekler |
| `stop` | Fiyat `tet` değerine gelince piyasa emrine döner |
| `izle` | En iyi fiyatın `yuzde` gerisinden gelen durdurma |
| `yay` | Günün kalan adımlarına bölünür, büyük emir fiyatı az iter |

Alış emrine `karAl` ve `zararDur` eklenirse alım dolunca iki satış emri kurulur, biri dolunca öteki o kadar küçülür.
Dönen değer `{ ok, no, dolan, neden }`; `neden`: `para hisse adet yon fiyat tetik defter liste cok fon yok`.

## Ruh hali, analist raporu, otomatik kural

- Her hisse süreli hâllerden geçer: `sakin yavasU yavasD sertU sertD karisik` (`c.hal`, bitişi `c.halS`). `ayar.hal` 0 yaparsan kapanır.
- `raporAl(hesap, id)` parayla açılır: ruh hali, kaç gün süreceği, gerçek değer aralığı ve sıradaki bilançonun tahmini. `rapor(hesap, id)` geçerli raporu verir, `raporBedel(id)` fiyatını.
- `kural(hesap, { id, n, al, sat, zd, tekrar })`: fiyat `al` değerine inince alır, `sat` değerine çıkınca satar, istenirse baştan başlar; `zd` altında satıp durur. `kuralAc`, `kuralSil`.
- `sirketEkle(tanim)`: oyun sürerken borsaya yeni şirket.

## Girişimler (`girisim.js`)

Ayrı ve kendi başına çalışan ikinci dosya. Biri fikriyle gelir; `gir()`, `pazarlik()` ya da `gec()`. Para bitince tur açılır: `turKoy(id)` payını korur, koymazsan pay sulanır. `odak(id, 'urun' | 'reklam' | 'tasarruf')` öğüt verir.

```js
const g = GirisimMotoru.kur({ fikirler: [{ id: 'abone', sek: 'tasima' }], kurucular: [{ id: 'ayse' }] }, { tohum: 7 });
g.kasa = { kac: () => oyun.para, al: v => oyun.para -= v, ver: v => oyun.para += v };
g.gunIleri(); g.al().forEach(o => goster(o));   // sunum, tur, batti, satildi, arz...
```

`arz` olayında `b.sirketEkle(...)` çağırıp eldeki payı hisseye çevirirsen girişim borsaya girer (Hamsi Koyu böyle yapar: `gxOlay`).

## Sorular için

`defter(id, kademe, hesap)`, `maliyet(id, 'al'|'sat', n)` (göndermeden önce ortalama fiyat ve kayma), `bilanco(id)`, `neden(id)` (fiyatı iten beş etken), `saglik(id)`, `takvim(gun)`, `portfoy(hesap)`, `degisim(id)`, `arzTalep(hesap, n)`, `hakKullan(hesap, id)`, `bol(id, k)`, `etki({ sek | id, guc, haber })` (oyundaki bir olay borsayı etkilesin).
Durum `b.d` içindedir: `d.co[]` (fiyat, `mum` günlük açılış/yüksek/düşük/kapanış/hacim, `gun` gün içi), `d.end`, `d.sek`, `d.eko`, `d.haber`, `d.arz`, `d.hes[ad]`.

## Nasıl çalışır

Her şirketin gerçek kârı her gün biraz değişir ama ancak bilançoda açıklanır; fiyat, beklenen kâr ile haber ilgisinden oluşan değere doğru yürür.
Emir defterinde piyasa yapıcının kademeleri, hesapların bekleyen emirleri ve üç yatırımcı kümesinin akışı fiyat ve zaman önceliğiyle eşleşir. Büyük emir defteri yürütür, fiyatı kendi aleyhine iter.
Açılış tek fiyatladır; günlük marj, fiyat adımı tablosu ve devre kesici vardır. Kurallar Borsa İstanbul Pay Piyasası'nın herkese açık işleyiş anlatımından sadeleştirildi, kod özgündür.
Emir eşleştirme `test.js` içinde fasenderos/nodejs-order-book (MIT) testlerindeki senaryoyla karşılaştırılır; oradan kod alınmadı.

## hat.js: tedarik hattı

Beş halkalı bir ticaret hattı: balık, işleme, soğutma, taşıma, alıcı. En dar halka kadar kasa taşır. Oyundan bağımsızdır, tek başına çalışır (kullanım dosyanın başında). `motor.isVer(id, gunluk)` verilen işi şirketin kazancına yazar, iş bitince düşer. Test: `node test-hat.js`.
