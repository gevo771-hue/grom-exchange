/* GROM home — "Live stories" hero (replaces the dashboard banner carousel).
 * Short stories on live data: Gacha packs, stock move of the day, BTC, prediction of the day, networks.
 * Everything is DOM/SVG (sharp at any resolution). Loaded only on the dashboard. */
(function () {
  'use strict';
  /* Note: #gromHomeHero (the mount) is also window.gromHomeHero via named access — use another global. */
  if (window.gromHomeStories) return;

  var API = '/api';
  var CHAIN_ICON = 'https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/';
  var MARK = '/assets/grom-brand-header-clear.webp';
  var BTC_ICON = 'https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/svg/color/btc.svg'; // vector: sharp at any size
  var STORY_MS = 6500;

  var I18N = {
    en: {
      eb_gacha: "GACHA · NEW",
      gacha_h: "Packs with real cards — from {p}",
      gacha_p: "{n} packs: Pokémon, One Piece, sports, watches. The card lands in your wallet as an NFT, buyback 85–93% within 3 days.",
      gacha_cta: "Open packs",
      gacha_tag: "Top prize: <b>{v}</b>",
      eb_stocks: 'STOCKS 24/7', eb_crypto: 'CRYPTO MARKET', eb_pred: 'PREDICTION OF THE DAY', eb_nets: '17+ NETWORKS',
      stock_h: '{name} {chg} on the day',
      stock_p: '{n} tokenized stocks on 9 networks. Buy with any token in your wallet — even at night and on weekends.',
      stock_cta: 'Open stocks',
      btc_h: 'Bitcoin {price}',
      btc_p: '{chg} in 24h. Swap any token for any token — the route across 17+ networks is built in one click.',
      btc_cta: 'Swap now',
      pred_p: 'The market puts «{opt}» at {p}%. Buy “Yes” or “No” — the share price is the probability.',
      pred_p2: 'The market puts it at {p}%. Buy “Yes” or “No” — the share price is the probability.',
      pred_cta: 'See predictions', pred_vol: '24h volume {v}', chance: 'chance',
      nets_h: 'One wallet — every network',
      nets_p: 'Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad and more. Your funds stay with you.',
      nets_cta: 'Connect wallet', nets_cta2: 'Make a swap',
      all: 'All markets', story: 'Story {i} of {n}', region: 'Market highlights',
      nl_h: 'New listings', nl_sub: 'last 24 h', nl_toast: '{sym} is in the swap',
    },
    ru: {
      eb_gacha: "GACHA · НОВОЕ",
      gacha_h: "Паки с настоящими картами — от {p}",
      gacha_p: "{n} паков: Pokémon, One Piece, спорт, часы. Карта приходит в кошелёк как NFT, выкуп 85–93% в течение 3 дней.",
      gacha_cta: "Открыть паки",
      gacha_tag: "Главный приз: <b>{v}</b>",
      eb_stocks: 'АКЦИИ 24/7', eb_crypto: 'КРИПТОРЫНОК', eb_pred: 'ПРОГНОЗ ДНЯ', eb_nets: '17+ СЕТЕЙ',
      stock_h: '{name} {chg} за день',
      stock_p: '{n} токенизированных акций в 9 сетях. Покупайте за любой токен из кошелька — даже ночью и в выходные.',
      stock_cta: 'Открыть акции',
      btc_h: 'Биткоин {price}',
      btc_p: '{chg} за 24 ч. Обменяйте любой токен на любой — маршрут через 17+ сетей собирается в один клик.',
      btc_cta: 'Сделать своп',
      pred_p: 'Рынок оценивает «{opt}» в {p}%. Покупайте «Да» или «Нет» — цена доли и есть вероятность.',
      pred_p2: 'Рынок оценивает шанс в {p}%. Покупайте «Да» или «Нет» — цена доли и есть вероятность.',
      pred_cta: 'Смотреть прогнозы', pred_vol: 'Объём за 24 ч {v}', chance: 'шанс',
      nets_h: 'Один кошелёк — все сети',
      nets_p: 'Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad и другие. Средства всегда у вас.',
      nets_cta: 'Подключить кошелёк', nets_cta2: 'Сделать своп',
      all: 'Все рынки', story: 'История {i} из {n}', region: 'Главное на рынках',
      nl_h: 'Новые листинги', nl_sub: 'за 24 ч', nl_toast: '{sym} подставлен в своп',
    },
  };
  I18N.es = {"eb_gacha": "GACHA · NUEVO", "gacha_h": "Sobres con cartas reales — desde {p}", "gacha_p": "{n} sobres: Pokémon, One Piece, deportes, relojes. La carta llega a tu wallet como NFT, recompra del 85–93% en 3 días.", "gacha_cta": "Abrir sobres", "gacha_tag": "Premio mayor: <b>{v}</b>", "nl_h": "Nuevos listados", "nl_sub": "últimas 24 h", "nl_toast": "{sym} está en el swap", "eb_stocks": "ACCIONES 24/7", "eb_crypto": "MERCADO CRIPTO", "eb_pred": "PREDICCIÓN DEL DÍA", "eb_nets": "17+ REDES", "stock_h": "{name} {chg} en el día", "stock_p": "{n} acciones tokenizadas en 9 redes. Compra con cualquier token de tu wallet, incluso de noche y en fines de semana.", "stock_cta": "Ver acciones", "btc_h": "Bitcoin {price}", "btc_p": "{chg} en 24h. Cambia cualquier token por cualquier otro: la ruta por más de 17 redes se crea en un clic.", "btc_cta": "Hacer swap", "pred_p": "El mercado da a «{opt}» un {p}%. Compra «Sí» o «No»: el precio de la participación es la probabilidad.", "pred_p2": "El mercado lo sitúa en un {p}%. Compra «Sí» o «No»: el precio de la participación es la probabilidad.", "pred_cta": "Ver predicciones", "pred_vol": "Volumen 24h {v}", "chance": "probabilidad", "nets_h": "Una wallet, todas las redes", "nets_p": "Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad y más. Tus fondos siempre son tuyos.", "nets_cta": "Conectar wallet", "nets_cta2": "Hacer un swap", "all": "Todos los mercados", "story": "Historia {i} de {n}", "region": "Lo destacado del mercado"};
  I18N.tr = {"eb_gacha": "GACHA · YENİ", "gacha_h": "Gerçek kartlı paketler — {p} başlayan fiyatlarla", "gacha_p": "{n} paket: Pokémon, One Piece, spor, saatler. Kart cüzdanına NFT olarak gelir, 3 gün içinde %85–93 geri alım.", "gacha_cta": "Paketleri aç", "gacha_tag": "Büyük ödül: <b>{v}</b>", "nl_h": "Yeni listelemeler", "nl_sub": "son 24 saat", "nl_toast": "{sym} takasa eklendi", "eb_stocks": "HİSSELER 7/24", "eb_crypto": "KRİPTO PİYASASI", "eb_pred": "GÜNÜN TAHMİNİ", "eb_nets": "17+ AĞ", "stock_h": "{name} bugün {chg}", "stock_p": "9 ağda {n} tokenize hisse. Cüzdanındaki herhangi bir token ile al — gece ve hafta sonu bile.", "stock_cta": "Hisseleri aç", "btc_h": "Bitcoin {price}", "btc_p": "24s'te {chg}. Herhangi bir token'ı herhangi biriyle takas et — 17+ ağ üzerinden rota tek tıkla kurulur.", "btc_cta": "Hemen takas et", "pred_p": "Piyasa «{opt}» için %{p} veriyor. «Evet» veya «Hayır» al — pay fiyatı olasılıktır.", "pred_p2": "Piyasa olasılığı %{p} olarak görüyor. «Evet» veya «Hayır» al — pay fiyatı olasılıktır.", "pred_cta": "Tahminleri gör", "pred_vol": "24s hacim {v}", "chance": "olasılık", "nets_h": "Tek cüzdan — tüm ağlar", "nets_p": "Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad ve daha fazlası. Fonların her zaman sende.", "nets_cta": "Cüzdan bağla", "nets_cta2": "Takas yap", "all": "Tüm piyasalar", "story": "Hikâye {i} / {n}", "region": "Piyasanın öne çıkanları"};
  I18N.zh = {"eb_gacha": "GACHA · 新", "gacha_h": "真实卡牌卡包 — {p} 起", "gacha_p": "{n} 种卡包：宝可梦、海贼王、体育、名表。卡片以 NFT 形式发到钱包，3 天内可按 85–93% 回购。", "gacha_cta": "打开卡包", "gacha_tag": "头奖：<b>{v}</b>", "nl_h": "新上线", "nl_sub": "近 24 小时", "nl_toast": "已将 {sym} 填入兑换", "eb_stocks": "股票 24/7", "eb_crypto": "加密市场", "eb_pred": "今日预测", "eb_nets": "17+ 网络", "stock_h": "{name} 今日 {chg}", "stock_p": "9 个网络上的 {n} 只代币化股票。用钱包里的任何代币购买——夜间和周末也可以。", "stock_cta": "查看股票", "btc_h": "比特币 {price}", "btc_p": "24 小时 {chg}。任意代币互换——跨 17+ 网络的路线一键生成。", "btc_cta": "立即兑换", "pred_p": "市场给「{opt}」的概率是 {p}%。买入「是」或「否」——份额价格就是概率。", "pred_p2": "市场给出的概率是 {p}%。买入「是」或「否」——份额价格就是概率。", "pred_cta": "查看预测", "pred_vol": "24 小时成交量 {v}", "chance": "概率", "nets_h": "一个钱包，所有网络", "nets_p": "Ethereum、BNB Chain、Solana、Arbitrum、Base、Robinhood Chain、HyperEVM、Monad 等。资金始终由你掌控。", "nets_cta": "连接钱包", "nets_cta2": "去兑换", "all": "所有市场", "story": "第 {i}/{n} 个故事", "region": "市场要闻"};
  I18N.ar = {"eb_gacha": "GACHA · جديد", "gacha_h": "حزم ببطاقات حقيقية — من {p}", "gacha_p": "{n} حزمة: بوكيمون، ون بيس، رياضة، ساعات. تصل البطاقة إلى محفظتك كـ NFT، مع إعادة شراء 85–93% خلال 3 أيام.", "gacha_cta": "افتح الحزم", "gacha_tag": "الجائزة الكبرى: <b>{v}</b>", "nl_h": "إدراجات جديدة", "nl_sub": "آخر 24 ساعة", "nl_toast": "تمت إضافة {sym} إلى التبديل", "eb_stocks": "أسهم 24/7", "eb_crypto": "سوق الكريبتو", "eb_pred": "توقّع اليوم", "eb_nets": "+17 شبكة", "stock_h": "{name} {chg} اليوم", "stock_p": "{n} سهمًا مرمّزًا على 9 شبكات. اشترِ بأي رمز في محفظتك — حتى ليلًا وفي عطلة نهاية الأسبوع.", "stock_cta": "عرض الأسهم", "btc_h": "بيتكوين {price}", "btc_p": "{chg} خلال 24س. بدّل أي رمز بأي رمز — يُبنى المسار عبر أكثر من 17 شبكة بنقرة واحدة.", "btc_cta": "بدّل الآن", "pred_p": "يقدّر السوق «{opt}» بنسبة {p}%. اشترِ «نعم» أو «لا» — سعر الحصة هو الاحتمال.", "pred_p2": "يقدّر السوق الاحتمال بنسبة {p}%. اشترِ «نعم» أو «لا» — سعر الحصة هو الاحتمال.", "pred_cta": "عرض التوقعات", "pred_vol": "حجم 24س {v}", "chance": "احتمال", "nets_h": "محفظة واحدة — كل الشبكات", "nets_p": "Ethereum وBNB Chain وSolana وArbitrum وBase وRobinhood Chain وHyperEVM وMonad وغيرها. أموالك تبقى معك دائمًا.", "nets_cta": "ربط المحفظة", "nets_cta2": "إجراء تبديل", "all": "كل الأسواق", "story": "القصة {i} من {n}", "region": "أبرز أحداث السوق"};
  I18N.hi = {"eb_gacha": "GACHA · नया", "gacha_h": "असली कार्ड वाले पैक — {p} से", "gacha_p": "{n} पैक: Pokémon, One Piece, खेल, घड़ियाँ। कार्ड NFT के रूप में आपके वॉलेट में आता है, 3 दिनों में 85–93% बायबैक।", "gacha_cta": "पैक खोलें", "gacha_tag": "सबसे बड़ा इनाम: <b>{v}</b>", "nl_h": "नई लिस्टिंग", "nl_sub": "पिछले 24 घंटे", "nl_toast": "{sym} स्वैप में जोड़ा गया", "eb_stocks": "स्टॉक्स 24/7", "eb_crypto": "क्रिप्टो बाज़ार", "eb_pred": "आज की भविष्यवाणी", "eb_nets": "17+ नेटवर्क", "stock_h": "{name} आज {chg}", "stock_p": "9 नेटवर्क पर {n} टोकनाइज़्ड स्टॉक्स। अपने वॉलेट के किसी भी टोकन से खरीदें — रात और वीकेंड पर भी।", "stock_cta": "स्टॉक्स खोलें", "btc_h": "बिटकॉइन {price}", "btc_p": "24 घंटे में {chg}। किसी भी टोकन को किसी भी टोकन से स्वैप करें — 17+ नेटवर्क पर रूट एक क्लिक में बनता है।", "btc_cta": "अभी स्वैप करें", "pred_p": "बाज़ार «{opt}» को {p}% पर आंकता है। «हाँ» या «नहीं» खरीदें — शेयर की कीमत ही संभावना है।", "pred_p2": "बाज़ार इसे {p}% पर आंकता है। «हाँ» या «नहीं» खरीदें — शेयर की कीमत ही संभावना है।", "pred_cta": "भविष्यवाणियाँ देखें", "pred_vol": "24 घंटे का वॉल्यूम {v}", "chance": "संभावना", "nets_h": "एक वॉलेट — हर नेटवर्क", "nets_p": "Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad और भी। आपके फंड हमेशा आपके पास।", "nets_cta": "वॉलेट कनेक्ट करें", "nets_cta2": "स्वैप करें", "all": "सभी बाज़ार", "story": "कहानी {i} / {n}", "region": "बाज़ार की मुख्य बातें"};
  I18N.pt = {"eb_gacha": "GACHA · NOVO", "gacha_h": "Pacotes com cartas reais — a partir de {p}", "gacha_p": "{n} pacotes: Pokémon, One Piece, esportes, relógios. A carta chega na sua carteira como NFT, com recompra de 85–93% em até 3 dias.", "gacha_cta": "Abrir pacotes", "gacha_tag": "Prêmio máximo: <b>{v}</b>", "nl_h": "Novas listagens", "nl_sub": "últimas 24 h", "nl_toast": "{sym} já está no swap", "eb_stocks": "AÇÕES 24/7", "eb_crypto": "MERCADO CRIPTO", "eb_pred": "PREVISÃO DO DIA", "eb_nets": "17+ REDES", "stock_h": "{name} {chg} no dia", "stock_p": "{n} ações tokenizadas em 9 redes. Compre com qualquer token da sua carteira — até de noite e nos fins de semana.", "stock_cta": "Ver ações", "btc_h": "Bitcoin {price}", "btc_p": "{chg} em 24h. Troque qualquer token por qualquer token — a rota por 17+ redes é montada em um clique.", "btc_cta": "Trocar agora", "pred_p": "O mercado dá {p}% para «{opt}». Compre “Sim” ou “Não” — o preço da cota é a probabilidade.", "pred_p2": "O mercado dá {p}%. Compre “Sim” ou “Não” — o preço da cota é a probabilidade.", "pred_cta": "Ver previsões", "pred_vol": "Volume 24h {v}", "chance": "chance", "nets_h": "Uma carteira — todas as redes", "nets_p": "Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad e mais. Seus fundos ficam com você.", "nets_cta": "Conectar carteira", "nets_cta2": "Fazer um swap", "all": "Todos os mercados", "story": "Story {i} de {n}", "region": "Destaques do mercado"};
  I18N.vi = {"eb_gacha": "GACHA · MỚI", "gacha_h": "Gói thẻ thật — chỉ từ {p}", "gacha_p": "{n} gói: Pokémon, One Piece, thể thao, đồng hồ. Thẻ về ví của bạn dưới dạng NFT, mua lại 85–93% trong 3 ngày.", "gacha_cta": "Mở gói", "gacha_tag": "Giải cao nhất: <b>{v}</b>", "nl_h": "Niêm yết mới", "nl_sub": "24 giờ qua", "nl_toast": "{sym} đã có trên Swap", "eb_stocks": "CỔ PHIẾU 24/7", "eb_crypto": "THỊ TRƯỜNG CRYPTO", "eb_pred": "DỰ ĐOÁN TRONG NGÀY", "eb_nets": "17+ MẠNG", "stock_h": "{name} {chg} trong ngày", "stock_p": "{n} cổ phiếu token hóa trên 9 mạng. Mua bằng bất kỳ token nào trong ví — kể cả ban đêm và cuối tuần.", "stock_cta": "Xem cổ phiếu", "btc_h": "Bitcoin {price}", "btc_p": "{chg} trong 24 giờ. Swap bất kỳ token nào sang token khác — lộ trình qua 17+ mạng được tạo chỉ với một lần nhấp.", "btc_cta": "Swap ngay", "pred_p": "Thị trường định giá «{opt}» ở mức {p}%. Mua “Có” hoặc “Không” — giá cổ phần chính là xác suất.", "pred_p2": "Thị trường định giá ở mức {p}%. Mua “Có” hoặc “Không” — giá cổ phần chính là xác suất.", "pred_cta": "Xem dự đoán", "pred_vol": "Khối lượng 24h {v}", "chance": "xác suất", "nets_h": "Một ví — mọi mạng", "nets_p": "Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad và nhiều mạng khác. Tiền của bạn luôn do bạn nắm giữ.", "nets_cta": "Kết nối ví", "nets_cta2": "Thực hiện swap", "all": "Tất cả thị trường", "story": "Tin {i} trên {n}", "region": "Điểm nổi bật thị trường"};
  I18N.id = {"eb_gacha": "GACHA · BARU", "gacha_h": "Pack berisi kartu asli — mulai {p}", "gacha_p": "{n} pack: Pokémon, One Piece, olahraga, jam tangan. Kartu masuk ke dompetmu sebagai NFT, buyback 85–93% dalam 3 hari.", "gacha_cta": "Buka pack", "gacha_tag": "Hadiah utama: <b>{v}</b>", "nl_h": "Listing baru", "nl_sub": "24j terakhir", "nl_toast": "{sym} sudah ada di swap", "eb_stocks": "SAHAM 24/7", "eb_crypto": "PASAR KRIPTO", "eb_pred": "PREDIKSI HARI INI", "eb_nets": "17+ JARINGAN", "stock_h": "{name} {chg} hari ini", "stock_p": "{n} saham tokenisasi di 9 jaringan. Beli dengan token apa pun di dompetmu — bahkan malam hari dan akhir pekan.", "stock_cta": "Buka saham", "btc_h": "Bitcoin {price}", "btc_p": "{chg} dalam 24j. Swap token apa pun ke token apa pun — rute lintas 17+ jaringan dibuat dalam satu klik.", "btc_cta": "Swap sekarang", "pred_p": "Pasar memberi «{opt}» peluang {p}%. Beli “Ya” atau “Tidak” — harga share adalah probabilitasnya.", "pred_p2": "Pasar memberi peluang {p}%. Beli “Ya” atau “Tidak” — harga share adalah probabilitasnya.", "pred_cta": "Lihat prediksi", "pred_vol": "Volume 24j {v}", "chance": "peluang", "nets_h": "Satu dompet — semua jaringan", "nets_p": "Ethereum, BNB Chain, Solana, Arbitrum, Base, Robinhood Chain, HyperEVM, Monad, dan lainnya. Dana tetap di tanganmu.", "nets_cta": "Hubungkan dompet", "nets_cta2": "Lakukan swap", "all": "Semua pasar", "story": "Story {i} dari {n}", "region": "Sorotan pasar"};
  function lang() {
    var l = '';
    try { l = typeof window.getGromLang === 'function' ? window.getGromLang() : (localStorage.getItem('grom_lang') || ''); } catch (_) {}
    return I18N[l] ? l : 'en';
  }
  function t(k, v) {
    var s = (I18N[lang()] || I18N.en)[k];
    if (s == null) s = I18N.en[k] == null ? k : I18N.en[k];
    if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function loc() { return lang() === 'ru' ? 'ru-RU' : 'en-US'; }
  function nf(n, d) { return Number(n).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function px(n) { if (!(n > 0)) return '—'; return '$' + nf(n, n >= 1 ? 2 : (n >= 0.01 ? 4 : 6)); }
  function pct(c) { if (c == null || !isFinite(c)) return '—'; return (c > 0 ? '+' : '') + nf(c, 2) + '%'; }
  function usdS(v) { if (!(v > 0)) return '—'; if (v >= 1e9) return '$' + nf(v / 1e9, 1) + 'B'; if (v >= 1e6) return '$' + nf(v / 1e6, 1) + 'M'; if (v >= 1e3) return '$' + nf(v / 1e3, 0) + 'K'; return '$' + nf(v, 0); }
  function cls(c) { return c > 0 ? 'up' : (c < 0 ? 'dn' : ''); }
  function getJson(url, opts) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : 0;
    var o = Object.assign({ headers: { accept: 'application/json' } }, opts || {});
    if (ctl) o.signal = ctl.signal;
    return fetch(url, o).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .finally(function () { clearTimeout(tm); });
  }

  var D = { top: null, quotes: null, btc: null, pred: null, stockCount: 0, ts: 0 };
  var host = null, cur = 0, stories = [], timer = 0, paused = false, loading = null, refreshT = 0, bound = false;

  function load() {
    if (loading) return loading;
    var now = Date.now();
    var jobs = [
      getJson(API + '/market/stocks/top?n=12').then(function (j) { D.top = (j && j.items) || null; D.stockCount = (j && j.count) || D.stockCount; }).catch(function () {}),
      getJson(API + '/market/quotes').then(function (j) { D.quotes = j || null; }).catch(function () {}),
      getJson(API + '/futures/hl/info', {
        method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ type: 'candleSnapshot', req: { coin: 'BTC', interval: '1h', startTime: now - 24 * 3600e3, endTime: now } }),
      }).then(function (j) { D.btc = Array.isArray(j) ? j.map(function (c) { return Number(c.c); }).filter(function (x) { return x > 0; }) : null; }).catch(function () {}),
      getJson(API + '/market/predict?featured=1&lang=' + lang()).then(function (j) { D.pred = pickPrediction(j && j.markets); }).catch(function () {}),
      /* Gacha packs (grom-packs-strip.js draws the pack art) */
      (typeof window.gromEnsureProductModule === 'function' ? window.gromEnsureProductModule('packstrip') : Promise.reject(new Error('no loader')))
        .then(function (m) { return m.load(); }).then(function (packs) { D.gacha = packs; }).catch(function () {}),
    ];
    loading = Promise.all(jobs).then(function () { D.ts = Date.now(); loading = null; });
    return loading;
  }
  function pickPrediction(list) {
    if (!Array.isArray(list) || !list.length) return null;
    var ok = list.filter(function (m) { return m && m.q && m.rows && m.rows[0] && m.rows[0].p > 0 && m.rows[0].p < 100; });
    if (!ok.length) return null;
    var crypto = ok.filter(function (m) { return m.cat === 'crypto'; });
    var pool = crypto.length ? crypto : ok;
    pool.sort(function (a, b) { return (b.vol24 || 0) - (a.vol24 || 0); });
    var m = pool[0];
    return { q: m.q, p: Math.round(m.rows[0].p), opt: m.rows.length > 1 ? m.rows[0].n : '', vol: m.vol24 || m.vol || 0, ends: m.ends || '' };
  }

  /* ---------- visuals ---------- */
  function sparkPath(a, w, h) {
    var mn = Math.min.apply(0, a), mx = Math.max.apply(0, a), r = mx - mn || 1;
    return a.map(function (v, i) { return (i ? 'L' : 'M') + (i / (a.length - 1) * w).toFixed(1) + ',' + (h - 4 - (v - mn) / r * (h - 10)).toFixed(1); }).join(' ');
  }
  function treemap(el, items, hl) {
    var W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    var R = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    var it = items.map(function (x) { return { x: x, v: x.mc }; });
    function col(c) { var a = Math.min(1, Math.abs(c || 0) / 5); return c >= 0 ? 'rgba(34,' + (120 + Math.round(80 * a)) + ',86,' + (0.6 + 0.35 * a) + ')' : 'rgba(' + (170 + Math.round(70 * a)) + ',58,76,' + (0.6 + 0.35 * a) + ')'; }
    function lay(a, x, y, w, h) {
      if (!a.length) return;
      if (a.length === 1) { put(a[0], x, y, w, h); return; }
      var s = a.reduce(function (p, b) { return p + b.v; }, 0), acc = 0, i = 0;
      while (i < a.length - 1 && acc + a[i].v < s / 2) { acc += a[i].v; i++; }
      if (i === 0) { acc = a[0].v; i = 1; }
      var f = acc / s;
      if (w >= h) { lay(a.slice(0, i), x, y, w * f, h); lay(a.slice(i), x + w * f, y, w * (1 - f), h); }
      else { lay(a.slice(0, i), x, y, w, h * f); lay(a.slice(i), x, y + h * f, w, h * (1 - f)); }
    }
    function put(o, x, y, w, h) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 't' + (o.x.s === hl ? ' hl' : '');
      d.setAttribute('data-sym', o.x.s);
      d.setAttribute('aria-label', (o.x.n || o.x.s) + ' ' + pct(o.x.c));
      // Tiles touching a corner of the map take the map's radius, so the white
      // highlight frame follows the rounded corner instead of being cut by it.
      var e = 0.5, rr = R + 'px', L = x < e, T = y < e, Rt = x + w > W - e, B = y + h > H - e;
      d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;background:' + col(o.x.c)
        + (T && L ? ';border-top-left-radius:' + rr : '') + (T && Rt ? ';border-top-right-radius:' + rr : '')
        + (B && L ? ';border-bottom-left-radius:' + rr : '') + (B && Rt ? ';border-bottom-right-radius:' + rr : '');
      d.innerHTML = (w > 30 && h > 26 ? '<b>' + esc(o.x.s) + '</b><span>' + pct(o.x.c) + '</span>' : '');
      el.appendChild(d);
      fit(d);
    }
    // Labels never spill past a tile: compact first, then drop the change, then the ticker.
    function fit(d) {
      if (!d.firstChild) return;
      // flex-end pushes overflow upward, where scrollHeight can't see it — compare child boxes with the tile box.
      function over() {
        var r = d.getBoundingClientRect(), k = d.children;
        for (var i = 0; i < k.length; i++) {
          var c = k[i].getBoundingClientRect();
          if (c.top < r.top + 1 || c.left < r.left || c.right > r.right - 2 || c.bottom > r.bottom) return true;
        }
        return false;
      }
      if (over()) d.classList.add('sm');
      if (over() && d.clientWidth > d.clientHeight * 1.8) d.classList.add('row');
      if (over()) d.classList.add('xs');
      if (over()) { var sp = d.querySelector('span'); if (sp) sp.remove(); }
      if (over()) d.innerHTML = '';
    }
    el.innerHTML = '';
    lay(it, 0, 0, W, H);
  }
  function orbit() {
    var outer = ['ethereum', 'bsc', 'solana', 'arbitrum', 'base', 'robinhood', 'polygon', 'avalanche'], inner = ['optimism', 'hyperevm', 'monad', 'linea'];
    function ring(list, c) {
      return '<div class="ringo' + c + '">' + list.map(function (k, i) {
        var a = i / list.length * Math.PI * 2;
        return '<img src="' + CHAIN_ICON + k + '.svg" alt="" loading="lazy" style="left:calc(50% + ' + (Math.cos(a) * 50).toFixed(1) + '% - var(--ic)/2);top:calc(50% + ' + (Math.sin(a) * 50).toFixed(1) + '% - var(--ic)/2)">';
      }).join('') + '</div>';
    }
    return '<div class="orb">' + ring(outer, '') + ring(inner, ' i') + '<div class="c"><img src="' + MARK + '" alt="GROM"></div></div>';
  }

  /* ---------- stories ---------- */
  function build() {
    var out = [];
    var top = (D.top || []).filter(function (x) { return x && x.mc > 0 && isFinite(x.c); });
    if (top.length >= 4) {
      var mover = top.slice().sort(function (a, b) { return Math.abs(b.c) - Math.abs(a.c); })[0];
      out.push({
        id: 'stocks', eb: t('eb_stocks'), h: t('stock_h', { name: esc(mover.n || mover.s), chg: pct(mover.c) }),
        p: t('stock_p', { n: nf(D.stockCount || 1700, 0) }), cta: t('stock_cta'), go: 'xstocks',
        vis: function (r) {
          r.innerHTML = '<div class="tmap" role="group" aria-label="' + esc(t('eb_stocks')) + '"></div>';
          var el = r.querySelector('.tmap');
          var vw = window.innerWidth, list = top.slice(0, vw < 380 ? 6 : vw < 820 ? 8 : 12);
          if (list.indexOf(mover) < 0) list[list.length - 1] = mover; // the headline stock is always on the map
          treemap(el, list, mover.s);
        },
      });
    }
    var q = D.quotes || {};
    var btcSeries = D.btc && D.btc.length > 2 ? D.btc : null;
    var btcP = btcSeries ? btcSeries[btcSeries.length - 1] : (q.crypto && q.crypto.BTC);
    var btcC = btcSeries ? (btcSeries[btcSeries.length - 1] / btcSeries[0] - 1) * 100 : (q.cryptoChange24h && q.cryptoChange24h.BTC);
    if (btcP > 0) {
      out.push({
        id: 'btc', eb: t('eb_crypto'), h: t('btc_h', { price: px(btcP) }),
        p: t('btc_p', { chg: '<span class="' + cls(btcC) + '">' + pct(btcC) + '</span>' }), cta: t('btc_cta'), go: 'swap',
        vis: function (r) {
          var chips = ['ETH', 'SOL'].filter(function (s) { return q.crypto && q.crypto[s] > 0; }).map(function (s) {
            var c = q.cryptoChange24h && q.cryptoChange24h[s];
            return '<span>' + s + ' ' + px(q.crypto[s]) + ' <i class="' + cls(c) + '">' + pct(c) + '</i></span>';
          }).join('');
          var w = 400, h = 110;
          r.innerHTML = '<div class="pricev"><div class="ph"><img src="' + BTC_ICON + '" alt=""><b>BTC</b><span class="' + cls(btcC) + '">' + pct(btcC) + '</span></div>'
            + '<div class="big">' + px(btcP) + '</div>'
            + (btcSeries ? '<svg class="spk" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ghhG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgba(126,228,255,.35)"/><stop offset="1" stop-color="rgba(126,228,255,0)"/></linearGradient></defs><path d="' + sparkPath(btcSeries, w, h) + ' L' + w + ',' + h + ' L0,' + h + ' Z" fill="url(#ghhG)"/><path class="ln" d="' + sparkPath(btcSeries, w, h) + '" fill="none" stroke="#7ee4ff" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' : '')
            + (chips ? '<div class="chips">' + chips + '</div>' : '') + '</div>';
        },
      });
    }
    var pr = D.pred;
    if (pr) {
      out.push({
        id: 'pred', eb: t('eb_pred'), h: esc(pr.q), p: pr.opt ? t('pred_p', { opt: esc(pr.opt), p: pr.p }) : t('pred_p2', { p: pr.p }), cta: t('pred_cta'), go: 'predict',
        vis: function (r) {
          r.innerHTML = '<div class="ringv"><div class="ring" style="--p:0"><span>' + pr.p + '%<small>' + esc(t('chance')) + '</small></span></div><div><div class="q">' + esc(pr.opt || pr.q) + '</div><div class="m">' + esc(t('pred_vol', { v: usdS(pr.vol) })) + (pr.ends ? ' · ' + esc(pr.ends) : '') + '</div></div></div>';
          var g = r.querySelector('.ring');
          requestAnimationFrame(function () { requestAnimationFrame(function () { if (g) g.style.setProperty('--p', pr.p); }); });
        },
      });
    }
    /* Gacha goes first: the newest section (owner 30.11: «добавь на главном баннер»). */
    var gp = D.gacha;
    if (gp && gp.length && window.gromPackStrip) {
      var minP = Math.min.apply(null, gp.map(function (x) { return x.price; }));
      var topV = Math.max.apply(null, gp.map(function (x) { return x.topHit || 0; }));
      out.unshift({
        id: 'gacha', eb: t('eb_gacha'), h: t('gacha_h', { p: '$' + nf(minP, 0) }), p: t('gacha_p', { n: gp.length }), cta: t('gacha_cta'), go: 'packs',
        vis: function (r) { r.innerHTML = window.gromPackStrip.fan(gp, topV > 0 ? t('gacha_tag', { v: usdS(topV) }) : ''); },
      });
    }
    var connected = !!(window.GROM_CONN && window.GROM_CONN.connected);
    out.push({ id: 'nets', eb: t('eb_nets'), h: t('nets_h'), p: t('nets_p'), cta: connected ? t('nets_cta2') : t('nets_cta'), go: connected ? 'swap' : 'connect', vis: function (r) { r.innerHTML = orbit(); } });
    return out;
  }

  function goTo(where, sym) {
    try {
      if (where === 'connect') { if (typeof window.openConnectModal === 'function') { window.openConnectModal(); return; } where = 'swap'; }
      if (where === 'swap') {
        var sw = document.getElementById('gwDsWrap') || document.querySelector('#page-dashboard .gw-ds-wrap');
        if (sw) { sw.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        where = 'markets';
      }
      if (where === 'xstocks' && sym) { try { sessionStorage.setItem('gwx_focus_sym', sym); } catch (_) {} }
      if (typeof window.show === 'function') window.show(where);
      else location.hash = where;
    } catch (_) {}
  }

  function paint(i, instant) {
    if (!host || !stories.length) return;
    cur = (i + stories.length) % stories.length;
    var s = stories[cur];
    var L = host.querySelector('.ghh-l'), R = host.querySelector('.ghh-r');
    var swap = function () {
      L.innerHTML = '<span class="eb"><i class="dot"></i>' + esc(s.eb) + '</span><h2>' + s.h + '</h2><p>' + s.p + '</p>'
        + '<div class="btns"><button type="button" class="cta" data-go="' + s.go + '">' + esc(s.cta) + ' <span aria-hidden="true">→</span></button><button type="button" class="ghost" data-go="markets">' + esc(t('all')) + '</button></div>';
      s.vis(R);
      L.classList.remove('fade'); R.classList.remove('fade');
    };
    if (instant) swap(); else { L.classList.add('fade'); R.classList.add('fade'); setTimeout(swap, 220); }
    host.querySelectorAll('.bars button').forEach(function (b, j) {
      b.className = j < cur ? 'done' : (j === cur ? 'run' : '');
      b.setAttribute('aria-current', j === cur ? 'true' : 'false');
      var f = b.querySelector('i'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = '';
    });
    host.style.setProperty('--ghh-ms', STORY_MS + 'ms');
  }
  function next() { paint(cur + 1); }

  function render() {
    if (!host) return;
    stories = build();
    host.innerHTML = '<section class="ghh" role="region" aria-roledescription="carousel" aria-label="' + esc(t('region')) + '">'
      + '<div class="bg" aria-hidden="true"></div><div class="grid" aria-hidden="true"></div>'
      + '<div class="ghh-l"></div><div class="ghh-r"></div>'
      + '<div class="bars">' + stories.map(function (_, i) { return '<button type="button" aria-label="' + esc(t('story', { i: i + 1, n: stories.length })) + '"><i></i></button>'; }).join('') + '</div></section>';
    var sec = host.querySelector('.ghh');
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) { goTo(b.getAttribute('data-go')); return; }
      var tile = e.target.closest('.tmap .t');
      if (tile) { goTo('xstocks', tile.getAttribute('data-sym')); return; }
      var bar = e.target.closest('.bars button');
      if (bar) paint(Array.prototype.indexOf.call(bar.parentNode.children, bar));
    });
    sec.querySelector('.bars').addEventListener('animationend', function (e) {
      if (e.pseudoElement || e.animationName !== 'ghhTick') return;
      if (e.target && e.target.parentNode && e.target.parentNode.classList.contains('run')) next();
    });
    sec.addEventListener('mouseenter', function () { sec.classList.add('paused'); });
    sec.addEventListener('mouseleave', function () { sec.classList.remove('paused'); });
    /* swipe between stories on touch screens */
    var x0 = null, y0 = 0;
    sec.addEventListener('touchstart', function (e) { var p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; }, { passive: true });
    sec.addEventListener('touchend', function (e) {
      if (x0 == null) return;
      var p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0; x0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) paint(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    paint(Math.min(cur, stories.length - 1), true);
  }

  function active() {
    var p = document.getElementById('page-dashboard');
    return !!(p && p.classList.contains('active') && host && document.body.contains(host));
  }
  function bindOnce() {
    if (bound) return; bound = true;
    document.addEventListener('visibilitychange', function () { if (host) host.classList.toggle('ghh-hidden', document.hidden); });
    window.addEventListener('grom:lang-change', function () { if (active()) { D.pred = null; load().then(render); nlRender(); } });
    ['grom:wallet-connected', 'grom:wallet-disconnected'].forEach(function (ev) { window.addEventListener(ev, function () { if (active()) render(); }); });
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (active() && stories[cur] && stories[cur].id === 'stocks') paint(cur, true); }, 200); });
    refreshT = setInterval(function () {
      if (!active() || document.hidden) return;
      load().then(function () { var keep = cur; stories = build(); if (keep >= stories.length) keep = 0; render(); paint(keep, true); });
      nlRefresh();
    }, 90000);
  }

  /* ---------- «New listings» strip above the stories: coins listed in the last 24 h, as a running row of chips ---------- */
  var NL_NET_ICON = { eth: 'ethereum', bsc: 'bsc', base: 'base', arbitrum: 'arbitrum', polygon: 'polygon', optimism: 'optimism', avax: 'avalanche', linea: 'linea',
    robinhood: 'robinhood', hyperevm: 'hyperevm', monad: 'monad', arc: 'arc', plasma: 'plasma', xlayer: 'xlayer', solana: 'solana', tron: 'tron' };
  var NL = { rows: null, ts: 0, pending: null };
  function nlLoad() {
    if (NL.pending) return NL.pending;
    NL.pending = getJson(API + '/market/new-listings').then(function (j) {
      NL.rows = (j && Array.isArray(j.rows)) ? j.rows : [];
      try { window.__gromNewRows = NL.rows; } catch (e) {} // the swap picker searches these too
      NL.ts = Date.now();
    }).catch(function () { if (!NL.rows) NL.rows = []; }).finally(function () { NL.pending = null; });
    return NL.pending;
  }
  function nlPct(c) {
    if (c == null || !isFinite(c)) return '';
    /* A brand-new coin can move thousands of percent — show the multiple instead. */
    if (c >= 1000) return '×' + nf(c / 100 + 1, 0);
    return (c > 0 ? '+' : '') + nf(c, Math.abs(c) >= 100 ? 0 : 2) + '%';
  }
  function nlChip(r, i) {
    var c = r.chg;
    var dir = c > 0 ? 'up' : (c < 0 ? 'dn' : '');
    var arrow = c > 0 ? '▲' : (c < 0 ? '▼' : '');
    var letter = esc(String(r.sym || '?').slice(0, 1));
    /* The letter sits under the logo and shows if the logo fails to load. */
    var logo = '<span class="gnl-av">' + letter + '</span>'
      + (r.img ? '<img src="' + esc(r.img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '');
    var net = NL_NET_ICON[r.chain] ? '<img class="gnl-net" src="' + CHAIN_ICON + NL_NET_ICON[r.chain] + '.svg" alt="" loading="lazy">' : '';
    return '<button type="button" class="gnl-chip" data-nl="' + i + '" title="' + esc(r.name || r.sym) + '">'
      + '<span class="gnl-logo">' + logo + net + '</span><b>' + esc(r.sym) + '</b>'
      /* No percent rather than «0,00%»: an exact 0 means the source had no 24 h change yet (22.11). */
      + (dir ? '<em class="' + dir + '">' + arrow + ' ' + esc(nlPct(c)) + '</em>' : '')
      + '</button>';
  }
  function nlRender() {
    var dash = document.getElementById('page-dashboard');
    if (!dash) return;
    /* Always the first block (22.12): the swap card now stands above the stories, and anchoring to the stories
       pushed the strip under the swap on coming back to this page. First in page order: portfolio, swap or stories. */
    var anchor = dash.querySelector(':scope > #gwMpSlot, :scope > .gw-ds-wrap, :scope > .dash-banners-wrap');
    if (!anchor) return;
    var sec = document.getElementById('gromNewListings');
    var rows = (NL.rows || []).filter(function (r) { return r && r.sym && r.address && Number.isInteger(r.decimals); });
    /* Fewer than 4 coins looks broken as a running row — the strip waits (e.g. first hours after the first start). */
    if (rows.length < 4) { if (sec) sec.hidden = true; return; }
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'gromNewListings';
      sec.className = 'gnl';
      anchor.parentNode.insertBefore(sec, anchor);
      sec.addEventListener('click', function (e) {
        var b = e.target.closest('[data-nl]');
        if (!b) return;
        var r = (sec.__rows || [])[Number(b.getAttribute('data-nl'))];
        if (r) nlPick(r);
      });
    }
    /* The dashboard is assembled in stages — keep the strip on top. */
    if (anchor.previousElementSibling !== sec) anchor.parentNode.insertBefore(sec, anchor);
    sec.hidden = false;
    var chips = rows.map(nlChip).join('');
    var key = lang() + '|' + rows.map(function (r) { return r.id + ':' + r.chg; }).join(',');
    if (sec.__key === key) return;
    sec.__key = key;
    sec.__rows = rows;
    /* The row runs at a steady speed whatever the number of coins. */
    sec.style.setProperty('--gnl-dur', Math.max(30, rows.length * 4) + 's');
    /* «NEW» in English in every language, styled like the swap's «LIVE» badge, on the same line as the row (owner, 15.11). */
    sec.innerHTML = '<span class="gnl-badge" data-no-tr translate="no" title="' + esc(t('nl_h') + ' · ' + t('nl_sub')) + '">NEW</span>'
      + '<div class="gnl-view" role="region" aria-label="' + esc(t('nl_h')) + '"><div class="gnl-track">'
      + '<div class="gnl-set">' + chips + '</div><div class="gnl-set" aria-hidden="true">' + chips.replace(/<button /g, '<button tabindex="-1" ') + '</div>'
      + '</div></div>';
  }
  function nlPick(r) {
    var meta = { sym: r.sym, chain: r.chain, chainId: r.chainId, tokenAddress: r.address, name: r.name || r.sym, img: r.img || '', decimals: r.decimals };
    try { if (typeof window.gwDsPickToken === 'function') window.gwDsPickToken(r.sym, 'to', meta); } catch (_) {}
    var swap = document.querySelector('#page-dashboard .gw-ds-wrap');
    if (swap) {
      swap.scrollIntoView({ behavior: 'smooth', block: 'center' });
      swap.style.outline = '2px solid rgba(93,213,255,0.7)';
      swap.style.outlineOffset = '4px';
      swap.style.borderRadius = '20px';
      setTimeout(function () { swap.style.outline = 'none'; }, 1600);
    }
    try { if (typeof window.gwToast === 'function') window.gwToast(t('nl_toast', { sym: r.sym }), 'success'); } catch (_) {}
  }
  function nlRefresh() { return nlLoad().then(nlRender); }

  function mount(el) {
    if (!el) return;
    host = el;
    host.classList.add('ghh-host');
    bindOnce();
    if (!host.querySelector('.ghh')) {
      /* Networks story right away, live stories as soon as data lands. */
      stories = build(); render();
    }
    if (!D.ts || Date.now() - D.ts > 60000) load().then(function () { if (host) render(); });
    if (!NL.ts || Date.now() - NL.ts > 60000) nlRefresh(); else nlRender();
  }

  window.gromHomeStories = { mount: mount };
})();
