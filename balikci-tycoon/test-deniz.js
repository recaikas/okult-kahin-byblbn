/* v2.31 — Deniz Haritası: av yerleri, bolluk, saat, takım, kaptanlık, ağ çekme, kaptana bırak, rekor, kayıt (eski kayıt dahil) */
const { chromium } = require('./test-offline');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(); const fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.HK_BOAT_OFF = 0; window.HK_WX_OFF = 1; window.HK_FERRY_OFF = 1; window.HK_HELP_OFF = 1; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await sleep(900);
  await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await p.click('#heroGo'); await p.click('#nameGo'); await p.click('#autoOpts button[data-m="10"]'); await sleep(700);
  const A = await p.evaluate(() => {
    const o = {}, X = BT.sea, B = BT.boat; BT.S.ctrl = 2; BT.S.tut = 99; BT.S.rep = 1e7; BT.S.lvFloor = 99; BT.S.cash = 1e6;
    o.noBoat = X.open(); B.buy();
    /* eski kayıt: 7 alanlı tekne */
    B.load([2, 1, 'uzak', 100, 192, 0, 5]); o.old = { st: B.st(), q: X.q() };
    B.load([3, 0, '', 0, 0, 0, 0]); const q = X.q(); q.at = 1;   /* kaptan kendi çıkmasın: elle seçilmiş say */
    o.cards = B.cards().map(c => c.id);
    /* saat: hamsi sabah çıkar, öğle seyrekleşir */
    const pr = (g, r, s, f) => X.w(g, r, s).find(e => e.f === f).p;
    o.ham = [pr(0, 0, 0, 'hamsi'), pr(0, 0, 1, 'hamsi')]; o.par = [pr(1, 0, 2, 'levrek'), pr(1, 1, 2, 'levrek')];
    o.sum = X.G.map((g, i) => [0, 1, 2].map(s => X.w(i, 0, s).reduce((a, e) => a + e.p, 0)));
    /* bolluk: avlandıkça azalır, dinlenince gelir */
    const y0 = q.y[0]; B.go('yakin'); o.g = q.g; B.set({ t: 0.1 }); B.tick(0.2); o.y1 = q.y[0]; o.y0 = y0; o.n = q.n; o.xp = q.xp; o.rec = JSON.stringify(q.rec);
    q.y[0] = 0.3; const m3 = X.mul(0, 0, 0); q.y[0] = 1; o.mul = [m3, X.mul(0, 0, 0)]; q.y[0] = 0.3; X.tick(150); o.y2 = q.y[0]; for (let i = 0; i < 20; i++) X.tick(100); o.yMax = Math.max(...q.y);
    /* takım */
    BT.S.cash = 100; o.poor = X.gear(1); BT.S.cash = 1e5; const c0 = BT.S.cash; o.buy = X.gear(1); o.cost = c0 - BT.S.cash; X.gear(0); const c1 = BT.S.cash; X.gear(1); o.free = c1 - BT.S.cash;
    B.set({ lv: 1 }); o.girLv = X.gear(2); B.set({ lv: 3 }); X.gear(0);
    /* kapalı yer */
    q.xp = 0; o.capt = [X.cap().l]; B.go('acik', 3); o.lockG = q.g; o.busy = [X.gear(1), q.gr, q.nx]; B.set({ t: 0.1 }); B.tick(0.2); o.busy.push(q.gr, q.nx); X.gear(0);
    q.xp = 300; o.capt.push(X.cap().l); q.y[3] = 1; B.go('acik', 3); o.openG = q.g;
    /* ağ teklifi ve çekme */
    X.haulTick(0.1); for (let i = 0; i < 400 && q.h !== 1; i++) B.tick(0.5); o.h = [q.h, q.ht, B.st().t / B.st().tot];
    /* üç oyunun üçü de: iyi oynayan çok alır, hiç oynamayan bir şey kaybetmez */
    const AV = HKA.av, bot = O => { if (O.tk === 'uz') { let m = null; O.bal.forEach(b => { if (b.ge) return; const e = (172 - b.x) / b.v; if (e < 1.3 && (!m || e < m.e)) m = { e, y: b.y }; }); if (m) AV.surukle(100, m.y); } else if (O.tk === 'par') O.kanca.forEach(k => { if (k.h === 3 && k.t0 - k.t > 0.35) AV.dokun(k.x, 200); }); else { const s = O.sur.slice().sort((a, b) => b.b.length - a.b.length)[0]; if (!s) return; if (O.dv === undefined) O.dv = Math.atan2(O.ty - s.y, O.tx - s.x); O.dv += 0.055; AV.surukle(s.x + Math.cos(O.dv) * 44, s.y + 20 + Math.sin(O.dv) * 37); } };
    const play = (gr, sk) => { q.gr = gr; q.h = 1; q.ht = 20; q.hm = 1; X.haulOpen(); const H = X.haul(); H.man = 1; AV.dokun(sk ? 128 : 5, sk ? 170 : 299); if (!sk) AV.birak(); let i = 0; for (; i < 3000 && !H.end; i++) { if (sk) bot(H.o); X.haulTick(1 / 60); } const r = [H.r, q.hm, H.o.av.length, Math.round(i / 6) / 10]; H.endT = 0; X.haulClose(); return r; };
    o.oyun = {}; q.own = [1, 1, 1]; for (let g = 0; g < 3; g++) { o.oyun[g] = { iyi: [], hic: [] }; for (let i = 0; i < 8; i++) { o.oyun[g].iyi.push(play(g, 1)); o.oyun[g].hic.push(play(g, 0)); } } q.gr = 0;
    q.h = 1; q.hm = 1; X.haulOpen(); X.haul().man = 1; AV.dokun(100, 100); for (let i = 0; i < 300; i++) { bot(X.haul().o); X.haulTick(1 / 60); } X.haulClose(); o.yarim = [q.hm, q.h]; q.hm = 1;
    q.h = 1; q.ht = 20; q.hm = 1; X.haulOpen(); const ys = X.save(); X.haulClose(); o.left = [q.h, q.hm, ys.h, ys.hm, ys.ht > 5]; q.h = 1; X.haulOpen(); X.haul().man = 1; document.getElementById('haulBtn').onclick(); o.birak = [q.h, q.hm, X.haul().on];
    /* teklif süresi dolarsa tayfa çeker */
    q.h = 1; q.ht = 1; q.hm = 1; B.tick(2); o.exp = [q.h, q.hm]; q.h = 1; q.hm = 1; B.set({ st: 1 }); B.tick(0.1); o.firtina = [q.h, q.hm]; B.set({ st: 0 }); B.set({ t: 0.1 }); B.tick(0.2); o.home = B.st().sea;
    /* kaptana bırak */
    q.auto = 1; q.xp = 300; for (let i = 0; i < 20; i++) B.tick(0.5); o.auto = [B.st().sea, B.st().k, BT.S.cash]; q.auto = 0; B.set({ t: 0.1 }); B.tick(0.2);
    /* kendiliğinden: seviye gelince açılır, döner dönmez yine çıkar, elle kapatan kapalı kalır, eski kayıt bir kez geçer */
    const say = n => { let c = 0, was = B.st().sea; for (let i = 0; i < n; i++) { B.tick(0.25); const z = B.st().sea; if (z && !was) c++; was = z; } return c; }, bek = () => { X.UI.dep = 9; return X.wait().k; };
    BT.day.t = 10; BT.day.phase = 'play'; BT.S.cash = 1e5; q.at = 0; q.auto = 0; q.xp = 0; o.oto = { once: [say(60), q.auto], }; q.xp = 170; o.oto.sonra = [say(60), q.auto, q.at]; q.gr = 1; o.oto.tur = say(4 * 600); o.oto.gr = q.gr; q.gr = 0;
    B.set({ sea: 0 }); q.auto = 0; q.at = 1; o.oto.elle = [say(100), q.auto, bek()]; const sv0 = X.save(); B.load([3, 0, '', 0, 0, 0, 9, sv0]); o.oto.elleKayit = [say(100), X.q().auto, X.q().at];
    const esk = JSON.parse(JSON.stringify(sv0)); delete esk.at; delete esk.nx; B.load([3, 0, '', 0, 0, 0, 9, esk]); o.oto.eski = [say(100), X.q().auto]; B.set({ sea: 0 });
    /* kaptan sürerken ağ işi hiç sorulmaz: düğme yok, kayıp yok, günlük iş yok; elle seferde sorulur */
    { const z = X.q(), gez = (au, el) => { B.set({ sea: 0 }); z.auto = au; z.at = 1; z.h = 0; z.hm = 1; X.UI.dep = -999; if (el) B.go('yakin'); let g = 0, hm = 1, i = 0; for (; i < 4000 && B.st().sea; i++) { B.tick(0.05); if (z.h === 1) g++; if (B.st().sea) hm = z.hm; } return [g > 0, hm]; };
      o.kap = { elle: gez(0, 1), kaptan: gez(1, 1) }; B.set({ sea: 0 }); z.auto = 0; B.go('yakin'); for (let i = 0; i < 4000 && z.h !== 1; i++) B.tick(0.05); z.auto = 1; B.tick(0.05); o.kap.devral = [z.h, z.hm]; B.set({ sea: 0 });
      window.HK_DJ_OFF = 0; const P = BT.dj.POOL.haul; z.auto = 0; o.kap.is0 = P.ok(); z.auto = 1; o.kap.is1 = P.ok(); BT.S.dj = { d: BT.day.n, j: [['serve', 999, 0], ['haul', 1, 0]], all: 0, v: 0 }; BT.dj.tick(1); o.kap.is2 = BT.S.dj.j.map(j => j[0]); BT.S.dj = null; window.HK_DJ_OFF = 1;
      z.auto = 0; X.open(0); const pe = document.getElementById('seaFoot').textContent; z.auto = 1; X.render(); o.kap.yazi = [(pe.match(/%30 az/g) || []).length === 2 && /%50 fazla/.test(pe), /kaptan çeker/.test(document.getElementById('seaFoot').textContent)]; X.close();
      B.go('yakin'); z.h = 0; const es = JSON.parse(JSON.stringify(X.save())); delete es.kp; B.load([3, 1, 'yakin', 30, 49, 0, 5, es]); o.kap.eskiYol = X.q().kp; B.set({ sea: 0 }); }
    /* Ben de gidiyorum: üç aşama, av hemen gelir, sonra tekne sefer süresi kadar boşaltılır */
    window.sefBot=function(O,dt,K){const A=HKA.av,F=A.sefer,N=()=>Math.random()+Math.random()-1;K.t=(K.t||0)+dt;const lag=K.lag||.2,noi=K.noi===undefined?6:K.noi;if(!O.basla||O.bit)return;if(K.O!==O){K.O=O;K.y=null;K.w=0;K.hold=0}
     const press=(x,y)=>A.dokun(x,y);
     if(O.tk==='sur'){let h=O.ty;if(O.og){if(O.og<4)h=O.ogy;else if(O.oge)h=O.oge.y>A.boy()/2?O.oge.y-70:O.oge.y+70;}else{const s=F.simdiki(O);h=(s&&O.yol>=s.x?F.suruY(O,s,O.yol):F.yolY(O,O.yol+46));if(K.can&&!O.can.al){const d=O.can.x-O.yol;if(d>0&&d<110)h=O.can.y}}K.w-=dt;if(K.w<=0){K.w=lag;if(!O.bas)press(90,h);A.surukle(90,h+N()*noi)}}
     else if(O.tk==='at'){K.w+=dt;const L=O.og?[O.ogs]:O.sur;if(O.ag.length){K.w=0;return}if(!O.bas&&O.og===3&&O.ogs.st!==2)return;const s=L.filter(s=>s.st===2||K.acele||(O.og&&O.og<3)).sort((a,b)=>b.b.length-a.b.length)[0];if(!O.bas){if(s&&K.w>lag+.3){press(s.x+N()*noi*1.5,s.y+26+N()*noi*1.5);K.w=0}}else{if(s&&K.w<.3)A.surukle(s.x+N()*noi,s.y+26+N()*noi);if(K.w>.45){A.birak();K.w=0}}}
     else if(O.tk==='cek'){K.w+=dt;const Y=F.agMer(O),z=O.yir[0];if(z&&z.t>lag+.35&&K.w>.25){A.birak();press(128+z.x+N()*noi,Y+z.y+N()*noi);A.birak();K.w=0;return}if(O.mar&&!O.mar.git&&O.mar.a>lag+.3&&K.w>.25){A.birak();press(O.mar.x,O.mar.y);A.birak();K.w=0;return}if(!O.bas&&O.ge<.2&&K.w>lag){press(128,A.boy()-70);K.w=0;K.g=0}if(O.bas){if(O.ge>.74)K.g=(K.g||0)+dt;if(K.g>lag){A.birak();K.g=0;K.w=0}}}
    };
    { const z = X.q(), AV = HKA.av, oyna = (gi, sk, dur) => { const H = X.haul(), t = [0, 0, 0], K = { lag: 0.2, noi: 6, can: 1 }; H.man = 1; for (let i = 0; i < 14000 && !(H.end && H.i === 2) && !(dur && H.i === dur); i++) { const O = H.o; if (!O.basla && !O.bit) AV.basla(); if (sk) sefBot(O, 1 / 60, K); X.haulTick(1 / 60); t[H.i] += 1 / 60; } return t; };
      const hazir = (kp) => { B.set({ sea: 0, t: 0 }); z.dol = 0; z.xp = 5000; z.auto = kp; z.at = 1; z.tf = ''; z.h = 0; BT.S.cash = 1e5; BT.day.phase = 'play'; BT.day.t = 20; X.UI.dep = -1e9; z.y = z.y.map(() => 1); z.og = 7; };
      o.sef = { iyi: [], hic: [], kap: [] }; const n0 = B.st().n;
      for (let g = 0; g < 6; g++) { hazir(0); z.gr = g % 3; const c0 = BT.S.cash; o.sef.ac = X.sefer(g); if (g === 0) { o.sef.ucret = c0 - BT.S.cash; o.sef.yol = [B.st().sea, X.haul().plan.join(), X.save().dol]; } const t = oyna(g, 1); const hm = z.hm, sk = X.haul().sk.slice(), cc = BT.S.cash, ca = BT.S.caught; X.haul().endT = 0; X.haulClose(); o.sef.iyi.push([hm, sk.map(v => +v.toFixed(2)).join('/'), Math.round(t[0] + t[1] + t[2]), B.st().sea, z.dol > 30, BT.S.cash > cc || BT.S.caught > ca, z.hm]); }
      o.sef.n = B.st().n - n0; o.sef.mes = [B.go('yakin'), X.sefer(0), X.wait().k]; const d0 = z.dol; B.tick(5); o.sef.say = +(d0 - z.dol).toFixed(1); const kj = X.save(); o.sef.kay = Math.abs(kj.dol - z.dol) < 1 && X.load(kj).dol === kj.dol; z.auto = 1; o.sef.bek = X.wait().k; B.tick(z.dol + 0.1); X.UI.dep = 9; o.sef.bek2 = X.wait().k; z.auto = 0;
      hazir(0); X.sefer(0); oyna(0, 0); o.sef.hic = [z.hm, X.haul().r]; X.haul().endT = 0; X.haulClose(); hazir(1); X.sefer(0); oyna(0, 0); o.sef.kap = [z.hm, z.kp]; X.haul().endT = 0; X.haulClose();
      hazir(0); X.sefer(0); oyna(0, 1, 1); const js = X.save(); X.haulClose(); o.sef.yari = [B.st().sea, z.dol, js.h, js.hm]; for (let i = 0; i < 4000 && z.h !== 1 && B.st().sea; i++) B.tick(0.05); o.sef.yariH = z.h; hazir(0); z.gr = 0; BT.S.cash = 5; o.sef.fakir = X.sefer(0); hazir(0);
      /* ilk sefer öğretir: üç aşama da yaptırarak, bir kez; kayıtta kalır, eski kayıt bir kez görür; sonrakinde yalnız kart */
      z.og = 0; z.gr = 0; X.sefer(0); const O1 = X.haul().o; o.ogr = [O1.og, O1.basla, document.getElementById('haulBtn').textContent]; AV.adim(5); o.ogr.push(O1.t, O1.yol); oyna(0, 1); o.ogr.push(z.og, X.haul().sk.every(v => v > 0.5), X.save().og); X.haul().endT = 0; X.haulClose();
      hazir(0); X.sefer(0); const G = document.getElementById('haulG'); o.kart = [X.haul().o.og, X.haul().o.basla, !G.classList.contains('hidden'), G.querySelectorAll('canvas').length]; document.getElementById('haulBtn').onclick(); o.kart.push(X.haul().o.basla, G.classList.contains('hidden')); X.haulClose();
      hazir(0); z.og = 0; X.sefer(0); document.getElementById('haulBtn').onclick(); o.gec = [z.og, X.haul().o.og, X.haul().end]; X.haulClose(); const e2 = JSON.parse(JSON.stringify(X.save())); delete e2.og; o.eskiOg = X.load(e2).og; B.set({ sea: 0 }); hazir(0); }
    { const z = X.q(); o.bek = {}; z.auto = 1; o.bek.go = bek(); BT.S.cash = 90; o.bek.para = bek(); o.bek.paraT = X.wait().t; o.bek.ciktimi = say(60); BT.S.cash = 1e5; BT.day.t = 296; o.bek.gece = bek(); BT.day.t = 10; HKG.v('WX').on = 1; o.bek.lodos = bek(); HKG.v('WX').on = 0; z.auto = 0; o.bek.off = bek(); z.xp = 0; o.bek.lock = bek(); z.xp = 300; B.go('yakin'); z.auto = 1; o.bek.sea = bek(); B.set({ sea: 0 }); }
    BT.day.t = 280; o.sabah = X.w ? [0, 2].map(g => { X.open(g); const t = document.querySelector('#seaBody .seg').textContent; X.close(); return t; }) : 0; BT.day.t = 10; B.load([3, 0, '', 0, 0, 0, 0]); X.q().xp = 300; X.q().at = 1;
    /* kayıt */
    B.go('uzak'); X.q().rec.ton = 200; const sv = JSON.parse(JSON.stringify(BT.buildSave())).boat; B.load(sv); o.rt = [['y', 'gr', 'own', 'xp', 'g', 'sel', 'h', 'hm', 'auto', 'n'].every(k => JSON.stringify(X.save()[k]) === JSON.stringify(sv[7][k])) && X.save().rec.ton === 200, B.st().k];
    B.load([2, 1, 'yakin', 20, 60, 0, 1, { y: ['a', 9, -3], gr: 7, own: 'x', xp: 'b', rec: { ton: 9999, hamsi: -4, zz: 5 }, g: 5, sel: { yakin: 4 }, h: 9, hm: 50 }]); o.bad = JSON.parse(JSON.stringify(X.q()));
    B.load([3, 0, '', 0, 0, 0, 0]); X.q().xp = 300; X.q().at = 1;
    window.HK_SEA_OFF = 1; o.off = [X.open(), B.go('yakin')]; window.HK_SEA_OFF = 0; B.set({ sea: 0 });
    return o;
  });
  const near = (a, x) => Math.abs(a - x) < 1e-6;
  ok(A.noBoat === false, 'teknesiz harita açıldı');
  ok(A.old.st.sea === 1 && A.old.st.k === 'uzak' && A.old.q.g === 4 && A.old.q.y.every(v => v === 1), 'eski kayıt ' + JSON.stringify(A.old));
  ok(A.cards.includes('mbmap') && A.cards.includes('mbuzak'), 'kartlar ' + A.cards);
  ok(A.ham[0] > 0.55 && A.ham[1] < 0.45, 'saat etkisi yok ' + A.ham); ok(A.par[1] > A.par[0], 'paraketa iri balığı artırmadı ' + A.par);
  ok(A.sum.flat().every(v => near(v, 1)), 'olasılıklar 1 etmiyor');
  ok(A.g === 0 && A.y1 < A.y0 - 0.15 && A.n === 1 && A.xp > 10 && A.rec.length > 5, 'sefer sonrası ' + JSON.stringify([A.g, A.y0, A.y1, A.n, A.xp, A.rec]));
  ok(A.mul[1] > A.mul[0] * 1.7, 'bolluk avı değiştirmiyor ' + A.mul); ok(A.y2 > 0.5 && A.yMax <= 1, 'balık geri gelmiyor ' + A.y2);
  ok(A.poor === false && A.buy === true && A.cost === 2500 && A.free === 0 && A.girLv === false, 'takım ' + JSON.stringify([A.poor, A.buy, A.cost, A.free, A.girLv]));
  ok(A.capt[0] === 1 && A.capt[1] === 3 && A.lockG === 2 && A.openG === 3 && A.busy.join() === 'true,0,1,1,-1', 'kaptanlık kilidi ' + JSON.stringify([A.capt, A.lockG, A.openG]));
  ok(A.h[0] === 1 && A.h[2] < 0.56 && A.h[2] > 0.3, 'ağ teklifi ' + A.h);
  for (const g of [0, 1, 2]) { const O = A.oyun[g], n = O.iyi.filter(r => r[0] >= 2).length; ok(n >= 6 && O.iyi.every(r => r[1] >= 0.7 && r[1] <= 1.3 && r[3] < 27), 'iyi oyuncu ' + g + ' ' + JSON.stringify(O.iyi)); ok(O.iyi.every(r => (r[0] >= 1) === (r[1] >= 1)), 'yıldız ile av uyuşmuyor ' + g); ok(O.hic.every(r => r[1] >= 0.7) && O.hic.filter(r => r[1] <= 0.95).length >= 6, 'oynamayan kaybetmedi ' + g + ' ' + JSON.stringify(O.hic)); ok(O.hic.filter(r => r[0] >= 2).length <= 2, 'oynamadan yıldız ' + g + ' ' + JSON.stringify(O.hic)); }
  ok(A.yarim[0] >= 0.7 && A.yarim[1] === 2, 'yarıda bırakma ' + A.yarim);
  { const O = A.oto; ok(O.once[0] === 0 && !O.once[1], 'seviye gelmeden çıktı ' + O.once); ok(O.sonra[0] >= 1 && O.sonra[1] === 1 && !O.sonra[2], 'kaptan yetişince kendiliğinden çıkmadı ' + O.sonra); ok(O.tur >= 4, 'dönünce yeniden çıkmıyor ' + O.tur); ok(O.gr === 1, 'takım değişti'); ok(O.elle.join() === '0,0,off' && O.elleKayit.join() === '0,0,1', 'elle kapatanın seçimi kaldı mı ' + JSON.stringify([O.elle, O.elleKayit])); ok(O.eski[0] >= 1 && O.eski[1] === 1, 'eski kayıt geçmedi ' + O.eski); }
  { const K = A.kap; ok(K.elle[0] && K.elle[1] === 0.7, 'elle seferde ağ sorulmadı / kayıp yok ' + K.elle); ok(!K.kaptan[0] && K.kaptan[1] === 1 && K.devral.join() === '2,1', 'kaptanlı seferde ağ soruldu ' + JSON.stringify(K)); ok(K.is0 && !K.is1 && K.is2.length === 2 && !K.is2.includes('haul'), 'günlük iş ' + JSON.stringify(K.is2)); ok(K.yazi.every(Boolean) && K.eskiYol === 1, 'yazı / eski yol ' + JSON.stringify([K.yazi, K.eskiYol])); }
  { const F = A.sef, v = F.iyi; ok(F.ac && F.ucret === 70 && F.yol[0] === 1 && F.yol[1] === 'sur,at,cek', 'sefere binme ' + JSON.stringify([F.ac, F.ucret, F.yol])); ok(v.every(r => r[0] >= 1.15 && r[0] <= 1.5 && r[2] >= 85 && r[2] <= 150 && r[3] === 0 && r[4] && r[5] && r[6] === 1) && F.n === 6, 'üç aşamalı sefer ' + JSON.stringify(v) + F.n);
    ok(F.mes[0] === false && F.mes[1] === false && F.say === 5 && F.kay && F.bek === 'dol' && F.bek2 === 'go', 'boşaltma ' + JSON.stringify([F.mes, F.say, F.kay, F.bek, F.bek2])); ok(F.hic[0] >= 0.7 && F.hic[0] < 1 && F.kap[0] >= 1 && F.kap[1] === 1, 'oynamayan ' + JSON.stringify([F.hic, F.kap])); ok(F.yari[0] === 1 && !F.yari[1] && F.yari[2] === 0 && F.yari[3] === 1 && F.yariH === 1 && F.fakir === false, 'yarıda inme ' + JSON.stringify([F.yari, F.yariH, F.fakir])); }
  ok(A.ogr[0] === 1 && A.ogr[1] === 1 && /ÖĞRETMEYİ GEÇ/.test(A.ogr[2]) && A.ogr[3] === 0 && A.ogr[4] === 0 && A.ogr[5] === 7 && A.ogr[6] && A.ogr[7] === 7, 'ilk sefer öğretmesi ' + JSON.stringify(A.ogr)); ok(A.kart.join() === '0,0,true,3,1,true', 'aşama kartı ' + JSON.stringify(A.kart)); ok(A.gec.join() === '1,0,0' && A.eskiOg === 0, 'öğretmeyi geçme / eski kayıt ' + JSON.stringify([A.gec, A.eskiOg]));
  ok(['go', 'para', 'gece', 'lodos', 'off', 'lock', 'sea'].every(k => A.bek[k] === k) && A.bek.ciktimi === 0 && /yetmiyor/.test(A.bek.paraT), 'bekleme nedenleri ' + JSON.stringify(A.bek)); ok(/sabah/.test(A.sabah[1]), 'geceye sarkan sefer ' + A.sabah);
  ok(A.left.join() === '1,1,1,1,true' && A.birak.join() === '2,0.7,0' && A.exp.join() === '2,0.7' && A.firtina.join() === '2,1' && A.home === 0, 'teklif sonu ' + JSON.stringify([A.left, A.birak, A.exp, A.firtina, A.home]));
  ok(A.auto[0] === 1 && A.auto[1], 'kaptan kendi çıkmadı ' + A.auto); ok(A.rt[0] && A.rt[1] === 'uzak', 'kayıt turu ' + A.rt);
  ok(A.bad.y.every(v => v >= 0.06 && v <= 1) && A.bad.gr === 0 && !A.bad.rec.ton === false === (A.bad.rec.ton === 270) && !A.bad.rec.hamsi && A.bad.g === 0 && A.bad.sel.yakin === 0 && A.bad.hm <= 1.5, 'bozuk kayıt ' + JSON.stringify(A.bad));
  ok(A.off[0] === false && A.off[1] === true, 'kapalıyken eski sefer ' + A.off);
  /* arayüz TR/EN: taşma ve boş metin yok; dokunarak sefer, çip, basılı tutma */
  await p.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')));
  for (const l of ['tr', 'en']) {
    await p.evaluate(l => { HKG.v('setLangTo')(l); BT.sea.UI.tf = 1; BT.sea.UI.rk = 1; BT.sea.open(1); }, l); await sleep(200);
    const u = await p.evaluate(() => { const c = document.querySelector('#seaScr .card'), b = document.getElementById('seaBody'); return { t: /undefined|NaN|\{\w+\}|\bsea[A-Z]\w*/.exec(c.textContent), ov: b.scrollWidth - b.clientWidth, w: [...b.querySelectorAll('button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), n: b.querySelectorAll('.nmap button').length, h: [...c.querySelectorAll('.go2,.sea2,.seg3 button,.tfh,.serb')].map(e => Math.round(e.getBoundingClientRect().height)) }; });
    ok(!u.t && u.ov <= 0 && !u.w.length && u.n === 6 && u.h.every(v => v >= 40), l + ' panel ' + JSON.stringify(u));
    await p.evaluate(() => BT.sea.close());
  }
  await p.evaluate(() => { HKG.v('setLangTo')('tr'); BT.S.cash = 1e5; BT.sea.open(0); }); await p.tap('[data-sg="2"]'); await sleep(80); await p.tap('#seaFoot [data-go]'); await sleep(200);
  const U = await p.evaluate(() => ({ g: BT.sea.q().g, sea: BT.boat.st().sea, cash: BT.S.cash, hid: document.getElementById('seaScr').classList.contains('hidden') })); ok(U.g === 2 && U.sea === 1 && U.cash <= 1e5 - 300 && U.hid, 'dokunarak sefer ' + JSON.stringify(U));
  await p.evaluate(() => { for (let i = 0; i < 400 && BT.sea.q().h !== 1; i++) BT.boat.tick(0.5); }); await sleep(400);
  ok(await p.isVisible('#seaChip'), 'AĞ DOLDU düğmesi görünmüyor'); await p.tap('#seaChip'); await sleep(300);
  const bx = await p.locator('#haulCv').boundingBox(), hz = () => p.evaluate(() => { const o = BT.sea.haul().o; return { t: o.t, y: o.agY, b: o.basla, p: BT.paused(), bt: document.getElementById('haulBtn').textContent, g: document.getElementById('haulBtn').getBoundingClientRect().bottom <= innerHeight }; }); const z0 = await hz(); await sleep(300); const z1 = await hz();
  await p.mouse.move(bx.x + 90, bx.y + bx.height * 0.8); await p.mouse.down(); await sleep(500); const z2 = await hz(); await p.mouse.move(bx.x + 90, bx.y + bx.height * 0.4, { steps: 4 }); await sleep(500); const z3 = await hz(); await p.mouse.up();
  ok(z0.t === 0 && z1.t === 0 && !z1.b && z1.p && z1.g, 'dokunmadan süre başladı ' + JSON.stringify([z0, z1])); ok(z2.b && z2.t > 0.2 && z2.y > z3.y + 60 && z2.bt !== z1.bt, 'parmakla ağ ' + JSON.stringify([z2, z3])); await p.screenshot({ path: '/tmp/deniz-hal.png' });
  await p.tap('#haulBtn'); await sleep(900); ok(await p.evaluate(() => BT.sea.haul().end === 1 && BT.sea.q().hm >= 0.7 && /Av/.test(document.getElementById('haulP').textContent)), 'bitince sonuç yok'); await p.tap('#haulBtn'); await sleep(150); ok(!(await p.isVisible('#haulScr')), 'sonuç kapanmadı');
  await p.evaluate(() => BT.sea.haulClose()); await sleep(150); ok(!(await p.evaluate(() => BT.paused())), 'kapanınca oyun duruyor');
  /* SEFERE HAZIR etiketine dokununca harita açılır */
  await p.evaluate(() => { BT.boat.set({ sea: 0, t: 0 }); BT.player.x = 0.8; BT.player.y = 3.2; }); await sleep(900);
  const hr = await p.evaluate(() => HKG.v('UIHIT').sea || null); ok(!!hr, 'tekne etiketi yok'); if (hr) { await p.touchscreen.tap(hr.x + hr.w / 2, hr.y + hr.h / 2); await sleep(250); ok(await p.isVisible('#seaScr'), 'etikete dokununca harita açılmadı'); }
  /* tayfa: ekipten biri denize çıkar; işi durur, huyu avı etkiler, dönünce yerine gelir; kayıtta kalır */
  const F = await p.evaluate(() => {
    const o = {}, S = BT.S, X = BT.ek, TF = BT.tf, q = S.boat, st = HKG.v('gameStep'), HI = id => X.HUY.findIndex(h => h.id === id); document.querySelectorAll('.overlay').forEach(e => e.classList.add('hidden')); BT.syncPause && BT.syncPause();
    window.HK_EMEK_OFF = 0; window.HK_EK_OFF = 0; q.sea = 0; q.t = 0; S.cash = 1e5; S.boat.s.auto = 0; S.boat.s.at = 1; BT.workers.length = 0; BT.day.t = 10; BT.day.phase = 'play';
    const w = BT.hire('tezgahtar', true, 0), w2 = BT.hire('hamal', true, 0); [w, w2].forEach(k => { X.init(k); k.en = 0.9; k.mo = 0.5; k.xp = 0; k.hy = HI('pratik'); });
    const m0 = BT.sea.mul(0, 0, 0), d0 = TF.dur({ dur: 100 }); TF.pick(0); o.mul = BT.sea.mul(0, 0, 0) / m0; o.dur = TF.dur({ dur: 100 }) / d0;
    w.hy = HI('gece'); o.gece = [BT.sea.mul(0, 0, 0) / m0, BT.sea.mul(0, 0, 2) / BT.sea.mul(0, 0, 0)]; w.hy = HI('kanaat'); o.fuel = TF.fuel({ fuel: 100 });
    TF.pick(1); o.tek = [w.tf, w2.tf]; TF.pick(''); o.birak = !TF.w(); TF.pick(0); const x0 = w.x, y0 = w.y; w.hy = HI('caliskan');
    o.go = BT.boat.go('yakin'); o.at = [w.at, w.x, w2.at | 0]; o.no = [TF.pick(1), w.tf, w2.tf | 0]; for (let i = 0; i < 40; i++) st(0.05); o.still = [w.at, w.x];
    const js = JSON.parse(JSON.stringify(BT.buildSave())); o.sv = js.workers.find(r => r[0] === 'tezgahtar')[7][8]; o.ov = X.say(w);
    q.t = 0.02; st(0.05); st(0.05); o.nx = [w.tf, w2.tf]; w.tf = 1; w2.tf = 0; o.back = [w.at, Math.hypot(w.x - x0, w.y - y0) < 1.5, w.en, w.xp > 0.05, w.sayT > 0]; w.en = 0.05; o.tired = [!!TF.fx().w, BT.sea.mul(0, 0, 0) <= m0 * 1.001];
    w.en = 0.9; BT.boat.go('yakin'); const js2 = JSON.parse(JSON.stringify(BT.buildSave())); BT.workers.length = 0; BT.loadFrom(js2); const n = BT.workers.find(k => k.role === 'tezgahtar'); BT.day.phase = 'play'; st(0.05); o.load = [n.tf, n.at, n.x, BT.S.boat.sea]; BT.S.boat.t = 0.01; st(0.05); st(0.05); o.load2 = [n.at, n.x > -20];
    /* ekipten giden, avı boşaltana kadar limanda çalışmaz */
    { const s = BT.S.boat.s; BT.S.boat.sea = 0; s.dol = 0; s.auto = 0; s.at = 1; BT.S.cash = 1e5; const w = BT.workers[0]; TF.pick(0); w.en = 0.9; s.og = 7; BT.sea.sefer(0); const H = BT.sea.haul(); H.man = 1; for (let i = 0; i < 14000 && !(H.end && H.i === 2); i++) { if (!H.o.basla && !H.o.bit) HKA.av.dokun(100, 200); BT.sea.haulTick(1 / 60); } o.bos = [w.at]; H.endT = 0; BT.sea.haulClose(); BT.day.phase = 'play'; st(0.05); o.bos.push(w.at, BT.S.boat.sea); s.dol = 0.02; st(0.05); st(0.05); o.bos.push(w.at, w.en < 0.8); w.tf = 0; }
    /* kaptana bırakılan sefer yakıtı kasadan öder */
    { const s = BT.S.boat.s, G = X => BT.sea.mul(0, 0, 0); BT.S.boat.sea = 0; s.auto = 0; s.at = 1; s.xp = 0; TF.pick(''); const m = G(), H = {}; s.y[0] = 1; const mm = G(); const we = BT.workers.map(k => k.at | 0).join();
      TF.L.forEach(z => { TF.pick(z.h); H[z.h] = [+(G() / mm).toFixed(3), TF.pay(z, 'yakin'), TF.pay(z, 'uzak'), z.sk]; }); o.par = H; o.gun = [1, 2, 3, 4, 5, 6, 7, 8].map(d => { BT.day.n = d; TF.pick(''); return TF.day().map(z => z.sk).join(''); }); o.gun2 = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(d => { BT.day.n = d; return TF.day().map(z => z.h).join(); })).size; TF.pick('guclu'); o.kal = [1, 2, 3, 4, 5, 6].every(d => { BT.day.n = d; return TF.day().some(z => z.h === 'guclu'); });
      const tr = { fuel: 70, k: 'yakin' }; o.ucret = [TF.cost(tr), !TF.w(), s.tf]; BT.boat.go('yakin'); o.on = [s.on, BT.workers.some(k => k.at), BT.workers.map(k => k.at | 0).join() === we]; TF.pick(0); o.sira = [s.on, s.tf, BT.workers[0].tf]; const j = BT.sea.save(); o.kay = [j.on, j.tf]; const L = BT.sea.load({ on: 'yok', tf: 5 }); o.boz = [L.on, L.tf]; BT.S.boat.t = 0.01; BT.day.phase = 'play'; st(0.05); st(0.05); o.don = [s.on, BT.S.boat.sea]; BT.workers.forEach(k => { k.tf = 0; });
      s.xp = 1e5; s.auto = 1; s.tf = 'guclu'; BT.day.t = 10; BT.sea.UI.dep = 9; BT.S.cash = 1e5; const W1 = BT.sea.wait(); let c = 1e5; for (; c > 0; c -= 10) { BT.S.cash = c; if (BT.sea.wait().yal) break; } const W2 = BT.sea.wait(), c0 = c; BT.sea.tick(0.05); o.yal = [W1.k, !!W1.yal, W2.k, W2.t, BT.S.boat.sea, s.on, c0 - BT.S.cash, s.tf]; BT.S.boat.sea = 0; s.tf = ''; BT.sea.UI.dep = 0; s.auto = 0; }
    BT.workers.length = 0; const s = BT.S.boat.s; s.xp = 1e5; s.auto = 1; BT.S.cash = 1e5; BT.day.t = 10; const k0 = BT.S.cash; let k = 0; while (!BT.S.boat.sea && k++ < 200) BT.sea.tick(0.05); o.auto = [BT.S.boat.sea, k0 - BT.S.cash]; s.auto = 0; BT.S.boat.sea = 0; return o;
  });
  ok(F.mul > 1.24 && F.mul < 1.27 && F.dur < 0.9, 'tayfa katkısı ' + JSON.stringify([F.mul, F.dur])); ok(F.gece[1] > 1.02, 'gece kuşu ' + F.gece); ok(F.fuel === 60, 'yakıt ' + F.fuel); ok(!F.tek[0] && F.tek[1] === 1 && F.birak, 'tek tayfa ' + F.tek);
  ok(F.go && F.at[0] === 1 && F.at[1] < -20 && !F.at[2] && F.no.join() === 'true,0,1' && F.still[0] === 1 && F.still[1] < -20 && F.sv === 3, 'denizde ' + JSON.stringify(F)); ok(F.back[0] === 0 && F.back[1] && F.back[2] < 0.7 && F.back[3] && F.back[4], 'dönüş ' + F.back); ok(!F.tired[0] && F.tired[1], 'yorgun tayfa çıktı');
  ok(!F.nx[0] && F.nx[1] === 1, 'sıradaki tayfa geçmedi ' + F.nx);
  ok(F.bos.join() === '1,1,0,0,true', 'boşaltırken tayfa ' + F.bos);
  { const P = F.par, v = Object.values(P); ok(v.length === 12 && v.every(z => z[0] > 1.14 && z[0] < 1.55 && z[2] > z[1]) && P.guclu[0] > P.cabuk[0] && P.guclu[1] > P.cabuk[1], 'paralı denizciler ' + JSON.stringify(P)); ok(F.gun.every(g => g === '1123') && F.gun2 >= 4 && F.kal, 'iskelede bekleyenler ' + F.gun + ' ' + F.gun2 + ' ' + F.kal);
    ok(F.ucret[0] === 180 && F.ucret[1] && F.on[0] === 'guclu' && !F.on[1] && F.on[2] && F.sira.join() === 'guclu,,1' && F.kay.join() === 'guclu,' && F.boz.join() === ',' && F.don.join() === ',0', 'paralı sefer ' + JSON.stringify([F.ucret, F.on, F.sira, F.kay, F.boz, F.don])); ok(F.yal[0] === 'go' && !F.yal[1] && F.yal[2] === 'go' && /yalnız/.test(F.yal[3]) && F.yal[4] === 1 && F.yal[5] === '' && F.yal[6] > 0 && F.yal[7] === 'guclu', 'yevmiyeye para yetmeyince ' + JSON.stringify(F.yal)); }
  ok(F.load[0] === 1 && F.load[1] === 1 && F.load[3] === 1 && F.load2[0] === 0 && F.load2[1], 'kayıtta tayfa ' + JSON.stringify([F.load, F.load2])); ok(F.auto[0] === 1 && F.auto[1] > 0, 'kaptan yakıtı ödemedi ' + F.auto);
  console.log(JSON.stringify({ ham: A.ham, mul: A.mul, y: [A.y0, A.y1, A.y2], oyun: Object.values(A.oyun).map(o => [o.iyi.map(r => r[1]).join(' '), o.hic.map(r => r[1]).join(' ')]), sef: A.sef, kap: A.kap, oto: A.oto, bek: A.bek, sabah: A.sabah }));
  if (errs.length) fail.push('hatalar: ' + errs.join(' | '));
  console.log(fail.length ? 'HATALAR:\n - ' + fail.join('\n - ') : 'TAMAM: Deniz Haritası testi geçti'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
