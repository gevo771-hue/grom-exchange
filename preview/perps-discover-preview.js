/* GROM · perps showcase PREVIEW loader (not shipped to the site).
   Loads the new futures showcase from this branch into the open grom.exchange tab only.
   Orders are switched off in this tab while the preview is on. Reload the page to leave it. */
(function () {
  'use strict';
  var SHA = '945c112b3404db7d847d8b31f128de87ceaf7776';
  var BASE = 'https://cdn.jsdelivr.net/gh/gevo771-hue/grom-exchange@' + SHA + '/frontend/public/';
  if (!/(^|\.)grom\.exchange$/.test(location.hostname)) {
    alert('Откройте grom.exchange и нажмите закладку ещё раз.');
    return;
  }
  if (window.__gpdPreviewOn) { try { if (typeof show === 'function') show('futures'); } catch (_) {} return; }
  window.__gpdPreviewOn = true;

  function note(msg) {
    try { if (typeof toast === 'function') { toast(msg, 'info'); return; } } catch (_) {}
    alert(msg);
  }
  var OFF = 'Это предпросмотр: заявки здесь отключены. Обновите страницу, чтобы торговать.';

  /* 1. Orders off in this tab. */
  try { window.submitFuturesOrder = function () { note(OFF); }; } catch (_) {}
  try {
    if (window.gromHL) {
      ['placeOrder', 'closePosition', 'cancelOrder'].forEach(function (k) {
        if (typeof window.gromHL[k] === 'function') {
          try { window.gromHL[k] = function () { note(OFF); return Promise.reject(new Error('preview')); }; } catch (_) {}
        }
      });
    }
  } catch (_) {}

  /* 2. Leverage slider caps at the market's own max (same logic as the branch fix). */
  function maxLev(pair) {
    var pick = function (v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; };
    var ctx = window.__hlCtx || {};
    var want = String(pair || '').toUpperCase();
    var coin = want.split('/')[0];
    var max = pick(ctx[coin] && ctx[coin].maxLeverage);
    if (!max) {
      var list = Array.isArray(window.__hlMarkets) ? window.__hlMarkets : [];
      var hit = list.filter(function (m) { return String(m.sym || '').toUpperCase() === want; })[0];
      if (!hit) {
        hit = list.filter(function (m) {
          var c = String(m.coin || '').toUpperCase();
          return c === coin || c.slice(-coin.length - 1) === ':' + coin;
        }).sort(function (a, b) { return (b.dayNtlVlm || 0) - (a.dayNtlVlm || 0); })[0];
      }
      if (hit) {
        var hc = String(hit.coin || '').toUpperCase();
        max = pick(hit.maxLeverage) || pick(ctx[hc] && ctx[hc].maxLeverage);
      }
    }
    return max || 40;
  }
  function capLev() {
    try {
      if (window.futDeskState && window.futDeskState.tradeMode === 'spot') return;
      var range = document.getElementById('levRange');
      if (!range || !window.futDeskState) return;
      var max = maxLev(window.futDeskState.pair);
      range.max = String(max);
      var cur = Math.min(max, Math.max(1, Number(range.value) || 10));
      range.value = String(cur);
      window.futDeskState.leverage = cur;
      var marks = range.parentElement && range.parentElement.querySelector('.lev-marks');
      if (marks && !window.gromPerpsDesk) {
        var m = Math.max(1, Math.round(max));
        var vals = m <= 5 ? Array.from({ length: m }, function (_, i) { return i + 1; })
          : [0, 1, 2, 3, 4].map(function (i) { return Math.round(1 + (m - 1) * i / 4); });
        marks.innerHTML = vals.map(function (v) { return '<span>' + v + '×</span>'; }).join('');
      }
      range.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (_) {}
  }
  try {
    var origSet = window.setFuturesPair;
    if (typeof origSet === 'function') {
      window.setFuturesPair = function () {
        var r = origSet.apply(this, arguments);
        setTimeout(capLev, 60);
        return r;
      };
    }
  } catch (_) {}
  document.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('#page-futures [data-pair]')) setTimeout(capLev, 120);
  });

  /* 3. Preview badge, bottom-left so it never covers the site menu, with the header switch. */
  var badge = document.createElement('div');
  badge.id = 'gpdPreviewBadge';
  badge.innerHTML = '<span style="opacity:.85">Предпросмотр · заявки отключены</span>'
    ;
  var mob = window.innerWidth < 760;
  if (mob) badge.innerHTML = '<span>Предпросмотр</span>';
  badge.style.cssText = 'position:fixed;left:12px;bottom:' + (mob ? '84px' : '14px') + ';z-index:99999;display:flex;align-items:center;flex-wrap:wrap;gap:6px;'
    + 'background:rgba(20,24,31,.92);color:#f2f5f8;font:600 12px/1.2 system-ui,sans-serif;padding:8px 12px;'
    + 'border:1px solid rgba(216,180,106,.55);border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.45);backdrop-filter:blur(10px);max-width:92vw';
  if (mob) badge.style.cssText += ';left:auto;right:8px;bottom:78px;padding:4px 9px;font-size:10.5px;border-radius:999px;pointer-events:none;opacity:.92';
  var paintBadge = function () {
    var cur = (window.gromPerpsDiscover && window.gromPerpsDiscover.head) ? window.gromPerpsDiscover.head() : 'a';
    badge.querySelectorAll('button').forEach(function (b) {
      var on = b.dataset.h === cur;
      b.style.cssText = 'border:0;border-radius:9px;padding:5px 9px;font:700 12px system-ui,sans-serif;cursor:pointer;'
        + (on ? 'background:#d8b46a;color:#111' : 'background:rgba(255,255,255,.08);color:#f2f5f8');
    });
  };
  badge.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !window.gromPerpsDiscover) return;
    try { window.gromPerpsDiscover.show(); } catch (_) {}
    window.gromPerpsDiscover.setHead(b.dataset.h); paintBadge(); window.scrollTo({ top: 0 });
  });
  document.body.appendChild(badge);
  paintBadge();

  /* 4. Showcase CSS + JS from the branch. */
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = BASE + 'grom-perps-discover.css';
  document.head.appendChild(css);
  var js = document.createElement('script');
  js.src = BASE + 'grom-perps-discover.js';
  js.onload = function () {
    try {
      var page = document.getElementById('page-futures');
      if (page && page.classList.contains('active')) {
        if (window.gromPerpsDiscover) window.gromPerpsDiscover.mount();
      } else if (typeof show === 'function') {
        show('futures');
      }
      setTimeout(function () {
        try { if (window.gromPerpsDiscover && window.gromPerpsDiscover.show) { window.gromPerpsDiscover.setHead('b'); window.gromPerpsDiscover.show(); } } catch (_) {}
      }, 300);
    } catch (e) { note('Предпросмотр не загрузился: ' + e.message); }
  };
  js.onerror = function () { note('Предпросмотр не загрузился. Попробуйте ещё раз через минуту.'); };
  document.head.appendChild(js);

  /* 5. Trading-screen redesign (desk) from the branch. */
  var dcss = document.createElement('link');
  dcss.rel = 'stylesheet';
  dcss.href = BASE + 'grom-perps-desk.css';
  document.head.appendChild(dcss);
  var djs = document.createElement('script');
  djs.src = BASE + 'grom-perps-desk.js';
  djs.onload = function () { try { if (window.gromPerpsDesk) window.gromPerpsDesk.mount(); } catch (_) {} };
  document.head.appendChild(djs);
})();
