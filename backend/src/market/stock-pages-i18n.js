/**
 * Stock pages, 22.12 (marketing task TZ-SEO-STOCKS): people search for the token itself («buy mstrx»,
 * «buy nflxx»), so the pages name the tokens, their issuers and contracts. Owner, 22.12: xStocks,
 * Hyperliquid and the other venues may be named. Facts only — never «official» or «partner».
 *
 * p: sym, name, xt (xStocks token symbol), etf, nets, netsN, others («NVDAon (Ondo Tokenized), …»),
 *    ex / tok / diff / tvol / mult (numbers, each may be null), lev (max leverage of the perpetual or null).
 */

/** Token family → the name the issuer gives it (kinds of /api/market/stocks). */
export const STOCK_ISSUERS = {
  x: 'xStocks', on: 'Ondo Tokenized', eq: 'EQX Tokenized', rh: 'Robinhood Token', wt: 'ST0x', r: 'Reality Tokenized',
};

const en = {
  h1: (p) => `${p.name} (${p.sym}) tokenized ${p.etf ? 'ETF' : 'stock'}`,
  title: (p) => `Buy ${p.xt} — ${p.name} tokenized ${p.etf ? 'ETF' : 'stock'} (xStocks) with crypto | GROM`,
  desc: (p) => `Buy ${p.name} (${p.sym}) with crypto as ${p.xt}, an xStocks token, from your own wallet on ${p.netsN} networks. No GROM account, no deposit.`,
  lead: (p) => `${p.xt} is the xStocks token that tracks the ${p.sym} ${p.etf ? 'ETF' : 'share'} price (${p.name}). On GROM you buy it with crypto from your own wallet, on ${p.nets}.`,
  tokensH2: (p) => `${p.sym} tokens on GROM`,
  notIssuer: 'GROM is not the issuer of these tokens. Compare the contract address before you sign.',
  chain: (p) => `${p.xt} on-chain: $${p.tok}${p.diff ? ` (${p.diff} against the exchange price)` : ''}.`,
  mult: (p) => `On Solana one ${p.xt} currently stands for about ${p.mult} ${p.sym} shares, so its price differs from the price of one share.`,
  tvol: (p) => `On-chain trading volume over 24 hours: $${p.tvol}.`,
  faq: (p) => [
    { q: `What is ${p.xt}?`, a: `${p.xt} is a token of the xStocks family that tracks the ${p.sym} ${p.etf ? 'ETF' : 'share'} price. It is not the ${p.etf ? 'fund unit' : 'share'} itself: there are no voting rights, and the issuer’s terms apply.` },
    { q: `How do I buy ${p.xt} with crypto?`, a: `Connect a wallet on GROM, open Stocks, choose ${p.sym} and pay with USDC, ETH or another supported token. You see the exact amount before you sign.` },
    { q: `Which ${p.sym} tokens can I buy on GROM?`, a: p.others ? `${p.xt} (xStocks), and also ${p.others}. They come from different issuers with different terms.` : `${p.xt} (xStocks).` },
    { q: `Can I trade ${p.sym} when the stock market is closed?`, a: `On-chain pools work around the clock, including weekends and holidays. While the exchange is closed the token price can move away from the last ${p.sym} price and liquidity is thinner, so a trade is possible only when a quote is available.` },
    ...(p.lev ? [{ q: `Can I trade ${p.sym} with leverage on Hyperliquid?`, a: `Yes. Trade on GROM lists ${p.sym} perpetuals that execute on Hyperliquid, with up to ${p.lev}× leverage and USDC margin. It is a futures contract, not the ${p.xt} token, and the position can be liquidated.` }] : []),
  ],
  notes: {
    TQQQ: 'TQQQ is a leveraged ETF: it aims at three times the daily move of the Nasdaq-100. Losses are multiplied too, and over longer periods the result can differ a lot from three times the index.',
    STRC: 'STRC is the variable-rate preferred stock of Strategy, not its common stock MSTR.',
    ANT: 'ANT is the Class A common stock of Anthropic, listed on Nasdaq since November 2026. The token tracks this listed share.',
    SPCX: 'SPCX is the SpaceX common stock listed on Nasdaq since June 2026. The token tracks this listed share.',
    GLD: 'GLD is a fund that holds gold bullion. The token follows the price of the fund, not the price of an ounce of gold.',
    SLV: 'SLV is a fund that holds silver. The token follows the price of the fund, not the price of an ounce of silver.',
    'BRK.B': 'BRK.B is the Class B share of Berkshire Hathaway, not the far more expensive Class A.',
  },
  perpVenue: (p) => `${p.coin} orders are executed on Hyperliquid; GROM is the interface, and your margin stays in your own Hyperliquid account.`,
  perpFaq: (p) => ({ q: `Where are ${p.coin} orders executed?`, a: 'On the Hyperliquid order book. Hyperliquid trading fees and the GROM fee are shown before you confirm.' }),
  predictVenue: 'Markets, odds and liquidity come from Polymarket, and orders are executed there.',
};

