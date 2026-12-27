/* GROM admin panel (owner, 28.11 «улучши админку»): tabs, quick periods, daily charts, funnel,
 * traffic sources, swap stats. Loaded only when the admin page opens (ensureBackofficePage).
 * Login, health, AI monitor, activity feed and wallet list stay in index.html (boff*); this file
 * renders GET /api/admin/analytics and the layout around them. */
(function () {
  'use strict';
  if (window.gromAdmin) return;

  var $ = function (id) { return document.getElementById(id); };
  var state = { data: null, loading: false, loadedKey: '', timer: null };
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) { return 'UTC'; } })();
  var MONTHS = ['янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июн.', 'июл.', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'];
  var SECTION_LABELS = {
    landing: 'Главная (лендинг)', dashboard: 'Своп', markets: 'Рынки', futures: 'Фьючерсы', predict: 'Прогнозы',
    xstocks: 'Акции', wallet: 'Кошелёк', history: 'История', referral: 'Рефералы', settings: 'Настройки',
    help: 'Помощь', earn: 'Earn', trade: 'Торговля', packs: 'Gacha', gacha: 'Gacha',
  };
  var PRODUCT_LABELS = { swap: 'Своп', spot: 'Спот', futures: 'Фьючи', predict: 'Прогнозы', xstocks: 'Акции', gacha: 'Gacha', earn: 'Earn' };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function int(n) { return Number(n || 0).toLocaleString('ru-RU'); }
  function usd(n) {
    var v = Number(n || 0);
    return '$' + v.toLocaleString('en-US', { maximumFractionDigits: v >= 1000 ? 0 : 2 });
  }
  function pct(a, b) {
    if (!(b > 0)) return '—';
    var p = (a / b) * 100;
    return (p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)) + '%';
  }
  function dayLabel(day) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
    return m ? (Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1]) : String(day || '');
  }
  function dateLabel(iso) {
    try {
      var d = new Date(iso);
      return d.getDate() + ' ' + MONTHS[d.getMonth()];
    } catch (_) { return ''; }
  }
  function dateTimeLabel(d) {
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', '
      + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function localDay(offsetDays) {
    var d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function authed() {
    try { return typeof checkAdminAccessFromJwt === 'function' && !!checkAdminAccessFromJwt(); } catch (_) { return false; }
  }
  function flag(cc) {
    if (!/^[A-Z]{2}$/.test(String(cc || ''))) return '🌐';
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
  }
  var regionNames = null;
  function countryName(cc) {
    if (!cc) return 'Не определена';
    try {
      regionNames = regionNames || new Intl.DisplayNames(['ru'], { type: 'region' });
      return regionNames.of(cc) || cc;
    } catch (_) { return cc; }
  }
  function plural(n, one, few, many) {
    var a = Math.abs(Number(n) || 0) % 100;
    var b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }
  /* «3 сети» — how many different connections the visitors of a country came from (owner, 01.12).
   * Visits from before the label existed have none, so the share with a label is shown. */
  function netSub(r) {
    var w = Number(r.withNet || 0);
    if (!(w > 0)) return '';
    var n = Number(r.networks || 0);
    var s = int(n) + ' ' + plural(n, 'сеть', 'сети', 'сетей');
    if (w < Number(r.visitors || 0)) s += ' у ' + int(w) + ' из ' + int(r.visitors);
    return s;
  }

  /* ───────── layout: tabs, periods, auth ───────── */

  function setTab(tab) {
    var tabs = document.querySelectorAll('#page-backoffice .gadm-tab');
    if (!tabs.length) return;
    var known = false;
    tabs.forEach(function (b) { if (b.dataset.tab === tab) known = true; });
    if (!known) tab = 'overview';
    tabs.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false'); });
    document.querySelectorAll('#page-backoffice .gadm-panel').forEach(function (p) { p.hidden = p.dataset.panel !== tab; });
    try { sessionStorage.setItem('gadm_tab', tab); } catch (_) {}
    if (tab === 'assistant') ai.load();
    if (tab === 'referral') ref.load();
  }

  function currentRangeKey() {
    var f = ($('boffDateFrom') || {}).value || '';
    var t = ($('boffDateTo') || {}).value || '';
    return f + '|' + t;
  }

  function markChip() {
    var f = ($('boffDateFrom') || {}).value || '';
    var t = ($('boffDateTo') || {}).value || '';
    var today = localDay(0);
    var which = '';
    if (!f && !t) which = 'all';
    else if (t === today && f === today) which = 'today';
    else if (t === today && f === localDay(-6)) which = '7';
    else if (t === today && f === localDay(-29)) which = '30';
    document.querySelectorAll('#page-backoffice .gadm-chip[data-range]').forEach(function (c) {
      c.classList.toggle('on', c.dataset.range === which);
      c.setAttribute('aria-pressed', c.dataset.range === which ? 'true' : 'false');
    });
  }

  function setRange(range, apply) {
    var f = $('boffDateFrom');
    var t = $('boffDateTo');
    if (!f || !t) return;
    if (range === 'all') { f.value = ''; t.value = ''; }
    else if (range === 'today') { f.value = localDay(0); t.value = localDay(0); }
    else { f.value = localDay(-(Number(range) - 1)); t.value = localDay(0); }
    try { sessionStorage.setItem('gadm_range', range); } catch (_) {}
    markChip();
    if (apply && typeof window.boffApplyPeriod === 'function') window.boffApplyPeriod();
  }

  function syncAuth() {
    var app = $('gadmApp');
    var banner = $('boffAuthBanner');
    if (!app) return;
    var ok = authed();
    /* Write only on change: re-setting `hidden` still fires the observer below and would loop. */
    if (app.hidden !== !ok) app.hidden = !ok;
    if (banner && banner.hidden !== ok) banner.hidden = ok;
    if (ok && state.loadedKey !== currentRangeKey()) load();
    if (ok && !ref.loaded()) {
      var refTab = document.querySelector('#page-backoffice .gadm-tab[data-tab="referral"]');
      if (refTab && refTab.getAttribute('aria-selected') === 'true') ref.load();
    }
    if (ok && !ai.loaded()) {
      var aiTab = document.querySelector('#page-backoffice .gadm-tab[data-tab="assistant"]');
      if (aiTab && aiTab.getAttribute('aria-selected') === 'true') ai.load();
    }
  }

  /* ───────── charts ───────── */

  function barChart(host, days, series, opts) {
    if (!host) return;
    opts = opts || {};
    if (!days.length) { host.innerHTML = '<div class="gadm-empty">Нет данных за период</div>'; return; }
    var W = 600;
    var H = 150;
    var stacks = days.map(function (d) { return series.reduce(function (s, k) { return s + Number(d[k.key] || 0); }, 0); });
    var max = Math.max.apply(null, stacks.concat([0]));
    var top = max > 0 ? niceMax(max) : 1;
    var n = days.length;
    var gap = n > 40 ? 1 : 2;
    var bw = Math.max(1, W / n - gap);
    var bars = '';
    days.forEach(function (d, i) {
      var x = i * (W / n) + gap / 2;
      var y = H;
      var tip = dayLabel(d.day) + ': ' + series.map(function (k) { return k.label + ' ' + (k.fmt ? k.fmt(d[k.key]) : int(d[k.key])); }).join(', ');
      series.forEach(function (k) {
        var v = Number(d[k.key] || 0);
        if (!(v > 0)) return;
        var h = Math.max(1, (v / top) * (H - 4));
        y -= h;
        bars += '<rect class="b' + (k.cls ? ' ' + k.cls : '') + '" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + h.toFixed(2) + '" rx="1.5"><title>' + esc(tip) + '</title></rect>';
      });
      if (!(stacks[i] > 0)) bars += '<rect x="' + x.toFixed(2) + '" y="0" width="' + bw.toFixed(2) + '" height="' + H + '" fill="transparent"><title>' + esc(tip) + '</title></rect>';
    });
    var grid = [0.5, 1].map(function (f) { var gy = (H - f * (H - 4)).toFixed(1); return '<line class="gl" x1="0" x2="' + W + '" y1="' + gy + '" y2="' + gy + '"/>'; }).join('');
    var total = stacks.reduce(function (a, b) { return a + b; }, 0);
    if (!(total > 0)) { host.innerHTML = '<div class="gadm-empty">Пока нет данных за период</div>'; return; }
    var mid = days[Math.floor((n - 1) / 2)];
    host.innerHTML =
      '<div class="tot">' + esc(opts.totalLabel || 'Всего') + ': <b>' + esc(opts.fmt ? opts.fmt(total) : int(total)) + '</b> · максимум за день ' + esc(opts.fmt ? opts.fmt(max) : int(max)) + '</div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opts.aria || '') + '">' + grid + bars + '</svg>' +
      '<div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--silver5);margin-top:4px"><span>' + esc(dayLabel(days[0].day)) + '</span>' +
      (n > 2 ? '<span>' + esc(dayLabel(mid.day)) + '</span>' : '') + (n > 1 ? '<span>' + esc(dayLabel(days[n - 1].day)) + '</span>' : '') + '</div>';
  }
  function niceMax(v) {
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var m = v / p;
    var step = m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10;
    return step * p;
  }

  function barList(host, rows, opts) {
    if (!host) return;
    opts = opts || {};
    if (!rows || !rows.length) { host.innerHTML = '<div class="gadm-empty">' + esc(opts.empty || 'Пока нет данных') + '</div>'; return; }
    var total = opts.total != null ? opts.total : rows.reduce(function (s, r) { return s + Number(r.value || 0); }, 0);
    var max = Math.max.apply(null, rows.map(function (r) { return Number(r.value || 0); }).concat([1]));
    host.innerHTML = '<div class="gadm-bars">' + rows.map(function (r) {
      var w = Math.max(2, (Number(r.value || 0) / max) * 100);
      var share = opts.share === false ? '' : '<small>' + pct(Number(r.value || 0), total) + '</small>';
      var label = r.href
        ? '<a href="' + esc(r.href) + '" target="_blank" rel="noopener">' + esc(r.label) + '</a>'
        : esc(r.label);
      return '<div class="gadm-bar-row' + (opts.cls ? ' ' + opts.cls : '') + (r.child ? ' child' : '') + '"><span class="l" title="' + esc(r.title || r.label) + '">' + (r.icon ? r.icon + ' ' : '') + label +
        (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span><span class="n">' + esc(r.valueText || int(r.value)) + share + '</span>' +
        '<span class="t"><span style="width:' + w.toFixed(1) + '%"></span></span></div>';
    }).join('') + '</div>';
  }

  function kpis(host, items) {
    if (!host) return;
    host.innerHTML = items.map(function (k) {
      return '<div class="gadm-kpi' + (k.cls ? ' ' + k.cls : '') + '"><div class="k">' + esc(k.k) + '</div><div class="v" title="' + esc(k.v) + '">' + esc(k.v) + '</div><div class="s">' + esc(k.s || '') + '</div></div>';
    }).join('');
  }

  /* ───────── render ───────── */

  function render(d) {
    var o = d.overview || {};
    var sw = d.swaps || {};
    var tr = d.traffic || {};
    var fn = d.funnel || { steps: [] };
    var usdNote = sw.withUsd < (o.swaps || 0)
      ? ('по ' + int(sw.withUsd) + ' из ' + int(o.swaps) + ' свопов — у остальных сумма в $ не определилась')
      : 'по успешным свопам';

    /* «С чистого листа»: the admin counts from its start moment; earlier days cannot be picked. */
    var since = $('gadmSince');
    var ep = d.range && d.range.epoch ? new Date(d.range.epoch) : null;
    if (since) since.textContent = ep && !isNaN(ep.getTime()) ? 'Статистика с ' + dateTimeLabel(ep) : '';
    if (ep && !isNaN(ep.getTime())) {
      var epDay = ep.getFullYear() + '-' + String(ep.getMonth() + 1).padStart(2, '0') + '-' + String(ep.getDate()).padStart(2, '0');
      ['boffDateFrom', 'boffDateTo'].forEach(function (id) { var el = $(id); if (el) el.min = epDay; });
    }

    /* Owner 06.12: bots apart, wallets that add up, swap outcomes apart, GROM's fee. */
    var swapSub = 'ошибок ' + int(o.swapErrors)
      + (o.swapCancelled ? ' · отменено ' + int(o.swapCancelled) : '')
      + (o.swapUnknown ? ' · без ответа кошелька ' + int(o.swapUnknown) : '')
      + (o.swapUnverified ? ' · без транзакции ' + int(o.swapUnverified) + ' (не считаются)' : '');
    var feeSub = (o.feeConfirmedFills ? 'подтверждено ' + usd(o.feeConfirmedUsd) + ' по ' + int(o.feeConfirmedFills) + ' ' + plural(o.feeConfirmedFills, 'сделке', 'сделкам', 'сделкам') + ' · ' : '')
      + 'оценка 0,2 % от объёма';
    kpis($('gadmKpis'), [
      { k: 'Посетители', v: int(o.visitors), s: int(o.pageviews) + ' просмотров' + (o.bots ? ' · без ' + int(o.bots) + ' похожих на ботов' : '') },
      { k: 'Новые кошельки', v: int(o.newWallets), s: 'всего ' + int(o.totalWallets) + ' (служебные не считаются)' },
      { k: 'Активные кошельки', v: int(o.activeWallets), s: 'с любым действием за период' },
      { k: 'Свопы', v: int(o.swaps), s: swapSub },
      { k: 'Объём свопов', v: usd(o.swapUsd), s: usdNote },
      { k: 'Комиссия GROM', v: '≈ ' + usd(o.feeUsd), s: feeSub },
    ]);

    var days = d.daily || [];
    barChart($('gadmChartVisitors'), days, [{ key: 'visitors', label: 'посетители' }], { totalLabel: 'Сумма по дням', aria: 'Посетители по дням' });
    barChart($('gadmChartWallets'), days, [{ key: 'newWallets', label: 'новые кошельки', cls: '' }], { totalLabel: 'Всего', aria: 'Новые кошельки по дням' });
    barChart($('gadmChartSwaps'), days, [{ key: 'swaps', label: 'успешные' }, { key: 'errors', label: 'ошибки', cls: 'err' }], { totalLabel: 'Всего', aria: 'Свопы по дням' });
    barChart($('gadmChartUsd'), days, [{ key: 'usd', label: 'объём', fmt: usd }], { totalLabel: 'Всего', fmt: usd, aria: 'Объём свопов по дням' });

    /* funnel */
    var steps = fn.steps || [];
    var first = steps.length ? Number(steps[0].visitors || 0) : 0;
    var fh = $('gadmFunnel');
    if (fh) {
      fh.innerHTML = '<div class="gadm-funnel">' + steps.map(function (st, i) {
        var v = Number(st.visitors || 0);
        var prev = i ? Number(steps[i - 1].visitors || 0) : v;
        var w = first > 0 ? Math.max(1, (v / first) * 100) : 0;
        var sub = !i ? 'посетителей за период' : (first > 0 && prev > 0 ? pct(v, prev) + ' от предыдущего · ' + pct(v, first) + ' от визитов' : '');
        return '<div class="gadm-step"><span>' + esc(st.label) + '</span><span class="n">' + int(v) + '<small>' + esc(sub) + '</small></span><span class="t"><span style="width:' + w.toFixed(1) + '%"></span></span></div>';
      }).join('') + '</div>' +
        '<div class="gadm-foot">Каждый шаг считается один раз за визит. «Зашли на сайт» включает и вкладки, открытые раньше, поэтому здесь может быть больше, чем в «Откуда приходят». «Подключили кошелёк» — и те, кто не вошёл подписью: в списке кошельков их нет.</div>';
    }

    /* products */
    var ph = $('gadmProducts');
    if (ph) {
      var pr = o.products || {};
      ph.innerHTML = '<div class="gadm-prod">' + Object.keys(PRODUCT_LABELS).map(function (k) {
        var p = pr[k] || { ok: 0, errors: 0 };
        var extra = (p.cancelled ? ' · отмен ' + int(p.cancelled) : '') + (p.unknown ? ' · без ответа ' + int(p.unknown) : '');
        return '<div>' + esc(PRODUCT_LABELS[k]) + '<b>' + int(p.ok) + '</b>' + (p.errors ? '<em>ошибок ' + int(p.errors) + esc(extra) + '</em>' : 'без ошибок' + esc(extra)) + '</div>';
      }).join('') + '</div><div class="gadm-foot">Действия за период по журналу активности. Отмена в кошельке и «кошелёк не ответил» — не ошибки сайта.</div>';
    }

    /* traffic */
    var note = $('gadmTrafficNote');
    if (note) {
      var lines = [];
      if (!tr.since) lines.push('Источники, страны и устройства появятся с первыми визитами: каждый визит записывает, откуда он пришёл.');
      /* Owner, 01.12: own devices and automated checks are not visitors; «one connection or several». */
      if (tr.ownBrowsers != null) {
        lines.push('Не считаются: ваши браузеры, где входили с кошельком админа' + (tr.ownBrowsers ? ' (' + int(tr.ownBrowsers) + ')' : '') + ', и автоматические проверки.');
      }
      var bt = tr.bots;
      if (bt && bt.visitors) {
        lines.push('Похоже на ботов и не считаются: ' + int(bt.visitors) + ' ' + plural(bt.visitors, 'посетитель', 'посетителя', 'посетителей') +
          ' (одна страница без кликов, прямой заход, или поисковый робот)' +
          ((bt.countries || []).length ? ' — больше всего: ' + bt.countries.slice(0, 3).map(function (c) { return countryName(c.country) + ' ' + int(c.visitors); }).join(', ') : '') + '.');
      }
      var nw = tr.networks;
      if (nw && nw.since) {
        lines.push('Сети — разные подключения (домашний Wi-Fi, мобильный интернет). Считаются с ' + dateTimeLabel(new Date(nw.since)) +
          ' по зашифрованной метке, сам IP-адрес не сохраняется. За период: ' + int(nw.count) + ' ' + plural(nw.count, 'сеть', 'сети', 'сетей') +
          ' у ' + int(nw.visitors) + ' ' + plural(nw.visitors, 'посетителя', 'посетителей', 'посетителей') + '.');
      }
      /* Owner 11.12: «Разделы» showed more visitors than the panels above. The panels read the first visit of the
       * period (where they came from); a tab opened earlier and used today has no such visit but is in «Разделы». */
      lines.push('Источники, страны, устройства и страницы входа — по первому заходу за период' + (Number(tr.entries || 0) ? ' (' + int(tr.entries) + ' ' + plural(tr.entries, 'посетитель', 'посетителя', 'посетителей') + ')' : '') +
        '. «Разделы сайта» считают всех, кто открывал раздел, включая тех, у кого вкладка была открыта раньше.');
      note.textContent = lines.join(' ');
    }
    var entries = Number(tr.entries || 0);
    /* Owner 22.12: under «AI-ассистенты» — each assistant on its own line (ChatGPT, Claude, Perplexity…). */
    var srcRows = [];
    (tr.sources || []).forEach(function (r) {
      srcRows.push({ label: r.source, value: r.visitors, sub: !(r.ai || []).length && (r.hosts || []).length && r.hosts[0] !== r.source.toLowerCase() ? r.hosts.join(', ') : '' });
      (r.ai || []).forEach(function (a) { srcRows.push({ label: a.name, value: a.visitors, child: true }); });
    });
    barList($('gadmSources'), srcRows, { total: entries, empty: 'Пока нет визитов с данными об источнике' });
    barList($('gadmCountries'), (tr.countries || []).map(function (r) {
      return { label: countryName(r.country), icon: flag(r.country), value: r.visitors, sub: netSub(r) };
    }), { total: entries, empty: 'Пока нет данных о странах' });
    barList($('gadmDevices'), (tr.devices || []).map(function (r) {
      return { label: r.label, value: r.visitors };
    }), { total: entries, empty: 'Пока нет данных об устройствах' });
    barList($('gadmLanding'), (tr.landing || []).map(function (r) {
      return { label: r.path, value: r.visitors, href: location.origin + r.path };
    }), { total: entries, empty: 'Пока нет данных о страницах входа' });
    barList($('gadmSections'), (tr.sections || []).map(function (r) {
      return { label: SECTION_LABELS[r.page] || r.page, value: r.views, valueText: int(r.views) + ' ' + plural(r.views, 'просмотр', 'просмотра', 'просмотров'), sub: int(r.visitors) + ' ' + plural(r.visitors, 'посетитель', 'посетителя', 'посетителей') };
    }), { share: false, empty: 'Нет просмотров за период' });

    /* trades */
    kpis($('gadmTradeKpis'), [
      { k: 'Успешные свопы', v: int(sw.success) },
      { k: 'В пути', v: int(sw.pending), s: sw.checking ? 'межсетевые и ' + int(sw.checking) + ' на проверке хеша в сети' : 'межсетевые, ждут зачисления' },
      { k: 'Ошибки', v: int(sw.errors), cls: sw.errors ? 'err' : '', s: 'сбои маршрута, сети, котировки' },
      { k: 'Отменено в кошельке', v: int(sw.cancelled), s: 'пользователь отказался' },
      { k: 'Кошелёк не ответил', v: int(sw.unknown), s: 'результат неизвестен; если своп прошёл позже — не считается' },
      { k: 'Кошельков', v: int(sw.wallets), s: 'со свопом' },
      { k: 'Объём', v: usd(sw.usd), s: usdNote },
      { k: 'Комиссия GROM', v: '≈ ' + usd(o.feeUsd), s: feeSub },
      { k: 'Межсетевые', v: int(sw.crossChain), s: 'из другой сети в другую' },
      /* Owner 12.12: records the browser sent with no transaction, or with a hash that is not on chain. */
      { k: 'Без транзакции', v: int(sw.unverified), s: 'запросы котировки и записи без проверенного хеша — в свопы не считаются' },
    ]);
    barList($('gadmPairs'), (sw.pairs || []).map(function (r) {
      return { label: r.pair, value: r.count, valueText: int(r.count), sub: r.usd > 0 ? usd(r.usd) : '' };
    }), { empty: 'Нет свопов за период' });
    barList($('gadmChains'), (sw.chains || []).map(function (r) {
      return { label: r.chain, value: r.count };
    }), { empty: 'Нет свопов за период' });
    barList($('gadmErrors'), (sw.errorCauses || []).map(function (r) {
      return { label: r.label, value: r.count, title: r.cause };
    }), { cls: 'err', empty: 'Ошибок за период нет' });
  }

  /* ───────── product funnels (owner 16.12 «почему нет сделок» → «Сделай воронку» → «на все продукты») ───────── */

  /* The step where the most people stop: the largest share lost between two neighbouring steps (needs 3+ people). */
  function biggestLoss(steps) {
    var best = null;
    for (var i = 1; i < steps.length; i++) {
      var prev = Number(steps[i - 1].visitors || 0), cur = Number(steps[i].visitors || 0);
      if (prev < 3) continue;
      var lost = (prev - cur) / prev;
      if (!best || lost > best.lost) best = { lost: lost, from: steps[i - 1].label, to: steps[i].label };
    }
    return best;
  }
  function renderFunnels(fd) {
    var table = $('gadmFxTable');
    if (!table) return;
    var products = (fd && fd.products) || [];
    if (!products.length) { table.innerHTML = '<div class="gadm-empty">Не удалось загрузить воронки</div>'; return; }
    var sel = state.fx;
    if (!sel || !products.some(function (p) { return p.key === sel; })) {
      try { sel = sessionStorage.getItem('gadm_fx') || ''; } catch (_) { sel = ''; }
      if (!products.some(function (p) { return p.key === sel; })) {
        sel = products.slice().sort(function (a, b) { return (b.steps[0].visitors || 0) - (a.steps[0].visitors || 0); })[0].key;
      }
    }
    state.fx = sel;
    var maxOpen = Math.max.apply(null, products.map(function (p) { return Number(p.steps[0].visitors || 0); }).concat([1]));
    table.innerHTML = '<div class="gadm-fx-head"><span>Продукт</span><span>Открыли</span><span>Нажали сделку</span><span>Сделок</span></div>' +
      products.map(function (p) {
        var open = Number(p.steps[0].visitors || 0);
        var click = (p.steps.filter(function (s) { return s.key === 'click'; })[0] || {}).visitors || 0;
        var loss = biggestLoss(p.steps);
        var lossText = loss && loss.lost > 0
          ? 'Больше всего теряем: «' + loss.from + '» → «' + loss.to + '», уходит ' + Math.round(loss.lost * 100) + '%'
          : (open ? 'Пока мало данных, чтобы сказать, где теряем' : 'Никто не открывал за период');
        return '<button type="button" class="gadm-fx-row' + (p.key === sel ? ' on' : '') + '" data-fx="' + esc(p.key) + '" aria-pressed="' + (p.key === sel) + '">' +
          '<span class="p">' + esc(p.label) + '</span><span class="v">' + int(open) + '</span><span class="v">' + int(click) +
          '<small>' + (open ? pct(click, open) : '') + '</small></span><span class="v">' + (p.offsite ? '—' : int(p.server.deals)) + '</span>' +
          '<span class="bar"><span style="width:' + (open ? Math.max(1, open / maxOpen * 100) : 0).toFixed(1) + '%"></span></span>' +
          '<span class="loss">' + esc(lossText) + '</span></button>';
      }).join('');
    table.querySelectorAll('[data-fx]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.fx = b.getAttribute('data-fx');
        try { sessionStorage.setItem('gadm_fx', state.fx); } catch (_) {}
        renderFunnels(fd);
      });
    });

    var p = products.filter(function (x) { return x.key === sel; })[0];
    var title = $('gadmFxTitle');
    if (title) title.textContent = p.label;
    var steps = p.steps;
    var first = Number(steps[0].visitors || 0);
    var sh = $('gadmFxSteps');
    if (sh) {
      sh.innerHTML = first ? '<div class="gadm-funnel">' + steps.map(function (st, i) {
        var v = Number(st.visitors || 0);
        var prev = i ? Number(steps[i - 1].visitors || 0) : v;
        var w = first > 0 ? Math.max(1, (v / first) * 100) : 0;
        var sub = !i ? plural(v, 'посетитель', 'посетителя', 'посетителей') : (prev > 0 ? pct(v, prev) + ' от предыдущего шага' : '');
        return '<div class="gadm-step"><span>' + esc(st.label) + '</span><span class="n">' + int(v) + '<small>' + esc(sub) + '</small></span><span class="t"><span style="width:' + w.toFixed(1) + '%"></span></span></div>';
      }).join('') + '</div>' : '<div class="gadm-empty">Никто не открывал ' + esc(p.label) + ' за период</div>';
    }

    var drops = (p.drops || []).filter(function (d) { return d.visitors > 0 && !d.side; });
    var side = (p.drops || []).filter(function (d) { return d.visitors > 0 && d.side; });
    /* Card purchase (20.12): paid on the provider's site, so instead of drop-offs and server deals the panel shows
     * what people go to pay for (network × coin) and the side steps. */
    var dropsH = $('gadmFxDrops') && $('gadmFxDrops').previousElementSibling;
    var srvH = $('gadmFxServer') && $('gadmFxServer').previousElementSibling;
    if (dropsH) dropsH.textContent = p.offsite ? 'Что хотят купить' : 'Почему не дошли';
    if (srvH) srvH.textContent = p.offsite ? 'Покупки' : 'Сделки на сервере';
    if (p.offsite) {
      barList($('gadmFxDrops'), (p.picks || []).map(function (r) {
        return { label: r.label, value: r.visitors, valueText: int(r.visitors) + ' ' + plural(r.visitors, 'посетитель', 'посетителя', 'посетителей') };
      }), { empty: 'Пока никто не переходил к оплате' });
      var svf = $('gadmFxServer');
      if (svf) {
        var pp = ['Оплата проходит на сайте сервиса — GROM не видит, купил ли человек'];
        side.forEach(function (d) { pp.push(d.label.toLowerCase() + ': ' + int(d.visitors)); });
        svf.textContent = pp.join(' · ');
      }
      var cz = $('gadmFxCauses');
      if (cz) cz.innerHTML = '';
    } else {
    barList($('gadmFxDrops'), drops.map(function (d) {
      return { label: d.label, value: d.visitors, valueText: int(d.visitors) + ' ' + plural(d.visitors, 'посетитель', 'посетителя', 'посетителей') };
    }), { share: false, cls: 'err', empty: 'На странице никто не упёрся в ошибку или баланс' });

    var srv = p.server || {};
    var sv = $('gadmFxServer');
    if (sv) {
      var parts = [int(srv.deals) + ' ' + plural(srv.deals, 'сделка', 'сделки', 'сделок') + ' подтверждено'];
      if (srv.wallets) parts.push(int(srv.wallets) + ' ' + plural(srv.wallets, 'кошелёк', 'кошелька', 'кошельков'));
      if (srv.usd > 0) parts.push(usd(srv.usd));
      if (srv.cancelled) parts.push('отменено в кошельке ' + int(srv.cancelled));
      if (srv.unknown) parts.push('кошелёк не ответил ' + int(srv.unknown));
      if (srv.errors) parts.push('ошибок ' + int(srv.errors));
      side.forEach(function (d) { parts.push(d.label.toLowerCase() + ': ' + int(d.visitors)); });
      sv.textContent = parts.join(' · ');
    }
    barList($('gadmFxCauses'), (srv.causes || []).map(function (c) {
      return { label: c.label, value: c.count, title: c.cause };
    }), { cls: 'err', empty: 'Ошибок сделок за период нет' });
    }

    barList($('gadmFxSources'), (p.sources || []).map(function (r) {
      return { label: r.source, value: r.opened, valueText: int(r.opened), sub: p.offsite ? 'перешли к оплате ' + int(r.clicked) : 'нажали ' + int(r.clicked) + ' · сделали ' + int(r.done) };
    }), { empty: 'Пока нет заходов' });
    barList($('gadmFxCampaigns'), (p.campaigns || []).map(function (c) {
      return { label: c.campaign, value: c.visitors, valueText: int(c.visitors), title: c.source || c.campaign,
        sub: 'открыли ' + int(c.opened) + ' · ввели сумму ' + int(c.amount) + ' · сделали ' + int(c.done) };
    }), { empty: 'Переходов по ссылкам с utm_campaign за период не было' });

    var foot = $('gadmFxFoot');
    if (foot) {
      var since = fd.since ? new Date(fd.since) : null;
      foot.textContent = (since && !isNaN(since.getTime())
        ? (fd.clipped ? 'Все шаги и сделки здесь посчитаны с ' : 'Подробные шаги записываются с ') + dateTimeLabel(since) + '. '
        : 'Подробные шаги начнут записываться после обновления сайта; пока видны заходы в раздел, вход с кошельком и шаги свопа. ')
        + 'Каждый шаг считается один раз за визит, боты, ваши браузеры и ваши кошельки не считаются. «Почему не дошли» — что увидели на странице; ниже — записи сделок на сервере.';
    }
  }

  /* ───────── tab «Ассистент» (owner, 11.12 «чтобы он сам усовершенствовался») ─────────
   * What visitors ask the AI assistant, which answers got 👎, what it did not know, and the
   * knowledge base: answers the owner writes or approves. Only «включён» answers reach the assistant. */
  var ai = (function () {
    var st = { days: 7, filter: 'all', offset: 0, loading: false, kb: [] };
    var OUTCOME = { no_info: ['Не знал', 'warn'], error: ['Ошибка', 'bad'] };
    var REASON = { wrong: 'неверно', stale: 'устарело', unhelpful: 'не помогло', bad_action: 'не то действие', other: 'другое' };
    var KB_STATUS = { draft: ['Черновик', 'warn'], live: ['Включён', 'ok'], archived: ['Выключен', ''] };

    function api(path, opts) {
      if (typeof window.gromApiFetch !== 'function') return Promise.reject(new Error('api'));
      return window.gromApiFetch('/api/admin/ai' + path, opts);
    }
    function when(iso) {
      try { return dateTimeLabel(new Date(iso)); } catch (_) { return ''; }
    }
    function tag(text, cls) { return '<span class="tag' + (cls ? ' ' + cls : '') + '">' + esc(text) + '</span>'; }
    function status(text) { var el = $('gadmAiStatus'); if (el) el.textContent = text || ''; }
    function chips(attr, val) {
      document.querySelectorAll('#page-backoffice [' + attr + ']').forEach(function (c) {
        c.classList.toggle('on', c.getAttribute(attr) === String(val));
      });
    }

    function renderSummary(d) {
      var t = d.totals || {};
      var rated = (t.up || 0) + (t.down || 0);
      kpis($('gadmAiKpis'), [
        { k: 'Вопросов', v: int(t.questions), s: 'гостей ' + int(t.guests) },
        { k: 'Ответил', v: int(t.answered), s: pct(t.answered, t.questions) + ' вопросов' },
        { k: 'Не знал', v: int(t.noInfo), s: 'нет информации', cls: t.noInfo ? 'err' : '' },
        { k: '👍 / 👎', v: int(t.up) + ' / ' + int(t.down), s: rated ? 'оценено ' + pct(rated, t.questions) : 'пока без оценок' },
        { k: 'Ошибки', v: int(t.errors), s: 'сбой или таймаут', cls: t.errors ? 'err' : '' },
        { k: 'Из базы знаний', v: int(t.withKnowledge), s: 'ответов с вашими данными' },
        { k: 'Подозрительные', v: int(t.suspicious), s: 'попытки взлома, в черновики не идут', cls: t.suspicious ? 'err' : '' },
      ]);
      barList($('gadmAiTop'), (d.topQuestions || []).map(function (q) {
        var sub = [];
        if (q.down) sub.push('👎 ' + q.down);
        if (q.noInfo) sub.push('не знал ' + q.noInfo);
        return { label: q.question, value: q.count, sub: sub.join(' · '), title: q.question };
      }), { share: false, empty: 'За период вопросов не было' });
      barList($('gadmAiGaps'), (d.gaps || []).map(function (g) {
        return { label: g.topic, value: g.count, title: g.topic };
      }), { share: false, cls: 'err', empty: 'Ассистенту хватило информации' });
      var kb = d.knowledge || {};
      var cnt = $('gadmAiKbCount');
      if (cnt) cnt.textContent = 'включено ' + int(kb.live) + ' · черновиков ' + int(kb.draft);
    }

    function logRow(r) {
      var meta = [esc(when(r.at)), r.guest ? 'гость' : 'с кошельком'];
      if (r.lang) meta.push(esc(r.lang));
      if (r.page) meta.push(esc(r.page));
      if (OUTCOME[r.outcome]) meta.push(tag(OUTCOME[r.outcome][0], OUTCOME[r.outcome][1]));
      if (r.rating === -1) meta.push(tag('👎 ' + (REASON[r.reason] || r.reason || ''), 'bad'));
      if (r.rating === 1) meta.push(tag('👍', 'ok'));
      if (r.gap) meta.push('не хватило: ' + esc(r.gap));
      if (r.knowledgeUsed) meta.push('база знаний: ' + int(r.knowledgeUsed));
      if (r.action) meta.push('действие: ' + esc(r.action));
      return '<div class="gadm-ai-row" data-q="' + esc(r.question) + '">'
        + '<div class="meta">' + meta.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div>'
        + '<div class="q">' + esc(r.question) + '</div>'
        + (r.answer ? '<div class="a">' + esc(r.answer) + '</div>' : '')
        + '<div class="btns"><button type="button" class="mini-btn" data-ai-answer>Написать ответ в базу</button>'
        + (r.answer ? '<button type="button" class="mini-btn" data-ai-expand>Весь ответ</button>' : '') + '</div></div>';
    }

    async function loadLog(append) {
      var host = $('gadmAiLog');
      var more = $('gadmAiMore');
      if (!host) return;
      if (!append) { st.offset = 0; host.innerHTML = '<div class="gadm-empty">Загружаем…</div>'; }
      try {
        var d = await api('/log?days=' + st.days + '&filter=' + st.filter + '&limit=30&offset=' + st.offset);
        var html = (d.rows || []).map(logRow).join('');
        if (!append) host.innerHTML = html || '<div class="gadm-empty">Ничего не найдено</div>';
        else host.insertAdjacentHTML('beforeend', html);
        st.offset += (d.rows || []).length;
        if (more) more.hidden = !d.hasMore;
      } catch (e) {
        if (!append) host.innerHTML = '<div class="gadm-empty">Не удалось загрузить журнал</div>';
      }
    }

    /* Draft without facts (13.12): the server refuses to switch it on until the answer is written. */
    function needsAnswer(k) { return /^Нужен ответ команды GROM/.test(String(k.answer || '')); }

    function kbRow(k) {
      var s = KB_STATUS[k.status] || [k.status, ''];
      var toggle = k.status === 'live'
        ? '<button type="button" class="mini-btn" data-kb-status="archived">Выключить</button>'
        : (needsAnswer(k) ? '' : '<button type="button" class="mini-btn" data-kb-status="live">Включить</button>');
      return '<div class="gadm-ai-row" data-kb-id="' + esc(k.id) + '">'
        + '<div class="meta"><span>' + tag(s[0], s[1]) + '</span><span>' + (k.source === 'ai_draft' ? 'черновик Claude' : 'добавлено вручную') + '</span>'
        + (k.askedCount ? '<span>спрашивали ' + esc(String(k.askedCount)) + ' раз</span>' : '')
        + '<span>изменено ' + esc(when(k.updatedAt)) + '</span>'
        + (k.keywords && k.keywords.length ? '<span>слова: ' + esc(k.keywords.join(', ')) + '</span>' : '') + '</div>'
        + '<div class="q">' + esc(k.question) + '</div><div class="a">' + esc(k.answer) + '</div>'
        + (k.status === 'draft' && k.note ? '<div class="check">Проверить: ' + esc(k.note) + '</div>' : '')
        + (needsAnswer(k) ? '<div class="check">Впишите ответ через «Изменить», потом включите.</div>' : '')
        + '<div class="btns">' + toggle
        + '<button type="button" class="mini-btn" data-kb-edit>Изменить</button>'
        + '<button type="button" class="mini-btn" data-kb-delete>Удалить</button></div></div>';
    }

    async function loadKb() {
      var host = $('gadmAiKb');
      if (!host) return;
      try {
        var d = await api('/knowledge');
        st.kb = d.rows || [];
        host.innerHTML = st.kb.map(kbRow).join('')
          || '<div class="gadm-empty">Пока пусто. Добавьте ответ или нажмите «Написать ответ в базу» у вопроса из журнала.</div>';
      } catch (e) {
        host.innerHTML = '<div class="gadm-empty">Не удалось загрузить базу знаний</div>';
      }
    }

    var DRAFT_STATUS = { running: 'идёт', done: 'готово', error: 'ошибка' };
    async function loadDrafts() {
      var info = $('gadmAiDraftsInfo');
      var btn = $('gadmAiDraftsRun');
      if (!info) return;
      try {
        var d = await api('/drafts');
        var last = (d.runs || [])[0];
        var text = d.enabled
          ? 'Раз в день Claude готовит черновики ответов на вопросы, где ассистент не справился, только по фактам с сайта. Ассистент начинает их использовать, когда вы их включите.'
          : 'Еженедельные черновики выключены на сервере.';
        if (last) {
          text += ' Последний запуск ' + when(last.startedAt) + ': ' + (DRAFT_STATUS[last.status] || last.status)
            + (last.status === 'done' ? ', вопросов ' + last.questions + ', черновиков ' + last.drafts : '')
            + (last.status === 'error' && last.error ? ' (' + last.error + ')' : '') + '.';
        }
        if (d.nextAutoAt) text += ' Следующий: ' + when(d.nextAutoAt) + '.';
        info.textContent = text;
        if (btn) btn.disabled = !d.enabled || (last && last.status === 'running');
        if (last && last.status === 'running') setTimeout(function () { loadDrafts(); loadKb(); }, 8000);
      } catch (e) {
        info.textContent = 'Не удалось загрузить черновики.';
      }
    }

    async function runDrafts() {
      var btn = $('gadmAiDraftsRun');
      if (btn) btn.disabled = true;
      try {
        await api('/drafts/run', { method: 'POST', body: '{}' });
        status('Claude готовит черновики. Они появятся в базе знаний через минуту.');
      } catch (e) {
        status(e && e.status === 429 ? 'Черновики уже готовились недавно. Попробуйте через 10 минут.' : 'Не удалось запустить черновики.');
      }
      setTimeout(loadDrafts, 1500);
    }

    async function load() {
      if (!authed() || st.loading) return;
      st.loading = true;
      status('');
      try {
        renderSummary(await api('/summary?days=' + st.days));
        st.loaded = true;
      } catch (e) {
        status('Не удалось загрузить данные ассистента. Нажмите «Обновить».');
      } finally {
        st.loading = false;
      }
      loadLog(false);
      loadKb();
      loadDrafts();
    }

    function openForm(entry, question) {
      var f = $('gadmAiKbForm');
      if (!f) return;
      f.hidden = false;
      f.elements.id.value = entry ? entry.id : '';
      f.elements.question.value = entry ? entry.question : (question || '');
      f.elements.answer.value = entry ? entry.answer : '';
      f.elements.keywords.value = entry ? (entry.keywords || []).join(', ') : '';
      f.elements.live.checked = entry ? entry.status === 'live' : false;
      f.scrollIntoView({ block: 'center', behavior: 'smooth' });
      (entry || question ? f.elements.answer : f.elements.question).focus();
    }

    async function saveForm(ev) {
      ev.preventDefault();
      var f = ev.target;
      var id = f.elements.id.value;
      var prev = id ? st.kb.filter(function (k) { return k.id === id; })[0] : null;
      var body = {
        question: f.elements.question.value,
        answer: f.elements.answer.value,
        keywords: f.elements.keywords.value,
        status: f.elements.live.checked ? 'live' : (prev && prev.status === 'archived' ? 'archived' : 'draft'),
      };
      try {
        await api(id ? '/knowledge/' + encodeURIComponent(id) : '/knowledge', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(body),
        });
        f.hidden = true;
        f.reset();
        load();
      } catch (e) {
        status('Не удалось сохранить ответ. Проверьте, что заполнены вопрос и ответ, и что ответ написан вами, а не заготовка «Нужен ответ команды GROM».');
      }
    }

    async function kbAction(ev) {
      var btn = ev.target.closest('button');
      var row = ev.target.closest('[data-kb-id]');
      if (!btn || !row) return;
      var id = row.getAttribute('data-kb-id');
      var entry = st.kb.filter(function (k) { return k.id === id; })[0];
      try {
        if (btn.hasAttribute('data-kb-edit')) { openForm(entry); return; }
        if (btn.hasAttribute('data-kb-status')) {
          await api('/knowledge/' + encodeURIComponent(id), {
            method: 'PUT', body: JSON.stringify({ status: btn.getAttribute('data-kb-status') }),
          });
        } else if (btn.hasAttribute('data-kb-delete')) {
          if (!window.confirm('Удалить этот ответ из базы знаний?')) return;
          await api('/knowledge/' + encodeURIComponent(id), { method: 'DELETE' });
        } else return;
        load();
      } catch (e) {
        status('Не удалось изменить ответ. Попробуйте ещё раз.');
      }
    }

    function bind(root) {
      root.querySelectorAll('[data-ai-days]').forEach(function (c) {
        c.addEventListener('click', function () {
          st.days = Number(c.getAttribute('data-ai-days')) || 7;
          chips('data-ai-days', st.days);
          load();
        });
      });
      root.querySelectorAll('[data-ai-filter]').forEach(function (c) {
        c.addEventListener('click', function () {
          st.filter = c.getAttribute('data-ai-filter') || 'all';
          chips('data-ai-filter', st.filter);
          loadLog(false);
        });
      });
      var more = $('gadmAiMore');
      if (more) more.addEventListener('click', function () { loadLog(true); });
      var log = $('gadmAiLog');
      if (log) log.addEventListener('click', function (ev) {
        var row = ev.target.closest('.gadm-ai-row');
        if (!row) return;
        if (ev.target.closest('[data-ai-expand]')) row.classList.toggle('open');
        if (ev.target.closest('[data-ai-answer]')) openForm(null, row.getAttribute('data-q'));
      });
      var add = $('gadmAiKbAdd');
      if (add) add.addEventListener('click', function () { openForm(null); });
      var drafts = $('gadmAiDraftsRun');
      if (drafts) drafts.addEventListener('click', runDrafts);
      var cancel = $('gadmAiKbCancel');
      if (cancel) cancel.addEventListener('click', function () { var f = $('gadmAiKbForm'); if (f) { f.hidden = true; f.reset(); } });
      var form = $('gadmAiKbForm');
      if (form) form.addEventListener('submit', saveForm);
      var kb = $('gadmAiKb');
      if (kb) kb.addEventListener('click', kbAction);
    }

    return { load: load, bind: bind, loaded: function () { return st.loaded; } };
  })();

  /* ───────── tab «Рефералы» (owner, 12.12 «50% на 50% комиссию», выплата раз в месяц в USDC в сети Arbitrum от $50; 14.12 порог 20 → 50) ─────────
   * Who invited whom, the GROM fee from their friends' confirmed swaps, half of it as the reward, what is
   * already paid and what is ready to pay. The owner sends USDC from their own wallet and records the hash
   * here; nothing on the site sends money. */
  var ref = (function () {
    var st = { loading: false, data: null };
    function api(path, opts) {
      if (typeof window.gromApiFetch !== 'function') return Promise.reject(new Error('api'));
      return window.gromApiFetch('/api/admin' + path, opts);
    }
    function status(text) { var el = $('gadmRefStatus'); if (el) el.textContent = text || ''; }
    function money(n) { return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    function fee(n) { return '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 4 }); }
    function tag(text, cls) { return '<span class="tag' + (cls ? ' ' + cls : '') + '">' + esc(text) + '</span>'; }

    function render(d) {
      st.data = d;
      var btn = $('gadmRefToggle');
      if (btn) { btn.disabled = false; btn.textContent = d.enabled ? 'Выключить награды' : 'Включить награды'; }
      var stateEl = $('gadmRefState');
      if (stateEl) {
        stateEl.textContent = d.enabled
          ? 'Награды включены с ' + dateTimeLabel(new Date(d.started_at)) + '. Страница Referral показывает условия и начисления.'
          : (d.started_at ? 'Награды выключены. Начисления с ' + dateTimeLabel(new Date(d.started_at)) + ' сохранены, новые не показываются.'
            : 'Награды ещё не включены. Страница Referral пишет, что награды не запущены. Свопы до включения не считаются.');
      }
      var t = d.totals || {};
      kpis($('gadmRefKpis'), [
        { k: 'Начислено', v: money(t.earned_usd), s: '50% комиссии GROM' },
        { k: 'Выплачено', v: money(t.paid_usd), s: 'записанные выплаты' },
        { k: 'К выплате', v: money(t.pending_usd), s: 'всего у пригласивших' },
        { k: 'Готово к выплате', v: int(t.ready), s: 'от ' + money(d.min_payout_usd) + ' на человека', cls: t.ready ? 'err' : '' },
      ]);
      var host = $('gadmRefList');
      if (!host) return;
      var rows = (d.inviters || []).filter(function (x) { return x.invited > 0 || x.paid_usd > 0; });
      if (!rows.length) { host.innerHTML = '<div class="gadm-empty">Пока никто не пригласил друзей</div>'; return; }
      host.innerHTML = rows.map(function (x) {
        var meta = [
          'приглашено ' + int(x.invited),
          'со сделками ' + int(x.trading_friends),
          'сделок ' + int(x.fills),
          'объём ' + money(x.volume_usd),
          'комиссия GROM ' + fee(x.fee_usd),
        ];
        if (x.last_paid_at) meta.push('последняя выплата ' + esc(dateTimeLabel(new Date(x.last_paid_at))));
        var flags = [];
        if (x.payout_ready) flags.push(tag('Готово к выплате', 'ok'));
        if (x.trading_friends === 1 && x.fills >= 10) flags.push(tag('Все сделки от одного друга: проверьте, не свой ли это кошелёк', 'warn'));
        return '<div class="gadm-ai-row" data-ref-user="' + esc(x.user_id) + '">'
          + '<div class="meta">' + meta.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + flags.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</div>'
          + '<div class="q mono" title="' + esc(x.wallet) + '">' + esc(x.wallet) + '</div>'
          + '<div class="a">Начислено ' + money(x.earned_usd) + ' · выплачено ' + money(x.paid_usd) + ' · к выплате ' + money(x.pending_usd) + '</div>'
          + '<div class="btns"><button type="button" class="mini-btn" data-ref-copy>Скопировать адрес</button>'
          + (x.pending_usd > 0 ? '<button type="button" class="mini-btn" data-ref-pay>Записать выплату</button>' : '')
          + '</div></div>';
      }).join('');
    }

    async function load() {
      if (!authed() || st.loading) return;
      st.loading = true;
      status('');
      try {
        render(await api('/referral/rewards'));
      } catch (e) {
        status('Не удалось загрузить рефералов. Нажмите «Обновить».');
      } finally {
        st.loading = false;
      }
    }

    async function toggle() {
      var d = st.data;
      if (!d) return;
      var on = !d.enabled;
      var question = on
        ? 'Включить награды? Страница Referral покажет условия: 50% всех комиссий GROM, которые платят друзья (свопы, акции, Earn, фьючерсы), выплата раз в месяц в USDC в сети Arbitrum от $50.'
        : 'Выключить награды? Страница Referral снова будет писать, что награды не запущены.';
      if (!window.confirm(question)) return;
      var btn = $('gadmRefToggle');
      if (btn) btn.disabled = true;
      try {
        await api('/referral/rewards/toggle', { method: 'POST', body: JSON.stringify({ enabled: on }) });
        status(on ? 'Награды включены.' : 'Награды выключены.');
      } catch (e) {
        status('Не удалось переключить награды.');
      }
      load();
    }

    function inviter(id) {
      return ((st.data && st.data.inviters) || []).filter(function (x) { return x.user_id === id; })[0] || null;
    }

    function openPay(x) {
      var f = $('gadmRefPayForm');
      if (!f || !x) return;
      f.hidden = false;
      f.elements.user_id.value = x.user_id;
      f.elements.amount_usd.value = x.pending_usd.toFixed(2);
      f.elements.amount_usd.max = x.pending_usd.toFixed(2);
      f.elements.tx_hash.value = '';
      f.elements.note.value = '';
      if (f.elements.chain) f.elements.chain.value = 'arbitrum'; // owner 14.12: payouts in USDC on Arbitrum
      var who = $('gadmRefPayWho');
      if (who) who.textContent = 'Сначала отправьте USDC в сети Arbitrum со своего кошелька на ' + x.wallet + ', потом запишите транзакцию. К выплате ' + money(x.pending_usd) + '.';
      f.scrollIntoView({ block: 'center', behavior: 'smooth' });
      f.elements.tx_hash.focus();
    }

    async function savePay(ev) {
      ev.preventDefault();
      var f = ev.target;
      var body = {
        user_id: f.elements.user_id.value,
        amount_usd: Number(f.elements.amount_usd.value),
        chain: f.elements.chain.value,
        tx_hash: f.elements.tx_hash.value.trim(),
        note: f.elements.note.value,
      };
      try {
        await api('/referral/payouts', { method: 'POST', body: JSON.stringify(body) });
        f.hidden = true;
        f.reset();
        status('Выплата записана.');
        load();
      } catch (e) {
        status(e && e.status === 409 ? 'Эта транзакция уже записана.'
          : e && e.status === 400 ? 'Проверьте сумму (не больше начисленного к выплате), сеть и хеш транзакции.'
          : 'Не удалось записать выплату. Попробуйте ещё раз.');
      }
    }

    function bind() {
      var btn = $('gadmRefToggle');
      if (btn) btn.addEventListener('click', toggle);
      var form = $('gadmRefPayForm');
      if (form) form.addEventListener('submit', savePay);
      var cancel = $('gadmRefPayCancel');
      if (cancel) cancel.addEventListener('click', function () { var f = $('gadmRefPayForm'); if (f) { f.hidden = true; f.reset(); } });
      var list = $('gadmRefList');
      if (list) list.addEventListener('click', function (ev) {
        var row = ev.target.closest('[data-ref-user]');
        if (!row) return;
        var x = inviter(row.getAttribute('data-ref-user'));
        if (!x) return;
        if (ev.target.closest('[data-ref-pay]')) openPay(x);
        if (ev.target.closest('[data-ref-copy]')) {
          try { navigator.clipboard.writeText(x.wallet); status('Адрес скопирован.'); } catch (_) {}
        }
      });
    }

    return { load: load, bind: bind, loaded: function () { return !!st.data; } };
  })();

  /* ───────── data ───────── */

  async function load() {
    if (!authed() || state.loading) return;
    var key = currentRangeKey();
    var f = ($('boffDateFrom') || {}).value || '';
    var t = ($('boffDateTo') || {}).value || '';
    var qs = '?tz=' + encodeURIComponent(TZ) + (f ? '&from=' + encodeURIComponent(f) : '') + (t ? '&to=' + encodeURIComponent(t) : '');
    state.loading = true;
    var status = $('gadmStatus');
    if (status && !state.data) status.textContent = 'Загружаем статистику…';
    try {
      if (typeof window.gromApiFetch !== 'function') throw new Error('api');
      /* 16.12: the analytics and the funnels take their turn in the admin load queue (index.html boffQueue)
       * instead of going out together with the lists, which paused the 1-CPU server for ~0.6 s.
       * A failure in the funnels leaves the rest of the panel working. */
      var inTurn = typeof window.boffQueue === 'function' ? window.boffQueue : function (fn) { return fn(); };
      var data = await inTurn(function () { return window.gromApiFetch('/api/admin/analytics' + qs); });
      if (!data || !data.overview) throw new Error('empty');
      state.data = data;
      state.loadedKey = key;
      if (status) status.textContent = '';
      render(data);
      var fx = await inTurn(function () { return window.gromApiFetch('/api/admin/funnels' + qs); }).catch(function () { return null; });
      state.funnels = fx;
      renderFunnels(fx);
    } catch (e) {
      if (status) status.textContent = 'Не удалось загрузить статистику. Нажмите «Обновить».';
    } finally {
      state.loading = false;
    }
  }

  function bind() {
    var root = $('page-backoffice');
    if (!root || root.__gadmBound) return !!root;
    root.__gadmBound = true;
    root.querySelectorAll('.gadm-tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.dataset.tab); });
    });
    root.querySelectorAll('.gadm-chip[data-range]').forEach(function (c) {
      c.addEventListener('click', function () { setRange(c.dataset.range, true); });
    });
    ai.bind(root);
    ref.bind(root);
    var rf = $('gadmRefresh');
    if (rf) rf.addEventListener('click', function () {
      state.loadedKey = '';
      if (typeof window.boffApplyPeriod === 'function') window.boffApplyPeriod(); else load();
      if (typeof window.loadBoffHealth === 'function') window.loadBoffHealth();
      var aiTab = document.querySelector('#page-backoffice .gadm-tab[data-tab="assistant"]');
      if (aiTab && aiTab.getAttribute('aria-selected') === 'true') ai.load();
      var refTab = document.querySelector('#page-backoffice .gadm-tab[data-tab="referral"]');
      if (refTab && refTab.getAttribute('aria-selected') === 'true') ref.load();
    });
    var banner = $('boffAuthBanner');
    if (banner && typeof MutationObserver === 'function') {
      new MutationObserver(syncAuth).observe(banner, { attributes: true, attributeFilter: ['hidden'] });
    }
    var tab = 'overview';
    try { tab = sessionStorage.getItem('gadm_tab') || 'overview'; } catch (_) {}
    setTab(tab);
    var f = $('boffDateFrom');
    var t = $('boffDateTo');
    /* index.html fills the saved period before its first load (boffEnsureDefaultPeriod); only an older
     * page without it needs the fill-and-reload here. */
    if (f && t && !f.value && !t.value && !window.__boffPeriodSet) {
      var range = '7';
      try { range = sessionStorage.getItem('gadm_range') || '7'; } catch (_) {}
      setRange(range, false);
      /* The feed and wallet lists were already loaded for all time — reload them for the same period. */
      if (authed() && typeof window.boffApplyPeriod === 'function') setTimeout(function () { window.boffApplyPeriod(); }, 0);
    }
    markChip();
    return true;
  }

  /* Period changes reload the analytics together with the feed, wallets and AI monitor. */
  var origApply = window.boffApplyPeriod;
  if (typeof origApply === 'function' && !origApply.__gadm) {
    window.boffApplyPeriod = function () {
      try { origApply.apply(this, arguments); } catch (_) {}
      markChip();
      state.loadedKey = '';
      load();
    };
    window.boffApplyPeriod.__gadm = true;
  }

  function refresh() {
    if (!bind()) return;
    syncAuth();
  }

  if (!state.timer) {
    state.timer = setInterval(function () {
      var page = $('page-backoffice');
      if (!page || !page.classList.contains('active') || document.visibilityState === 'hidden' || !authed()) return;
      state.loadedKey = '';
      load();
    }, 120000);
  }

  window.gromAdmin = { refresh: refresh, load: load, setTab: setTab, setRange: setRange, _render: render, _renderFunnels: renderFunnels };
  refresh();
})();
