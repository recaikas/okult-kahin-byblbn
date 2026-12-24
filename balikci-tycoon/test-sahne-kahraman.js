/* v2.42: ara sahnedeki oyuncu, oyuncunun kurduğu karakterdir. Bütün saç × başlık × yüz birleşimleri ve bütün renkler sahnede çizilir;
   her seçim çizimi değiştirmeli, hata çıkmamalı, kahramanı olmayan eski kayıt da çalışmalı. SHOT=klasör: birleşim sayfası kaydeder. */
const { chromium } = require('./test-offline'), fs = require('fs'), path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms)), URL = process.env.URL || 'http://localhost:8099/index.html';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 420, height: 860 } }), errs = [], fail = []; p.on('pageerror', e => errs.push(e.message));
  const kanca = async (ad, bul, ek) => p.route('**/' + ad + '*', async r => { const t = fs.readFileSync(path.join(__dirname, ad), 'utf8'); if (!t.includes(bul)) fail.push(ad + ' kancası yok'); await r.fulfill({ body: t.replace(bul, ek + '\n' + bul), contentType: 'text/javascript' }); });
  await kanca('game.js', 'window.HKG = {', 'window.__ev = function (s) { return eval(s); };'); await kanca('story.js', 'window.HK_STORY = {', 'window.__st = function (s) { return eval(s); };');
  await p.goto(URL); await sleep(900); await p.click('#introSkip'); await p.click('#playBtn'); await p.click('#slotRows .sb[data-n="1"]'); await sleep(200);
  const R = await p.evaluate(async () => {
    const out = { ayni: [], n: 0, sayfa: null }, W = 74, H = 96, L = [];
    const ciz = h => { const hero = h ? __ev('heroOutfit(' + JSON.stringify(h) + ',1)') : __ev('(function () { var e = S.hero; S.hero = null; var o = playerOutfit(); S.hero = e; return o; })()');
      HK_STORY.open(1, { lang: 'tr', ber: 6, hero, onDone() { } }); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      [['n', 'idle', 0], ['h', 'reach', 1], ['s', 'hold', 0], ['t', 'up', 1]].forEach((q, i) => { __st("S.bg='dock';S.t=0;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#7fa8b8';ctx.fillRect(0,0,FW,FH);C.y.x=40;C.y.dir=" + (i % 2 ? -1 : 1) + ";C.y.ex='" + q[0] + "';C.y.pose='" + q[1] + "';S.talk=" + (q[2] ? "'y'" : 'null') + ";drawHuman(C.y)"); if (i === 0) { const X = __st('Math.round(40*K)'), Y = __st('BY*K'); g.drawImage(__st('wc'), X - 37, Y - 118, 74, 96, 0, 0, W, H); } });
      HK_STORY.close(); out.n++; return c; };
    const im = c => c.toDataURL(), T = { hs: 0, hc: 0, sk: 0, hw: 0, fc: 0, co: 0, ap: 0 }, opt = __ev('HERO_OPT'), say = k => Array.isArray(opt[k]) ? opt[k].length : opt[k].tr.length;
    const gor = {}; for (let hw = 0; hw < say('hw'); hw++) for (let fc = 0; fc < say('fc'); fc++) for (let hs = 0; hs < say('hs'); hs++) { const h = { ...T, hs, hw, fc, hc: 2, co: 2 }, c = ciz(h), u = im(c); L.push(c); if (gor[u] && hw !== 2) out.ayni.push([gor[u], [hs, hw, fc]]); gor[u] = [hs, hw, fc]; }
    for (const k of ['hc', 'sk', 'co', 'ap']) { const g2 = new Set(); for (let v = 0; v < say(k); v++) { const c = ciz({ ...T, fc: 2, [k]: v }); L.push(c); g2.add(im(c)); } if (g2.size !== say(k)) out.ayni.push([k, g2.size]); }
    L.push(ciz(null)); const s = document.createElement('canvas'), n = 15; s.width = n * W; s.height = Math.ceil(L.length / n) * H; L.forEach((c, i) => s.getContext('2d').drawImage(c, i % n * W, Math.floor(i / n) * H)); out.sayfa = s.toDataURL(); return out;
  });
  if (R.ayni.length) fail.push('aynı görünen seçimler ' + JSON.stringify(R.ayni).slice(0, 400)); if (errs.length) fail.push('sayfa hatası ' + errs.slice(0, 3).join(' | '));
  if (process.env.SHOT) fs.writeFileSync(path.join(process.env.SHOT, 'kahraman.png'), Buffer.from(R.sayfa.split(',')[1], 'base64'));
  await b.close(); console.log(R.n + ' birleşim'); console.log(fail.length ? 'KAHRAMAN FAIL\n' + fail.join('\n') : 'KAHRAMAN OK'); process.exit(fail.length ? 1 : 0);
})();
