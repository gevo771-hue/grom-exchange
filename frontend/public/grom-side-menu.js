/* Live figures in the side menu (owner 24.12): Bitcoin for 24 hours next to Trade, S&P 500 next to
 * Stocks, the portfolio sum next to Portfolio. Asked only while the menu is on screen; a source that
 * does not answer leaves its row without a figure, never with an invented one. */
(function () {
  'use strict';
  var menu = null, busy = false, at = 0, btcDay = null, chartAt = 0;
  var EVERY = 60000, CHART_EVERY = 300000;
  var BTC_CHART = '/api/market/token-chart?chain=8453&address=0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf&range=d';

  function narrow() { return window.matchMedia('(max-width: 900px)').matches; }
  function onScreen() {
    if (document.hidden || !menu || document.body.classList.contains('landing-layout') && !narrow()) return false;
    return !narrow() || document.body.classList.contains('drawer-open');
  }
  function get(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 12000);
    return fetch(url, { signal: c.signal }).then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; }).then(function (j) { clearTimeout(t); return j; });
  }
  function row(page) { return menu.querySelector('.nav-item[data-page="' + page + '"]'); }
  function part(page, cls, tag) {
    var r = row(page), el = r && r.querySelector('.' + cls);
    if (r && !el) { el = document.createElement(tag || 'span'); el.className = cls; r.appendChild(el); }
    return el;
  }
  function change(page, short, full, pct) {
    if (pct == null || !isFinite(pct)) return;
    var name = part(page, 'gsm-n'), v = part(page, 'gsm-v');
    if (!v) return;
    name.textContent = short;
    v.className = 'gsm-v' + (pct >= 0.005 ? ' up' : pct <= -0.005 ? ' dn' : '');
    v.title = full;
    v.innerHTML = '<i></i>' + (pct >= 0.005 ? '+' : pct <= -0.005 ? '−' : '') + Math.abs(pct).toFixed(2) + '%';
    v.firstChild.textContent = short + ' ';
  }
  function line(page, list, pct) {
    list = (list || []).map(Number).filter(function (n) { return n > 0; });
    var r = row(page), old = r && r.querySelector('.gsm-s');
    if (!r || list.length < 5 || !isFinite(pct)) return;
    var lo = Math.min.apply(null, list), hi = Math.max.apply(null, list), n = list.length - 1, id = 'gsm-' + page;
    var pts = list.map(function (p, i) { return (i / n * 96).toFixed(1) + ',' + (23 - (p - lo) / (hi - lo || 1) * 20).toFixed(1); }).join(' ');
    var col = pct < 0 ? '#f2647a' : '#2fd08a';
    var box = document.createElement('div');
    box.innerHTML = '<svg class="gsm-s" viewBox="0 0 96 26" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" x2="96" y1="0" y2="0"><stop offset="0" stop-color="' + col + '" stop-opacity="0"/><stop offset=".5" stop-color="' + col + '"/></linearGradient></defs><polyline points="' + pts + '" fill="none" stroke="url(#' + id + ')" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
    if (old) old.replaceWith(box.firstChild); else r.insertBefore(box.firstChild, r.querySelector('.gsm-n'));
  }
  /* The same 24-hour change as in Trade when its data is here, otherwise from the 24-hour chart. */
  function btcPct() {
    var c = (window.__hlCtx && window.__hlCtx.BTC) || {}, px = Number((window.__hlMids && window.__hlMids.BTC) || c.markPx), was = Number(c.prevDayPx);
    if (px > 0 && was > 0) return (px / was - 1) * 100;
    return btcDay && btcDay.length > 1 ? (btcDay[btcDay.length - 1] / btcDay[0] - 1) * 100 : null;
  }
  function paintBtc() {
    var p = btcPct();
    change('futures', 'BTC', 'Bitcoin, 24h', p);
    if (btcDay && p != null) line('futures', btcDay, p);
  }
  function paintSum() {
    if (!menu) return;
    var el = document.querySelector('#gwMetaPortfolio .gw-mp-total');
    var t = el ? el.textContent.trim().replace(/[.,]\d{2}$/, '') : '';
    if (!t || t === '—') { if (!el) { var old = row('wallet').querySelector('.gsm-v'); if (old) old.remove(); } return; }
    part('wallet', 'gsm-v').textContent = t;
  }
  function refresh() {
    if (busy || !onScreen()) return;
    paintBtc();
    if (Date.now() - at < EVERY) return;
    busy = true; at = Date.now();
    var charts = Date.now() - chartAt > CHART_EVERY;
    Promise.all([
      get('/api/market/stocks/indices'),
      charts ? get(BTC_CHART) : null,
      charts && !narrow() ? get('/api/market/stocks/spark?syms=SPY') : null,
    ]).then(function (a) {
      var sp = ((a[0] && a[0].indices) || []).filter(function (x) { return x.sym === '^GSPC'; })[0];
      var pct = sp && sp.chg != null ? Number(sp.chg) : null;
      if (a[1] && a[1].candles && a[1].candles.length > 4) btcDay = a[1].candles.map(function (c) { return Number(c[4]); }).filter(function (n) { return n > 0; });
      if (charts && (a[1] || a[2])) chartAt = Date.now();
      paintBtc();
      change('xstocks', 'S&P 500', 'S&P 500', pct);
      /* The last trading day out of the week of hourly points. */
      if (a[2] && a[2].series && pct != null) line('xstocks', (a[2].series.SPY || []).slice(-8), pct);
    }).then(function () { busy = false; }, function () { busy = false; });
  }
  /* Icons only (owner 25.12): the button folds the menu on a computer, the choice stays in this browser. */
  var FOLD = {
    en: ['Collapse the menu', 'Expand the menu'], ru: ['Свернуть меню', 'Развернуть меню'], es: ['Contraer el menú', 'Expandir el menú'],
    ar: ['طي القائمة', 'توسيع القائمة'], zh: ['收起菜单', '展开菜单'], hi: ['मेनू छोटा करें', 'मेनू बड़ा करें'], tr: ['Menüyü daralt', 'Menüyü genişlet'],
    pt: ['Recolher o menu', 'Expandir o menu'], vi: ['Thu gọn menu', 'Mở rộng menu'], id: ['Ciutkan menu', 'Perluas menu'],
  };
  var tip = null;
  function mini() { return document.documentElement.classList.contains('gsm-mini'); }
  function foldText() {
    var l = 'en';
    try { l = (typeof window.getGromLang === 'function' && window.getGromLang()) || localStorage.getItem('grom_lang') || document.documentElement.lang || 'en'; } catch (_) {}
    return (FOLD[String(l).slice(0, 2)] || FOLD.en)[mini() ? 1 : 0];
  }
  function hideTip() { if (tip) tip.style.display = 'none'; }
  function showTip(el) {
    if (narrow()) return;
    var isBtn = el.classList.contains('gsm-t');
    if (!isBtn && !mini()) return;
    var name = el.querySelector('.nav-label, [data-i18n]');
    var text = isBtn ? foldText() : name ? name.textContent.trim() : el.getAttribute('aria-label') || '';
    if (!text) return;
    if (!tip) { tip = document.createElement('div'); tip.className = 'gsm-tip'; tip.setAttribute('aria-hidden', 'true'); document.body.appendChild(tip); }
    tip.textContent = text;
    tip.style.display = 'block';
    var side = menu.getBoundingClientRect(), r = el.getBoundingClientRect(), rtl = side.left > window.innerWidth / 2;
    var z = parseFloat(getComputedStyle(tip).zoom) || 1;
    tip.style.top = (r.top + r.height / 2) / z + 'px';
    tip.style.left = rtl ? 'auto' : ((mini() ? side.right : r.right) + 6) / z + 'px';
    tip.style.right = rtl ? (window.innerWidth - (mini() ? side.left : r.left) + 6) / z + 'px' : 'auto';
  }
  function wireFold() {
    var btn = menu.querySelector('.gsm-t');
    if (!btn) return;
    function sync() { btn.setAttribute('aria-expanded', String(!mini())); btn.setAttribute('aria-label', foldText()); }
    btn.addEventListener('click', function () {
      var on = document.documentElement.classList.toggle('gsm-mini');
      try { if (on) localStorage.setItem('grom_menu', 'icons'); else localStorage.removeItem('grom_menu'); } catch (_) {}
      sync(); hideTip(); menu.scrollTop = 0;
      window.dispatchEvent(new Event('resize')); /* charts take the new width */
    });
    var SPOTS = '.gsm-t, .nav-item, .grom-socials a, #sidebarLogout button';
    menu.addEventListener('mouseover', function (e) { var el = e.target.closest(SPOTS); if (el) showTip(el); else hideTip(); });
    menu.addEventListener('mouseleave', hideTip);
    menu.addEventListener('focusin', function (e) { sync(); var el = e.target.closest(SPOTS); if (el && el.matches(':focus-visible')) showTip(el); });
    menu.addEventListener('focusout', hideTip);
    menu.addEventListener('click', hideTip);
    menu.addEventListener('scroll', hideTip, { passive: true });
    sync();
  }
  function start() {
    menu = document.querySelector('aside.sidebar.gsm');
    if (!menu) return;
    wireFold();
    window.addEventListener('grom:portfolio', paintSum);
    window.addEventListener('grom:route-change', function () { setTimeout(refresh, 1500); });
    document.addEventListener('visibilitychange', refresh);
    var open = false;
    new MutationObserver(function () {
      var now = document.body.classList.contains('drawer-open');
      if (now && !open) { menu.scrollTop = 0; refresh(); }
      open = now;
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    paintSum();
    setTimeout(refresh, 2500); /* after the page itself */
    setInterval(refresh, 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
