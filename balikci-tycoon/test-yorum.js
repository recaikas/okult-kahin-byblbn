/* v2.29.3 Giderken söz: müşteri fiyat, bekleme ve hıza göre konuşur, günün sayımı ve son sözler tezgâh ekranında durur, kayıtta kalır, bozuk kayıt ayıklanır,
   aynı anda en çok iki söz görünür, kazanca dokunmaz, her sözün Türkçesi ve İngilizcesi var, her ülkenin teşekkürü var.
   Kullanım: node test-yorum.js (PW_EXE, URL isteğe bağlı) */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { p } = await openGame(b, 'tr', { width: 360, height: 740 }, 2), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); }; p.on('pageerror', e => errs.push(e.message));
  const R = await p.evaluate(() => {
    window.HK_PER_OFF = 0; const S = BT.S, o = {}; S.tut = 99; S.ctrl = 2; BT.achMute(true); document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.day.phase = 'play'; BT.day.t = 20;
    const c = BT.counters.find(q => q.fish), k = c.key, C = BT.per.C, L = BT.per.L;
    o.metin = Object.keys(BT.say.S).every(g => ['tr', 'en'].every(l => BT.say.S[g][l].length === 3 && BT.say.S[g][l].every(Boolean))); o.balik = Object.values(BT.say.F).every(f => Object.values(f).every(g => ['tr', 'en'].every(l => g[l].length === 3 && g[l].every(q => q.length > 5 && q.length < 46)))); o.thx = C.filter(q => !BT.say.thx[q.id]).map(q => q.id);
    const sat = (mood, per) => { const cu = { type: Object.assign({}, BT.CUST[0]), ord: { k: 'fileto', f: c.fish, need: 5, got: 5 }, pat: 40 * mood, patMax: 40, mood, slot: 0, c, x: BT.player.x + 1, y: BT.player.y, tone: 0, hair: 0, face: 1, state: 'wait', per }; BT.customers.push(cu); S.rep = 0; const a = BT.stallSt(k).tot; BT.finishOrder(c, cu); cu.odedi = BT.stallSt(k).tot - a; return cu; };
    const grup = (tag, mood) => { BT.stallTag(k, tag); BT.stallSt(k).fb = null; BT.stallSt(k).lc = []; const g = {}; for (let i = 0; i < 80; i++) { const q = sat(mood); g[q.sayC[0]] = (g[q.sayC[0]] || 0) + 1; } BT.customers.length = 0; return [g, BT.stallSt(k).fb.slice()]; };
    o.bekle = grup(1, 0.2); o.pahali = grup(2, 0.7); o.ucuz = grup(0, 1); o.normal = grup(1, 1);
    /* üst üste aynı söz yok */
    let ayni = 0, once = ''; for (let i = 0; i < 120; i++) { const q = sat(0.2); if (q.sayC === once) ayni++; once = q.sayC; } o.ayni = ayni;
    /* aynı anda en çok iki söz */
    BT.customers.length = 0; for (let i = 0; i < 40; i++) sat(1, [i % C.length, i % L.length]); o.ayniAnda = BT.customers.filter(q => q.say).length;
    /* kazanca dokunmaz */
    BT.customers.length = 0; BT.stallTag(k, 1); const p1 = sat(1).odedi; window.HK_SAY_OFF = 1; const p2 = sat(1).odedi; window.HK_SAY_OFF = 0; o.para = [p1, p2];
    /* kayıt */
    const st = BT.stallSt(k); st.last = ['de.astronot', 'kötü<b>', 'isci', 'jp.dede']; st.lc = ['h0', 'p1', '<x>', 'b2']; st.fb = [7, 3, 2]; const d = JSON.parse(JSON.stringify(BT.buildSave())); BT.loadFrom(d); const s2 = BT.stallSt(k); o.kayit = [s2.last, s2.lc, s2.fb];
    delete d.stallSt[k].lc; delete d.stallSt[k].fb; BT.loadFrom(d); o.eski = BT.stallSt(k).last.length; BT.stallSt(k).lc = ['h0', '', 'b2']; BT.stallSt(k).fb = [7, 3, 2]; BT.stallScreen(); return o;
  });
  await p.evaluate(() => document.querySelector('#stallRows .srow').click()); await sleep(150);
  const u = await p.evaluate(() => { const q = document.querySelector('.lastc'); return { say: [...q.querySelectorAll('.says p')].map(e => e.textContent), bar: q.querySelectorAll('u.fb i').length, yazi: q.lastElementChild.textContent, tasma: q.scrollWidth > q.clientWidth + 1 }; });
  ok(R.balik, 'balık sözleri'); ok(R.metin && !R.thx.length, 'eksik söz/teşekkür ' + R.thx); ok(R.bekle[0].b === 80 && R.bekle[1][2] === 80, 'bekleyen ' + JSON.stringify(R.bekle)); ok(R.pahali[0].p > 25 && R.pahali[1][1] === R.pahali[0].p, 'pahalı ' + JSON.stringify(R.pahali));
  ok(R.ucuz[0].u > 20 && !R.ucuz[0].p, 'ucuz ' + JSON.stringify(R.ucuz)); ok(!R.normal[0].p && !R.normal[0].u && !R.normal[0].b, 'normal ' + JSON.stringify(R.normal)); ok(!R.ayni, 'aynı söz üst üste ' + R.ayni); ok(R.ayniAnda > 0 && R.ayniAnda <= 2, 'aynı anda ' + R.ayniAnda);
  ok(R.para[0] === R.para[1] && R.para[0] > 0, 'para ' + R.para); ok(JSON.stringify(R.kayit) === '[["de.astronot","isci","jp.dede"],["h0","","b2"],[7,3,2]]' && R.eski === 3, 'kayıt ' + JSON.stringify([R.kayit, R.eski]));
  ok(u.say.length === 2 && /^Danke! Elin çabukmuş\./.test(u.say[0]) && /^Arigato! Çok bekledim|^Arigato! Buraya/.test(u.say[1]) && u.bar === 3 && /7 memnun · 3 pahalı buldu · 2 çok bekledi/.test(u.yazi) && !u.tasma, 'ekran ' + JSON.stringify(u)); ok(!errs.length, errs[0]);
  console.log(fail.length ? 'YORUM_FAIL\n - ' + fail.join('\n - ') : 'YORUM_OK ' + JSON.stringify([R.pahali, R.ucuz])); await b.close(); process.exit(fail.length ? 1 : 0);
})();
