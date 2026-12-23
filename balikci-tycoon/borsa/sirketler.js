/* =====================================================================
   HAMSİ KOYU BORSA VERİSİ (v2.32) — motor.js'in Hamsi Koyu'ndaki verisi; başka oyunda bu dosyanın yerine kendi verin gelir.
   İlk 12 şirket game.js'te durur; burada 18 yeni şirket, 3 yeni sektör, yeni haberler ve bütün şirketlerin mali huyu var.
   Hepsi tanıdık şirket huylarının parodisi: gerçek ad, logo, slogan ya da kurucu adı yok. Amblem biçimi CO_INFO notunda; satırlar / ile ayrılır.
   e: [F/K, borç, büyüme, kâr marjı]
   ===================================================================== */
window.HK_BORSA = {
  sec: { bank: { tr: 'Banka', en: 'Banking' }, ener: { tr: 'Enerji', en: 'Energy' }, tele: { tr: 'Yayın ve Medya', en: 'Media' } },
  /* ekonomiye duyarlık: faiz, talep, yakıt (eksi: artınca kazanır) */
  secE: { fleet: [0.5, 0.6, 0.9], log: [0.8, 1, 1.2], cold: [0.7, 0.4, 0.3], proc: [0.6, 0.4, 0.2], yard: [1.4, 1.2, 0.2], resto: [0.8, 1.2, 0.2], pack: [0.7, 0.8, 0.4], marine: [1, 1, 1.1], deep: [1.2, 0.7, 0.8], mach: [1.3, 1, 0.2], whole: [0.4, -0.2, 0.3], tour: [1, 1.6, 0.5], bank: [-1.2, 0.8, 0], ener: [0.5, 0.4, -1.4], tele: [1.6, 0.7, 0] },
  mali: { kuzey: [9, 0.2, 0.25, 0.22], mavihat: [10, 0.45, 0.35, 0.07], buzmar: [8, 0.2, 0, 0.24], okyanus: [6, 0.35, 0, 0.12], tersane: [12, 0.5, 0.45, 0.08], kiyi: [8, 0.4, 0.05, 0.2], atlas: [7, 0.3, 0, 0.11], marti: [5.5, 0.65, 0.1, 0.1], derinsu: [10, 0.1, 0.4, 0.26], makina: [9, 0.15, 0.2, 0.3], ada: [6.5, 0.35, 0.15, 0.04], mercan: [8, 0.3, 0.2, 0.2] },
  haber: [
    { id: 'kredi', sec: 'bank', lo: 5, hi: 9, n: { tr: 'Kredi Kampanyası Tuttu', en: 'Loan Campaign Works' } },
    { id: 'batik', sec: 'bank', lo: -11, hi: -6, n: { tr: 'Batık Krediler Arttı', en: 'Bad Loans Pile Up' } },
    { id: 'kuyu', sec: 'ener', lo: 5, hi: 10, n: { tr: 'Yeni Yakıt Kuyusu', en: 'New Fuel Well' } },
    { id: 'boru', sec: 'ener', lo: -10, hi: -6, n: { tr: 'Boru Hattı Arızası', en: 'Pipeline Fault' }, rescue: true },
    { id: 'rekor', sec: 'tele', lo: 6, hi: 11, n: { tr: 'İzlenme Rekoru', en: 'Ratings Record' } },
    { id: 'yayin', sec: 'tele', lo: -10, hi: -5, n: { tr: 'Yayın Kesintisi', en: 'Broadcast Outage' } },
    { id: 'patent', sec: null, lo: 5, hi: 11, n: { tr: 'Yeni Patent', en: 'New Patent' } },
    { id: 'grev', sec: null, lo: -9, hi: -4, n: { tr: 'İşçiler Grevde', en: 'Workers on Strike' } },
    { id: 'ihracat', sec: null, lo: 4, hi: 9, n: { tr: 'İhracat Anlaşması', en: 'Export Deal' } },
    { id: 'sizinti', sec: null, lo: -8, hi: -4, n: { tr: 'Müşteri Defteri Sızdı', en: 'Customer List Leaked' } },
    { id: 'unlu', sec: null, lo: 3, hi: 8, n: { tr: 'Ünlü Biri Kullandı', en: 'A Star Was Seen With It' } },
    { id: 'toplat', sec: null, lo: -12, hi: -6, n: { tr: 'Ürün Geri Çağrıldı', en: 'Product Called Back' }, rescue: true }
  ],
  co: [
    { id: 'ucyildiz', n: { tr: 'Üç Yıldız Ağları', en: 'Three Stars Nets' }, sec: 'fleet', risk: 60, price: 58, fl: 0.55, div: 0.20, col: '#2a4fa8', e: [8, 0.2, 0.2, 0.16],
      p5: { k: 'netrate', v: 0.04, t: { tr: 'Ağ üretimi +%4', en: 'Net output +4%' } }, p15: { k: 'netstock', v: 1, t: { tr: 'Ağ stok +1', en: 'Net stock +1' } }, ctrl: { tr: 'Dev Ekran İskelesi', en: 'Big Screen Pier' } },
    { id: 'geldi', arz: 1, n: { tr: 'Geldi Geliyor Kurye', en: 'Almost There Couriers' }, sec: 'log', risk: 74, price: 26, fl: 0.45, div: 0.05, col: '#6a3fb0', e: [11, 0.5, 0.5, 0.05],
      p5: { k: 'wspeed', v: 0.04, t: { tr: 'Personel taşıma +%4', en: 'Staff speed +4%' } }, p15: { k: 'flow', v: 0.06, t: { tr: 'Müşteri akışı +%6', en: 'Customer flow +6%' } }, ctrl: { tr: 'Kurye Durağı', en: 'Courier Stop' } },
    { id: 'bipsi', n: { tr: 'Bipsi Soğuk Depo', en: 'Bipsi Cold Stores' }, sec: 'cold', risk: 34, price: 36, fl: 0.55, div: 0.32, col: '#1f5fc0', e: [7, 0.4, 0, 0.14],
      p5: { k: 'stock', v: 5, t: { tr: 'Depo kapasitesi +5', en: 'Storage +5' } }, p15: { k: 'upcost', v: 0.05, t: { tr: 'Yükseltme -%5', en: 'Upgrades -5%' } }, ctrl: { tr: 'Mavi Depo', en: 'Blue Depot' } },
    { id: 'yuva', n: { tr: 'Yuva Gıda', en: 'Nest Foods' }, sec: 'proc', risk: 28, price: 88, fl: 0.60, div: 0.34, col: '#8a5a34', e: [9, 0.3, 0, 0.15],
      p5: { k: 'value', v: 0.04, t: { tr: 'İşlenmiş ürün +%4', en: 'Processed value +4%' } }, p15: { k: 'procspeed', v: 0.08, t: { tr: 'İşleme hızı +%8', en: 'Processing +8%' } }, ctrl: { tr: 'Göl Kıyısı Fabrikası', en: 'Lakeside Plant' } },
    { id: 'toygar', n: { tr: 'Toygar Kayık', en: 'Toygar Boats' }, sec: 'yard', risk: 40, price: 76, fl: 0.60, div: 0.30, col: '#a8332f', e: [7, 0.3, 0.05, 0.09],
      p5: { k: 'upcost', v: 0.04, t: { tr: 'Yükseltme -%4', en: 'Upgrades -4%' } }, p15: { k: 'rate', v: 0.04, t: { tr: 'Ağ + işleme +%4', en: 'Nets + cutting +4%' } }, ctrl: { tr: 'Sessiz Hangar', en: 'Quiet Hangar' } },
    { id: 'kaptandayi', n: { tr: 'Kaptan Dayı Kızartma', en: 'Uncle Captain\'s Fry' }, sec: 'resto', risk: 46, price: 44, fl: 0.60, div: 0.28, col: '#c23a2a', e: [7, 0.45, 0.05, 0.14],
      p5: { k: 'custval', v: 0.02, t: { tr: 'Müşteri harcaması +%2', en: 'Customer spend +2%' } }, p15: { k: 'flow', v: 0.05, t: { tr: 'Müşteri akışı +%5', en: 'Customer flow +5%' } }, ctrl: { tr: 'Kova Meydanı', en: 'Bucket Square' } },
    { id: 'takcikar', n: { tr: 'Tak Çıkar Ambalaj', en: 'Click Clack Packing' }, sec: 'pack', risk: 26, price: 104, fl: 0.45, div: 0.28, col: '#d8a81f', e: [9, 0.1, 0.1, 0.2],
      p5: { k: 'ctrcap', v: 4, t: { tr: 'Kontrat teslim kapasitesi +4', en: 'Contract capacity +4' } }, p15: { k: 'ctrmul', v: 0.04, t: { tr: 'Kontrat ödülü +%4', en: 'Contract reward +4%' } }, ctrl: { tr: 'Parça Kulesi', en: 'Brick Tower' } },
    { id: 'hepyesil', n: { tr: 'Hepyeşil Konteyner', en: 'Always Green Containers' }, sec: 'marine', risk: 66, price: 40, fl: 0.55, div: 0.30, col: '#2f8a4f', e: [5, 0.6, 0, 0.12],
      p5: { k: 'ctrtime', v: 0.08, t: { tr: 'Kontrat süresi +%8', en: 'Contract time +8%' } }, p15: { k: 'ctrslot', v: 1, t: { tr: 'Gemi kontrat slotu +1', en: 'Ship contract slot +1' } }, ctrl: { tr: 'Kanal Ağzı', en: 'Canal Mouth' } },
    { id: 'derinmavi', n: { tr: 'Derin Mavi Sonar', en: 'Deep Blue Sonar' }, sec: 'deep', risk: 52, price: 98, fl: 0.60, div: 0.30, col: '#23408f', e: [7, 0.4, 0, 0.13],
      p5: { k: 'rare', v: 0.02, t: { tr: 'Nadir av şansı +%2', en: 'Rare catch +2%' } }, p15: { k: 'netrate', v: 0.06, t: { tr: 'Ağ üretimi +%6', en: 'Net output +6%' } }, ctrl: { tr: 'Satranç Salonu', en: 'Chess Hall' } },
    { id: 'envidya', arz: 1, n: { tr: 'Envidya Makina', en: 'Envidya Machines' }, sec: 'mach', risk: 84, price: 110, fl: 0.40, div: 0.05, col: '#5a9a1f', e: [14, 0.1, 0.7, 0.35],
      p5: { k: 'rate', v: 0.04, t: { tr: 'Ağ + işleme +%4', en: 'Nets + cutting +4%' } }, p15: { k: 'upcost', v: 0.06, t: { tr: 'Yükseltme -%6', en: 'Upgrades -6%' } }, ctrl: { tr: 'Dümen Kartı Fabrikası', en: 'Helm Card Plant' } },
    { id: 'duvarmart', n: { tr: 'Duvar Mart Toptan', en: 'Wall Mart Wholesale' }, sec: 'whole', risk: 32, price: 70, fl: 0.50, div: 0.28, col: '#2f78c8', e: [8, 0.3, 0.05, 0.03],
      p5: { k: 'ctrmul', v: 0.04, t: { tr: 'Kontrat ödülü +%4', en: 'Contract reward +4%' } }, p15: { k: 'flow', v: 0.05, t: { tr: 'Müşteri akışı +%5', en: 'Customer flow +5%' } }, ctrl: { tr: 'Uzak Otopark', en: 'Far Car Park' } },
    { id: 'baykus', arz: 1, n: { tr: 'Baykuş Gezi Rehberi', en: 'Owl Travel Guide' }, sec: 'tour', risk: 70, price: 48, fl: 0.50, div: 0.10, col: '#3f9a7a', e: [10, 0.2, 0.35, 0.18],
      p5: { k: 'vip', v: 0.02, t: { tr: 'VIP müşteri +%2', en: 'VIP customers +2%' } }, p15: { k: 'premium', v: 0.05, t: { tr: 'Premium müşteri +%5', en: 'Premium customers +5%' } }, ctrl: { tr: 'Yorum Köşkü', en: 'Review House' } },
    { id: 'isivar', n: { tr: 'İşi Var Bankası', en: 'Back In Five Bank' }, sec: 'bank', risk: 24, price: 46, fl: 0.60, div: 0.40, col: '#1f3f7a', e: [5, 0.8, 0, 0.3],
      p5: { k: 'upcost', v: 0.03, t: { tr: 'Yükseltme -%3', en: 'Upgrades -3%' } }, p15: { k: 'custval', v: 0.04, t: { tr: 'Müşteri harcaması +%4', en: 'Customer spend +4%' } }, ctrl: { tr: 'Döner Kapı Şubesi', en: 'Revolving Door Branch' } },
    { id: 'vize', n: { tr: 'Vize Kart', en: 'Veeza Card' }, sec: 'bank', risk: 38, price: 118, fl: 0.55, div: 0.18, col: '#1a2a6a', e: [11, 0.2, 0.25, 0.4],
      p5: { k: 'custval', v: 0.02, t: { tr: 'Müşteri harcaması +%2', en: 'Customer spend +2%' } }, p15: { k: 'flow', v: 0.04, t: { tr: 'Müşteri akışı +%4', en: 'Customer flow +4%' } }, ctrl: { tr: 'Temassız Turnike', en: 'Contactless Gate' } },
    { id: 'kabuk', n: { tr: 'Deniz Kabuğu Akaryakıt', en: 'Seashell Fuel' }, sec: 'ener', risk: 56, price: 52, fl: 0.60, div: 0.38, col: '#e0b01f', e: [5, 0.4, 0, 0.1],
      p5: { k: 'wspeed', v: 0.03, t: { tr: 'Personel taşıma +%3', en: 'Staff speed +3%' } }, p15: { k: 'netrate', v: 0.05, t: { tr: 'Ağ üretimi +%5', en: 'Net output +5%' } }, ctrl: { tr: 'Yakıt İskelesi', en: 'Fuel Pier' } },
    { id: 'aygin', n: { tr: 'Aygın Tüp', en: 'Aygın Gas' }, sec: 'ener', risk: 28, price: 34, fl: 0.55, div: 0.40, col: '#3f7fc8', e: [6, 0.3, 0, 0.08],
      p5: { k: 'procspeed', v: 0.04, t: { tr: 'İşleme hızı +%4', en: 'Processing +4%' } }, p15: { k: 'stock', v: 8, t: { tr: 'Depo kapasitesi +8', en: 'Storage +8' } }, ctrl: { tr: 'Tüp Dolum Tesisi', en: 'Gas Filling Plant' } },
    { id: 'agfilm', arz: 1, n: { tr: 'Ağfiliks', en: 'Netfishx' }, sec: 'tele', risk: 76, price: 96, fl: 0.55, div: 0.05, col: '#a81f2a', e: [13, 0.5, 0.5, 0.17],
      p5: { k: 'premium', v: 0.03, t: { tr: 'Premium müşteri +%3', en: 'Premium customers +3%' } }, p15: { k: 'vip', v: 0.03, t: { tr: 'VIP müşteri +%3', en: 'VIP customers +3%' } }, ctrl: { tr: 'Açık Hava Sineması', en: 'Open Air Cinema' } },
    { id: 'yuzkitap', n: { tr: 'Yüz Kitap', en: 'Mugbook' }, sec: 'tele', risk: 62, price: 84, fl: 0.50, div: 0.10, col: '#3b5fa8', e: [9, 0.1, 0.25, 0.3],
      p5: { k: 'flow', v: 0.04, t: { tr: 'Müşteri akışı +%4', en: 'Customer flow +4%' } }, p15: { k: 'custval', v: 0.04, t: { tr: 'Müşteri harcaması +%4', en: 'Customer spend +4%' } }, ctrl: { tr: 'Duvar Yazısı Meydanı', en: 'Wall Post Square' } }
  ],
  logo: {
    ucyildiz: '...g....../..ggg...../...g....../......g.../..#..ggg../.###..g.../..#......./.########./#........#/.########.',
    geldi: '........../.gg......./.gg..###../......#.#./.###.####./#..####..#/#..#..#..#/.##....##./........../..........',
    bipsi: '...####.../..#....#../.#......#./.########./.gggggggg./.gggggggg./.########./.#......#./..#....#../...####...',
    yuva: '......##../.....#g#../....####../..#.##..../..######../##########/#.#.##.#.#/.########./..######../..........',
    toygar: '...####.../.##....##./#..####..#/#.#....#.#/#..####..#/#...gg...#/.##.gg.##./...#gg#.../....gg..../..........',
    kaptandayi: '..#####.../.#ggggg#../.#######../..#.#.#.../..#####.../.##.g.##../#.#####.#./#..###..#./#.......#./.#######..',
    takcikar: '.##....##./.##....##./##########/#gggggggg#/#gggggggg#/#gggggggg#/#gggggggg#/##########/........../..........',
    hepyesil: '........../.##.##.##./.##.##.##./.gg.gg.gg./.gg.gg.gg./##########/.########./..######../........../#.#.#.#.#.',
    derinmavi: '....##..../...####.../....##..../..######../....##..../....##..../...####.../..#gggg#../.########./..........',
    envidya: '#.#.##.#.#/.########./#.#gggg#.#/.#g....g#./##g.##.g##/##g.##.g##/.#g....g#./#.#gggg#.#/.########./#.#.##.#.#',
    duvarmart: '....gg..../.g..gg..g./..g.gg.g../....gg..../gggg..gggg/gggg..gggg/....gg..../..g.gg.g../.g..gg..g./....gg....',
    baykus: '#........#/##......##/.########./#gg#..#gg#/#g.#..#.g#/#gg#gg#gg#/.###gg###./.########./..######../...#..#...',
    isivar: '....##..../..######../##########/.#.#..#.#./.#.#gg#.#./.#.#gg#.#./.#.#..#.#./##########/##########/..........',
    vize: '........../##########/#........#/gggggggggg/#........#/#.###..#.#/#........#/#.#####..#/##########/..........',
    kabuk: '....##..../..#.##.#../.#.#..#.#./#..#..#..#/#.#.##.#.#/#.#.##.#.#/.#.#..#.#./..#.##.#../...gggg.../..gggggg..',
    aygin: '...####.../...#..#.../..######../.#......#./.#..gg..#./.#.gggg.#./.#.gggg.#./.#..gg..#./.########./..#....#..',
    agfilm: '##########/#.#.##.#.#/##########/#...g....#/#...ggg..#/#...ggg..#/#...g....#/##########/#.#.##.#.#/##########',
    yuzkitap: '........../####..####/#..####..#/#.g.##.g.#/#...##...#/#.g.##.g.#/#.gg##gg.#/#..####..#/####..####/..........'
  },
  info: {
    ucyildiz: { y: 1938, f: 'Kemal Katlanır', h: { tr: 'Kavisli Kule', en: 'The Curved Tower' }, n: 402, s: { tr: 'Ayva ne yaptıysa bir fazlası.', en: 'Whatever the quince did, plus one.' },
      t: { tr: 'İşe kuru balık satarak başladı, şimdi ağdan buzdolabına her şeyi yapıyor. Ayva yeni bir şey çıkarınca önce dalga geçer, ertesi yıl aynısını çıkarır.', en: 'It started by selling dried fish and now makes everything from nets to fridges. It laughs at each new quince idea, then ships the same one a year later.' }, br: [
        { n: 'Katlanır Ağ', p: { tr: 'Ortadan katlanan ağ', en: 'Folding net' }, e: ['r', '#3a4a9a', '#ffffff', '#ffd24a', '###..###/#.#..#.#/#.#gg#.#/#.#gg#.#/#.#gg#.#/#.#gg#.#/#.#..#.#/###..###'],
          t: { tr: 'Katlayınca cebe girer, açınca ortasında çizgi kalır. Satıcı "çizgiye alışıyorsun" der, alışan görülmedi.', en: 'It fits a pocket when folded and shows a crease when open. The seller says you get used to it. Nobody has.' } },
        { n: 'Akıllı Dolap', p: { tr: 'Konuşan buzdolabı', en: 'Talking fridge' }, e: ['s', '#c8d4e0', '#2a3a6a', '#3fa0e0', '.######./.#gg..#./.#gg..#./.######./.#....#./.#.#..#./.#....#./.######.'],
          t: { tr: 'Süt bitince haber verir, gece ikide kapağı açınca da herkese haber verir. Ailede en çok ondan çekinilir.', en: 'It tells you when the milk runs out, and tells everyone when you open it at 2 am. The whole family fears it.' } } ] },
    geldi: { y: 2015, f: 'Nazım Kapıçalan', h: { tr: 'Arka Sokak Deposu', en: 'The Back Street Depot' }, n: 640, s: { tr: 'Kapıdayım, hangi kapı?', en: 'I am at the door. Which door?' },
      t: { tr: 'Kuryeleri limanın her sokağını bilir, bir tek sizinkini bilmez. Haritada kurye denizin ortasında görünür, beş dakika sonra zil çalar.', en: 'Its riders know every street in the harbour except yours. On the map the rider floats in the sea, and five minutes later the bell rings.' }, br: [
        { n: 'Gece Acıkması', p: { tr: 'Gece siparişi', en: 'Late night orders' }, e: ['o', '#2a1f5a', '#fff2c8', '#ffb03a', '..###.../.##...../##....g./##....../##...g../.##....#/..#####./........'],
          t: { tr: 'Gece ikide dondurma ve pil getirir. Sipariş veren sabah kendine kızar, akşam yine verir.', en: 'It brings ice cream and batteries at 2 am. People regret it in the morning and order again at night.' } },
        { n: 'Beşinci Kat', p: { tr: 'Damacana su', en: 'Water delivery' }, e: ['b', '#3f8fd0', '#ffffff', '#bfe4ff', '...##.../...##.../..####../.######./.#gggg#./.#gggg#./.#gggg#./.######.'],
          t: { tr: 'Damacanayı asansörsüz beşinci kata çıkarır. Yukarıda iki dakika konuşmaz, yalnız nefes alır.', en: 'Carries the big bottle to the fifth floor with no lift. For two minutes at the top the rider only breathes.' } } ] },
    bipsi: { y: 1965, f: 'Kimyager Rauf', h: { tr: 'Mavi Depo', en: 'The Blue Depot' }, n: 158, s: { tr: 'Ondan yok, bu olur mu?', en: 'We are out of that one. Is this okay?' },
      t: { tr: 'Garsonların "Sırköpük kalmadı, Bipsi olur mu?" cümlesiyle büyüdü. Gözü bağlı tadımda hep kazanır, gözünü açan ötekini ister.', en: 'It grew on one sentence from waiters: "No Secret Fizz, is Bipsi okay?" It wins every blind tasting until people open their eyes.' }, br: [
        { n: 'Kapak Altı', p: { tr: 'Hediyeli gazoz', en: 'Prize cap soda' }, e: ['o', '#1f5fc0', '#ffffff', '#e0402f', '.######./##gggg##/#g....g#/#g.##.g#/#g.##.g#/#g....g#/##gggg##/.######.'],
          t: { tr: 'Kapağın altından yıllarca hediye çıktı. Herkesin tanıdığı birine kayık çıkmıştır, o tanıdığı kimse tanımaz.', en: 'For years there were prizes under the cap. Everyone knows someone who won a boat, and nobody can name them.' } },
        { n: 'Yarısı Hava', p: { tr: 'Cips', en: 'Crisps' }, e: ['p', '#d8a02a', '#7a2a1a', '#fff2c8', '########/.######./.#g..g#./.#....#./.#.gg.#./.#gggg#./.######./########'],
          t: { tr: 'Paketin yarısı hava, kalanı cipstir. Şirket "hava cipsi korur" der, tartarken havayı da sayar.', en: 'Half the bag is air. The company says the air protects the crisps, and weighs it too.' } } ] },
    yuva: { y: 1866, f: 'Eczacı Hayri', h: { tr: 'Göl Kıyısı', en: 'Lakeside' }, n: 720, s: { tr: 'Kahvaltıda biz, gece de biz.', en: 'Us at breakfast, us at midnight.' },
      t: { tr: 'Dolaptan rastgele beş paket al, üçü Yuva çıkar. Paketin arkasında küçük yazıyla yazar, küçük yazıyı da kimse okumaz.', en: 'Take five packets from any cupboard and three are from Nest. It says so in small print, and nobody reads small print.' }, br: [
        { n: 'Üçübiryerde', p: { tr: 'Hazır kahve', en: 'Instant coffee' }, e: ['r', '#a8322a', '#fff4e0', '#c98a4a', '..g..g../.g..g.../..g..g../######../#gggg###/#gggg#.#/#gggg###/.####...'],
          t: { tr: 'Kahve, süt ve şeker aynı poşettedir. Vapurda, nöbette ve sınav gecesinde içilir, kimse sevdiğini itiraf etmez.', en: 'Coffee, milk and sugar in one sachet. Drunk on ferries, night shifts and before exams. Nobody admits to liking it.' } },
        { n: 'Kıtırmola', p: { tr: 'Gofret', en: 'Wafer bar' }, e: ['d', '#c23a2a', '#ffffff', '#7a4a24', '......../g#g#g#g#/g#g#g#g#/g#g#g#g#/g#g#g#g#/g#g#g#g#/g#g#g#g#/........'],
          t: { tr: 'Paylaşılsın diye dört parça yapılmıştır. Yıllardır satılır, paylaşan henüz görülmemiştir.', en: 'Made in four fingers so you can share it. On sale for decades, and no sharing has been seen yet.' } } ] },
    toygar: { y: 1937, f: 'Sakin Toygar', h: { tr: 'Sessiz Hangar', en: 'Quiet Hangar' }, n: 388, s: { tr: 'Eskimez, elden ele geçer.', en: 'It does not age, it is handed down.' },
      t: { tr: 'Kayığı otuz yıl sonra da ilk marşta çalışır. İkinci eli yenisinden pahalıdır, sahibi pazarlığa "hiç üzmedim" diye başlar.', en: 'Its boats still start first time after thirty years. Used ones cost more than new, and every owner says "I never pushed it".' }, br: [
        { n: 'Yarı Yarıya', p: { tr: 'Hibrit kayık', en: 'Hybrid boats' }, e: ['h', '#2f7a6a', '#ffffff', '#8fe08a', '...#..../...##.../...###../.g.####./.gg#..../########/.######./........'],
          t: { tr: 'Yarısı motor, yarısı yelken. O kadar sessiz gider ki balık geç fark eder, iskeledeki amca hiç fark etmez.', en: 'Half engine, half sail. So quiet that fish notice late and the man on the pier never does.' } },
        { n: 'Dedeyadigâr', p: { tr: 'Batmayan kayık', en: 'Unsinkable boat' }, e: ['s', '#7a6a4a', '#f4ead0', '#c8552a', '......../..###.../..#.#g../########/#g####g#/.######./..g..g../........'],
          t: { tr: 'Batırdılar, yaktılar, iskeleden attılar, sabah yine çalıştı. Sigortacı inanmadı, bir tur attı, inandı.', en: 'They sank it, burned it and dropped it off a pier. It started in the morning. The insurer took a ride and believed.' } } ] },
    kaptandayi: { y: 1952, f: 'Kaptan Dayı', h: { tr: 'Baharat Sokağı', en: 'Spice Street' }, n: 510, s: { tr: 'Parmak yalamak serbest.', en: 'Licking your fingers is allowed.' },
      t: { tr: 'Kızartmasında on bir baharat var. On birincisini soran olursa Kaptan Dayı bir parça daha uzatır, konu orada kapanır.', en: 'There are eleven spices in the crust. If you ask about the eleventh, Uncle Captain hands you another piece and that settles it.' }, br: [
        { n: 'Aile Kovası', p: { tr: 'Kova menü', en: 'Bucket meal' }, e: ['t', '#ffffff', '#c23a2a', '#d89a3a', '.gg.gg../gggggggg/########/#.#..#.#/#.#..#.#/.#.##.#./.#.##.#./.######.'],
          t: { tr: 'Kova aile boyudur, tek kişi bitirir. Dipte kalan kıtırlar için kardeşler arasında anlaşma gerekir.', en: 'The bucket is family size and one person finishes it. The crumbs at the bottom need a treaty between siblings.' } },
        { n: 'Kâğıt Taç', p: { tr: 'Izgara köfte', en: 'Flame grill' }, e: ['o', '#e8a02a', '#8a2a1a', '#ffffff', '......../#..##..#/##.##.##/########/#g#gg#g#/########/......../........'],
          t: { tr: 'Masadaki kâğıt tacı önce çocuk takar. On dakika sonra taç babadadır, kimse sebebini sormaz.', en: 'The child wears the paper crown first. Ten minutes later the father has it on and nobody asks why.' } } ] },
    takcikar: { y: 1932, f: 'Marangoz Tahir', h: { tr: 'Yalınayak Caddesi', en: 'Barefoot Avenue' }, n: 205, s: { tr: 'Üstüne basma, acır.', en: 'Do not step on it.' },
      t: { tr: 'Kutuları birbirine tak diye geçer. Gece su içmeye kalkan babalar, eksik parçanın yerini ayağıyla bulur.', en: 'Its boxes snap together with a click. Fathers who get up for water at night find the missing piece with their feet.' }, br: [
        { n: 'Bin Bir Parça', p: { tr: 'Yapım seti', en: 'Building sets' }, e: ['r', '#c8352a', '#ffffff', '#ffd24a', '.##..##./########/#gggggg#/#gggggg#/########/.......#/.##..##./########'],
          t: { tr: 'Bin parçalık setten bin bir parça çıkar. Fazla parçayı atarsan, onun kapı kolu olduğunu öğrenirsin.', en: 'A set of a thousand has a thousand and one pieces. Throw the extra one away and you learn it was the door handle.' } },
        { n: 'Pıt Pıt', p: { tr: 'Balonlu ambalaj', en: 'Bubble wrap' }, e: ['h', '#6ab0c8', '#e8faff', '#ffffff', '.##..##./#g##g###/####..##/.##..##./.##..##./#g##g###/####..##/.##..##.'],
          t: { tr: 'Ambalaj diye alınır, eğlence diye kullanılır. Vazo kırılır ama balonlar son tekine kadar patlatılır.', en: 'Bought to protect things, used for fun. The vase breaks, but every last bubble gets popped.' } } ] },
    hepyesil: { y: 1968, f: 'Kaptan Yanduran', h: { tr: 'Kanal Ağzı', en: 'Canal Mouth' }, n: 336, s: { tr: 'Geçeriz, geçeriz.', en: 'We will fit, we will fit.' },
      t: { tr: 'En büyük gemileri yapar, en dar yerden geçirir. Bir keresinde yan döndü, altı gün bütün dünyanın siparişi bekledi.', en: 'It builds the biggest ships and sends them through the narrowest gap. One turned sideways once and the whole world waited six days for its parcels.' }, br: [
        { n: 'Yeşil Kutu', p: { tr: 'Konteyner', en: 'Containers' }, e: ['r', '#2f8a4f', '#eafff0', '#ffd24a', '......../########/#.#.#.##/#.#.#.g#/#.#.#.g#/#.#.#.##/########/........'],
          t: { tr: 'Denize düşen bir kutudan yıllarca sahile plastik ördek vurdu. Çocuklar hâlâ şirkete teşekkür mektubu yazar.', en: 'One box fell overboard and toy ducks washed ashore for years. Children still write to say thank you.' } },
        { n: 'Az Çek', p: { tr: 'Römorkör', en: 'Tug service' }, e: ['p', '#c8602a', '#fff2e0', '#3a4a5a', '...gg.../...##.../..####../..#..#../########/.######./......../.#.#.#..'],
          t: { tr: 'Karaya oturan gemiyi çeker. En iyi müşterisi, yıllardır, kendi ana şirketidir.', en: 'It pulls grounded ships free. For years its best customer has been its own parent company.' } } ] },
    derinmavi: { y: 1911, f: 'Satranççı Refik', h: { tr: 'Kart Dairesi', en: 'The Card Office' }, n: 298, s: { tr: 'Düşünüyoruz, lütfen bekleyin.', en: 'Thinking. Please wait.' },
      t: { tr: 'Dev makinesi bir gün satranç şampiyonunu yendi, ertesi gün balığın yerini buldu. Limandakiler ikincisini daha çok alkışladı.', en: 'Its giant machine beat the chess champion one day and found the fish the next. The harbour clapped louder for the second.' }, br: [
        { n: 'Lacivert Takım', p: { tr: 'Danışmanlık', en: 'Consulting' }, e: ['s', '#1a2a5a', '#ffffff', '#c8352a', '##....##/.##..##./..#gg#../...gg.../...gg.../..gggg../...gg.../........'],
          t: { tr: 'Üç kişi lacivert takımla gelir, iki hafta denize bakar, "denizde balık var" diye ciltli rapor yazar.', en: 'Three people in navy suits watch the sea for two weeks and hand in a bound report: there are fish in it.' } },
        { n: 'Delikli Kart', p: { tr: 'Eski usul kayıt', en: 'Old school records' }, e: ['t', '#d8c89a', '#4a3a24', '#7a5a34', '......../#######./#.#..#.#/##..#..#/#..#.#.#/#.#..#.#/########/........'],
          t: { tr: 'Eskiden her şey bu kartlara delinerek yazılırdı. Depoda dokuz milyon tane kaldı, çay altlığı olarak iş görüyor.', en: 'Everything used to be punched into these cards. Nine million are left in storage and they make fine tea coasters.' } } ] },
    envidya: { y: 1993, f: 'Deri Ceketli Cenk', h: { tr: 'Fan Sesi Sokağı', en: 'Whirring Fan Street' }, n: 233, s: { tr: 'Stokta yok.', en: 'Out of stock.' },
      t: { tr: 'Dümen kartı yapar. Çıktığı sabah tükenir, öğlen iskelede üç katına satılır. Kurucusu ağustosta bile deri ceketle gezer.', en: 'It makes helm cards. They sell out by morning and cost triple on the pier by noon. The founder wears a leather jacket even in August.' }, br: [
        { n: 'Dümen Kartı 90', p: { tr: 'Görüntü kartı', en: 'Graphics card' }, e: ['r', '#2a2f2a', '#8fd03a', '#e8ffe0', '########/#.gg.gg#/#g##g##g/#g##g##g/#.gg.gg#/########/.#.#.#../........'],
          t: { tr: 'Kayıktan büyüktür, kayık karta takılır. Dalgalar daha parlak görünür, elektrik faturası da.', en: 'It is bigger than the boat, so the boat plugs into it. The waves look brighter, and so does the power bill.' } },
        { n: 'Sayı Kazıcı', p: { tr: 'Isınan makine', en: 'Number miner' }, e: ['h', '#8a5a1f', '#ffe9b0', '#ff8a3a', '..####../.##..##./##....##/......#./.....#../....g.../...g..../..g.....'],
          t: { tr: 'Kömür değil sayı kazar. Ne kazandığı belli değildir ama kış boyu evi ısıtır, anneler çok sever.', en: 'It digs for numbers, not coal. Nobody knows what it earns, but it heats the house all winter and mothers adore it.' } } ] },
    duvarmart: { y: 1962, f: 'Samim Duvarcı', h: { tr: 'Otoparkın Ucu', en: 'End of the Car Park' }, n: 980, s: { tr: 'Girersin, akşama çıkarsın.', en: 'Walk in, walk out by evening.' },
      t: { tr: 'Mağaza o kadar büyüktür ki arka reyonda hava başkadır. Otoparkta arabasını arayanlar artık birbirini tanır, selamlaşır.', en: 'The shop is so big that the back aisle has its own weather. People looking for their cars know each other by now and say hello.' }, br: [
        { n: 'Tadım Masası', p: { tr: 'Bedava lokma', en: 'Free samples' }, e: ['o', '#c8552a', '#fff6e0', '#ffd24a', '..g..g../..#..#../..#..#../.######./########/.#....#./.#....#./.#....#.'],
          t: { tr: 'Bir lokma bedavadır. Üç tur atan öğle yemeğini çıkarır, dördüncü turda görevli başka yere bakar.', en: 'One bite is free. Three laps make a lunch, and on the fourth the attendant looks the other way.' } },
        { n: 'Kırklı Paket', p: { tr: 'Toptan paket', en: 'Bulk packs' }, e: ['b', '#4a7ab8', '#ffffff', '#ffd98f', '##.##.##/##.##.##/......../##.##.##/##.##.##/......../gg.gg.gg/gg.gg.gg'],
          t: { tr: 'Kırk sabun, kırk rulo, kırk kutu. Bir tane lazımdı, artık torunlara da yeter.', en: 'Forty soaps, forty rolls, forty tins. You needed one. Now the grandchildren are covered.' } } ] },
    baykus: { y: 2000, f: 'Titiz Nermin', h: { tr: 'Son Yorum Sokağı', en: 'Last Review Lane' }, n: 121, s: { tr: 'Manzara güzel, garson asık. Üç yıldız.', en: 'Nice view, grumpy waiter. Three stars.' },
      t: { tr: 'Gitmediğin yerin kaç yıldız olduğunu söyler. Denize "biraz ıslak" diye iki yıldız veren kişi hâlâ en çok okunan yorumcusu.', en: 'It tells you how many stars a place has before you go. The person who gave the sea two stars for being "a bit wet" is still its top reviewer.' }, br: [
        { n: 'Beş Yıldız Levhası', p: { tr: 'Kapı levhası', en: 'Door sign' }, e: ['s', '#2f7a5a', '#fff6d0', '#ffd24a', '...gg.../...gg.../gggggggg/.gggggg./..gggg../.gggggg./.gg..gg./.g....g.'],
          t: { tr: 'Lokanta levhayı kapıya asar, ertesi gün fiyatlar da yükselir. Sahtesi altıncı yıldızından anlaşılır.', en: 'A diner hangs the sign and its prices rise the next day. You can spot a fake by the sixth star.' } },
        { n: 'Gizli Koy', p: { tr: 'Gezi listesi', en: 'Travel lists' }, e: ['d', '#2a8ab0', '#ffffff', '#ffe08a', '..gg..../.gggg.../..gg..../......#./.....###/..#...#./.####.../########'],
          t: { tr: 'Kimsenin bilmediği koyları listeler. Listeye girdiği hafta koya şezlong gelir, ertesi hafta otopark.', en: 'Lists coves nobody knows. The week a cove gets listed the sunbeds arrive, and the week after, a car park.' } } ] },
    isivar: { y: 1924, f: 'Veznedar Muhsin', h: { tr: 'Döner Kapı', en: 'The Revolving Door' }, n: 860, s: { tr: 'Numaranızı alın, oturun.', en: 'Take a number and sit down.' },
      t: { tr: 'Sıra numaran 214, ekranda 37 yazar. Sıra sana gelince memur "hemen geliyorum" der, gerçekten bir işi vardır.', en: 'Your number is 214 and the screen says 37. When your turn comes the clerk says "back in five", and really does have something to do.' }, br: [
        { n: 'Metal Kumbara', p: { tr: 'Çocuk hesabı', en: 'Kids savings' }, e: ['b', '#3a5a9a', '#ffffff', '#ffd24a', '...gg.../...gg.../.######./.##..##./.######./.#gggg#./.######./.######.'],
          t: { tr: 'Çocuğa kumbarayı verir, anahtarı bankada tutar. Açılınca içinden üç kuruş, bir düğme ve kocaman bir gurur çıkar.', en: 'The child gets the money box and the bank keeps the key. Inside: three coins, a button and enormous pride.' } },
        { n: 'Aidatsız Kart', p: { tr: 'Kredi kartı', en: 'Credit card' }, e: ['r', '#1f7a5a', '#eafff4', '#ffd24a', '......../########/#......#/########/#......#/#gg..###/########/........'],
          t: { tr: 'Aidatı yoktur. Kart saklama bedeli, soru sorma bedeli ve aidat almama bedeli vardır.', en: 'There is no annual fee. There is a card keeping fee, a question fee and a fee for not charging a fee.' } } ] },
    vize: { y: 1958, f: 'Temassız Timur', h: { tr: 'Arka Cep', en: 'Back Pocket' }, n: 274, s: { tr: 'Bip.', en: 'Beep.' },
      t: { tr: 'Dünyanın her yerinde geçer, bir tek köşedeki simitçide geçmez. Simitçi makineyi yine de çıkarır, "bugün çekmiyor" der.', en: 'Accepted everywhere on earth except the simit cart on the corner. The seller still takes out the machine and says there is no signal today.' }, br: [
        { n: 'Dokun Geç', p: { tr: 'Temassız ödeme', en: 'Tap to pay' }, e: ['o', '#2a3a9a', '#ffffff', '#ffb03a', '.....#../..#...#./...#..##/#...#..#/#...#..#/...#..##/..#...#./.....#..'],
          t: { tr: 'Karta dokunmadan ödersin, o yüzden ne ödediğini de hissetmezsin. Ay sonu ekstre hepsini birden hissettirir.', en: 'You pay without touching, so you do not feel it. At the end of the month you feel all of it at once.' } },
        { n: 'On İki Taksit', p: { tr: 'Taksit kartı', en: 'Instalments' }, e: ['t', '#b8862a', '#fff8e0', '#7a2a1a', '......../########/#g#g#g##/########/#g#g#g##/########/#g#g#g##/########'],
          t: { tr: 'Alınan şey üçüncü ayda bozulur. Kalan dokuz taksit onun hatırasını yaşatır.', en: 'The thing you bought breaks in month three. The other nine instalments keep its memory alive.' } } ] },
    kabuk: { y: 1907, f: 'Kabukçu Nail', h: { tr: 'Yol Üstü', en: 'By the Road' }, n: 415, s: { tr: 'Zam gece yarısı.', en: 'The price goes up at midnight.' },
      t: { tr: 'İşe deniz kabuğu satarak başladı, şimdi mazot satıyor. Zam haberi duyulunca gece on bir buçukta bütün kayıklar sıraya girer.', en: 'It began by selling seashells and now sells diesel. When a price rise is announced, every boat queues at half past eleven at night.' }, br: [
        { n: 'Hediye Bardak', p: { tr: 'Depo dolduranlara', en: 'Fill-up gift' }, e: ['h', '#c8352a', '#fff6e0', '#bfe4ff', '######../#gggg#../#gggg#../.#gg#.../.#gg#.../.####.../..##..../.####...'],
          t: { tr: 'Depoyu dolduran bir bardak alır. Her evde altılı takım bundandır ve hepsi beş tanedir.', en: 'Fill the tank and get a glass. Every home has the set of six, and every set has five.' } },
        { n: 'Mola Tostu', p: { tr: 'Yol tostu', en: 'Roadside toastie' }, e: ['s', '#6a4a2a', '#ffd98f', '#e8a02a', '......../.######./########/gggggggg/########/#.#.#.##/########/.######.'],
          t: { tr: 'Tadı her durakta aynıdır, fiyatı her elli kilometrede artar. Yolun sonunda tost bavuldan pahalıdır.', en: 'It tastes the same at every stop and costs more every fifty kilometres. By the end, it beats the price of your suitcase.' } } ] },
    aygin: { y: 1961, f: 'Tüpçü Aygın', h: { tr: 'Mutfak Dolabı Altı', en: 'Under the Sink' }, n: 190, s: { tr: 'Aşağıdayım, sepeti sarkıt.', en: 'I am downstairs, lower the basket.' },
      t: { tr: 'Kamyoneti sokağa girince bütün mahalle melodisini mırıldanır. Tüp hep misafir varken ve pilav yarı pişmişken biter.', en: 'When its van enters a street the whole neighbourhood hums along. The gas always runs out with guests in and the rice half done.' }, br: [
        { n: 'Kamyon Melodisi', p: { tr: 'Sokak şarkısı', en: 'Van jingle' }, e: ['p', '#3f7fc8', '#ffffff', '#ffd24a', '..#####./..#...#./..#...#./..#...#./.##..##./###.###./.#...#../........'],
          t: { tr: 'Önce şarkı yapıldı, tüp sonra düşünüldü. Bilmeyen yoktur, sözlerini bilen de yoktur.', en: 'The song came first and the gas second. Everyone knows it and nobody knows the words.' } },
        { n: 'Küçük Mavi', p: { tr: 'Piknik tüpü', en: 'Camping stove' }, e: ['b', '#2a5fa0', '#e8f4ff', '#ff9a3a', '..g..g../.gg.gg../.######./..####../.######./.#....#./.#....#./.######.'],
          t: { tr: 'Rüzgâr çıkınca etrafına üç kişi dizilir, çay yine bir saatte olur. O çayın tadı evde bulunmaz.', en: 'Three people stand around it when the wind picks up and the tea still takes an hour. No tea at home tastes like it.' } } ] },
    agfilm: { y: 1997, f: 'Kanepe Kâmil', h: { tr: 'Kanepe Üstü', en: 'On the Sofa' }, n: 163, s: { tr: 'Hâlâ izliyor musun?', en: 'Are you still watching?' },
      t: { tr: 'Balığın değil dizisinin peşindedir. Ne izleyeceğini seçmek bir saat sürer, seçilen bölüm yirmi dakikadır.', en: 'It is after the show, not the fish. Choosing what to watch takes an hour and the episode takes twenty minutes.' }, br: [
        { n: 'Bir Bölüm Daha', p: { tr: 'Dizi', en: 'Series' }, e: ['r', '#1a1a20', '#ffffff', '#e0302f', '########/#......#/#..g...#/#..ggg.#/#..g...#/#......#/########/..####..'],
          t: { tr: 'Gece on birde "bir bölüm daha" denir, sabah martılar uyandırır. Son bölüm hep en heyecanlı yerde biter.', en: '"Just one more" is said at eleven, and the gulls wake you at dawn. The last episode always stops at the best bit.' } },
        { n: 'Ortak Şifre', p: { tr: 'Aile üyeliği', en: 'Family plan' }, e: ['h', '#8a2a3a', '#fff0f0', '#ffd24a', '.###..../#...#.../#...####/#...#.##/.###...#/......../g.g.g.g./........'],
          t: { tr: 'Bir üyelik, dört ev, on bir kişi. Kimin aldığı unutuldu, eski eniştenin profili hâlâ duruyor.', en: 'One plan, four homes, eleven people. Nobody recalls who pays, and the ex-uncle still has a profile.' } } ] },
    yuzkitap: { y: 2004, f: 'Mert Gözkırpmaz', h: { tr: 'Duvar Sokağı', en: 'Wall Street Corner' }, n: 248, s: { tr: 'Halan seni etiketledi.', en: 'Your aunt tagged you.' },
      t: { tr: 'Herkes bıraktığını söyler, herkesin halası oradadır. Doğum günlerini o hatırlar, sen yalnız "nice yıllara" yazarsın.', en: 'Everyone says they quit and everyone has an aunt on it. It remembers the birthdays and you just write "many happy returns".' }, br: [
        { n: 'İki Tik', p: { tr: 'Mesajlaşma', en: 'Messages' }, e: ['o', '#2f9a5a', '#ffffff', '#8fd8ff', '......../.....#.g/....#.g./...#.g../#.#.g.../.#.g..../......../........'],
          t: { tr: 'Mesajın okunduğunu gösterir, cevabın geleceğini göstermez. Kavgaların yarısı bu iki küçük çizgiden çıkar.', en: 'It shows that a message was read, not that a reply is coming. Half of all quarrels start with these two little marks.' } },
        { n: 'Kare Kare', p: { tr: 'Fotoğraf paylaşma', en: 'Photo sharing' }, e: ['r', '#c84a8a', '#ffffff', '#ffd24a', '.######./#.....g#/#..##..#/#.#..#.#/#.#..#.#/#..##..#/#......#/.######.'],
          t: { tr: 'Önce balığın fotoğrafı çekilir, sonra yenir. Doğru filtreyle hamsi bile lüfer gibi durur.', en: 'First the fish is photographed, then it is eaten, cold. With the right filter an anchovy looks like a bluefish.' } } ] }
  },
  rep: {
    ucyildiz: { n: 'Kenan', r: { tr: 'Ürün müdürü', en: 'Product manager' }, o: { coat: '#2a4fa8', coat2: '#5a7fd8', glasses: true, skin: 0, hair: '#1a1210', hairStyle: 0 }, s: { tr: 'Onlarınkinde şarj aleti yok, bizde yarısı var.', en: 'Theirs has no charger. Ours has half of one.' } },
    geldi: { n: 'Ozan', r: { tr: 'Kurye şefi', en: 'Lead rider' }, o: { bas: 'kask', elC: '#6a3fb0', coat: '#6a3fb0', coat2: '#8f6ad0', skin: 1, hair: '#1a1210' }, s: { tr: 'Aşağıdayım. Sizin aşağısı neresi?', en: 'I am downstairs. Where is your downstairs?' } },
    bipsi: { n: 'Şule', r: { tr: 'Dağıtım müdürü', en: 'Distribution manager' }, o: { cap: '#1f5fc0', coat: '#1f5fc0', coat2: '#4a8ae0', hairStyle: 2, skin: 0, hair: '#5a2a1a' }, s: { tr: 'Ötekini mi istediniz? Buna da bakın.', en: 'Did you want the other one? Try this too.' } },
    yuva: { n: 'Perihan', r: { tr: 'Tarif müdürü', en: 'Recipe manager' }, o: { coat: '#f0e6d8', coat2: '#d8c4a8', apron: '#8a5a34', glasses: true, hairStyle: 6, skin: 1, hair: '#c8c8c2' }, s: { tr: 'Aç mısın? Dolabında bizden bir şey vardır.', en: 'Hungry? There is something of ours in your cupboard.' } },
    toygar: { n: 'Sabri', r: { tr: 'Usta', en: 'Master builder' }, o: { headband: '#f4f0e6', coat: '#a8332f', coat2: '#c85a50', must: true, skin: 1, hair: '#c8c8c2' }, s: { tr: 'Bozulmaz. Bozulursa da haber verir.', en: 'It will not break. If it does, it will warn you.' } },
    kaptandayi: { n: 'Cihan', r: { tr: 'Kızartma şefi', en: 'Fry chef' }, o: { chefHat: true, coat: '#c23a2a', coat2: '#e05a48', apron: '#f4ead8', beard: true, skin: 2, hair: '#1a1210' }, s: { tr: 'On birinci baharat mı? Duymadım.', en: 'The eleventh spice? I did not hear that.' } },
    takcikar: { n: 'Defne', r: { tr: 'Kalıp ustası', en: 'Mould maker' }, o: { headband: '#c8352a', coat: '#d8a81f', coat2: '#f0c850', hairStyle: 2, skin: 0, hair: '#8a3a1c' }, s: { tr: 'Tık sesini duydun mu? Oldu o zaman.', en: 'Did you hear the click? Then it fits.' } },
    hepyesil: { n: 'Yavuz', r: { tr: 'Güverte amiri', en: 'Deck officer' }, o: { cap: '#2f8a4f', coat: '#1f4a3a', coat2: '#2f8a4f', must: true, skin: 2, hair: '#2a1c12' }, s: { tr: 'Kanalda biraz bekledik. Altı gün kadar.', en: 'We waited a bit in the canal. Six days or so.' } },
    derinmavi: { n: 'Suzan', r: { tr: 'Danışman', en: 'Consultant' }, o: { coat: '#1a2a5a', coat2: '#3a4a8a', glasses: true, hairStyle: 6, skin: 0, hair: '#1a1210' }, s: { tr: 'Raporumuz hazır. Kapağı çok güzel oldu.', en: 'Our report is ready. The cover turned out lovely.' } },
    envidya: { n: 'Tarık', r: { tr: 'Kart mühendisi', en: 'Card engineer' }, o: { bas: 'kulaklik', elC: '#8fd03a', coat: '#1a1a1e', coat2: '#3a3a42', skin: 1, hair: '#1a1210', hairStyle: 0 }, s: { tr: 'Bir tane kaldı. Kalmadı. Pardon.', en: 'One left. None left. Sorry.' } },
    duvarmart: { n: 'Nurten', r: { tr: 'Reyon müdürü', en: 'Aisle manager' }, o: { vest: '#2f78c8', coat: '#f0ead8', coat2: '#d8ccb0', hairStyle: 2, skin: 1, hair: '#4a2a1a' }, s: { tr: 'Tuz mu? Düz git, ikinci gün sağda.', en: 'Salt? Straight on, second day on the right.' } },
    baykus: { n: 'Aylin', r: { tr: 'Baş yorumcu', en: 'Chief reviewer' }, o: { sunHat: '#d8c89a', glasses: true, coat: '#3f9a7a', coat2: '#6ac0a0', hairStyle: 2, skin: 0, hair: '#8a5a2a' }, s: { tr: 'Tezgâhına baktım. Dört yıldız, çay soğuktu.', en: 'I saw your stall. Four stars, the tea was cold.' } },
    isivar: { n: 'Gülten', r: { tr: 'Şube müdürü', en: 'Branch manager' }, o: { coat: '#1f3f7a', coat2: '#f4f0e6', glasses: true, hairStyle: 6, skin: 1, hair: '#c8c8c2' }, s: { tr: 'Bir imza da şuraya. Bir de buraya.', en: 'One signature here. And here. And there.' } },
    vize: { n: 'Timuçin', r: { tr: 'Ödeme müdürü', en: 'Payments manager' }, o: { coat: '#1a2a6a', coat2: '#4a5ab0', shades: true, skin: 2, hair: '#1a1210', hairStyle: 0 }, s: { tr: 'Şifre lazım değil. Şimdilik.', en: 'No code needed. For now.' } },
    kabuk: { n: 'Şaban', r: { tr: 'İstasyon müdürü', en: 'Station manager' }, o: { cap: '#e0b01f', coat: '#c8352a', coat2: '#e0b01f', must: true, belly: 1, skin: 2, hair: '#2a1c12' }, s: { tr: 'Full mü yapalım? Gece zam var.', en: 'Fill it up? The price rises tonight.' } },
    aygin: { n: 'İdris', r: { tr: 'Dağıtım şefi', en: 'Delivery chief' }, o: { cap: '#3f7fc8', coat: '#3f7fc8', coat2: '#6fa4e0', beard: true, skin: 1, hair: '#3a2a1c' }, s: { tr: 'Pilav yarım mı kaldı? Yetiştim.', en: 'Rice half done? I am here in time.' } },
    agfilm: { n: 'Derya', r: { tr: 'Yapımcı', en: 'Producer' }, o: { beanie: '#1a1a20', knit: '#a81f2a', coat: '#2a2a32', coat2: '#a81f2a', hairStyle: 2, skin: 0, hair: '#1a1210' }, s: { tr: 'İkinci sezon var mı? Söylersem heyecanı kaçar.', en: 'A second season? Telling you would spoil it.' } },
    yuzkitap: { n: 'Ece', r: { tr: 'Topluluk müdürü', en: 'Community manager' }, o: { coat: '#3b5fa8', coat2: '#6a8ad0', hairStyle: 2, skin: 1, hair: '#6a3a1c' }, s: { tr: 'Fotoğrafını beğendim. Seninkini de, halanınkini de.', en: 'I liked your photo. Your aunt\'s too.' } }
  }
};
(function (B) {
  var k, i; for (k in B.logo) B.logo[k] = B.logo[k].replace(/\//g, '');
  for (k in B.info) for (i = 0; i < 2; i++) B.info[k].br[i].e[4] = B.info[k].br[i].e[4].replace(/\//g, '');
  B.co.forEach(function (c) { B.mali[c.id] = c.e; });
})(window.HK_BORSA);
