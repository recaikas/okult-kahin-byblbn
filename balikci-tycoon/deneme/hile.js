/* YALNIZ DENEME SAYFASI. Para ve itibar hilesi (HK_HILE): üstteki PARA ya da İTİBAR kutusuna dokununca açılır.
   Oyunun dosya listelerinde (native.js, build-site.js, mobile/scripts/build-www.js) yoktur; canlı siteye ve APK'ya girmez.
   test-hile.js bunu her turda denetler. Buraya eklenen hiçbir şey oyun koduna taşınmaz. */
(function () {
  if (window.Capacitor || /(^|\.)github\.io$/.test(location.hostname) || window.HK_HILE) return;
  window.HK_HILE = 1;
  var P = null, css = document.createElement('style');
  css.textContent = '.hileC{pointer-events:auto!important;cursor:pointer;outline:2px dashed #ffc94a;outline-offset:-2px}' +
    '#hileP{position:fixed;left:8px;top:64px;z-index:60;width:min(300px,calc(100vw - 16px));box-sizing:border-box;background:#1d2b36;color:#f4e9d2;border:3px solid #ffc94a;padding:10px;font:inherit;font-size:13px}' +
    '#hileP b{display:block;color:#ffc94a;margin:0 0 6px}#hileP div{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:8px}' +
    '#hileP button{font:inherit;font-size:13px;min-height:44px;background:#2f6b8f;color:#fff;border:2px solid #0a1a27;cursor:pointer}#hileP .k{width:100%;background:#5a4030}';
  document.head.appendChild(css);
  function ver(k, n) { var S = window.BT && BT.S; if (!S || !S.started) return; if (n) S[k] = (S[k] || 0) + n; else S[k] = 0; try { BT.save(); } catch (e) { } }
  function kapat() { if (P) { P.remove(); P = null; } }
  function ac() {
    if (P) { kapat(); return; }
    if (!window.BT || !BT.S.started) return;
    P = document.createElement('div'); P.id = 'hileP';
    P.innerHTML = '<b>DENEME HİLESİ: PARA</b><div><button data-k="cash" data-n="10000">+10 bin</button><button data-k="cash" data-n="100000">+100 bin</button><button data-k="cash" data-n="1000000">+1 milyon</button></div>' +
      '<b>İTİBAR</b><div><button data-k="rep" data-n="100">+100</button><button data-k="rep" data-n="1000">+1.000</button><button data-k="cash" data-n="0">Parayı sıfırla</button></div><button class="k">KAPAT</button>';
    P.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.className === 'k') kapat(); else ver(b.dataset.k, +b.dataset.n); });
    document.body.appendChild(P);
  }
  function kur() { ['money', 'rep'].forEach(function (id) { var e = document.getElementById(id), c = e && e.closest('.chip'); if (c) { c.classList.add('hileC'); c.addEventListener('click', ac); } }); }
  if (document.getElementById('money')) kur(); else document.addEventListener('DOMContentLoaded', kur);
})();
