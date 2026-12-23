/* GROM · Perps trading desk upgrade.
   Adds to the existing futures desk, without replacing its logic:
   1. a market stats strip under the chart header (mark, 24h high/low, volume, open interest, funding + countdown);
   2. chart lines for entry, estimated liquidation, take-profit and stop-loss (TP/SL lines can be dragged);
   3. a clear order form: plain balance, TP/SL, and a summary (size, margin, liquidation, fee) before the buttons;
   4. leverage marks placed at their real values plus quick buttons;
   5. market list with logos, 24h mini charts and favourites;
   6. a friendly empty state for positions.
   Everything is scoped to #page-futures and switched on with the class "gpk" on <html>. */
(function () {
  'use strict';
  if (window.gromPerpsDesk) return;

  var TX = {
    ru: {
      mark: 'Марк-цена', hi: 'Макс. 24ч', lo: 'Мин. 24ч', vol: 'Объём 24ч', oi: 'Интерес OI', fund: 'Фандинг', next: 'через',
      hiS: 'Макс', loS: 'Мин', volS: 'Объём', oiS: 'OI', fundS: 'Фандинг', markS: 'Марк', maxLevS: 'Плечо',
      maxLev: 'Макс. плечо', fundUp: 'Лонги платят шортам', fundDn: 'Шорты платят лонгам',
      bal: 'Баланс фьючерсов', inPos: 'в позициях', free: 'свободно',
      tpsl: 'Тейк-профит и стоп-лосс', tpslHint: 'Закроют позицию сами при нужной цене',
      tp: 'Тейк-профит', sl: 'Стоп-лосс', price: 'Цена',
      size: 'Размер позиции', margin: 'Залог', liq: 'Ликвидация ≈', liqL: 'лонг', liqS: 'шорт', fee: 'Комиссия ≈',
      enter: 'Введите сумму, и здесь появится расчёт', min: 'Минимальная сделка на Hyperliquid $10',
      liqTip: 'Оценка для изолированной маржи. С кросс-маржой ликвидация дальше, если на счёте есть свободные деньги.',
      quick: 'Быстро', max: 'Макс',
      entry: 'Вход', liqLine: 'Ликвидация ≈',
      emptyT: 'Пока нет открытых позиций', emptyS: 'Минимальная сделка $10. С плечом 10× это всего $1 залога.', emptyB: 'Открыть сделку на $10',
      search: 'Поиск рынка',
      tpLong: 'Для лонга тейк-профит должен быть выше цены входа', slLong: 'Для лонга стоп-лосс должен быть ниже цены входа',
      tpShort: 'Для шорта тейк-профит должен быть ниже цены входа', slShort: 'Для шорта стоп-лосс должен быть выше цены входа',
      fav: 'В избранное', drag: 'Тяните линию, чтобы сдвинуть'
    },
    en: {
      mark: 'Mark price', hi: '24h high', lo: '24h low', vol: '24h volume', oi: 'Open interest', fund: 'Funding', next: 'in',
      hiS: 'High', loS: 'Low', volS: 'Vol', oiS: 'OI', fundS: 'Funding', markS: 'Mark', maxLevS: 'Lev',
      maxLev: 'Max leverage', fundUp: 'Longs pay shorts', fundDn: 'Shorts pay longs',
      bal: 'Perps balance', inPos: 'in positions', free: 'free',
      tpsl: 'Take profit & stop loss', tpslHint: 'Closes the position for you at your price',
      tp: 'Take profit', sl: 'Stop loss', price: 'Price',
      size: 'Position size', margin: 'Margin', liq: 'Liquidation ≈', liqL: 'long', liqS: 'short', fee: 'Fee ≈',
      enter: 'Enter an amount to see the numbers', min: 'Minimum trade on Hyperliquid is $10',
      liqTip: 'Estimate for isolated margin. With cross margin it is further away if the account has free funds.',
      quick: 'Quick', max: 'Max',
      entry: 'Entry', liqLine: 'Liquidation ≈',
      emptyT: 'No open positions yet', emptyS: 'Minimum trade is $10. At 10× leverage that is just $1 of margin.', emptyB: 'Open a $10 trade',
      search: 'Search markets',
      tpLong: 'For a long, take profit must be above the entry price', slLong: 'For a long, stop loss must be below the entry price',
      tpShort: 'For a short, take profit must be below the entry price', slShort: 'For a short, stop loss must be above the entry price',
      fav: 'Favourite', drag: 'Drag the line to move it'
    }
  };
  function lang() { try { return String(localStorage.getItem('grom_lang') || 'en').split('-')[0]; } catch (_) { return 'en'; } }
  function t(k) { var d = TX[lang()] || TX.en; return d[k] != null ? d[k] : TX.en[k]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function page() { return document.getElementById('page-futures'); }

  /* ---------- desk state helpers ---------- */
  function isSpot() { try { return typeof window.isTradeSpot === 'function' && window.isTradeSpot(); } catch (_) { return false; } }
  function pair() { return (window.futDeskState && window.futDeskState.pair) || 'BTC/USDT'; }
  function coinOf(p) {
    try { if (window.gromHL && typeof window.gromHL.coinFromPair === 'function') return String(window.gromHL.coinFromPair(p) || '').toUpperCase(); } catch (_) {}
    return String(p || '').split('/')[0].toUpperCase();
  }
  function baseOf(c) { var s = String(c || ''); return (s.split(':')[1] || s).toUpperCase(); }
  function ctx(c) { return (window.__hlCtx && window.__hlCtx[c]) || null; }
  function mid(c) {
    var m = Number(window.__hlMids && window.__hlMids[c]);
    if (m > 0) return m;
    var x = ctx(c); return x ? Number(x.markPx) || 0 : 0;
  }
  function maxLev(c) { var x = ctx(c); var r = document.getElementById('levRange'); return Number(x && x.maxLeverage) || Number(r && r.max) || 20; }
  function lev() { var l = Number(window.futDeskState && window.futDeskState.leverage); return l > 0 ? l : 1; }
  function side() { var s = $('#page-futures .side-toggle button.sell'); return s && s.classList.contains('active') ? 'sell' : 'buy'; }
  function orderType() { var a = $('#futOrderTypeRow button.active'); return (a && a.dataset.otype) || 'market'; }
  function entryPx(c) {
    if (orderType() === 'limit') { var v = parseFloat(String(($('#futPriceInput') || {}).value || '').replace(',', '.')); if (v > 0) return v; }
    return mid(c);
  }
  function baseSize() {
    try { if (typeof window.futResolveBaseSize === 'function') { var s = Number(window.futResolveBaseSize()); return s > 0 ? s : 0; } } catch (_) {}
    var v = parseFloat(($('#futSizeInput') || {}).value); return v > 0 ? v : 0;
  }
  function builderFeePct() { var m = String(($('#futBuilderFee') || {}).textContent || '').match(/([\d.]+)\s*%/); return m ? Number(m[1]) / 100 : 0.0005; }
  var TAKER = 0.00045;

  function fmtPx(v) {
    if (!(v > 0)) return '—';
    try { if (typeof window.marketFmt === 'function') return '$' + window.marketFmt(v); } catch (_) {}
    var d = v >= 1000 ? 1 : v >= 1 ? 2 : v >= 0.01 ? 4 : 6;
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtUsd(v, dec) { if (!isFinite(v)) return '—'; return '$' + Number(v).toLocaleString('en-US', { minimumFractionDigits: dec == null ? 2 : dec, maximumFractionDigits: dec == null ? 2 : dec }); }
  function fmtBig(v) {
    if (!(v > 0)) return '—';
    if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e3) return '$' + (v / 1e3).toFixed(1) + 'K';
    return '$' + v.toFixed(0);
  }
  function fmtCoin(v) { if (!(v > 0)) return '0'; return v >= 100 ? v.toFixed(1) : v >= 1 ? v.toFixed(3) : v.toPrecision(3); }

  /* Liquidation estimate for isolated margin: maintenance = 1 / (2 · max leverage). */
  function liqPx(entry, l, mx, s) {
    if (!(entry > 0) || !(l > 0)) return NaN;
    var m = 1 / (2 * Math.max(1, mx));
    return s === 'sell' ? entry * (1 + 1 / l) / (1 + m) : entry * (1 - 1 / l) / (1 - m);
  }

  /* ---------- 24h high / low from hourly candles (cached 5 min) ---------- */
  var hl24 = Object.create(null);
  function load24(c) {
    var h = hl24[c];
    if (h && (h.busy || Date.now() - h.at < 300000)) return h;
    hl24[c] = { busy: true, at: Date.now(), hi: h && h.hi, lo: h && h.lo };
    try {
      var cc = window.gromHL.candleCoinForPair ? window.gromHL.candleCoinForPair(pair(), false) : c;
      window.gromHL.candleSnapshot(cc, '1h', Date.now() - 24 * 3600000, Date.now()).then(function (k) {
        var hi = 0, lo = Infinity;
        (k || []).forEach(function (x) { var a = Number(x.h), b = Number(x.l); if (a > hi) hi = a; if (b > 0 && b < lo) lo = b; });
        /* No candles yet (trade data still loading): try again in about 10 s, not in 5 min (16.12). */
        hl24[c] = hi ? { at: Date.now(), hi: hi, lo: lo < Infinity ? lo : NaN } : { at: Date.now() - 290000 };
      }).catch(function () { hl24[c] = { at: Date.now() - 290000 }; });
    } catch (_) { hl24[c] = { at: Date.now() - 290000 }; }
    return hl24[c];
  }

  /* ---------- 1. stats strip ---------- */
  function nextFundingLeft() {
    var d = new Date(), ms = 3600000 - (d.getUTCMinutes() * 60000 + d.getUTCSeconds() * 1000 + d.getUTCMilliseconds());
    var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function paintStats() {
    var card = $('#page-futures .bo-chart-card'), hud = card && $('.bo-hud-top', card);
    if (!hud) return;
    var el = $('.gpk-stats', card);
    if (!el) {
      el = document.createElement('div'); el.className = 'gpk-stats';
      el.innerHTML = ['mark', 'hi', 'lo', 'vol', 'oi', 'fund', 'maxLev'].map(function (k) {
        return '<div class="gpk-st gpk-st-' + k + '"><small><span class="gpk-l">' + esc(t(k)) + '</span><span class="gpk-s">' + esc(t(k + 'S')) + '</span></small><b data-k="' + k + '">—</b>' + (k === 'fund' ? '<i data-k="next"></i>' : '') + '</div>';
      }).join('');
      hud.insertAdjacentElement('afterend', el);
    }
    var c = coinOf(pair()), x = ctx(c) || {}, h = load24(c) || {};
    var mk = Number(x.markPx) || mid(c);
    var f = Number(x.funding);
    var set = function (k, v, cls) { var b = el.querySelector('[data-k="' + k + '"]'); if (!b) return; if (b.textContent !== v) b.textContent = v; if (cls != null) b.className = cls; };
    set('mark', fmtPx(mk));
    var px24 = function (v) { if (!(v > 0)) return '—'; if (v >= 1000) return '$' + Math.round(v).toLocaleString('en-US'); return '$' + Number(v.toPrecision(5)).toString(); };
    set('hi', px24(h.hi)); set('lo', px24(h.lo));
    set('vol', fmtBig(Number(x.dayNtlVlm)));
    set('oi', fmtBig(Number(x.openInterest) * mk));
    set('fund', isFinite(f) ? ((f >= 0 ? '+' : '') + f.toFixed(4) + '%') : '—', isFinite(f) ? (f >= 0 ? 'up' : 'dn') : '');
    set('next', nextFundingLeft());
    set('maxLev', maxLev(c) + '×');
    var fs = el.querySelector('.gpk-st-fund'); if (fs && isFinite(f)) fs.title = f >= 0 ? t('fundUp') : t('fundDn');
  }

  /* ---------- 2. chart lines (entry, liquidation ≈, TP, SL) ---------- */
  var tpsl = { on: false, tp: NaN, sl: NaN };
  var lines = { series: null, entry: null, liq: null, tp: null, sl: null };
  function chartState() { return window.__gromTVCharts && window.__gromTVCharts.futChart; }
  function openPos(c) {
    var list = (window.__gromFuturesState && window.__gromFuturesState.positions) || [];
    var want = pair().toUpperCase();
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p && p.status === 'open' && (String(p.contract || '').toUpperCase() === want || String(p.coin || '').toUpperCase() === c)) return p;
    }
    return null;
  }
  function setLine(key, price, opts) {
    var st = chartState(); if (!st || !st.series) return;
    if (lines.series !== st.series) { lines = { series: st.series, entry: null, liq: null, tp: null, sl: null }; }
    var ln = lines[key];
    if (!(price > 0)) { if (ln) { try { st.series.removePriceLine(ln); } catch (_) {} lines[key] = null; } return; }
    if (!ln) {
      try { lines[key] = st.series.createPriceLine(Object.assign({ price: price, lineWidth: 1, axisLabelVisible: true }, opts)); } catch (_) {}
      lines[key] && (lines[key].__px = price);
    } else if (ln.__px !== price || ln.__title !== opts.title) {
      try { ln.applyOptions({ price: price, title: opts.title }); ln.__px = price; ln.__title = opts.title; } catch (_) {}
    }
  }
  function paintLines() {
    if (isSpot()) { ['entry', 'liq', 'tp', 'sl'].forEach(function (k) { setLine(k, NaN); }); return; }
    var c = coinOf(pair()), p = openPos(c);
    setLine('entry', p ? Number(p.entry_price) : NaN, { color: '#c8d4e8', lineStyle: 0, title: t('entry') });
    var sz = baseSize(), e = entryPx(c);
    var lq = !p && sz > 0 ? liqPx(e, lev(), maxLev(c), side()) : NaN;
    setLine('liq', lq, { color: '#f59e0b', lineStyle: 2, title: t('liqLine') });
    setLine('tp', tpsl.on ? tpsl.tp : NaN, { color: '#22c55e', lineStyle: 2, lineWidth: 2, title: 'TP' });
    setLine('sl', tpsl.on ? tpsl.sl : NaN, { color: '#ef4444', lineStyle: 2, lineWidth: 2, title: 'SL' });
  }
  /* Drag TP / SL lines on the chart. */
  var drag = null;
  function chartEl() { var st = chartState(); try { return st && st.chart && st.chart.chartElement ? st.chart.chartElement() : null; } catch (_) { return null; } }
  function nearLine(e) {
    var st = chartState(), el = chartEl(); if (!st || !el || !tpsl.on) return null;
    var r = el.getBoundingClientRect(), y = e.clientY - r.top;
    if (e.clientX < r.left || e.clientX > r.right - 60 || y < 0 || y > r.height - 26) return null;
    var best = null;
    ['tp', 'sl'].forEach(function (k) {
      var v = tpsl[k]; if (!(v > 0)) return;
      var yy = st.series.priceToCoordinate(v); if (yy == null) return;
      var d = Math.abs(yy - y); if (d < 8 && (!best || d < best.d)) best = { k: k, d: d };
    });
    return best && best.k;
  }
  function onDown(e) {
    var k = nearLine(e); if (!k) return;
    var st = chartState(); drag = { k: k, el: chartEl() };
    try { st.chart.applyOptions({ handleScroll: false, handleScale: false }); } catch (_) {}
    e.preventDefault(); e.stopPropagation();
  }
  function onMove(e) {
    var body = $('#page-futures .bo-chart-body'); if (!body) return;
    if (!drag) { body.classList.toggle('gpk-grab', !!nearLine(e)); return; }
    var st = chartState(), r = drag.el.getBoundingClientRect();
    var v = st.series.coordinateToPrice(e.clientY - r.top);
    if (v > 0) { tpsl[drag.k] = Number(v.toPrecision(6)); syncTpslInputs(); paintLines(); paintSummary(); }
    e.preventDefault();
  }
  function onUp() {
    if (!drag) return;
    var st = chartState(); drag = null;
    try { st.chart.applyOptions(window.gromTVInput ? window.gromTVInput() : { handleScroll: true, handleScale: true }); } catch (_) {}
  }

  /* ---------- 3. order form ---------- */
  function paintBalance() {
    var rg = $('#page-futures .risk-gov'); if (!rg) return;
    var el = $('.gpk-bal', rg);
    if (!el) {
      el = document.createElement('div'); el.className = 'gpk-bal';
      el.innerHTML = '<div class="gpk-bal-top"><span>' + esc(t('bal')) + '</span><b data-k="tot">$0.00</b></div><div class="gpk-bal-sub" data-k="sub"></div>';
      rg.insertBefore(el, rg.firstChild);
    }
    var raw = String((($('.row .mono', rg)) || {}).textContent || '');
    var nums = (raw.match(/[\d,.]+/g) || []).map(function (s) { return Number(s.replace(/,/g, '')); });
    var used = nums[0] || 0, tot = nums.length > 1 ? nums[1] : (nums[0] || 0);
    var a = el.querySelector('[data-k="tot"]'), b = el.querySelector('[data-k="sub"]');
    var tv = fmtUsd(tot), sv = t('free') + ' ' + fmtUsd(Math.max(0, tot - used)) + ' · ' + t('inPos') + ' ' + fmtUsd(used);
    if (a.textContent !== tv) a.textContent = tv;
    if (b.textContent !== sv) b.textContent = sv;
  }
  function buildTpsl() {
    var panel = $('#page-futures .fut-order-panel'), pay = panel && $('.pay-panel', panel);
    if (!pay || $('.gpk-tpsl', panel)) return;
    var el = document.createElement('div'); el.className = 'gpk-tpsl fut-perp-only';
    var row = function (k, chips) {
      return '<div class="gpk-tr gpk-tr-' + k + '"><label>' + esc(t(k)) + '</label><div class="gpk-tin"><input type="number" step="any" inputmode="decimal" placeholder="' + esc(t('price')) + '" data-tp="' + k + '"><em data-pnl="' + k + '"></em></div>'
        + '<div class="gpk-tch">' + chips.map(function (p) { return '<button type="button" data-tpc="' + k + '" data-pct="' + p + '">' + (k === 'tp' ? '+' : '−') + p + '%</button>'; }).join('') + '</div></div>';
    };
    el.innerHTML = '<button type="button" class="gpk-tsw" aria-pressed="false"><span class="gpk-sw"><i></i></span><span><b>' + esc(t('tpsl')) + '</b><small>' + esc(t('tpslHint')) + '</small></span></button>'
      + '<div class="gpk-tbody" hidden>' + row('tp', [2, 5, 10, 25]) + row('sl', [1, 2, 5, 10]) + '<p class="gpk-tnote">' + esc(t('drag')) + '</p></div>';
    pay.insertAdjacentElement('beforebegin', el);
    el.addEventListener('click', function (e) {
      var sw = e.target.closest('.gpk-tsw');
      if (sw) { tpsl.on = !tpsl.on; sw.setAttribute('aria-pressed', String(tpsl.on)); el.classList.toggle('on', tpsl.on); el.querySelector('.gpk-tbody').hidden = !tpsl.on; paintLines(); paintSummary(); return; }
      var ch = e.target.closest('[data-tpc]');
      if (ch) {
        var k = ch.dataset.tpc, pct = Number(ch.dataset.pct) / 100, c = coinOf(pair()), en = entryPx(c), up = side() === 'buy';
        var dir = (k === 'tp') === up ? 1 : -1;
        tpsl[k] = Number((en * (1 + dir * pct)).toPrecision(6));
        syncTpslInputs(); paintLines(); paintSummary();
      }
    });
    el.addEventListener('input', function (e) {
      var k = e.target.dataset && e.target.dataset.tp; if (!k) return;
      var v = parseFloat(String(e.target.value).replace(',', '.')); tpsl[k] = v > 0 ? v : NaN; paintLines(); paintSummary();
    });
  }
  function syncTpslInputs() {
    ['tp', 'sl'].forEach(function (k) {
      var i = $('#page-futures .gpk-tpsl input[data-tp="' + k + '"]'); if (!i || document.activeElement === i) return;
      var v = tpsl[k] > 0 ? String(tpsl[k]) : ''; if (i.value !== v) i.value = v;
    });
  }
  function pnlAt(target, c) {
    var sz = baseSize(), en = entryPx(c); if (!(sz > 0) || !(en > 0) || !(target > 0)) return NaN;
    return (side() === 'buy' ? target - en : en - target) * sz;
  }
  function paintSummary() {
    var panel = $('#page-futures .fut-order-panel'), btns = panel && $('.bo-buttons-v2', panel);
    if (!btns) return;
    var el = $('.gpk-sum', panel);
    if (!el) {
      el = document.createElement('div'); el.className = 'gpk-sum';
      btns.insertAdjacentElement('beforebegin', el);
    }
    var c = coinOf(pair()), sz = baseSize(), en = entryPx(c), spot = isSpot();
    var html;
    if (!(sz > 0) || !(en > 0)) html = '<p class="gpk-sum-empty">' + esc(t('enter')) + '</p>';
    else {
      var notional = sz * en, l = spot ? 1 : lev(), margin = notional / l, fee = notional * (TAKER + builderFeePct());
      var s = side(), lq = liqPx(en, l, maxLev(c), s);
      var rows = [
        [t('size'), fmtUsd(notional) + ' <span>≈ ' + fmtCoin(sz) + ' ' + esc(baseOf(c)) + '</span>'],
        [t('margin'), fmtUsd(margin)]
      ];
      if (!spot) rows.push(['<span title="' + esc(t('liqTip')) + '">' + esc(t('liq')) + ' <i class="gpk-q">?</i></span>', '<b class="gpk-liq">' + fmtPx(lq) + '</b> <span>' + esc(s === 'buy' ? t('liqL') : t('liqS')) + '</span>']);
      rows.push([t('fee'), fmtUsd(fee, fee < 1 ? 3 : 2)]);
      html = rows.map(function (r) { return '<div><span>' + (r[0].indexOf('<') === 0 ? r[0] : esc(r[0])) + '</span><b>' + r[1] + '</b></div>'; }).join('');
      if (notional < 10) html += '<p class="gpk-sum-warn">' + esc(t('min')) + '</p>';
    }
    if (el.__h !== html) { el.innerHTML = html; el.__h = html; }
    ['tp', 'sl'].forEach(function (k) {
      var em = $('#page-futures .gpk-tpsl em[data-pnl="' + k + '"]'); if (!em) return;
      var v = tpsl.on ? pnlAt(tpsl[k], c) : NaN, txt = isFinite(v) ? ((v >= 0 ? '+' : '−') + fmtUsd(Math.abs(v))) : '';
      if (em.textContent !== txt) { em.textContent = txt; em.className = isFinite(v) ? (v >= 0 ? 'up' : 'dn') : ''; }
    });
  }

  /* ---------- 4. leverage ---------- */
  var NICE = [2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100];
  function nice(v) { var b = NICE[0]; NICE.forEach(function (n) { if (Math.abs(n - v) < Math.abs(b - v)) b = n; }); return b; }
  function paintLev() {
    var r = document.getElementById('levRange'); if (!r) return;
    var mx = Number(r.max) || 1, cur = Number(r.value) || 1;
    var box = r.parentNode, marks = $('.lev-marks', box);
    if (marks && (marks.dataset.gpkMax !== String(mx) || !marks.querySelector('span[data-lv]'))) {
      var vals = [1];
      if (mx > 1) [0.25, 0.5, 0.75].forEach(function (f) { var n = mx <= 5 ? Math.round(1 + (mx - 1) * f) : nice(mx * f); if (n > 1 && n < mx && vals.indexOf(n) < 0) vals.push(n); });
      if (mx > 1) vals.push(mx);
      vals = vals.filter(function (v, i, a) { if (i === 0 || v === mx) return true; return (v - a[i - 1]) / (mx - 1) >= 0.14 && (mx - v) / (mx - 1) >= 0.14; });
      marks.innerHTML = vals.map(function (v) { var f = mx > 1 ? (v - 1) / (mx - 1) : 0; return '<span data-lv="' + v + '" style="--f:' + f.toFixed(4) + '">' + v + '×</span>'; }).join('');
      marks.dataset.gpkMax = String(mx); marks.classList.add('gpk-marks');
      var q = $('.gpk-levq', box);
      if (!q) { q = document.createElement('div'); q.className = 'gpk-levq'; marks.insertAdjacentElement('afterend', q); }
      var opts = [2, 5, 10, 20].filter(function (v) { return v < mx; });
      q.innerHTML = opts.map(function (v) { return '<button type="button" data-lv="' + v + '">' + v + '×</button>'; }).join('') + '<button type="button" data-lv="' + mx + '">' + esc(t('max')) + ' ' + mx + '×</button>';
    }
    box.style.setProperty('--gpk-lf', mx > 1 ? ((cur - 1) / (mx - 1)).toFixed(4) : '0');
    box.querySelectorAll('[data-lv]').forEach(function (b) { b.classList.toggle('on', Number(b.dataset.lv) === cur); });
  }
  function setLev(v) {
    var r = document.getElementById('levRange'); if (!r) return;
    r.value = String(v);
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
    paintLev(); paintSummary(); paintLines();
  }

  /* ---------- 5. market list ---------- */
  var ICO = 'https://app.hyperliquid.xyz/coins/';
  var logoOk = Object.create(null);
  function logoUrls(c) {
    if (c.indexOf('SPOT@') === 0) { try { return window.gromHL.spotLogoUrls(c.slice(5)); } catch (_) { return []; } }
    /* The same sources as the Trade showcase, so both lists show the same logos (23.12). */
    try { var same = window.gromPerpsDiscover.logoSrcs(c); if (same && same.length) return same; } catch (_) {}
    var p = c.split(':'), b = (p[1] || p[0]).replace(/[^A-Za-z0-9._-]/g, ''), d = p[1] ? p[0].toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    var out = []; if (d) { out.push(ICO + d + ':' + b + '.svg'); if (d !== 'xyz') out.push(ICO + 'xyz:' + b + '.svg'); }
    out.push(ICO + b + '.svg'); return out;
  }
  /* Spot tokens and perps of the same name are kept apart. */
  function logoId(c) { return isSpot() ? 'SPOT@' + c : c; }
  function putLogo(el, u) {
    el.style.setProperty('--gpk-lg', 'url("' + u + '")'); el.setAttribute('data-gpk-lg', '1');
    var dk = false; try { dk = window.gromHL.logoIsDark(u); } catch (_) {}
    if (dk) el.setAttribute('data-gpk-dk', '1'); else el.removeAttribute('data-gpk-dk');
    if (/stocks\/logo\/|image-stock\//.test(u)) el.setAttribute('data-gpk-pad', '1'); else el.removeAttribute('data-gpk-pad');
    el.removeAttribute('data-gpk-tf');
  }
  /* Natural gas, copper…: the vector badge of the showcase, when there is no picture anywhere. */
  function putBadge(el, c) {
    var tf = null; try { tf = isSpot() ? null : window.gromPerpsDiscover.badge(c); } catch (_) {}
    if (!tf || !tf.svg) return;
    var svg = tf.svg.replace(/currentColor/g, tf.fg || '#fff');
    if (svg.indexOf('xmlns=') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    el.style.setProperty('--gpk-lg', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
    el.style.setProperty('--gpk-tb', tf.bg);
    el.removeAttribute('data-gpk-dk'); el.removeAttribute('data-gpk-pad');
    el.setAttribute('data-gpk-lg', '1'); el.setAttribute('data-gpk-tf', '1');
  }
  /* The 24h line comes from the perp: not for a spot token that only shares its name. */
  function sparkFits(c) { if (!isSpot()) return true; try { return window.gromHL.spotMatchesPerp(c); } catch (_) { return false; } }
  var logoWait = Object.create(null);
  function resolveLogo(c, cb) {
    if (c in logoOk && logoOk[c] !== 'busy') { cb(logoOk[c]); return; }
    /* Spot markets not here yet: ask again on the next tick, do not remember "no picture". */
    if (c.indexOf('SPOT@') === 0 && !logoUrls(c).length) { cb(null, true); return; }
    (logoWait[c] = logoWait[c] || []).push(cb);
    if (logoOk[c] === 'busy') return;
    logoOk[c] = 'busy';
    var list = logoUrls(c), i = 0;
    var done = function (u) { logoOk[c] = u; var w = logoWait[c] || []; delete logoWait[c]; w.forEach(function (f) { try { f(u); } catch (_) {} }); };
    (function next() {
      if (i >= list.length) { done(null); return; }
      var u = list[i++], img = new Image();
      img.onload = function () { done(u); };
      img.onerror = next; img.src = u;
    })();
  }
  function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function favs() { try { return JSON.parse(localStorage.getItem('grom_perps_fav') || '[]'); } catch (_) { return []; } }
  function toggleFav(b) {
    var f = favs(), i = f.indexOf(b); if (i >= 0) f.splice(i, 1); else f.push(b);
    try { localStorage.setItem('grom_perps_fav', JSON.stringify(f)); } catch (_) {}
  }
  var spark = Object.create(null), sparkQ = [], sparkBusy = 0;
  function sparkUrl(pts) {
    var w = 60, h = 18, mn = Math.min.apply(null, pts), mxv = Math.max.apply(null, pts), up = pts[pts.length - 1] >= pts[0];
    var d = pts.map(function (v, i) { return (i ? 'L' : 'M') + (i * w / (pts.length - 1)).toFixed(1) + ' ' + (h - 2 - (v - mn) / ((mxv - mn) || 1) * (h - 4)).toFixed(1); }).join(' ');
    var col = up ? '%2322c55e' : '%23ef4444';
    return 'url("data:image/svg+xml,' + "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + w + ' ' + h + "'%3E%3Cpath d='" + d + "' fill='none' stroke='" + col + "' stroke-width='1.5' stroke-linejoin='round'/%3E%3C/svg%3E" + '")';
  }
  function pumpSpark() {
    /* Batched lines (gromHL.sparkCloses) go out as one request: no need to hold to 3 at a time. */
    var cap = window.gromHL && typeof window.gromHL.sparkCloses === 'function' ? 80 : 3;
    while (sparkBusy < cap && sparkQ.length) {
      var job = sparkQ.shift(); sparkBusy++;
      (function (job) {
        var cc = job.c;
        try { if (window.gromHL.candleCoinForPair) cc = window.gromHL.candleCoinForPair(job.p, false) || cc; } catch (_) {}
        var p = typeof window.gromHL.sparkCloses === 'function' ? window.gromHL.sparkCloses(cc)
          : window.gromHL.candleSnapshot(cc, '1h', Date.now() - 24 * 3600000, Date.now()).then(function (k) {
            return (k || []).map(function (x) { return Number(x.c); }).filter(function (v) { return v > 0; });
          });
        p.then(function (pts) {
          pts = pts || [];
          spark[job.c] = { at: Date.now(), url: pts.length > 1 ? sparkUrl(pts) : '' };
        }).catch(function () { spark[job.c] = { at: Date.now(), url: '' }; }).then(function () { sparkBusy--; decorateList(); pumpSpark(); });
      })(job);
    }
  }
  var io = null;
  function paintPair() {
    var btn = document.getElementById('futPairBtn'); if (!btn) return;
    var p = pair(), c = String(coinOf(p) || '').toUpperCase(), b = baseOf(c) || '';
    var ico = btn.querySelector('.gpk-pair-ico');
    if (!ico) { ico = document.createElement('span'); ico.className = 'gpk-pair-ico'; ico.setAttribute('aria-hidden', 'true'); btn.insertBefore(ico, btn.firstChild); }
    var sub = btn.querySelector('.gpk-pair-sub');
    if (!sub) { sub = document.createElement('span'); sub.className = 'gpk-pair-sub'; btn.appendChild(sub); }
    var ru = !/^en/i.test(document.documentElement.lang || 'ru');
    var txt = isSpot() ? (ru ? 'Спот' : 'Spot') : ((ru ? 'Бессрочный · до ' : 'Perpetual · up to ') + maxLev(c) + '×');
    if (sub.textContent !== txt) sub.textContent = txt;
    var pid = (isSpot() ? 's|' : 'p|') + p;
    if (ico.dataset.p === pid) return;
    ico.dataset.p = pid;
    ico.style.setProperty('--gpk-h', String(hue(b)));
    ico.textContent = b.replace(/^K(?=[A-Z]{2})/, '').slice(0, 2);
    ico.style.removeProperty('--gpk-lg'); ico.removeAttribute('data-gpk-lg');
    if (c) resolveLogo(logoId(c), function (u, early) { if (ico.dataset.p !== pid) return; if (early) ico.dataset.p = ''; if (!u) { putBadge(ico, c); return; } putLogo(ico, u); });
  }
  function decorateList() {
    var host = document.getElementById('futList'); if (!host) return;
    var f = favs();
    host.querySelectorAll('.wl-item[data-pair]').forEach(function (n) {
      var p = n.dataset.pair, c = String(n.dataset.coin || coinOf(p)).toUpperCase(), b = baseOf(c), pid = (isSpot() ? 's|' : 'p|') + p;
      if (n.dataset.gpkP !== pid) {
        n.dataset.gpkP = pid;
        n.style.setProperty('--gpk-h', String(hue(b)));
        n.dataset.gpkM = b.replace(/^K(?=[A-Z]{2})/, '').slice(0, 2);
        n.style.removeProperty('--gpk-lg'); n.removeAttribute('data-gpk-lg');
        resolveLogo(logoId(c), function (u, early) { if (n.dataset.gpkP !== pid) return; if (early) n.dataset.gpkP = ''; if (u) putLogo(n, u); else putBadge(n, c); });
        if (io) io.observe(n);
      }
      var fv = f.indexOf(b) >= 0 ? '1' : '0'; if (n.dataset.gpkFav !== fv) n.dataset.gpkFav = fv;
      var s = spark[c], ch = n.children[1];
      if (ch && s && s.url && sparkFits(c)) { if (ch.style.getPropertyValue('--gpk-sp') !== s.url) ch.style.setProperty('--gpk-sp', s.url); }
      else if (ch && ch.style.getPropertyValue('--gpk-sp')) ch.style.removeProperty('--gpk-sp');
    });
    var srch = $('#page-futures aside.wl .wl-search input');
    if (srch && srch.placeholder !== t('search') + '…') srch.placeholder = t('search') + '…';
  }
  function wantSpark(n) {
    var p = n.dataset.pair, c = String(n.dataset.coin || coinOf(p)).toUpperCase();
    if (!sparkFits(c)) return;
    var s = spark[c]; if (s && (s.busy || Date.now() - s.at < 600000)) return;
    spark[c] = { busy: true, at: Date.now() }; sparkQ.push({ c: c, p: p }); pumpSpark();
  }

  /* ---------- 6. empty positions ---------- */
  function paintEmpty() {
    var body = document.getElementById('futPositionsBody'); if (!body) return;
    var row = body.querySelector('.pos-row');
    var txt = body.textContent || '';
    var empty = body.children.length <= 1 && row && !row.querySelector('button, .pos-cell, [data-close]') && /no open positions|no positions|позици[йи][^.]{0,20}нет|нет[^.]{0,20}позици/i.test(txt);
    if (!empty || body.querySelector('.gpk-empty')) return;
    var tab = $('#futTabPills button.active'), idx = tab ? Array.prototype.indexOf.call(tab.parentNode.children, tab) : 0;
    if (idx !== 0) return;
    row.innerHTML = '<div class="gpk-empty"><span class="gpk-empty-art" aria-hidden="true"><i></i><i></i><i></i></span><div><b>' + esc(t('emptyT')) + '</b><small>' + esc(t('emptyS')) + '</small></div><button type="button" data-gpk-ten>' + esc(t('emptyB')) + '</button></div>';
  }
  function startTen() {
    var inp = document.getElementById('futSizeInput'); if (!inp) return;
    var inQuote = true; try { if (typeof window.futSizeInQuote === 'function') inQuote = window.futSizeInQuote(); } catch (_) {}
    var px = mid(coinOf(pair()));
    inp.value = inQuote ? '10' : (px > 0 ? String(Number((10.5 / px).toPrecision(4))) : '');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    if (lev() < 10 && maxLev(coinOf(pair())) >= 10) setLev(10);
    var panel = $('#page-futures .fut-order-panel'); if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (_) {} }, 350);
    paintSummary(); paintLines();
  }

  /* ---------- TP / SL for the order (read by submitFuturesOrder) ---------- */
  function tpslFor(s, price) {
    if (!tpsl.on) return null;
    var c = coinOf(pair()), en = Number(price) > 0 ? Number(price) : mid(c), up = s === 'buy' || s === 'long';
    var tp = tpsl.tp > 0 ? tpsl.tp : null, sl = tpsl.sl > 0 ? tpsl.sl : null;
    if (!tp && !sl) return null;
    if (tp && (up ? tp <= en : tp >= en)) throw new Error(up ? t('tpLong') : t('tpShort'));
    if (sl && (up ? sl >= en : sl <= en)) throw new Error(up ? t('slLong') : t('slShort'));
    return { tp: tp, sl: sl };
  }

  /* ---------- wiring ---------- */
  var timer = 0, mo = null, lastPair = '';
  function tick() {
    var pg = page(); if (!pg || !pg.classList.contains('active')) return;
    document.documentElement.classList.add('gpk');
    document.documentElement.classList.toggle('gpk-spot', isSpot());
    var p = pair(); if (p !== lastPair) { lastPair = p; tpsl.tp = NaN; tpsl.sl = NaN; syncTpslInputs(); }
    try { paintStats(); } catch (e) { console.warn('[GROM desk] stats', e); }
    try { paintBalance(); buildTpsl(); paintSummary(); } catch (e) { console.warn('[GROM desk] form', e); }
    try { paintLev(); } catch (e) { console.warn('[GROM desk] lev', e); }
    try { paintLines(); } catch (e) { console.warn('[GROM desk] lines', e); }
    try { decorateList(); } catch (e) { console.warn('[GROM desk] list', e); }
    try { paintPair(); } catch (e) { console.warn('[GROM desk] pair', e); }
    try { paintEmpty(); } catch (e) { console.warn('[GROM desk] empty', e); }
  }
  function mount() {
    if (mount.done) return; mount.done = true;
    var pg = page(); if (!pg) return;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { wantSpark(e.target); io.unobserve(e.target); } }); }, { root: document.getElementById('futList'), rootMargin: '120px' });
    }
    var list = document.getElementById('futList');
    if (list) {
      mo = new MutationObserver(function () { try { decorateList(); } catch (_) {} });
      mo.observe(list, { childList: true });
      list.addEventListener('click', function (e) {
        var n = e.target.closest('.wl-item[data-pair]'); if (!n) return;
        var r = n.getBoundingClientRect();
        if (e.clientX > r.right - 26) {
          e.preventDefault(); e.stopPropagation();
          toggleFav(baseOf(String(n.dataset.coin || coinOf(n.dataset.pair)).toUpperCase())); decorateList();
        }
      }, true);
      /* A pair picked further down the page: bring its chart and title into view, on phone and PC (16.12). */
      list.addEventListener('click', function (e) {
        if (!e.target.closest('.wl-item[data-pair]')) return;
        setTimeout(function () {
          var h = pg.querySelector('h1.page-title') || pg;
          if (h.getBoundingClientRect().top >= 0) return;
          var main = document.querySelector('main');
          if (window.GROM_MOBILE && main) { try { main.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { main.scrollTop = 0; } }
          try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
        }, 60);
      });
    }
    var pb = document.getElementById('futPositionsBody');
    if (pb) new MutationObserver(function () { try { paintEmpty(); } catch (_) {} }).observe(pb, { childList: true, subtree: true });
    /* PERPS / SPOT: the other mode opens at its top (16.12). */
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('#tradeModeSwitch [data-trade-mode]')) return;
      setTimeout(function () { if (typeof window.gromResetScroll === 'function') window.gromResetScroll(); else window.scrollTo(0, 0); }, 30);
    });
    pg.addEventListener('click', function (e) {
      if (e.target.closest('[data-gpk-ten]')) { startTen(); return; }
      var lv = e.target.closest('.gpk-levq [data-lv], .gpk-marks [data-lv]'); if (lv) { setLev(Number(lv.dataset.lv)); return; }
      if (e.target.closest('.side-toggle, #futOrderTypeRow')) setTimeout(function () { paintSummary(); paintLines(); }, 30);
    });
    pg.addEventListener('input', function (e) { if (e.target && (e.target.id === 'futSizeInput' || e.target.id === 'futPriceInput' || e.target.id === 'levRange')) { paintSummary(); paintLines(); paintLev(); } });
    document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('#page-futures .bo-chart-body')) onDown(e); }, true);
    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('pointerup', onUp, true);
    document.addEventListener('pointercancel', onUp, true);
    tick();
    timer = setInterval(tick, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.addEventListener('grom:route-change', function () { setTimeout(tick, 60); });

  window.gromPerpsDesk = { tpsl: tpslFor, refresh: tick, mount: mount };
})();
