/* v2.29 mağaza görselleri: ham görüntü + başlık → Google Play (1080×1920) ve App Store (1320×2868, 1206×2622), TR/EN.
   IN=ham klasör OUT=çıktı URL=http://localhost:8106/index.html node store/tools/compose-229.js */
const { chromium } = require('../../test-offline');
const fs = require('fs'), path = require('path');
const IN = process.env.IN, OUT = process.env.OUT, BASE = (process.env.URL || 'http://localhost:8099/index.html').replace(/index\.html.*$/, '');
const SIZES = { 'google-play': [1080, 1920, 'play'], 'app-store-6.9': [1320, 2868, 'app'], 'app-store-6.3': [1206, 2622, 'app'] };
const CAP = {
  tr: [
    ['liman', 'Küçük iskeleden büyük limana', 'Balığı tut, kes, sat. Koyunu büyüt.'],
    ['yolcu', '350 müşteri tipi, tek koy', '33 ülkeden yolcular kendi dilinde selam verir.'],
    ['lokanta', 'Sahil Lokantası', 'Aşçı pişirir, garson koşar, masalar dolar.'],
    ['aksam', 'Akşam olunca ışıklar yanar', 'Gün batımı, yağmur, kar: koy her gün başka.'],
    ['ozel', '90 tuhaf müşteri', 'Siparişini bitir, adını öğren.'],
    ['ekip', 'Herkesin bir huyu var', 'Kimi türkü söyler, kimi çaysız çalışmaz. Ekibini tanı.'],
    ['hoca', 'Yolu Hamsi Hoca gösterir', 'Konuşan küçük hamsi ilk adımlarda yanında.'],
    ['ofis', 'Limanın borsası', '12 şirket, 24 marka. Hisse al, kontrat tamamla.'],
    ['deniz', 'Rotayı sen çiz', 'Av yerini, takımı, tayfanı seç. Ağı elinle çek.'],
    ['soz', 'Dipteki Söz', '12 günlük bir Anadolu efsanesi, oyunun içinde.']
  ],
  en: [
    ['liman', 'From a tiny pier to a grand harbor', 'Catch, fillet, sell. Grow your cove.'],
    ['yolcu', '350 customer types, one cove', 'Travelers from 33 countries greet you in their own language.'],
    ['lokanta', 'The Seaside Restaurant', 'Cooks cook, waiters run, tables fill up.'],
    ['aksam', 'Lights come on at dusk', 'Sunset, rain, snow: the cove changes every day.'],
    ['ozel', '90 quirky customers', 'Finish their order to learn their name.'],
    ['ekip', 'A crew with character', 'One sings, one runs on tea. Get to know them.'],
    ['hoca', 'Meet the Anchovy Coach', 'A little talking fish guides your first steps.'],
    ['ofis', 'A stock market for your harbor', '12 companies, 24 brands. Trade shares, fill contracts.'],
    ['deniz', 'Chart your own trips', 'Pick the grounds, the gear and the crew. Haul the net by hand.'],
    ['soz', 'The Promise Below', 'A 12-day Anatolian legend, inside the game.']
  ]
};
const uri = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const page = (w, h, img, cap, sub, ratio) => `<!doctype html><meta charset="utf-8"><link href="${BASE}fonts/fonts.css" rel="stylesheet"><style>
*{margin:0;box-sizing:border-box;font-variant-ligatures:none!important}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;font-family:"Pixelify Sans";background:linear-gradient(180deg,#123a54 0,#1b6486 55%,#2a86a8 100%)}
.k{position:absolute;left:0;right:0;top:0;height:${w * 0.018}px;background:repeating-linear-gradient(90deg,#a83d2b 0 ${w * 0.018}px,#d9a441 ${w * 0.018}px ${w * 0.036}px,#2a4c7d ${w * 0.036}px ${w * 0.054}px,#d9a441 ${w * 0.054}px ${w * 0.072}px)}
.w{position:absolute;left:0;right:0;bottom:0;height:40%;opacity:.28;background:repeating-linear-gradient(0deg,transparent 0 ${w * 0.03}px,#8fd6ea ${w * 0.03}px ${w * 0.036}px)}
.t{position:absolute;left:5%;right:5%;top:${w * 0.018}px;display:flex;flex-direction:column;justify-content:center;gap:${w * 0.014}px;text-align:center}
b{display:block;font-weight:700;color:#fff1c9;line-height:1.04;text-wrap:balance;text-shadow:${w * .0045}px ${w * .0045}px 0 #3d2413,-${w * .0025}px 0 0 #3d2413,${w * .0025}px 0 0 #3d2413,0 -${w * .0025}px 0 #3d2413,0 ${w * .008}px 0 rgba(0,0,0,.3)}
i{display:block;font-style:normal;color:#d5f1fb;line-height:1.2;text-wrap:balance}
.s{position:absolute;left:50%;transform:translateX(-50%);border:${w * .012}px solid #0a1a27;border-radius:${w * .045}px;overflow:hidden;box-shadow:0 0 0 ${w * .005}px #d9a441,0 ${w * .018}px 0 ${w * .005}px rgba(4,12,20,.4)}
.s img{display:block;width:100%;height:100%}</style><div class="k"></div><div class="w"></div><div class="t"><b>${cap}</b><i>${sub}</i></div><div class="s"><img src="${img}"></div>
<script>window.go=function(){var W=${w},H=${h},R=${ratio},t=document.querySelector('.t'),b=document.querySelector('b'),i=document.querySelector('i'),s=document.querySelector('.s');
var capH=H*(W/H>.5?0.185:0.165),top=W*0.018+capH,mb=W*0.045,sh=H-top-mb,sw=sh/R;if(sw>W*0.88){sw=W*0.88;sh=sw*R;top=H-mb-sh;}
t.style.height=(top-W*0.018-W*0.012)+'px';s.style.top=top+'px';s.style.width=sw+'px';s.style.height=sh+'px';
var f=W*0.088;b.style.fontSize=f+'px';i.style.fontSize=W*0.04+'px';while((b.scrollWidth>b.clientWidth+1||b.offsetHeight+i.offsetHeight+W*0.03>t.clientHeight)&&f>20){f-=2;b.style.fontSize=f+'px';}
return {f:f/W,capOver:t.scrollHeight>t.clientHeight+1,tag:(b.offsetHeight+i.offsetHeight)/H,sw:sw/W,lines:[Math.round(b.offsetHeight/(f*1.04)),Math.round(i.offsetHeight/(W*0.048))]};}</script>`;
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  for (const lang of ['tr', 'en']) {
    for (const [kind, [w, h, src]] of Object.entries(SIZES)) {
      const dir = path.join(OUT, lang, kind); fs.mkdirSync(dir, { recursive: true });
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.goto(BASE + 'fonts/OFL.txt');
      const L = CAP[lang].filter(q => src === 'app' || q[0] !== 'ekip' && q[0] !== 'hoca');   /* Google Play en çok 8 ekran alır */
      for (let n = 0; n < L.length; n++) {
        const [id, cap, sub] = L[n];
        await p.setContent(page(w, h, uri(path.join(IN, lang, id + '-' + src + '.png')), cap, sub, src === 'app' ? 956 / 440 : 782 / 440));
        await p.evaluate(async () => { await document.fonts.load('700 40px "Pixelify Sans"', 'ĞÜŞİÖÇğüşıöç Aa'); await document.fonts.ready; await document.querySelector('img').decode(); });
        const r = await p.evaluate(() => go()); await p.waitForTimeout(80);
        await p.screenshot({ path: path.join(dir, String(n + 1).padStart(2, '0') + '-' + id + '.png') });
        if (r.capOver || r.tag > 0.2) console.log('TAŞMA', lang, kind, id, JSON.stringify(r));
      }
      await p.close(); console.log(lang, kind);
    }
    /* Google Play öne çıkan görsel 1024×500 */
    const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 }); await p.goto(BASE + 'fonts/OFL.txt');
    const tag = lang === 'tr' ? 'Küçük iskeleden büyük limana' : 'From a tiny pier to a grand harbor';
    await p.setContent(`<!doctype html><meta charset="utf-8"><link href="${BASE}fonts/fonts.css" rel="stylesheet"><style>*{margin:0;font-variant-ligatures:none!important}body{width:1024px;height:500px;overflow:hidden;position:relative;font-family:"Pixelify Sans"}
.b{position:absolute;inset:0;width:1024px;height:500px}.v{position:absolute;inset:0;background:radial-gradient(ellipse 62% 78% at 50% 48%,rgba(8,26,40,.74) 0,rgba(8,26,40,.5) 55%,rgba(8,26,40,.12) 100%)}
.l{position:absolute;left:50%;top:44px;transform:translateX(-50%);width:600px;image-rendering:pixelated}
b{position:absolute;left:50%;transform:translateX(-50%);top:374px;white-space:nowrap;padding:8px 26px 12px;background:rgba(10,26,39,.88);border:4px solid #d9a441;font-size:36px;color:#fff1c9;text-shadow:3px 3px 0 #3d2413,-2px 0 0 #3d2413,2px 0 0 #3d2413,0 -2px 0 #3d2413,0 5px 0 rgba(0,0,0,.35)}</style>
<img class="b" src="${uri(path.join(IN, lang, 'grafik.png'))}"><div class="v"></div><img class="l" src="${uri(path.join(IN, lang, 'logo.png'))}"><b>${tag}</b>`);
    await p.evaluate(async () => { await document.fonts.load('700 40px "Pixelify Sans"', 'ĞÜŞİÖÇğüşıöç Aa'); await document.fonts.ready; for (const i of document.images) await i.decode(); });
    await p.waitForTimeout(100); await p.screenshot({ path: path.join(OUT, lang, 'google-play', 'one-cikan-gorsel-1024x500.png') }); await p.close();
  }
  await b.close();
})();