const es = {
  title: (p) => `Comprar ${p.xt} — acción tokenizada de ${p.name} (xStocks) con cripto | GROM`,
  desc: (p) => `Compra ${p.name} (${p.sym}) con cripto como ${p.xt}, un token de xStocks, desde tu propia wallet en ${p.netsN} redes. Sin cuenta en GROM y sin depósito.`,
  lead: (p) => `${p.xt} es el token de xStocks que sigue el precio de la acción ${p.sym} (${p.name}). En GROM lo compras con cripto desde tu propia wallet, en ${p.nets}.`,
  tokensH2: (p) => `Tokens de ${p.sym} en GROM`,
  notIssuer: 'GROM no es el emisor de estos tokens. Compara la dirección del contrato antes de firmar.',
  chain: (p) => `${p.xt} on-chain: $${p.tok}${p.diff ? ` (${p.diff} respecto al precio de bolsa)` : ''}.`,
  mult: (p) => `En Solana un ${p.xt} equivale ahora a unas ${p.mult} acciones de ${p.sym}, por eso su precio difiere del de una acción.`,
  tvol: (p) => `Volumen on-chain en 24 horas: $${p.tvol}.`,
  faq: (p) => [
    { q: `¿Qué es ${p.xt}?`, a: `${p.xt} es un token de la familia xStocks que sigue el precio de la acción ${p.sym}. No es la acción: no da derecho a voto y se aplican las condiciones del emisor.` },
    { q: `¿Cómo compro ${p.xt} con cripto?`, a: `Conecta una wallet en GROM, abre Stocks, elige ${p.sym} y paga con USDC, ETH u otro token compatible. Ves el importe exacto antes de firmar.` },
    { q: `¿Qué tokens de ${p.sym} puedo comprar en GROM?`, a: p.others ? `${p.xt} (xStocks) y también ${p.others}. Son de emisores distintos, con condiciones distintas.` : `${p.xt} (xStocks).` },
    { q: `¿Puedo operar ${p.sym} con la bolsa cerrada?`, a: `Los pools on-chain funcionan a todas horas, también en fines de semana y festivos. Con la bolsa cerrada el precio del token puede alejarse del último precio de ${p.sym} y hay menos liquidez; solo se puede operar si hay cotización.` },
    ...(p.lev ? [{ q: `¿Puedo operar ${p.sym} con apalancamiento en Hyperliquid?`, a: `Sí. En Trade de GROM hay un perpetuo de ${p.sym} que se ejecuta en Hyperliquid, con hasta ${p.lev}× de apalancamiento y margen en USDC. Es un contrato de futuros, no el token ${p.xt}, y la posición puede liquidarse.` }] : []),
  ],
  perpVenue: (p) => `Las órdenes de ${p.coin} se ejecutan en Hyperliquid; GROM es la interfaz y tu margen queda en tu propia cuenta de Hyperliquid.`,
  perpFaq: (p) => ({ q: `¿Dónde se ejecutan las órdenes de ${p.coin}?`, a: 'En el libro de órdenes de Hyperliquid. Las comisiones de Hyperliquid y de GROM se muestran antes de confirmar.' }),
  predictVenue: 'Los mercados, las cuotas y la liquidez vienen de Polymarket, y las órdenes se ejecutan allí.',
};

