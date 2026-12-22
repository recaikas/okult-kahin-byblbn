/* v2.29 Dünyadan yolcular: 33 ülke × 33 görünüş, müşteriye atanır, çizimde hata yok, selam ve Yolcu Defteri, kayıt.
   Kullanım: node test-yolcu.js (PW_EXE, URL, SC isteğe bağlı) */
const { chromium, openGame, richCove, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { ctx, p } = await openGame(b, 'tr', { width: 390, height: 844 }, 2, `try{var k='balikci_pref',d=JSON.parse(localStorage.getItem(k)||'{}');d.vis=1;localStorage.setItem(k,JSON.stringify(d))}catch(e){}`);
  const errs = []; p.on('pageerror', e => errs.push('PE: ' + e.message)); p.on('console', m => { if (/warn|error/.test(m.type()) && /HKA|per/i.test(m.text())) errs.push(m.text()); });
  await richCove(p, 6);
  const R = await p.evaluate(async () => {
    window.HK_PER_OFF = 0; BT.day.t = BT.DAY_LEN * 0.45; document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
    const o = { total: BT.per.total(), nc: BT.per.C.length, nl: BT.per.L.length, israel: BT.per.C.some(c => /srail/i.test(c.n.tr + c.n.en)) };
    /* her görünüşü sırayla müşterilere giydir (iki çizim modunda da hatasız çizilsin) */
    const cus = BT.customers; o.cust = cus.length;
    for (let li = 0; li < BT.per.L.length; li++) { cus.forEach((cu, i) => { cu.spec = null; cu.per = [(li + i) % BT.per.C.length, li]; cu.hiT = 0; }); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 1500));
    o.count = BT.per.count();
    const d = BT.buildSave(); o.saved = (d.per || []).length; d.per = ['tr.gezgin', 'xx.gezgin', 'jp.sahte', 5]; BT.loadFrom(d); o.loaded = JSON.stringify(BT.per.q());
    return o;
  });
  if (process.env.SC) await p.screenshot({ path: process.env.SC + '/yolcu.png' });
  await p.evaluate(() => { document.querySelector('#visSeg button[data-v="0"]') && 0; });
  await b.close();
  const ok = R.total === R.nc * R.nl && !R.israel && R.cust > 0 && R.count > 0 && R.saved === R.count && R.loaded === '{"tr.gezgin":1}' && !errs.length;
  console.log(JSON.stringify({ R, YOLCU_OK: ok, errs }));
  process.exit(ok ? 0 : 1);
})();
