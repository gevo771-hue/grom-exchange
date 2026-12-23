/* Coin panel beside the swap card (owner 23.12): pick a coin — its chart, price, volume, liquidity, cap, holders,
 * trades and links are right there. Data: /api/market/token-card and /api/market/token-chart (cached on our server).
 * Display only: nothing here is read by quotes, routes, fees or signing. */
(function () {
  'use strict';
  var T = {
    en: { h: '1H', d: '1D', w: '1W', m: '1M', y: '1Y', day: '24h', vol: 'Volume 24h', liq: 'Liquidity', cap: 'Market cap', hold: 'Holders', hi: '24h high', lo: '24h low', buys: 'Buys', sells: 'Sells', pool: 'main pool, 24h', site: 'Website', exp: 'Explorer', copy: 'Copy contract', copied: 'Copied', since: 'Pool since', none: 'No market data for this coin yet', nochart: 'The chart is not available right now', src: 'Data: DexScreener, GeckoTerminal, CoinGecko. GROM does not check coin websites.' },
    ru: { h: '1Ч', d: '1Д', w: '1Н', m: '1М', y: '1Г', day: '24 ч', vol: 'Объём за 24 ч', liq: 'Ликвидность', cap: 'Капитализация', hold: 'Держатели', hi: 'Макс. за 24 ч', lo: 'Мин. за 24 ч', buys: 'Покупки', sells: 'Продажи', pool: 'главный пул, 24 ч', site: 'Сайт', exp: 'Обозреватель', copy: 'Копировать контракт', copied: 'Скопировано', since: 'Пул с', none: 'По этой монете пока нет данных рынка', nochart: 'График сейчас недоступен', src: 'Данные: DexScreener, GeckoTerminal, CoinGecko. GROM не проверяет сайты монет.' },
    es: { h: '1H', d: '1D', w: '1S', m: '1M', y: '1A', day: '24 h', vol: 'Volumen 24 h', liq: 'Liquidez', cap: 'Capitalización', hold: 'Holders', hi: 'Máx. 24 h', lo: 'Mín. 24 h', buys: 'Compras', sells: 'Ventas', pool: 'pool principal, 24 h', site: 'Sitio web', exp: 'Explorador', copy: 'Copiar contrato', copied: 'Copiado', since: 'Pool desde', none: 'Aún no hay datos de mercado de esta moneda', nochart: 'El gráfico no está disponible ahora', src: 'Datos: DexScreener, GeckoTerminal, CoinGecko. GROM no verifica los sitios de las monedas.' },
    pt: { h: '1H', d: '1D', w: '1S', m: '1M', y: '1A', day: '24 h', vol: 'Volume 24 h', liq: 'Liquidez', cap: 'Capitalização', hold: 'Detentores', hi: 'Máx. 24 h', lo: 'Mín. 24 h', buys: 'Compras', sells: 'Vendas', pool: 'pool principal, 24 h', site: 'Site', exp: 'Explorador', copy: 'Copiar contrato', copied: 'Copiado', since: 'Pool desde', none: 'Ainda não há dados de mercado desta moeda', nochart: 'O gráfico não está disponível agora', src: 'Dados: DexScreener, GeckoTerminal, CoinGecko. A GROM não verifica os sites das moedas.' },
    tr: { h: '1S', d: '1G', w: '1H', m: '1A', y: '1Y', day: '24 sa', vol: 'Hacim 24 sa', liq: 'Likidite', cap: 'Piyasa değeri', hold: 'Sahipler', hi: '24 sa en yüksek', lo: '24 sa en düşük', buys: 'Alış', sells: 'Satış', pool: 'ana havuz, 24 sa', site: 'Web sitesi', exp: 'Gezgin', copy: 'Sözleşmeyi kopyala', copied: 'Kopyalandı', since: 'Havuz tarihi', none: 'Bu coin için henüz piyasa verisi yok', nochart: 'Grafik şu anda kullanılamıyor', src: 'Veriler: DexScreener, GeckoTerminal, CoinGecko. GROM coin sitelerini kontrol etmez.' },
    vi: { h: '1G', d: '1N', w: '1T', m: '1Th', y: '1Năm', day: '24 giờ', vol: 'Khối lượng 24 giờ', liq: 'Thanh khoản', cap: 'Vốn hóa', hold: 'Người nắm giữ', hi: 'Cao 24 giờ', lo: 'Thấp 24 giờ', buys: 'Mua', sells: 'Bán', pool: 'pool chính, 24 giờ', site: 'Trang web', exp: 'Trình khám phá', copy: 'Sao chép hợp đồng', copied: 'Đã sao chép', since: 'Pool từ', none: 'Chưa có dữ liệu thị trường của coin này', nochart: 'Biểu đồ hiện không khả dụng', src: 'Dữ liệu: DexScreener, GeckoTerminal, CoinGecko. GROM không kiểm tra trang web của coin.' },
    id: { h: '1J', d: '1H', w: '1M', m: '1B', y: '1T', day: '24 jam', vol: 'Volume 24 jam', liq: 'Likuiditas', cap: 'Kapitalisasi', hold: 'Pemegang', hi: 'Tertinggi 24 jam', lo: 'Terendah 24 jam', buys: 'Beli', sells: 'Jual', pool: 'pool utama, 24 jam', site: 'Situs web', exp: 'Explorer', copy: 'Salin kontrak', copied: 'Tersalin', since: 'Pool sejak', none: 'Belum ada data pasar untuk koin ini', nochart: 'Grafik sedang tidak tersedia', src: 'Data: DexScreener, GeckoTerminal, CoinGecko. GROM tidak memeriksa situs koin.' },
    ar: { h: '1س', d: '1ي', w: '1أ', m: '1ش', y: '1سنة', day: '24 ساعة', vol: 'الحجم 24 ساعة', liq: 'السيولة', cap: 'القيمة السوقية', hold: 'الحائزون', hi: 'أعلى 24 ساعة', lo: 'أدنى 24 ساعة', buys: 'شراء', sells: 'بيع', pool: 'المجمع الرئيسي، 24 ساعة', site: 'الموقع', exp: 'المستكشف', copy: 'نسخ العقد', copied: 'تم النسخ', since: 'المجمع منذ', none: 'لا توجد بيانات سوق لهذه العملة بعد', nochart: 'الرسم البياني غير متاح الآن', src: 'البيانات: DexScreener وGeckoTerminal وCoinGecko. لا تتحقق GROM من مواقع العملات.' },
    zh: { h: '1时', d: '1天', w: '1周', m: '1月', y: '1年', day: '24小时', vol: '24小时成交额', liq: '流动性', cap: '市值', hold: '持有人', hi: '24小时最高', lo: '24小时最低', buys: '买入', sells: '卖出', pool: '主池，24小时', site: '官网', exp: '区块浏览器', copy: '复制合约', copied: '已复制', since: '资金池创建于', none: '该币暂无市场数据', nochart: '图表暂时不可用', src: '数据：DexScreener、GeckoTerminal、CoinGecko。GROM 不核实代币网站。' },
    hi: { h: '1घं', d: '1दि', w: '1स', m: '1म', y: '1व', day: '24 घंटे', vol: 'वॉल्यूम 24 घंटे', liq: 'लिक्विडिटी', cap: 'मार्केट कैप', hold: 'होल्डर', hi: '24 घंटे उच्च', lo: '24 घंटे निम्न', buys: 'खरीद', sells: 'बिक्री', pool: 'मुख्य पूल, 24 घंटे', site: 'वेबसाइट', exp: 'एक्सप्लोरर', copy: 'कॉन्ट्रैक्ट कॉपी करें', copied: 'कॉपी हुआ', since: 'पूल शुरू', none: 'इस कॉइन का मार्केट डेटा अभी नहीं है', nochart: 'चार्ट अभी उपलब्ध नहीं है', src: 'डेटा: DexScreener, GeckoTerminal, CoinGecko. GROM कॉइन की वेबसाइटें नहीं जाँचता।' },
  };
  var RANGES = ['h', 'd', 'w', 'm', 'y'];
  var STABLE = /^(USDT0?|USDC|USDC\.E|USDBC|DAI|USDG|USDE|USDS|FDUSD|PYUSD|TUSD|BUSD|LUSD|FRAX|CRVUSD|GHO|USD1|RLUSD|USDD|USDP|USDB)$/;
  var S = { pair: '', manual: '', key: '', side: null, range: 'w', card: null, cardKey: '', chart: null, series: null, vol: null, chartKey: '', drawn: '', waitAt: 0, seen: false, fails: 0, nextChart: 0, nextCard: 0, busyChart: '', busyCard: '' };
  try { var saved = localStorage.getItem('grom_tc_range'); if (RANGES.indexOf(saved) >= 0) S.range = saved; } catch (_) {}

  function lang() { var l = 'en'; try { l = String(localStorage.getItem('grom_lang') || document.documentElement.lang || 'en').split('-')[0]; } catch (_) {} return T[l] ? l : 'en'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* 0.000003895 → $0.0₅3895: a row of zeros is unreadable, the small digit says how many there are. */
  function price(v) {
    v = Number(v);
    if (!(v > 0)) return '—';
    if (v >= 1000) return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (v >= 1) return '$' + v.toFixed(v >= 100 ? 2 : 3).replace(/(\.\d\d)0$/, '$1');
    var z = Math.floor(-Math.log10(v) + 1e-9);
    if (z < 4) return '$' + v.toFixed(z + 4).replace(/0+$/, '');
    var digits = v.toExponential(3).replace(/\D.*$/, '') + v.toExponential(3).split('e')[0].split('.')[1];
    var zeros = -Number(v.toExponential(3).split('e')[1]) - 1;
    return '$0.0' + String(zeros).split('').map(function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }).join('') + digits;
  }
  function money(v) {
    v = Number(v);
    if (!(v > 0)) return '—';
    var u = v >= 1e12 ? [1e12, 'T'] : v >= 1e9 ? [1e9, 'B'] : v >= 1e6 ? [1e6, 'M'] : v >= 1e4 ? [1e3, 'K'] : null;
    return '$' + (u ? (v / u[0]).toFixed(2) + u[1] : Math.round(v).toLocaleString('en-US'));
  }
  function count(v) { return Number(v) > 0 ? Number(v).toLocaleString('en-US') : '—'; }
  function panel() { return document.getElementById('gwTcPanel'); }
  function live() { var p = document.getElementById('page-dashboard'); return !!(p && p.classList.contains('active')) && !document.hidden; }
  function api(path) {
    return fetch('/api/market/' + path, { headers: { accept: 'application/json' }, credentials: 'omit' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'http_' + r.status); e.status = r.status; e.direct = j.direct; throw e; } return j; });
    });
  }
  /* Our server's share of the DEX source is used up: this browser asks it once itself. */
  function candles(side, range) {
    return api('token-chart?' + q(side) + '&range=' + range).catch(function (e) {
      if (!/^[a-z0-9_-]+\/pools\/\w+\/ohlcv\/(minute|hour|day)\?[\w=&%.-]+$/.test(e.direct || '')) throw e;
      return fetch('https://api.geckoterminal.com/api/v2/networks/' + e.direct, { headers: { accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(function (r) { if (!r.ok) throw e; return r.json(); }, function () { throw e; })
        .then(function (j) {
          var seen = {}, list = (((j.data || {}).attributes || {}).ohlcv_list || []).map(function (c) { return c.map(Number); })
            .filter(function (c) { return c.length > 4 && c.slice(0, 5).every(function (v) { return v > 0 && isFinite(v); }) && !seen[c[0]] && (seen[c[0]] = 1); })
            .sort(function (a, b) { return a[0] - b[0]; })
            .map(function (c) { return [c[0], c[1], Math.max(c[1], c[2], c[4]), Math.min(c[1], c[3], c[4]), c[4], c[5] > 0 ? c[5] : 0]; });
          return { range: range, candles: list };
        });
    });
  }
  function q(side) { return 'chain=' + side.chain + '&address=' + encodeURIComponent(side.address); }
  function keyOf(s) { return s ? s.chain + '|' + String(s.address).toLowerCase() + '|' + s.sym : ''; }

  /* The coin that moves: what you get, unless it is a dollar — then what you pay. A click on the switch wins. */
  function choose(sides) {
    if (S.manual && sides[S.manual]) return sides[S.manual];
    if (sides.to && !STABLE.test(sides.to.sym)) return sides.to;
    if (sides.from && !STABLE.test(sides.from.sym)) return sides.from;
    return sides.to || sides.from;
  }

  function logo(side, big) {
    var src = /^(https:|data:image\/|\/)/.test(side.logo || '') ? side.logo : '';
    /* The button still shows letters: the same picture by contract that the coin list uses. */
    if (!src && side.address && side.address !== 'native' && window.gwTokenAddrLogo) { try { src = window.gwTokenAddrLogo(side.chain, side.address) || ''; } catch (_) {} }
    var letters = esc(side.label.slice(0, 3));
    return src ? '<img src="' + esc(src) + '" alt="" referrerpolicy="no-referrer" data-l="' + letters + '">' : big ? letters : '';
  }
  function frame(sides) {
    var el = panel(), t = T[lang()];
    if (!el || !S.side) return;
    destroyChart();
    el.classList.remove('nodata');
    el.removeAttribute('aria-hidden');
    el.innerHTML = '<div class="gw-tc-h"><span class="gw-tc-lg">' + logo(S.side, true) + '</span><div class="gw-tc-n"><span data-tc="name">' + esc(S.side.label) + '</span><small>' + esc([S.side.label, S.side.chainName].filter(Boolean).join(' · ')) + '</small></div><div class="gw-tc-p" data-tc="price"></div></div>'
      + '<div class="gw-tc-b"><div class="gw-tc-seg" role="group">' + RANGES.map(function (r) { return '<button type="button" data-r="' + r + '" aria-pressed="' + (r === S.range) + '" class="' + (r === S.range ? 'on' : '') + '">' + t[r] + '</button>'; }).join('') + '</div>'
      + '<div class="gw-tc-seg" role="group">' + ['to', 'from'].map(function (w) { var x = sides[w]; return x && (w === 'to' || !sides.to || keyOf(x) !== keyOf(sides.to)) ? '<button type="button" data-side="' + w + '" aria-pressed="' + (S.side.which === w) + '" class="' + (S.side.which === w ? 'on' : '') + '">' + logo(x) + esc(x.label) + '</button>' : ''; }).join('') + '</div></div>'
      + '<div class="gw-tc-c" dir="ltr"><div class="gw-tc-cv"></div><div class="gw-tc-msg"><i></i></div></div><div data-tc="facts"></div><p class="gw-tc-src">' + t.src + '</p>';
  }
  function msg(text) { var m = panel() && panel().querySelector('.gw-tc-msg'); if (m) m.innerHTML = text === '' ? '' : text ? '<span>' + esc(text) + '</span>' : '<i></i>'; }

  function facts() {
    var el = panel(), c = S.card, t = T[lang()];
    if (!el || !c || S.cardKey !== S.key) return;
    var n = el.querySelector('[data-tc=name]'), p = el.querySelector('[data-tc=price]'), f = el.querySelector('[data-tc=facts]');
    if (!f) return;
    if (c.name) n.textContent = c.name;
    var ch = c.change24h;
    p.innerHTML = price(c.price) + (ch == null ? '' : '<small class="' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch >= 0 ? '+' : '−') + Math.abs(ch).toFixed(2) + '% · ' + t.day + '</small>');
    var tiles = c.native ? [[t.vol, money(c.volume)], [t.cap, money(c.cap)], [t.hi, price(c.high)], [t.lo, price(c.low)]]
      : [[t.vol, money(c.volume)], [t.liq, money(c.liquidity)], [t.cap, money(c.cap)], [t.hold, count(c.holders)]];
    var all = (c.buys || 0) + (c.sells || 0), h = '<div class="gw-tc-g">' + tiles.map(function (x) { return '<div><small>' + x[0] + '</small><b dir="ltr">' + x[1] + '</b></div>'; }).join('') + '</div>';
    if (all > 0) h += '<div class="gw-tc-t"><p><span>' + t.buys + ' <b class="up">' + count(c.buys) + '</b></span><span>' + t.pool + '</span><span>' + t.sells + ' <b class="dn">' + count(c.sells) + '</b></span></p><div class="gw-tc-bar"><i style="flex:' + (c.buys || 0) + ';background:#1fc77b"></i><i style="flex:' + (c.sells || 0) + ';background:#f0525f"></i></div></div>';
    var l = c.links || {}, a = function (href, text) { return /^https:\/\//.test(href || '') ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer nofollow">' + text + ' ↗</a>' : ''; };
    var ln = a(l.site, t.site) + a(l.x, 'X') + a(l.tg, 'Telegram') + a(S.side.explorer, t.exp);
    if (c.address) ln += '<button type="button" data-copy="' + esc(c.address) + '" title="' + t.copy + '" aria-label="' + t.copy + '"><span dir="ltr">' + esc(c.address.slice(0, 6) + '…' + c.address.slice(-4)) + '</span> ⧉</button>';
    if (c.since) { var d = new Date(c.since); ln += '<span class="plain">' + t.since + ' ' + d.toLocaleDateString(lang() === 'en' ? 'en-GB' : lang(), { day: '2-digit', month: '2-digit', year: 'numeric' }) + '</span>'; }
    if (ln) h += '<div class="gw-tc-ln">' + ln + '</div>';
    f.innerHTML = h;
  }

  function destroyChart() { if (S.chart) { try { S.chart.remove(); } catch (_) {} } S.chart = S.series = S.vol = null; S.drawn = ''; }
  function draw(rows) {
    var LC = window.LightweightCharts, host = panel() && panel().querySelector('.gw-tc-cv');
    if (!LC || !host) return;
    var lo = Math.min.apply(null, rows.map(function (r) { return r[3]; }));
    var min = lo > 0 ? Math.pow(10, Math.floor(Math.log10(lo)) - 4) : 0.01;
    if (!S.chart) {
      S.chart = LC.createChart(host, { autoSize: true,
        layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#93a4b8', fontSize: 11, fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' },
        grid: { vertLines: { visible: false }, horzLines: { color: 'rgba(160,190,220,.08)' } },
        rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.06, bottom: 0.24 } },
        timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, fixLeftEdge: true, fixRightEdge: true, lockVisibleTimeRangeOnResize: true },
        crosshair: { mode: LC.CrosshairMode.Magnet, vertLine: { color: 'rgba(92,210,243,.4)', labelBackgroundColor: '#223040' }, horzLine: { color: 'rgba(92,210,243,.4)', labelBackgroundColor: '#223040' } },
        localization: { priceFormatter: price, locale: lang() === 'en' ? 'en-GB' : lang() },
        /* A finger scrolls the page, not the chart; the scales are never dragged (the empty chart of 22.12). */
        handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
        handleScale: { mouseWheel: false, pinch: true, axisPressedMouseMove: false, axisDoubleClickReset: true } });
      S.series = S.chart.addCandlestickSeries({ upColor: '#1fc77b', downColor: '#f0525f', borderVisible: false, wickUpColor: '#1fc77b', wickDownColor: '#f0525f' });
      S.vol = S.chart.addHistogramSeries({ priceScaleId: 'v', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      S.chart.priceScale('v').applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    }
    /* The last candle ends at the price in the header (candles are cached for a few minutes). */
    var c = S.cardKey === S.key && S.card, last = rows[rows.length - 1];
    if (c && c.price > 0 && Math.abs(c.price / last[4] - 1) < 0.1) {
      rows = rows.slice(0, -1).concat([[last[0], last[1], Math.max(last[2], c.price), Math.min(last[3], c.price), c.price, last[5]]]);
    }
    S.series.applyOptions({ priceFormat: { type: 'custom', formatter: price, minMove: min } });
    var off = -new Date().getTimezoneOffset() * 60, id = S.key + '|' + S.range;
    S.series.setData(rows.map(function (r) { return { time: r[0] + off, open: r[1], high: r[2], low: r[3], close: r[4] }; }));
    S.rows = rows; S.rowsId = id;
    var hasVol = rows.some(function (r) { return r[5] > 0; });
    S.chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.06, bottom: hasVol ? 0.24 : 0.06 } });
    S.vol.setData(!hasVol ? [] : rows.map(function (r) { return { time: r[0] + off, value: r[5], color: r[4] >= r[1] ? 'rgba(31,199,123,.35)' : 'rgba(240,82,95,.35)' }; }));
    if (S.drawn !== id) { S.chart.timeScale().fitContent(); S.drawn = id; }
    msg('');
  }

  function loadCard() {
    var key = S.key, side = S.side;
    if (S.busyCard === key) return;
    S.busyCard = key; S.nextCard = Date.now() + 45000;
    api('token-card?' + q(side)).then(function (c) {
      if (S.key !== key) return;
      S.card = c; S.cardKey = key; facts();
      if (S.chart && S.rowsId === key + '|' + S.range) draw(S.rows); panel().removeAttribute('aria-busy');
      /* Holders arrive a moment later on a coin nobody opened before. */
      if (!c.native && c.holders == null && !S.asked) { S.asked = 1; S.nextCard = Date.now() + 12000; }
    }).catch(function (e) {
      if (S.key !== key) return;
      if (e.status === 404 && S.cardKey !== key) { nodata(); return; }
      S.nextCard = Date.now() + 12000;
    }).then(function () { if (S.busyCard === key) S.busyCard = ''; });
  }
  function loadChart() {
    var key = S.key, range = S.range, id = key + '|' + range, side = S.side;
    if (S.busyChart === id) return;
    S.busyChart = id; S.nextChart = Date.now() + (range === 'h' ? 60000 : 120000);
    var lib = window.gromEnsureProductModule('charts');
    Promise.all([candles(side, range), lib]).then(function (r) {
      if (S.key !== key || S.range !== range) return;
      S.fails = 0;
      if ((r[0].candles || []).length < 2) { destroyChart(); msg(T[lang()].nochart); return; }
      draw(r[0].candles);
    }).catch(function () {
      if (S.key !== key || S.range !== range) return;
      S.fails++;
      if (S.drawn !== id) { if (S.fails > 3) { destroyChart(); msg(T[lang()].nochart); } }
      S.nextChart = Date.now() + Math.min(60000, 4000 * S.fails);
    }).then(function () { if (S.busyChart === id) S.busyChart = ''; });
  }
  function nodata() {
    var el = panel(); if (!el) return;
    el.classList.add('nodata'); el.removeAttribute('aria-busy');
    destroyChart(); msg(T[lang()].none);
    S.nextCard = S.nextChart = Date.now() + 120000;
  }

  /* A long amount (38710879.91562157 PEPE) lost its last digits on a phone: the text gets smaller until it fits. */
  function fitOut() {
    var o = document.getElementById('gwDsOut');
    if (!o || o.__fit === o.value + '|' + o.clientWidth) return;
    o.style.removeProperty('font-size');
    var size = parseFloat(getComputedStyle(o).fontSize) || 16, min = 10.5;
    while (o.scrollWidth > o.clientWidth + 1 && size > min) { size -= 0.5; o.style.setProperty('font-size', size + 'px', 'important'); }
    o.__fit = o.value + '|' + o.clientWidth;
  }

  function tick(force) {
    if (!live() && !force) return;
    try { fitOut(); } catch (_) {}
    var el = panel();
    if (!el || typeof window.gwDsChartSides !== 'function') return;
    if (!S.seen) { var b = el.getBoundingClientRect(); if (b.top > innerHeight + 500) return; S.seen = true; }
    var sides; try { sides = window.gwDsChartSides(); } catch (_) { return; }
    if (!sides || !(sides.from || sides.to)) return;
    var pair = keyOf(sides.from) + '>' + keyOf(sides.to) + '>' + lang() + '>' + ((sides.from || {}).logo || '') + ((sides.to || {}).logo || '');
    var now = Date.now();
    if (pair !== S.pair || !el.firstElementChild) {
      var coins = keyOf(sides.from) + '>' + keyOf(sides.to);
      if (coins !== S.coins) { S.manual = ''; S.coins = coins; }
      S.pair = pair;
      var side = choose(sides), key = keyOf(side), fresh = key !== S.key;
      S.side = side; S.key = key;
      if (fresh) { S.card = null; S.cardKey = ''; S.waitAt = now; S.nextCard = S.nextChart = 0; S.fails = 0; S.asked = 0; }
      frame(sides); facts();
      S.nextChart = 0;
      if (fresh && !side.address) return;
    }
    if (!S.side) return;
    if (!S.side.address) { if (now - S.waitAt > 9000 && !el.classList.contains('nodata')) nodata(); return; }
    if (now >= S.nextCard) loadCard();
    if (now >= S.nextChart && !el.classList.contains('nodata')) loadChart();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#gwTcPanel button');
    if (!b) return;
    if (b.dataset.r && b.dataset.r !== S.range) {
      S.range = b.dataset.r; try { localStorage.setItem('grom_tc_range', S.range); } catch (_) {}
      panel().querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      S.nextChart = 0; S.fails = 0; msg(); tick();
    } else if (b.dataset.side) { S.manual = b.dataset.side; S.pair = ''; tick(); } else if (b.dataset.copy) {
      var done = function () { var t = T[lang()], s = b.firstElementChild, old = s.textContent; s.textContent = t.copied; setTimeout(function () { s.textContent = old; }, 1400); };
      try { navigator.clipboard.writeText(b.dataset.copy).then(done, function () {}); } catch (_) {}
    }
  });
  document.addEventListener('error', function (e) {
    var i = e.target;
    if (i && i.tagName === 'IMG' && i.closest && i.closest('.gw-tc')) { var big = i.closest('.gw-tc-lg'); if (big) big.textContent = i.dataset.l || ''; else i.remove(); }
  }, true);
  setInterval(function () { tick(); }, 500);
  window.addEventListener('resize', function () { try { fitOut(); } catch (_) {} });
  window.gromSwapChart = { tick: tick, price: price, money: money, choose: choose, state: S };
  tick();
})();