const ptBR = {
  title: (p) => `Comprar ${p.xt} — ação tokenizada da ${p.name} (xStocks) com cripto | GROM`,
  desc: (p) => `Compre ${p.name} (${p.sym}) com cripto como ${p.xt}, um token xStocks, da sua própria carteira em ${p.netsN} redes. Sem conta na GROM e sem depósito.`,
  lead: (p) => `${p.xt} é o token xStocks que acompanha o preço da ação ${p.sym} (${p.name}). Na GROM você compra com cripto da sua própria carteira, em ${p.nets}.`,
  tokensH2: (p) => `Tokens de ${p.sym} na GROM`,
  notIssuer: 'A GROM não é a emissora desses tokens. Confira o endereço do contrato antes de assinar.',
  chain: (p) => `${p.xt} on-chain: $${p.tok}${p.diff ? ` (${p.diff} em relação ao preço da bolsa)` : ''}.`,
  mult: (p) => `Na Solana um ${p.xt} equivale agora a cerca de ${p.mult} ações ${p.sym}, por isso o preço difere do de uma ação.`,
  tvol: (p) => `Volume on-chain em 24 horas: $${p.tvol}.`,
  faq: (p) => [
    { q: `O que é ${p.xt}?`, a: `${p.xt} é um token da família xStocks que acompanha o preço da ação ${p.sym}. Não é a ação: não dá direito a voto, e valem as condições do emissor.` },
    { q: `Como comprar ${p.xt} com cripto?`, a: `Conecte uma carteira na GROM, abra Stocks, escolha ${p.sym} e pague com USDC, ETH ou outro token compatível. Você vê o valor exato antes de assinar.` },
    { q: `Quais tokens de ${p.sym} posso comprar na GROM?`, a: p.others ? `${p.xt} (xStocks) e também ${p.others}. São de emissores diferentes, com condições diferentes.` : `${p.xt} (xStocks).` },
    { q: `Posso negociar ${p.sym} com a bolsa fechada?`, a: `Os pools on-chain funcionam o tempo todo, inclusive em fins de semana e feriados. Com a bolsa fechada, o preço do token pode se afastar do último preço de ${p.sym} e há menos liquidez; só é possível negociar quando há cotação.` },
    ...(p.lev ? [{ q: `Posso operar ${p.sym} com alavancagem na Hyperliquid?`, a: `Sim. No Trade da GROM há um perpétuo de ${p.sym} executado na Hyperliquid, com até ${p.lev}× de alavancagem e margem em USDC. É um contrato futuro, não o token ${p.xt}, e a posição pode ser liquidada.` }] : []),
  ],
  perpVenue: (p) => `As ordens de ${p.coin} são executadas na Hyperliquid; a GROM é a interface e a sua margem fica na sua própria conta da Hyperliquid.`,
  perpFaq: (p) => ({ q: `Onde as ordens de ${p.coin} são executadas?`, a: 'No livro de ofertas da Hyperliquid. As taxas da Hyperliquid e da GROM aparecem antes de confirmar.' }),
  predictVenue: 'Os mercados, as odds e a liquidez vêm da Polymarket, e as ordens são executadas lá.',
};

