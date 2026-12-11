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
    document.querySelectorAll('#page-backoffice .gadm-chip').forEach(function (c) {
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
      return '<div class="gadm-bar-row' + (opts.cls ? ' ' + opts.cls : '') + '"><span class="l" title="' + esc(r.title || r.label) + '">' + (r.icon ? r.icon + ' ' : '') + label +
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
      + (o.swapUnknown ? ' · без ответа кошелька ' + int(o.swapUnknown) : '');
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
        '<div class="gadm-foot">Каждый шаг считается один раз за визит.</div>';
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
    barList($('gadmSources'), (tr.sources || []).map(function (r) {
      return { label: r.source, value: r.visitors, sub: (r.hosts || []).length && r.hosts[0] !== r.source.toLowerCase() ? r.hosts.join(', ') : '' };
    }), { total: entries, empty: 'Пока нет визитов с данными об источнике' });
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
      { k: 'В пути', v: int(sw.pending), s: 'межсетевые, ждут зачисления' },
      { k: 'Ошибки', v: int(sw.errors), cls: sw.errors ? 'err' : '', s: 'сбои маршрута, сети, котировки' },
      { k: 'Отменено в кошельке', v: int(sw.cancelled), s: 'пользователь отказался' },
      { k: 'Кошелёк не ответил', v: int(sw.unknown), s: 'результат неизвестен; если своп прошёл позже — не считается' },
      { k: 'Кошельков', v: int(sw.wallets), s: 'со свопом' },
      { k: 'Объём', v: usd(sw.usd), s: usdNote },
      { k: 'Комиссия GROM', v: '≈ ' + usd(o.feeUsd), s: feeSub },
      { k: 'Межсетевые', v: int(sw.crossChain), s: 'из другой сети в другую' },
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
      var data = await window.gromApiFetch('/api/admin/analytics' + qs);
      if (!data || !data.overview) throw new Error('empty');
      state.data = data;
      state.loadedKey = key;
      if (status) status.textContent = '';
      render(data);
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
    root.querySelectorAll('.gadm-chip').forEach(function (c) {
      c.addEventListener('click', function () { setRange(c.dataset.range, true); });
    });
    var rf = $('gadmRefresh');
    if (rf) rf.addEventListener('click', function () {
      state.loadedKey = '';
      if (typeof window.boffApplyPeriod === 'function') window.boffApplyPeriod(); else load();
      if (typeof window.loadBoffHealth === 'function') window.loadBoffHealth();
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

  window.gromAdmin = { refresh: refresh, load: load, setTab: setTab, setRange: setRange, _render: render };
  refresh();
})();
