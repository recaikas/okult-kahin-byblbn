/* v2.29: Pixelify Sans'ın fi/fl bitişik harfi "A" gibi okunuyordu. HTML'de ve tuval yazısında harfler ayrı kalmalı. */
const { chromium, openGame, sleep } = require('./store/tools/scene');
(async () => {
  const b = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const { p } = await openGame(b, 'en', { width: 390, height: 844 }, 2);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const R = await p.evaluate(async () => {
    await document.fonts.load('700 40px "Pixelify Sans"'); await document.fonts.ready;
    const w = (s, lig) => { const e = document.createElement('span'); e.style.cssText = 'position:absolute;white-space:nowrap;font:700 40px "Pixelify Sans"' + (lig ? ';font-variant-ligatures:normal!important' : ''); e.textContent = s; document.body.appendChild(e); const r = e.getBoundingClientRect().width; e.remove(); return Math.round(r * 10) / 10; };
    const g = document.createElement('canvas').getContext('2d'); g.font = '700 40px "Pixelify Sans"'; const m = s => Math.round(g.measureText(s).width * 10) / 10;
    return { html: w('fish'), ayri: Math.round((w('f') + w('ish')) * 10) / 10, bitisik: w('fish', true), tuval: m(BT.noLig('fish')), tuvalHam: m('fish') };
  });
  const ok = Math.abs(R.html - R.ayri) < 0.6 && Math.abs(R.tuval - R.ayri) < 0.6 && !errs.length;
  console.log(JSON.stringify({ R, HARF_OK: ok, errs })); await b.close(); process.exit(ok ? 0 : 1);
})();