const tr = {
  title: (p) => `${p.xt} al — ${p.name} tokenize hissesi (xStocks), kriptoyla | GROM`,
  desc: (p) => `${p.name} (${p.sym}) hissesini kriptoyla, bir xStocks tokeni olan ${p.xt} olarak kendi cüzdanından ${p.netsN} ağda al. GROM hesabı ve yatırma yok.`,
  lead: (p) => `${p.xt}, ${p.sym} (${p.name}) hisse fiyatını izleyen xStocks tokenidir. GROM’da onu kendi cüzdanından kriptoyla alırsın. Ağlar: ${p.nets}.`,
  tokensH2: (p) => `GROM’daki ${p.sym} tokenleri`,
  notIssuer: 'GROM bu tokenlerin ihraççısı değildir. İmzalamadan önce sözleşme adresini karşılaştır.',
  chain: (p) => `Zincir üstü ${p.xt}: $${p.tok}${p.diff ? ` (borsa fiyatına göre ${p.diff})` : ''}.`,
  mult: (p) => `Solana’da bir ${p.xt} şu anda yaklaşık ${p.mult} ${p.sym} hissesine karşılık gelir; bu yüzden fiyatı tek hisse fiyatından farklıdır.`,
  tvol: (p) => `24 saatlik zincir üstü hacim: $${p.tvol}.`,
  faq: (p) => [
    { q: `${p.xt} nedir?`, a: `${p.xt}, ${p.sym} hisse fiyatını izleyen, xStocks ailesinden bir tokendir. Hissenin kendisi değildir: oy hakkı vermez ve ihraççının koşulları geçerlidir.` },
    { q: `${p.xt} kriptoyla nasıl alınır?`, a: `GROM’da cüzdanını bağla, Stocks’u aç, ${p.sym} seç ve USDC, ETH veya desteklenen başka bir tokenle öde. Kesin tutarı imzalamadan önce görürsün.` },
    { q: `GROM’da hangi ${p.sym} tokenlerini alabilirim?`, a: p.others ? `${p.xt} (xStocks) ve ayrıca ${p.others}. Farklı ihraççıların tokenleridir, koşulları da farklıdır.` : `${p.xt} (xStocks).` },
    { q: `Borsa kapalıyken ${p.sym} işlemi yapabilir miyim?`, a: `Zincir üstü havuzlar hafta sonu ve tatiller dahil her saat çalışır. Borsa kapalıyken token fiyatı son ${p.sym} fiyatından uzaklaşabilir ve likidite azalır; işlem yalnızca teklif geldiğinde mümkündür.` },
    ...(p.lev ? [{ q: `${p.sym} Hyperliquid’de kaldıraçla işlem görür mü?`, a: `Evet. GROM Trade’de Hyperliquid’de gerçekleşen bir ${p.sym} sürekli vadeli işlemi var: ${p.lev}× kaldıraca kadar, USDC teminatla. Bu bir vadeli sözleşmedir, ${p.xt} tokeni değildir ve pozisyon tasfiye edilebilir.` }] : []),
  ],
  perpVenue: (p) => `${p.coin} emirleri Hyperliquid’de gerçekleşir; GROM arayüzdür, teminatın kendi Hyperliquid hesabında kalır.`,
  perpFaq: (p) => ({ q: `${p.coin} emirleri nerede gerçekleşir?`, a: 'Hyperliquid emir defterinde. Hyperliquid ve GROM komisyonları onaydan önce gösterilir.' }),
  predictVenue: 'Piyasalar, oranlar ve likidite Polymarket’ten gelir, emirler de orada gerçekleşir.',
};

const ru = {
  title: (p) => `Купить ${p.xt} — токенизированная акция ${p.name} (xStocks) за криптовалюту | GROM`,
  desc: (p) => `Купите ${p.name} (${p.sym}) за криптовалюту как ${p.xt}, токен xStocks, со своего кошелька. Сетей: ${p.netsN}. Без аккаунта GROM и без депозита.`,
  lead: (p) => `${p.xt} — токен xStocks, который повторяет цену акции ${p.sym} (${p.name}). На GROM его покупают за криптовалюту со своего кошелька. Сети: ${p.nets}.`,
  tokensH2: (p) => `Токены ${p.sym} на GROM`,
  notIssuer: 'GROM не выпускает эти токены. Сверьте адрес контракта перед подписью.',
  chain: (p) => `${p.xt} в блокчейне: $${p.tok}${p.diff ? ` (${p.diff} к биржевой цене)` : ''}.`,
  mult: (p) => `В сети Solana один ${p.xt} сейчас соответствует примерно ${p.mult} акции ${p.sym}, поэтому его цена отличается от цены одной акции.`,
  tvol: (p) => `Оборот в блокчейне за 24 часа: $${p.tvol}.`,
  faq: (p) => [
    { q: `Что такое ${p.xt}?`, a: `${p.xt} — токен семейства xStocks, который повторяет цену акции ${p.sym}. Это не сама акция: права голоса нет, действуют условия эмитента.` },
    { q: `Как купить ${p.xt} за криптовалюту?`, a: `Подключите кошелёк на GROM, откройте «Акции», выберите ${p.sym} и оплатите USDC, ETH или другим поддерживаемым токеном. Точную сумму вы видите до подписи.` },
    { q: `Какие токены ${p.sym} можно купить на GROM?`, a: p.others ? `${p.xt} (xStocks), а также ${p.others}. Это токены разных эмитентов с разными условиями.` : `${p.xt} (xStocks).` },
    { q: `Можно ли торговать ${p.sym}, когда биржа закрыта?`, a: `Пулы в блокчейне работают круглосуточно, в том числе в выходные и праздники. Пока биржа закрыта, цена токена может отойти от последней цены ${p.sym}, а ликвидность ниже; сделка возможна, только если приходит котировка.` },
    ...(p.lev ? [{ q: `Можно ли торговать ${p.sym} с плечом на Hyperliquid?`, a: `Да. В разделе Trade на GROM есть бессрочный фьючерс ${p.sym}, сделки исполняются на Hyperliquid: плечо до ${p.lev}×, залог в USDC. Это фьючерс, а не токен ${p.xt}, и позицию могут ликвидировать.` }] : []),
  ],
  perpVenue: (p) => `Ордера ${p.coin} исполняются на Hyperliquid; GROM — это интерфейс, а залог остаётся на вашем собственном счёте Hyperliquid.`,
  perpFaq: (p) => ({ q: `Где исполняются ордера ${p.coin}?`, a: 'В книге ордеров Hyperliquid. Комиссии Hyperliquid и GROM показаны до подтверждения.' }),
  predictVenue: 'Рынки, коэффициенты и ликвидность — из Polymarket, там же исполняются ордера.',
};

