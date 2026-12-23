/* v2.27 — Sefer Teknesi + oyun hızı (×1/×2/×3) + yağmurda sıcak yemek bonusu */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.HK_BOAT_OFF = 0; window.HK_WX_OFF = 1; window.HK_FERRY_OFF = 1; });
  const p = await ctx.newPage();
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(800);
  const A = await p.evaluate(() => {
    const o = {}; BT.S.ctrl = 2;
    o.c0 = BT.boat.cards().map(c => c.id + (c.blocked ? '!' : ''));
    BT.S.rep = 1e7; BT.S.lvFloor = 99; BT.S.cash = 1e6;
    o.c1 = BT.boat.cards().map(c => c.id + (c.blocked ? '!' : ''));
    BT.boat.buy(); o.lv = BT.boat.st().lv;
    o.c2 = BT.boat.cards().map(c => c.id + (c.blocked ? '!' : ''));
    o.go = BT.boat.go('yakin'); o.s1 = BT.boat.st();
    o.c3 = BT.boat.cards().map(c => c.id);
    o.again = BT.boat.go('acik');
    BT.boat.tick(3); o.p1 = BT.boat.pos();
    /* v2.31: tekne su düzleminde kalır: su hattı ufkun altında, uzaklaştıkça küçülür, dönüşte yönü değişir */
    { const T0 = BT.boat.st().tot, G = BT.boat.GO, L = []; for (let i = 0; i <= 28; i++) { BT.boat.set({ t: T0 - G * i / 28 }); BT.boat.tick(0); const q = BT.boat.pos(); L.push([q.sy - q.hz, q.s, q.a]); }
      o.yolSu = L.every(q => q[0] > 0); o.yolBoy = L.every((q, i) => !i || (q[1] < L[i - 1][1] && q[0] < L[i - 1][0])); o.yolOran = Math.abs((L[20][0] - 1) / (L[0][0] - 1) - L[20][1]) < 0.01; o.yolSon = L[28][2] === 0 && L[28][1] < 0.2;
      BT.boat.set({ t: 3 }); for (let i = 0; i < 20; i++) { BT.boat.set({ t: 3 }); BT.boat.tick(0.1); } o.yolD = BT.boat.pos().d; }
    BT.boat.set({ t: 0.5 }); const cash0 = BT.S.cash, caught0 = BT.S.caught; BT.boat.tick(1);
    o.s2 = BT.boat.st(); o.dCash = BT.S.cash - cash0; o.dCaught = BT.S.caught - caught0;
    /* lodos: açık deniz erken döner */
    BT.boat.go('acik'); BT.boat.tick(20); BT.wx.start(); BT.boat.tick(0.1); o.s3 = BT.boat.st(); o.whyStorm = BT.boat.why('yakin'); BT.wx.stop(false);
    BT.boat.set({ t: 0.2 }); BT.boat.tick(1); o.s4 = BT.boat.st();
    /* kayıt */
    BT.boat.go('uzak'); o.sv = BT.boat.save(); const js = JSON.stringify(BT.buildSave()); o.hasBoat = JSON.parse(js).boat;
    BT.boat.load(null); o.nul = BT.boat.st(); BT.boat.load(o.sv); o.back = BT.boat.st();
    BT.boat.load([9, 1, 'xx', 'a', -5, 0, 2]); o.bad = BT.boat.st();
    BT.boat.load(o.sv);
    /* hız */
    BT.spd.set(1); BT.spd.cycle(); o.sp2 = [BT.spd.get(), BT.spd.eff()]; BT.spd.cycle(); o.sp3 = [BT.spd.get(), BT.spd.eff()]; BT.spd.cycle(); o.sp1 = BT.spd.get();
    BT.spd.set(3); BT.day.phase = 'summary'; o.spSum = BT.spd.eff(); BT.day.phase = 'play'; BT.S.ctrl = 1; o.spTut = BT.spd.eff(); BT.S.ctrl = 2; BT.spd.set(1);
    o.hot = BT.rainHot;
    return o;
  });
  ok(!A.c0.includes('mboat') || A.c0.includes('mboat!'), 'Sv1\'de tekne alınabiliyor ' + A.c0);
  ok(A.c1.includes('mboat'), 'tekne kartı yok ' + A.c1);
  ok(A.lv === 1, 'tekne alınmadı');
  ok(A.yolSu && A.yolBoy && A.yolOran && A.yolSon && A.yolD === -1, 'tekne su düzleminde gitmiyor ' + JSON.stringify([A.yolSu, A.yolBoy, A.yolOran, A.yolSon, A.yolD]));
  ok(A.c2.includes('mbyakin') && A.c2.includes('mbacik') && A.c2.includes('mbuzak'), 'sefer kartları yok ' + A.c2);
  ok(A.go === true && A.s1.sea === 1 && A.s1.k === 'yakin' && A.s1.t > 60, 'sefere çıkmadı ' + JSON.stringify(A.s1));
  ok(A.c3.includes('mbsea') && !A.c3.includes('mbyakin'), 'denizdeyken kartlar yanlış ' + A.c3);
  ok(A.again === false, 'denizdeyken ikinci sefer açıldı');
  ok(A.p1.x < -6.2, 'tekne rıhtımdan açılmadı ' + JSON.stringify(A.p1));
  ok(A.s2.sea === 0 && A.s2.n === 1, 'tekne dönmedi ' + JSON.stringify(A.s2));
  ok(A.dCash > 0 || A.dCaught > 0, 'av hiçbir yere gitmedi ' + A.dCash + '/' + A.dCaught);
  ok(A.s3.st === 1 && A.s3.t <= 7.01, 'lodosta erken dönmedi ' + JSON.stringify(A.s3));
  ok(A.s4.sea === 0, 'lodostan sonra dönmedi');
  ok(Array.isArray(A.hasBoat) && A.hasBoat[0] === 1 && A.hasBoat[2] === 'uzak', 'kayıtta tekne yok ' + JSON.stringify(A.hasBoat));
  ok(A.nul === null, 'boş kayıtta tekne oluştu');
  ok(A.back && A.back.sea === 1 && A.back.k === 'uzak' && A.back.t > 100, 'kayıttan dönmedi ' + JSON.stringify(A.back));
  ok(A.bad && A.bad.lv === 3 && A.bad.sea === 0 && A.bad.t === 0, 'bozuk kayıt temizlenmedi ' + JSON.stringify(A.bad));
  ok(A.sp2[0] === 2 && A.sp2[1] === 2 && A.sp3[0] === 3 && A.sp1 === 1, 'hız döngüsü yanlış ' + JSON.stringify(A));
  ok(A.spSum === 1 && A.spTut === 1, 'gün kapanışında / öğreticide hız ×1 olmalı ' + A.spSum + '/' + A.spTut);
  ok(A.hot === 1.2, 'yağmur bonusu yok');
  /* GÜN kutusuna dokunmak hızı değiştirir; dokunma alanı en az 44 px (kutu + ::before ile 10 px yukarı/aşağı) */
  const box = await p.locator('#dayChip').boundingBox();
  await p.tap('#dayChip'); await sleep(300);
  const T = await p.evaluate(() => ({ s: BT.spd.get(), lbl: document.getElementById('hDay').textContent, spd: document.getElementById('dayChip').classList.contains('spd') }));
  ok(T.s === 2 && /×2/.test(T.lbl) && T.spd, 'GÜN kutusu hızı değiştirmedi ' + JSON.stringify(T));
  const hit = await p.evaluate(b => { const c = document.getElementById('dayChip'); const e = document.elementFromPoint(b.x + b.width / 2, b.y - 6); return !!e && (e === c || c.contains(e)); }, box);
  ok(box && box.height + 20 >= 44 && hit, 'GÜN kutusunun dokunma alanı küçük ' + JSON.stringify(box) + ' ' + hit);
  /* çizim: tekne dönüşte (sandıklar + martılar) ve iki görüntü ayarında hatasız */
  await p.evaluate(() => { BT.spd.set(1); BT.boat.set({ t: 4 }); document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')); });
  await sleep(1200);
  await p.screenshot({ path: '/tmp/sefer.png' });
  console.log(JSON.stringify({ A, T, box }));
  if (errs.length) fail.push('hatalar: ' + errs.join(' | '));
  console.log(fail.length ? 'HATALAR:\n - ' + fail.join('\n - ') : 'TAMAM: Sefer Teknesi + oyun hızı testi geçti');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
