/* GROM · preview only (not shipped): swaps in the stocks module from branch mockup/stocks-tape on a
 * grom.exchange/stocks tab. Nothing is deployed; buying/selling is blocked in the preview.
 * Reload the page to leave the preview. */
(function () {
  var REF = window.__gsTapeRef || 'feat/stock-price-in-title';
  var BASE = 'https://cdn.jsdelivr.net/gh/gevo771-hue/grom-exchange@' + REF + '/frontend/public/';
  if (window.__gsTapePreview) return; window.__gsTapePreview = 1;
  function toast(m) {
    var d = document.createElement('div');
    d.textContent = m;
    d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:99999;background:#2b313d;color:#fff;border:1px solid rgba(245,200,74,.6);padding:10px 16px;border-radius:12px;font:600 13px system-ui';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }
  /* Block real trades: quotes still work, execution shows a toast. */
  ['gwStocksExecute'].forEach(function (k) {
    if (typeof window[k] === 'function') window[k] = function () { toast('Предпросмотр: сделки отключены'); return Promise.reject(new Error('User rejected (preview)')); };
  });
  var badge = document.createElement('div');
  badge.textContent = 'ПРЕДПРОСМОТР · цена у названия';
  badge.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;background:#f5c84a;color:#1b1b1b;font:800 11px system-ui;letter-spacing:.04em;padding:6px 10px;border-radius:8px;pointer-events:none';
  document.body.appendChild(badge);
  var old = document.getElementById('grom-stocks-style');
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'grom-stocks.css';
  l.onload = function () { if (old) old.remove(); l.id = 'grom-stocks-style'; };
  document.head.appendChild(l);
  try { delete window.gromStocks; } catch (_) { window.gromStocks = undefined; }
  var s = document.createElement('script'); s.src = BASE + 'grom-stocks.js';
  s.onload = function () { window.gromStocks.mount(document.getElementById('page-xstocks')); };
  document.head.appendChild(s);
})();