const vi = {
  title: (p) => `Mua ${p.xt} — cổ phiếu token hóa ${p.name} (xStocks) bằng crypto | GROM`,
  desc: (p) => `Mua ${p.name} (${p.sym}) bằng crypto dưới dạng ${p.xt}, một token xStocks, từ ví của bạn trên ${p.netsN} mạng. Không cần tài khoản GROM, không cần nạp tiền.`,
  lead: (p) => `${p.xt} là token xStocks theo giá cổ phiếu ${p.sym} (${p.name}). Trên GROM bạn mua bằng crypto từ ví của mình, trên ${p.nets}.`,
  tokensH2: (p) => `Các token ${p.sym} trên GROM`,
  notIssuer: 'GROM không phải bên phát hành các token này. Hãy đối chiếu địa chỉ hợp đồng trước khi ký.',
  chain: (p) => `${p.xt} on-chain: $${p.tok}${p.diff ? ` (${p.diff} so với giá trên sàn)` : ''}.`,
  mult: (p) => `Trên Solana, một ${p.xt} hiện tương ứng khoảng ${p.mult} cổ phiếu ${p.sym}, nên giá của nó khác giá một cổ phiếu.`,
  tvol: (p) => `Khối lượng on-chain trong 24 giờ: $${p.tvol}.`,
  faq: (p) => [
    { q: `${p.xt} là gì?`, a: `${p.xt} là token thuộc nhóm xStocks, theo giá cổ phiếu ${p.sym}. Đó không phải là cổ phiếu: không có quyền biểu quyết và áp dụng điều khoản của bên phát hành.` },
    { q: `Mua ${p.xt} bằng crypto như thế nào?`, a: `Kết nối ví trên GROM, mở Stocks, chọn ${p.sym} và thanh toán bằng USDC, ETH hoặc token được hỗ trợ khác. Bạn thấy số tiền chính xác trước khi ký.` },
    { q: `Có thể mua những token ${p.sym} nào trên GROM?`, a: p.others ? `${p.xt} (xStocks), và cả ${p.others}. Chúng do các bên phát hành khác nhau, điều khoản cũng khác nhau.` : `${p.xt} (xStocks).` },
    { q: `Có thể giao dịch ${p.sym} khi sàn chứng khoán đóng cửa không?`, a: `Các pool on-chain hoạt động suốt ngày đêm, kể cả cuối tuần và ngày lễ. Khi sàn đóng cửa, giá token có thể lệch khỏi giá ${p.sym} gần nhất và thanh khoản mỏng hơn; chỉ giao dịch được khi có báo giá.` },
    ...(p.lev ? [{ q: `Có thể giao dịch ${p.sym} với đòn bẩy trên Hyperliquid không?`, a: `Có. Mục Trade trên GROM có hợp đồng vĩnh cửu ${p.sym} khớp lệnh trên Hyperliquid, đòn bẩy tối đa ${p.lev}× và ký quỹ bằng USDC. Đây là hợp đồng tương lai, không phải token ${p.xt}, và vị thế có thể bị thanh lý.` }] : []),
  ],
  perpVenue: (p) => `Lệnh ${p.coin} được khớp trên Hyperliquid; GROM là giao diện, còn ký quỹ nằm trong tài khoản Hyperliquid của chính bạn.`,
  perpFaq: (p) => ({ q: `Lệnh ${p.coin} được khớp ở đâu?`, a: 'Trên sổ lệnh của Hyperliquid. Phí của Hyperliquid và của GROM hiển thị trước khi bạn xác nhận.' }),
  predictVenue: 'Thị trường, tỷ lệ và thanh khoản đến từ Polymarket, và lệnh được khớp tại đó.',
};

