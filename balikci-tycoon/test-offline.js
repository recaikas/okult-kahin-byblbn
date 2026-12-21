/* Testler gerçek Supabase'e (config.js) hiç bağlanmasın: skor tablosu kirlenmesin, KVKK bilgilendirmesi araya girmesin.
   Her tarayıcı bağlamında config.js boş sürümle yanıtlanır. Kendi sahte Supabase'ini kuran testler (p.route / ctx.route
   ile config.js) sonradan kaydolduğu için onlarınki geçerli olur. Kullanım: const { chromium } = require('./test-offline'); */
const pw = require('/opt/node22/lib/node_modules/playwright');
const EMPTY_CFG = "window.BT_ONLINE = { url: '', key: '' };";
/* v1.9: ilk açılıştaki dil seçimi eski testlerin akışını bozmasın (kendi testi test-ilkacilis.js ayrı bağlamda) */
const offline = async ctx => {
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('balikci_langpick')) localStorage.setItem('balikci_langpick', '1'); } catch (e) { } });
  /* v2.4: hikâye ziyaretçisi oyunu ara sahneyle durdurur; onu sınamayan testlerde kapalı (test-story-game.js açar) */
  await ctx.addInitScript(() => { window.HK_STORY_OFF = 1; window.HK_FPS_OFF = 1; window.HK_HELP_OFF = 1; window.HK_GZ_OFF = 1; window.HK_EMEK_OFF = 1; window.HK_PET_OFF = 1; window.HK_TARIF_OFF = 1; window.HK_LOK_OFF = 1; });   /* v2.7: ilk kez ipuçları da (test-ipucu.js açar); v2.16: gazeteci çocuk da (test-gazete.js açar); v2.18-deneme: Emekçi Mod da (test-emekci.js açar), hayvanlar da (test-hayvan.js açar), Tarif Defteri + Güveç Ocağı da (test-tarif.js açar) */
  await ctx.addInitScript(() => { window.HK_INSAAT_OFF = 1; window.HK_BOAT_OFF = 1; window.HK_QUICK_OFF = 1; window.HK_DJ_OFF = 1; window.HK_COMBO_OFF = 1; window.HK_FH_OFF = 1; window.HK_SEASON_OFF = 1; window.HK_HAP_OFF = 1; window.HK_ROLL_OFF = 1; window.HK_RARE_OFF = 1; window.HK_PER_OFF = 1; window.HK_GUIDE_OFF = 1; });   /* v2.29: mevsimler (test-mevsim.js açar), titreşim (test-hap.js açar) */   /* v2.28: Günün İşleri kapalı (test-gunluk.js açar) */   /* v2.28: hızlı açılış (yuva + oto-kayıt ekranı atlanır) kapalı; test-acilis.js açar */   /* v2.27: Sefer Teknesi de (test-sefer.js açar) */   /* v2.18-deneme: inşaat anında biter (eski testler); test-insaat.js bayrağı 0 yapar */
  return ctx.route('**/config.js*', r => r.fulfill({ contentType: 'application/javascript', body: EMPTY_CFG }));
};
const chromium = Object.create(pw.chromium);
chromium.launch = async (...a) => {
  const b = await pw.chromium.launch(...a);
  const newContext = b.newContext.bind(b);
  b.newContext = async (...o) => { const c = await newContext(...o); await offline(c); return c; };
  b.newPage = async (...o) => { const c = await b.newContext(...o); const p = await c.newPage(); p.close = async () => { await c.close(); }; return p; };
  return b;
};
module.exports = { ...pw, chromium };