const id = {
  title: (p) => `Beli ${p.xt} — saham tokenisasi ${p.name} (xStocks) dengan kripto | GROM`,
  desc: (p) => `Beli ${p.name} (${p.sym}) dengan kripto sebagai ${p.xt}, token xStocks, dari dompet Anda sendiri di ${p.netsN} jaringan. Tanpa akun GROM dan tanpa deposit.`,
  lead: (p) => `${p.xt} adalah token xStocks yang mengikuti harga saham ${p.sym} (${p.name}). Di GROM Anda membelinya dengan kripto dari dompet sendiri, di ${p.nets}.`,
  tokensH2: (p) => `Token ${p.sym} di GROM`,
  notIssuer: 'GROM bukan penerbit token ini. Cocokkan alamat kontrak sebelum menandatangani.',
  chain: (p) => `${p.xt} on-chain: $${p.tok}${p.diff ? ` (${p.diff} terhadap harga bursa)` : ''}.`,
  mult: (p) => `Di Solana satu ${p.xt} saat ini setara dengan sekitar ${p.mult} saham ${p.sym}, jadi harganya berbeda dari harga satu saham.`,
  tvol: (p) => `Volume on-chain dalam 24 jam: $${p.tvol}.`,
  faq: (p) => [
    { q: `Apa itu ${p.xt}?`, a: `${p.xt} adalah token keluarga xStocks yang mengikuti harga saham ${p.sym}. Ini bukan sahamnya: tidak ada hak suara, dan ketentuan penerbit berlaku.` },
    { q: `Bagaimana cara membeli ${p.xt} dengan kripto?`, a: `Hubungkan dompet di GROM, buka Stocks, pilih ${p.sym} dan bayar dengan USDC, ETH atau token lain yang didukung. Jumlah pasti terlihat sebelum Anda menandatangani.` },
    { q: `Token ${p.sym} apa saja yang bisa dibeli di GROM?`, a: p.others ? `${p.xt} (xStocks), dan juga ${p.others}. Penerbitnya berbeda, ketentuannya juga berbeda.` : `${p.xt} (xStocks).` },
    { q: `Bisakah memperdagangkan ${p.sym} saat bursa tutup?`, a: `Pool on-chain bekerja sepanjang waktu, termasuk akhir pekan dan hari libur. Saat bursa tutup, harga token bisa menjauh dari harga ${p.sym} terakhir dan likuiditas lebih tipis; transaksi hanya bisa dilakukan jika ada kuotasi.` },
    ...(p.lev ? [{ q: `Bisakah memperdagangkan ${p.sym} dengan leverage di Hyperliquid?`, a: `Bisa. Trade di GROM memiliki perpetual ${p.sym} yang dieksekusi di Hyperliquid, dengan leverage hingga ${p.lev}× dan margin USDC. Ini kontrak berjangka, bukan token ${p.xt}, dan posisi bisa dilikuidasi.` }] : []),
  ],
  perpVenue: (p) => `Order ${p.coin} dieksekusi di Hyperliquid; GROM adalah antarmukanya, dan margin tetap di akun Hyperliquid milik Anda.`,
  perpFaq: (p) => ({ q: `Di mana order ${p.coin} dieksekusi?`, a: 'Di order book Hyperliquid. Biaya Hyperliquid dan biaya GROM ditampilkan sebelum Anda mengonfirmasi.' }),
  predictVenue: 'Pasar, odds dan likuiditas berasal dari Polymarket, dan order dieksekusi di sana.',
};

export const STOCK_PAGE_COPY = { en, es, 'pt-BR': ptBR, tr, ru, vi, id };
