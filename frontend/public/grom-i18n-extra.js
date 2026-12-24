/**
 * Extended UI strings — predict/xstocks + full page coverage for all 7 langs.
 * Merged into window.GROM_STR after grom-i18n.js loads.
 */
(function () {
  'use strict';

  var EXTRA = {
    ru: {
      ref_new_title: "Приглашайте своих.",
      ref_new_sub: "Ваша ссылка. Ваше сообщество в GROM.",
      ref_new_share: "Поделиться",
      ref_new_rewards: "Приглашения учитываются. Вознаграждения и выплаты пока не запущены.",
      ref_new_details: "Как учитываются приглашения",
      ref_new_poster: "DeFi начинается с вашего кошелька.",
      ref_new_join: "Присоединяйтесь ко мне в GROM",
      ref_new_save: "Сохранить",
      ref_new_more: "Ещё…",
      ref_steps_title: "Как это работает",
      ref_step1_t: "Поделитесь ссылкой",
      ref_step1_p: "Отправьте ссылку или код другу — в Telegram, X или где вы общаетесь.",
      ref_step2_t: "Друг подключает кошелёк",
      ref_step2_p: "Новый кошелёк закрепляется за вами при первом входе по вашей ссылке.",
      ref_step3_t: "Приглашение засчитано",
      ref_step3_p: "Следите за приглашениями в статистике ниже. Награды пока не запущены.",
      ref_art_caption: "Ваша сеть в GROM",
      ref_card_title: "Пригласите друзей",
      ref_card_live: "Учёт включён",
      ref_share_via: "Поделиться в",
      ref_overview: "Обзор",
      ref_rules_title: "Правила",

      px_pm_live_bal: "Баланс прогнозов · pUSD · Polygon",
      px_poly_bal: "pUSD · Polygon",
      px_cat_us_election: "Выборы США",
      px_pm_fund_poly: "Получить pUSD через своп",
      px_pm_return: "Вернуться к прогнозу", px_pm_return_hint: "После подтверждения свопа вернитесь к прогнозу: баланс pUSD обновится автоматически.", px_pm_fallback: "Нет маршрута? Через USDC.e", px_pm_fallback_hint: "Получите USDC.e на Polygon, затем конвертируйте его в pUSD в Прогнозах.", px_pm_ready: "Ваш pUSD уже доступен для прогнозов. Конвертация не нужна.", px_pm_add_funds: "Получите pUSD через своп или конвертируйте имеющийся USDC.e ниже.", px_pm_convert: "Конвертировать USDC.e в pUSD",
      px_pm_swap_hint: "Получите pUSD на Polygon и вернитесь к выбранному прогнозу.",
      px_pm_need_poly_funds: "Недостаточно pUSD. Пополните баланс прогнозов.",
      px_pm_funding_help: "Как пополнить прогнозы?",
      px_pm_refresh_help: "«Проверить баланс» только считывает средства из кошелька — без перевода и подписи.",
      px_pm_conversion_hint: "Для прогнозов нужен pUSD на Polygon. Его можно получить через своп, если доступен маршрут. Если у вас уже есть USDC.e — перенесённый через мост USDC — конвертируйте его здесь в pUSD. При отсутствии прямого маршрута используйте своп в USDC.e, затем конвертацию. Каждую операцию подтверждаете вы; для комиссии Polygon нужен POL.",
      px_pm_refresh: "Проверить баланс",
      px_pm_pending: "Предыдущий запрос ещё проверяется.",
      px_pm_tx_hash: "Хеш транзакции из истории кошелька (0x…)",
      px_pm_recover: "Проверить предыдущий запрос",
      px_pm_rejected: "Я отклонил запрос в кошельке",
      px_pm_recover_wallet: "Если транзакция отправлена, вставьте её хеш из истории кошелька. Если запрос отклонён, подтвердите это ниже.",
      px_pm_recover_hint: "Проверка существующего запроса без повторной отправки. Для чтения статуса заявки может потребоваться подпись входа.",
      px_pm_unfilled: "Запрос не исполнен. Проверьте баланс и позиции.",
      px_pm_reconciled: "Статус запроса обновлён. Проверьте баланс и позиции.",
      px_pm_rejected_confirm: "Продолжайте, только если вы отклонили запрос в кошельке и транзакция не была отправлена. Это снимет ожидание на сайте, но не отменит транзакцию.",
      px_pm_balance_unavailable: "Не удалось обновить баланс. Повторите проверку.",
      px_pm_converted: "Конвертация подтверждена",
      px_pm_fund_hint: "Пополнение из другой сети: своп в USDC.e на Polygon, затем конвертация в pUSD.",
      px_pm_fund_hint_empty: "Для ставки нужен pUSD на Polygon. Пополнение доступно через своп и конвертацию.",
      nav_predict: 'Прогнозы', nav_xstocks: 'Акции', nav_packs: 'Gacha',
      pg_predict_bc: 'Прогнозы', pg_xstocks_bc: 'Акции',
      pg_predict_title: 'Рынки прогнозов', pg_predict_sub: '',
      pg_xstocks_title: 'Токенизированные акции',
      px_stock_title: 'Акции',
      px_stock_intro: 'Акции и ETF в токенах. Торгуйте из своего кошелька.',
      pg_xstocks_sub: 'Реальные акции S&P 500 / NASDAQ в токенах on-chain. Живая цена · non-custodial свопы.',
      px_demo_bal: 'Баланс', px_vol_24h: 'Объём 24ч', px_markets_n: 'Рынков', px_tickers: 'Тикеров', px_trading: 'Торговля',
      px_search_predict: 'Поиск рынков…', px_search_stocks: 'Поиск тикера…',
      px_my_bets: 'Мои ставки', px_my_positions: 'Мои позиции',
      px_yes: 'Да', px_no: 'Нет', px_draw: 'Ничья', px_chance: 'шанс', px_vol: 'Объём', px_outcome: 'Исход', px_buy: 'Купить', px_sell: 'Продать',
      px_cat_all: 'Все', px_cat_sport: 'Спорт', px_cat_crypto: 'Криптовалюта', px_cat_esports: 'Киберспорт',
      px_cat_politics: 'Политика', px_cat_culture: 'Культура', px_cat_finance: 'Финансы', px_cat_economy: 'Экономика',
      px_scat_all: 'Все', px_scat_tech: 'Технологии', px_scat_finance: 'Финансы', px_scat_etf: 'ETF',
      px_scat_auto: 'Авто', px_scat_consumer: 'Потребительские', px_scat_crypto: 'Крипто-сектор',
      px_scat_energy: 'Энергетика', px_scat_health: 'Здоровье',
      px_col_ticker: 'Тикер', px_col_price: 'Цена', px_col_chg: '24ч %', px_col_vol: 'Объём 24ч', px_col_mc: 'Капитализация',
      px_reference_price: "Ориентир",
      px_reference_help: "Справочная цена за акцию. Итоговая цена сделки рассчитывается для вашей суммы.",
      px_buy_quote_help: 'Средняя цена покупки по доступному маршруту. Перед сделкой котировка пересчитывается под введённую сумму; газ оплачивается отдельно.',
      px_buy_quote_unavailable: 'Сейчас нет доступной котировки покупки.',
      px_none: 'Ничего не найдено по этому фильтру 🔍', px_none_stocks: 'Ничего не найдено 🔍',
      px_foot_predict: 'Live-вероятности · комиссия GROM {pct}% · расчёт через oracle после фиксации исхода.',
      px_foot_xstocks: 'Оплата в USDC или USDT. Токен, сеть получения и комиссия указаны в расчёте маршрута. Сделку подтверждаете вы в кошельке.',
      px_stable_balance: 'USDC + USDT · все сети',
      px_balance_loading: 'Загружаем доступные USDC и USDT…',
      px_pay_with: 'Оплатить токеном',
      px_select_payment: 'Нет доступных USDC или USDT. Проверьте баланс кошелька.',
      px_insufficient_payment: 'Недостаточно выбранного токена в этой сети.',
      px_insufficient_token: 'Недостаточно {token}',
      px_available_payment: 'Доступно:',
      px_no_stables: 'Нет USDC / USDT',
      px_trade_unavailable: 'Сделка недоступна',
      px_unfavorable_rate: 'Невыгодный курс',
      px_quote_value_gap: 'По проверочной цене стоимость получаемых токенов примерно на {n}% ниже суммы оплаты. Сделка заблокирована. Обновите расчёт или измените сумму.',
      px_retry_quote: 'Обновить расчёт',
      px_retry_wait: 'Повтор через {seconds} с',
      px_reference_unavailable: 'Цена недоступна',
      px_reference_price_missing: 'Проверочная цена акции временно недоступна. Нажмите «Обновить расчёт» для повторной проверки.',
      px_payment_separate: 'Одна покупка — один токен в одной сети. Газ оплачивается отдельно.',
      px_no_payment_route: 'Нет доступного маршрута для этого токена и сети. Выберите другой источник оплаты или сумму.',
      px_my_usdt: 'Мой USDT баланс', px_connect_for_bal: 'Подключи кошелёк', px_connect_for_pos: 'Подключи кошелёк, чтобы увидеть позиции',
      px_quoting: 'Ищем маршрут…', px_quote_fail: 'Нет DEX-ликвидности на EVM. Укажи Solana-адрес получения (Trust / любой Sol-кошелёк) или другой тикер.',
      px_need_phantom: 'Ликвидность xStocks на Solana. Плати EVM USDC/USDT через LiFi — вставь Solana-адрес получения (Trust или любой Sol-кошелёк).',
      px_need_sol_bridge: 'Ликвидность xStocks на Solana. Плати EVM USDC/USDT через LiFi — вставь Solana-адрес получения (Trust или любой Sol-кошелёк).',
      px_sol_dest_lbl: 'Solana-адрес получения (сюда придёт xStock)',
      px_sol_phantom: 'Phantom',
      px_sol_bridge_hint: 'Плати EVM USDC/USDT (любая сеть) через LiFi → Solana. Вставь адрес из Trust / любого Sol-кошелька.',
      px_sol_dest_need: 'Укажи Solana-адрес — xStock придёт туда через LiFi.',
      px_sol_set_dest: 'Указать Solana-адрес',
      px_connect_phantom: 'Подключить Phantom',
      px_my_stables: 'Доступно к оплате (USDT/USDC)',
      px_xs_use_any: 'Или USDC в другой сети через LiFi (укажи Solana-адрес выше).',
      px_impact: 'impact',
      px_impact_blocked: 'Сделка заблокирована — недостаточно ликвидности',
      px_impact_block_msg: 'Недостаточно ликвидности: получишь ≈{out} за {inn}. Сделка заблокирована.',
      px_impact_loss_block: 'Недостаточно ликвидности: потеряешь {n}%',
      px_impact_loss_warn: 'Высокий impact: потеряешь ~{n}%',
      px_no_liq: 'Нет ликвидности',
      px_no_liq_hint: 'Нет маршрута DEX / проскальзывание >5%',
      px_liq_check: 'Проверка…',
      px_exec_price: 'Исполнение',
      px_stock_price: 'Цена акции',
      px_fee_grom: 'Комиссия GROM',
      px_insufficient_usdt: 'Недостаточно USDT', px_signing: 'Подтверди в кошельке…', px_bought: 'Куплено', px_sold: 'Продано',
      px_soon: 'Скоро', px_switch_chain: 'Переключись на', px_to_buy: 'чтобы купить',
      px_live: 'LIVE',
      px_view_all: 'Все рынки', px_view_live: 'Live-календарь',
      px_cal_today: 'Сегодня', px_cal_tomorrow: 'Завтра', px_cal_later: 'Позже',
      px_cal_empty: 'Загрузка live-событий…',
      dash_px_title: 'Рынки прогнозов', dash_px_sub: 'Live-вероятности реальных событий — спорт, крипто, политика.',
      dash_px_link: 'Все рынки →',
      dash_banner_px_eyebrow: 'PREDICTION MARKETS', dash_banner_px_h: 'Спорт · Крипто · Политика',
      dash_banner_px_p: 'Live-вероятности реальных событий — спорт, крипто, политика.',
      dash_banner_px_cta: 'Открыть прогнозы →',
      qa_predict_t: 'Рынки прогнозов', qa_predict_d: 'Live-вероятности реальных событий',
      lp_predict_eyebrow: '🎯 Live · Prediction markets', lp_predict_h2: 'Рынки прогнозов',
      lp_predict_sub: 'Торгуй исходами спорта, крипто, политики и экономики. Цена контракта = вероятность исхода.',
      lp_predict_cta1: 'Открыть все прогнозы →', lp_predict_cta2: 'Токенизированные акции',
      gtm_cancel: 'Отмена', gtm_demo_bal: 'Баланс:', gtm_buy_shares: 'Купить шансы',
      px_bet_title: 'Ставка:', px_close: 'Закрыть', px_sell_bet: 'Продать',
      px_empty_bets: 'Пока нет ставок. Выбери исход выше, чтобы сделать ставку.',
      px_empty_stocks: 'Пока нет позиций. Купи xStock выше — токены появятся здесь и в Кошельке.',
      px_pos_closed: 'Позиция закрыта', px_market_closed: 'Рынок закрыт — ставки недоступны.', px_bet_sold: 'Ставка продана (−5% комиссия)',
      px_enter_amount: 'Введите сумму', px_insufficient: 'Недостаточно средств',
      px_now: 'сейчас', px_price_unavail: 'Цена недоступна',
      px_prob_line: 'Цена {n}¢ = вероятность {n}%.',
      px_payout_line: 'Получишь ~{sh} контрактов · макс. выплата ~{pay}, если исход сыграет.',
      px_load_more: 'Показать ещё',
      px_pm_live_hint: 'Живой ордер на Polygon · подпись в твоём кошельке.',
      px_pm_order_ok: 'Ордер отправлен',
      px_pm_need_builder: 'На сервере нужен GROM_POLYMARKET_BUILDER_CODE для live-ставок',
      px_pm_need_builder_short: 'builder выкл.',
      px_pm_no_token: 'не торгуется',
      px_pm_loading: 'загрузка…',
      px_pm_demo_hint: 'Только превью · у этого исхода нет live-токена ордербука.',
      px_pm_wrong_chain: 'Сеть: {n} · ставки только на Polygon',
      px_pm_bal_here: 'Здесь',
      px_pm_bal_poly: 'На Polygon',
      px_pm_bridge: 'Bridge USDC → Polygon',
      px_pm_bridge_topup: 'Докинуть USDC на Polygon',
      px_pm_bridging: 'Бридж…',
      px_pm_bridge_ok: 'Бридж отправлен — подожди 1–5 мин, потом ставь',
      px_pm_already_poly: 'Уже на Polygon',
      px_pm_open_swap: 'Открыть своп → Polygon',
      px_pm_insufficient_usdc: 'Недостаточно USDC на Polygon',
      px_pm_insufficient_liq: 'Недостаточно ликвидности',
      px_pm_fee_line: 'Комиссия GROM {pct}% ({fee})',
      px_pm_payout_fee: 'Получишь ~{sh} контрактов · макс. выплата ~{pay}',
      px_pm_min_stake: 'Минимум $1',
      px_pm_mode_live: 'Live · Polygon',
      px_empty_bets_live: 'Пока нет открытых позиций. Сделай live-ставку выше.',
      px_pos_unavailable: 'Не удалось загрузить позиции. Попробуй через минуту.',
      px_open: 'Открыть',
      px_connect_wallet: 'Подключи кошелёк для торговли',
      px_swap_fail: 'Сделка не удалась'
    },
    en: {
      ref_new_title: "Good things are better shared.",
      ref_new_sub: "Invite friends to GROM. Your link, your community.",
      ref_new_share: "Share invitation",
      ref_new_rewards: "Invite tracking is active. Rewards and payouts have not launched.",
      ref_new_details: "How invitations work",
      ref_new_poster: "Your next move starts in your wallet.",
      ref_new_join: "Join me on GROM",
      ref_new_save: "Save card",
      ref_new_more: "More…",
      ref_steps_title: "How it works",
      ref_step1_t: "Share your link",
      ref_step1_p: "Send your link or code to a friend — in Telegram, X or wherever you chat.",
      ref_step2_t: "Your friend connects a wallet",
      ref_step2_p: "A new wallet is linked to you the first time it signs in through your link.",
      ref_step3_t: "The invite is counted",
      ref_step3_p: "Track your invites in the stats below. Rewards have not launched yet.",
      ref_art_caption: "Your network on GROM",
      ref_card_title: "Invite friends",
      ref_card_live: "Tracking on",
      ref_share_via: "Share via",
      ref_overview: "Overview",
      ref_rules_title: "Rules",

      px_pm_funding_help: "How to fund predictions",
      px_pm_refresh_help: "Check balance only reads your wallet balance; it does not transfer funds or require a signature.",
      px_pm_live_bal: "Prediction balance · pUSD · Polygon",
      px_poly_bal: "pUSD · Polygon",
      px_cat_us_election: "US elections",
      px_pm_fund_poly: "Get pUSD via swap",
      px_pm_swap_hint: "Receive pUSD on Polygon, then return to your prediction.",
      px_pm_need_poly_funds: "Insufficient pUSD. Fund your prediction balance.",
      px_pm_conversion_hint: "Predictions use pUSD on Polygon. Swap directly into pUSD when a route is available, or convert existing USDC.e (bridged USDC) here. If a direct route is unavailable, swap into USDC.e first and then convert. You confirm each transaction; POL pays Polygon network fees.",
      px_pm_refresh: "Check balance",
      px_pm_pending: "Previous request is still being checked.",
      px_pm_tx_hash: "Transaction hash from wallet activity (0x…)",
      px_pm_recover: "Check previous request",
      px_pm_rejected: "I rejected the wallet request",
      px_pm_recover_wallet: "If the transaction was sent, paste its hash from wallet activity. If you rejected the request, confirm that below.",
      px_pm_recover_hint: "Check the existing request without submitting it again. Wallet authorization may be needed to read the order.",
      px_pm_unfilled: "The request was not executed. Check your balance and positions.",
      px_pm_reconciled: "Request status updated. Check your balance and positions.",
      px_pm_rejected_confirm: "Only continue if you rejected the request in your wallet and no transaction was sent. This clears the local waiting status; it does not cancel a transaction.",
      px_pm_balance_unavailable: "Balance could not be refreshed. Try again.",
      px_pm_converted: "Conversion confirmed",
      px_pm_fund_hint: "Fund from another network: swap to USDC.e on Polygon, then convert to pUSD.",
      px_pm_fund_hint_empty: "Trading requires pUSD on Polygon. Fund through swap and conversion.",
      nav_predict: 'Predictions', nav_xstocks: 'Stocks', nav_packs: 'Gacha',
      pg_predict_bc: 'Predictions', pg_xstocks_bc: 'Stocks',
      pg_predict_title: 'Prediction markets', pg_predict_sub: '',
      pg_xstocks_title: 'Tokenized stocks',
      px_stock_title: 'Stocks',
      px_stock_intro: 'Tokenized stocks and ETFs. Trade from your wallet.',
      pg_xstocks_sub: 'Real S&P 500 / NASDAQ stocks tokenized on-chain. Live price · non-custodial swaps.',
      px_demo_bal: 'Balance', px_vol_24h: '24h volume', px_markets_n: 'Markets', px_tickers: 'Tickers', px_trading: 'Trading',
      px_search_predict: 'Search markets…', px_search_stocks: 'Search ticker…',
      px_my_bets: 'My bets', px_my_positions: 'My positions',
      px_yes: 'Yes', px_no: 'No', px_draw: 'Draw', px_chance: 'chance', px_vol: 'Vol', px_outcome: 'Outcome', px_buy: 'Buy', px_sell: 'Sell',
      px_cat_all: 'All', px_cat_sport: 'Sports', px_cat_crypto: 'Crypto', px_cat_esports: 'Esports',
      px_cat_politics: 'Politics', px_cat_culture: 'Culture', px_cat_finance: 'Finance', px_cat_economy: 'Economy',
      px_scat_all: 'All', px_scat_tech: 'Technology', px_scat_finance: 'Finance', px_scat_etf: 'ETF',
      px_scat_auto: 'Auto', px_scat_consumer: 'Consumer', px_scat_crypto: 'Crypto sector',
      px_scat_energy: 'Energy', px_scat_health: 'Healthcare',
      px_col_ticker: 'Ticker', px_col_price: 'Price', px_col_chg: '24h %', px_col_vol: '24h vol', px_col_mc: 'Market cap',
      px_reference_price: "Indicative price",
      px_reference_help: "Indicative price per share. The final trade price is calculated for your amount.",
      px_buy_quote_help: 'Average purchase price from the available route. The trade dialog recalculates for your amount; network gas is separate.',
      px_buy_quote_unavailable: 'No executable buy quote is available right now.',
      px_none: 'Nothing found for this filter 🔍', px_none_stocks: 'Nothing found 🔍',
      px_foot_predict: 'Live probabilities · GROM fee {pct}% · settle via oracle after outcome resolution.',
      px_foot_xstocks: 'Pay with USDC or USDT. The route shows the receive network and fee. You confirm each trade in your wallet.',
      px_stable_balance: 'USDC + USDT · across networks',
      px_balance_loading: 'Loading available USDC and USDT…',
      px_pay_with: 'Pay with',
      px_select_payment: 'No available USDC or USDT. Check your wallet balance.',
      px_insufficient_payment: 'Insufficient selected token on this network.',
      px_insufficient_token: 'Insufficient {token}',
      px_available_payment: 'Available:',
      px_no_stables: 'No USDC / USDT',
      px_trade_unavailable: 'Trade unavailable',
      px_unfavorable_rate: 'Unfavorable rate',
      px_quote_value_gap: 'At the reference price, the received tokens are worth about {n}% less than the payment. Trade blocked. Refresh the quote or change the amount.',
      px_retry_quote: 'Refresh quote',
      px_retry_wait: 'Retry in {seconds}s',
      px_reference_unavailable: 'Price unavailable',
      px_reference_price_missing: 'The independent share price is temporarily unavailable. Refresh the quote to check again.',
      px_payment_separate: 'Each purchase uses one token on one network. Gas is paid separately.',
      px_no_payment_route: 'No route for this token and network. Choose another payment account or amount.',
      px_my_usdt: 'My USDT balance', px_connect_for_bal: 'Connect wallet', px_connect_for_pos: 'Connect wallet to see positions',
      px_quoting: 'Fetching route…', px_quote_fail: 'No EVM DEX liquidity. Paste a Solana receive address (Trust / any Sol wallet) or try another ticker.',
      px_need_phantom: 'xStocks liquidity is on Solana. Pay with EVM USDC/USDT via LiFi — paste your Solana receive address (Trust or any Sol wallet).',
      px_need_sol_bridge: 'xStocks liquidity is on Solana. Pay with EVM USDC/USDT via LiFi — paste your Solana receive address (Trust or any Sol wallet).',
      px_sol_dest_lbl: 'Solana receive address (xStock lands here)',
      px_sol_phantom: 'Phantom',
      px_sol_bridge_hint: 'Pay with EVM USDC/USDT (any chain) via LiFi → Solana. Paste an address from Trust / any Sol wallet.',
      px_sol_dest_need: 'Enter a Solana address — xStock arrives there via LiFi.',
      px_sol_set_dest: 'Set Solana address',
      px_connect_phantom: 'Connect Phantom',
      px_my_stables: 'Available to pay (USDT/USDC)',
      px_xs_use_any: 'Or use USDC on another chain via LiFi bridge (set Solana address above).',
      px_impact: 'impact',
      px_impact_blocked: 'Trade blocked — insufficient liquidity',
      px_impact_block_msg: 'Insufficient liquidity: you get ≈{out} for {inn}. Trade blocked.',
      px_impact_loss_block: 'Insufficient liquidity: you lose {n}%',
      px_impact_loss_warn: 'High impact: you lose ~{n}%',
      px_no_liq: 'No liquidity',
      px_no_liq_hint: 'No viable DEX route / impact >5%',
      px_liq_check: 'Checking…',
      px_exec_price: 'Execution',
      px_stock_price: 'Stock price',
      px_fee_grom: 'GROM fee',
      px_insufficient_usdt: 'Insufficient USDT', px_signing: 'Confirm in wallet…', px_bought: 'Bought', px_sold: 'Sold',
      px_soon: 'Soon', px_switch_chain: 'Switch to', px_to_buy: 'to buy',
      px_live: 'LIVE',
      px_view_all: 'All markets', px_view_live: 'Live calendar',
      px_cal_today: 'Today', px_cal_tomorrow: 'Tomorrow', px_cal_later: 'Later',
      px_cal_empty: 'Loading live events…',
      dash_px_title: 'Prediction markets', dash_px_sub: 'Live probabilities of real events — sports, crypto, politics.',
      dash_px_link: 'All markets →',
      dash_banner_px_eyebrow: 'PREDICTION MARKETS', dash_banner_px_h: 'Sports · Crypto · Politics',
      dash_banner_px_p: 'Live probabilities on real-world outcomes. Sports, crypto, politics.',
      dash_banner_px_cta: 'Open predictions →',
      qa_predict_t: 'Prediction markets', qa_predict_d: 'Live probabilities on real events',
      lp_predict_eyebrow: '🎯 Live · Prediction markets', lp_predict_h2: 'Prediction markets',
      lp_predict_sub: 'Trade sports, crypto, politics and macro outcomes. Contract price = outcome probability.',
      lp_predict_cta1: 'Open all predictions →', lp_predict_cta2: 'Tokenized stocks',
      gtm_cancel: 'Cancel', gtm_demo_bal: 'Balance:', gtm_buy_shares: 'Buy shares',
      px_bet_title: 'Bet:', px_close: 'Close', px_sell_bet: 'Sell',
      px_empty_bets: 'No bets yet. Pick an outcome above to place a bet.',
      px_empty_stocks: 'No positions yet. Buy an xStock above — tokens show up here and in Wallet.',
      px_pos_closed: 'Position closed', px_market_closed: 'Market closed — betting is no longer available.', px_bet_sold: 'Bet sold (−5% fee)',
      px_enter_amount: 'Enter amount', px_insufficient: 'Insufficient balance',
      px_now: 'now', px_price_unavail: 'Price unavailable',
      px_prob_line: 'Price {n}¢ = probability {n}%.',
      px_payout_line: 'You get ~{sh} shares · max payout ~{pay} if outcome wins.',
      px_load_more: 'Load more',
      px_pm_live_hint: 'Live order on Polygon · signed in your wallet.',
      px_pm_order_ok: 'Order submitted',
      px_pm_need_builder: 'Set GROM_POLYMARKET_BUILDER_CODE on the server to enable live orders',
      px_pm_need_builder_short: 'builder off',
      px_pm_no_token: 'not tradeable',
      px_pm_loading: 'loading…',
      px_pm_demo_hint: 'Preview only · this outcome has no live order book token.',
      px_pm_wrong_chain: 'Network: {n} · stakes need Polygon',
      px_pm_bal_here: 'Here',
      px_pm_bal_poly: 'On Polygon',
      px_pm_bridge: 'Bridge USDC → Polygon',
      px_pm_bridge_topup: 'Bridge more USDC → Polygon',
      px_pm_bridging: 'Bridging…',
      px_pm_bridge_ok: 'Bridge sent — wait 1–5 min, then place bet',
      px_pm_already_poly: 'Already on Polygon',
      px_pm_open_swap: 'Open Swap → Polygon',
      px_pm_insufficient_usdc: 'Insufficient USDC on Polygon',
      px_pm_insufficient_liq: 'Insufficient liquidity',
      px_pm_fee_line: 'GROM fee {pct}% ({fee})',
      px_pm_payout_fee: 'You get ~{sh} shares · max payout ~{pay}',
      px_pm_min_stake: 'Minimum $1',
      px_pm_mode_live: 'Live · Polygon',
      px_empty_bets_live: 'No open positions yet. Place a live bet above.',
      px_pos_unavailable: "Couldn't load your positions right now. Try again in a minute.",
      px_open: 'Open',
      px_connect_wallet: 'Connect wallet to trade',
      px_swap_fail: 'Trade failed'
    },
    es: {
      landing_kicker: 'DEFI HUB', landing_logo_img_alt: 'GROM DeFi Hub', landing_title: 'Opera más inteligente. Opera con GROM.',
      landing_lead: 'DEX no custodial. Swap cross-chain con meta-agregador. Tus claves, tus firmas.',
      landing_cta_trade: 'Empezar a operar', landing_cta_demo: 'Cuenta demo',
      feat1_title: 'SPOT', feat1_desc: "Comparamos las rutas disponibles. Firma en tu billetera y liquida en la cadena.",
      feat2_title: 'MERCADOS DE PREDICCIÓN', feat2_desc: 'Expiraciones cortas y pagos hasta 92%.',
      feat3_title: 'ALMACENAMIENTO EN FRÍO', feat3_desc: 'Hasta 95% de fondos en cold wallets multisig.',
      feat4_title: 'ANÁLISIS PRO', feat4_desc: 'Indicadores, libro de órdenes y señales en un solo desk.',
      dash_bc: 'Panel', dash_title: 'Buenos días, trader', dash_sub: 'Resumen de tu cartera y lista de seguimiento.',
      dash_welcome_h: 'Bienvenido a GROM DeFi Hub', dash_welcome_p: 'Spot, opciones binarias y DeFi — desde una sola billetera no custodial.',


      pg_spot_title: 'BTC/USDT', pg_spot_sub: 'Libro de órdenes y velas en vivo — Binance, Kraken y Coinbase con failover automático.',
      pg_markets_title: 'Todos los mercados', pg_markets_sub: 'Mercados Hyperliquid en vivo — las mismas parejas que Trade.',
      pg_wallet_title: 'Tu portafolio', pg_wallet_sub: 'Los saldos de trading permiten ejecución instantánea en Spot y Futures. Swaps y retiros on-chain usan tu billetera conectada.',
      pg_history_title: 'Historial de operaciones', pg_history_sub: 'Todas las operaciones, depósitos y retiros en GROM.',
      pg_futures_bc: 'Futuros', pg_futures_title: 'Futuros con margen USDT', pg_futures_sub: 'Margen aislado y cruzado, profundidad agregada, salidas bracket / OCO — mismo motor de riesgo que Spot.',
      fut_pos_title: 'Posiciones abiertas', fut_pos_empty: 'Sin contratos abiertos — define tamaño desde la escalera o Quick long / short.',
      fut_ladder_title: 'Escalera rápida', fut_btn_long: 'Long rápido', fut_btn_short: 'Short rápido',
      pg_referral_bc: 'Programa de referidos', pg_referral_title: 'Programa de referidos inactivo', pg_referral_sub: 'Publicaremos las condiciones antes de activar el seguimiento y los pagos.',
      ref_link_title: 'Tu enlace', ref_copy: 'Copiar', ref_stat_inv: 'Invitados', ref_stat_vol: 'Su volumen (30d)', ref_stat_earn: 'Tus rebates',
      pg_help_bc: 'Ayuda', pg_help_title: 'Ayuda y soporte', pg_help_sub: 'Cómo usar el hub DEX: swap, perps, predicciones, acciones — y contacto con el equipo.',
      help_card_wallet_t: 'Billetera = cuenta', help_card_wallet_d: 'GROM no es custodial: sin depósitos en exchange ni colas de retiro. Los fondos quedan en tu billetera; las operaciones se liquidan on-chain.', help_card_wallet_f: 'Self-custody · on-chain',
      help_card_markets_t: 'Cuatro mercados, una billetera', help_card_markets_d: "Swap, Spot y perpetuos, predicciones y acciones tokenizadas — desde una billetera conectada.",
      help_card_support_t: 'Soporte', help_card_support_d: 'Escribe por Telegram o email. Incluye producto, dirección, hora UTC y tx hash.',
      help_qa_dash: 'Abrir panel', help_qa_tg: 'Telegram', help_qa_tg_d: 'Canal oficial', help_qa_email: 'Email', help_qa_contact: 'Cómo contactar', help_qa_contact_d: 'FAQ abajo',
      help_faq_title: 'Preguntas frecuentes', help_faq_sub: 'DEX',
      help_faq_cust_q: '¿GROM es custodial?', help_faq_cust_a: 'No. Es un hub DEX non-custodial. Los swaps van por agregadores a tu billetera. El margen de perps está en Hyperliquid. Predicciones y acciones también a tu dirección.',
      help_faq_do_q: '¿Qué puedo hacer?', help_faq_do_a: "<strong>Swap</strong> — rutas disponibles entre tokens y redes.<br><strong>Trade</strong> — Spot y perpetuos de Hyperliquid; el apalancamiento depende del mercado.<br><strong>Predicciones</strong> — opera con resultados de eventos.<br><strong>Acciones</strong> — xStocks tokenizadas.",
      help_faq_swap_q: '¿Cómo funciona el swap?', help_faq_swap_a: 'Conecta la billetera, elige tokens, compara cotizaciones y firma. Los tokens llegan a tu dirección.',
      help_faq_funds_q: '¿Cómo añadir fondos?', help_faq_funds_a: 'Envía crypto a tu billetera o compra vía on-ramp (your wallet). No hay depósito «en GROM».',
      help_faq_fee_q: '¿Qué comisiones hay?', help_faq_fee_a: 'Swap: fee de routing + gas. Hyperliquid, Predict y xStocks tienen sus propias fees. No hay order book CEX.',
      help_faq_kyc_q: '¿Necesito KYC?', help_faq_kyc_a: 'No para operar con billetera. Los on-ramps fiat pueden pedir verificación. Algunas regiones pueden estar restringidas.',
      help_faq_contact_q: '¿Cómo contactar a una persona?', help_faq_contact_a: 'Email support.grom@gmail.com o Telegram t.me/Grom_DeFi. Incluye producto, dirección, UTC, tx hash y capturas.',
      help_legal_title: 'Legal y riesgos', help_legal_sub: 'Resumen',
      help_legal_risk_q: 'Trading responsable', help_legal_risk_a: 'Perps, predicciones y acciones tokenizadas implican riesgo de pérdida, incluida liquidación. Opera solo con lo que puedas perder.',
      help_legal_terms_q: 'Términos de uso', help_legal_terms_a: 'Al usar GROM aceptas reglas de elegibilidad, regiones y liquidación on-chain. Venues y bridges de terceros son bajo tu riesgo.',
      help_legal_priv_q: 'Privacidad', help_legal_priv_a: 'Podemos procesar dirección de billetera y datos de sesión. No pedimos documentos para el uso DEX básico.',
      nav_predict: 'Predicciones', nav_xstocks: 'Acciones', nav_packs: 'Gacha',
      pg_predict_bc: 'Predicciones', pg_xstocks_bc: 'Acciones',
      pg_predict_title: 'Mercados de predicción', pg_predict_sub: 'Opera resultados de eventos reales — deportes, cripto, esports, política, cultura, finanzas y economía. Precio del contrato = probabilidad del resultado.',
      pg_xstocks_title: 'Acciones tokenizadas',
      px_stock_title: 'Acciones',
      px_stock_intro: 'Acciones y ETF tokenizados. Opera desde tu cartera.',
      pg_xstocks_sub: 'Acciones reales S&P 500 / NASDAQ tokenizadas on-chain (Backed). Precio en vivo · swaps non-custodial.',
      px_demo_bal: 'Saldo', px_vol_24h: 'Volumen 24h', px_markets_n: 'Mercados', px_tickers: 'Tickers', px_trading: 'Trading',
      px_search_predict: 'Buscar mercados…', px_search_stocks: 'Buscar ticker…',
      px_my_bets: 'Mis apuestas', px_my_positions: 'Mis posiciones',
      px_yes: 'Sí', px_no: 'No', px_draw: 'Empate', px_chance: 'prob.', px_vol: 'Vol', px_outcome: 'Resultado', px_buy: 'Comprar', px_sell: 'Vender',
      px_cat_all: 'Todos', px_cat_sport: 'Deportes', px_cat_crypto: 'Cripto', px_cat_esports: 'Esports',
      px_cat_politics: 'Política', px_cat_culture: 'Cultura', px_cat_finance: 'Finanzas', px_cat_economy: 'Economía',
      px_scat_all: 'Todos', px_scat_tech: 'Tecnología', px_scat_finance: 'Finanzas', px_scat_etf: 'ETF',
      px_scat_auto: 'Auto', px_scat_consumer: 'Consumo', px_scat_crypto: 'Sector cripto',
      px_scat_energy: 'Energía', px_scat_health: 'Salud',
      px_col_ticker: 'Ticker', px_col_price: 'Precio', px_col_chg: '24h %', px_col_vol: 'Vol. 24h', px_col_mc: 'Cap. de mercado',
      px_reference_price: "Precio orientativo",
      px_reference_help: "Precio de referencia por acción. El precio final se calcula para tu importe.",
      px_buy_quote_help: 'Precio medio de compra según la ruta disponible. El diálogo recalcula la cotización según el importe; el gas de red se paga aparte.',
      px_buy_quote_unavailable: 'No hay una cotización de compra ejecutable disponible ahora.',
      px_none: 'Nada encontrado con este filtro 🔍', px_none_stocks: 'Nada encontrado 🔍',
 px_foot_predict: 'Probabilidades en vivo · comisión GROM {pct}% · liquidación vía oracle (Chainlink / UMA).',
      px_foot_xstocks: 'Swaps reales on-chain de Backed xStocks vía LiFi · comisión 0.20% · non-custodial.',
      px_live: 'LIVE',
      px_view_all: 'Todos los mercados', px_view_live: 'Calendario live',
      px_cal_today: 'Hoy', px_cal_tomorrow: 'Mañana', px_cal_later: 'Más tarde',
 px_cal_empty: 'Cargando eventos live …',
      dash_px_title: 'Mercados de predicción', dash_px_sub: 'Probabilidades en vivo de eventos reales — deportes, cripto, política.',
      dash_px_link: 'Todos los mercados →',
      dash_banner_px_eyebrow: 'MERCADOS DE PREDICCIÓN', dash_banner_px_h: 'Deportes · Cripto · Política',
 dash_banner_px_p: 'Probabilidades en vivo . Apuesta en resultados reales.',
      dash_banner_px_cta: 'Abrir predicciones →',
 qa_predict_t: 'Mercados de predicción', qa_predict_d: 'Probabilidades en vivo',
 lp_predict_eyebrow: '🎯 Live · Prediction markets', lp_predict_h2: 'Mercados de predicción',
      lp_predict_sub: 'Opera resultados de deportes, cripto, política y economía. Precio del contrato = probabilidad.',
      lp_predict_cta1: 'Abrir todas las predicciones →', lp_predict_cta2: 'Acciones tokenizadas',
      gtm_cancel: 'Cancelar', gtm_demo_bal: 'Saldo:', gtm_buy_shares: 'Comprar probabilidades',
      px_bet_title: 'Apuesta:', px_close: 'Cerrar', px_sell_bet: 'Vender',
      px_empty_bets: 'Sin apuestas aún. Elige un resultado arriba para apostar.',
      px_empty_stocks: 'Sin posiciones aún. Compra un xStock arriba — aparece aquí y en Wallet.',
      px_pos_closed: 'Posición cerrada', px_market_closed: 'Mercado cerrado: ya no se pueden hacer apuestas.', px_bet_sold: 'Apuesta vendida (−5% comisión)',
      px_enter_amount: 'Introduce importe', px_insufficient: 'Saldo insuficiente',
      px_now: 'ahora', px_price_unavail: 'Precio no disponible',
      px_prob_line: 'Precio {n}¢ = probabilidad {n}%.',
      px_payout_line: 'Recibirás {sh} contratos · pago máx. {pay}, si el resultado gana.',
      px_load_more: 'Cargar más'
    },
    ar: {
      landing_kicker: 'DEFI HUB', landing_logo_img_alt: 'GROM DeFi Hub', landing_title: 'تداول بذكاء. تداول مع GROM.',
      landing_lead: 'DEX غير وصائي. مبادلة عبر السلاسل بمجمّع مسارات. مفاتيحك وتوقيعاتك.',
      landing_cta_trade: 'ابدأ التداول', landing_cta_demo: 'حساب تجريبي',
      feat1_title: 'سبوت', feat1_desc: "نقارن المسارات المتاحة. وقّع في محفظتك لتتم التسوية على السلسلة.",
      feat2_title: 'أسواق التنبؤ', feat2_desc: 'انتهاءات قصيرة وعوائد حتى 92%.',
      feat3_title: 'تخزين بارد', feat3_desc: 'حتى 95% من الأموال في محافظ باردة متعددة التوقيع.',
      feat4_title: 'تحليلات احترافية', feat4_desc: 'مؤشرات ودفتر أوامر وإشارات في منصة واحدة.',
      dash_bc: 'لوحة التحكم', dash_title: 'صباح الخير أيها المتداول', dash_sub: 'ملخص محفظتك وقائمة المتابعة.',
      dash_welcome_h: 'مرحبًا بك في GROM DeFi Hub', dash_welcome_p: 'سبوت وأسواق التنبؤ وDeFi — من محفظة واحدة غير حفظية.',


      pg_spot_title: 'BTC/USDT', pg_spot_sub: 'دفتر أوامر وشموع مباشرة — Binance وKraken وCoinbase مع تبديل تلقائي.',
      pg_markets_title: 'كل الأسواق', pg_markets_sub: 'أسواق Hyperliquid المباشرة — نفس أزواج Trade.',
      pg_wallet_title: 'محفظتك الاستثمارية', pg_wallet_sub: 'أرصدة التداول للتنفيذ الفوري في Spot و Futures. المبادلات والسحوبات على السلسلة عبر محفظتك.',
      pg_history_title: 'سجل الصفقات', pg_history_sub: 'كل الصفقات والإيداعات والسحوبات على GROM.',
      pg_futures_bc: 'العقود الآجلة', pg_futures_title: 'عقود آجلة بهامش USDT', pg_futures_sub: 'هامش معزول أو متقاطع، عمق مجمّع، مخارج bracket / OCO — نفس محرك المخاطر كالسبوت.',
      fut_pos_title: 'مراكز مفتوحة', fut_pos_empty: 'لا عقود مفتوحة — حدّد الحجم من السلم أو Quick long / short.',
      fut_ladder_title: 'سلم سريع', fut_btn_long: 'Long سريع', fut_btn_short: 'Short سريع',
      pg_referral_bc: 'برنامج الإحالة', pg_referral_title: 'برنامج الإحالة غير نشط', pg_referral_sub: 'سنعلن الشروط قبل تفعيل التتبع والمدفوعات.',
      ref_link_title: 'رابطك', ref_copy: 'نسخ', ref_stat_inv: 'مدعوون', ref_stat_vol: 'حجمهم (30ي)', ref_stat_earn: 'rebates الخاصة بك',
      pg_help_bc: 'المساعدة', pg_help_title: 'المساعدة والدعم', pg_help_sub: 'كيفية استخدام مركز DEX: المبادلة والعقود والتنبؤات والأسهم — والتواصل مع الفريق.',
      help_card_wallet_t: 'المحفظة = الحساب', help_card_wallet_d: 'GROM غير وصائية: لا ودائع في المنصة ولا طوابير سحب. الأموال في محفظتك والصفقات على السلسلة.', help_card_wallet_f: 'Self-custody · on-chain',
      help_card_markets_t: 'أربعة أسواق، محفظة واحدة', help_card_markets_d: "مبادلة وتداول فوري وعقود دائمة وتنبؤات وأسهم مرمّزة — من محفظة متصلة واحدة.",
      help_card_support_t: 'الدعم', help_card_support_d: 'راسلنا عبر تيليجرام أو البريد. اذكر المنتج والعنوان ووقت UTC و tx hash.',
      help_qa_dash: 'فتح اللوحة', help_qa_tg: 'Telegram', help_qa_tg_d: 'القناة الرسمية', help_qa_email: 'البريد', help_qa_contact: 'كيفية التواصل', help_qa_contact_d: 'الأسئلة أدناه',
      help_faq_title: 'أسئلة شائعة', help_faq_sub: 'DEX',
      help_faq_cust_q: 'هل GROM وصائية؟', help_faq_cust_a: 'لا. مركز DEX غير وصائي. المبادلات عبر مجمّعات إلى محفظتك. هامش العقود على Hyperliquid.',
      help_faq_do_q: 'ماذا يمكنني أن أفعل؟', help_faq_do_a: "<strong>مبادلة</strong> — المسارات المتاحة بين التوكنات والشبكات.<br><strong>Trade</strong> — التداول الفوري والعقود الدائمة على Hyperliquid؛ الرافعة حسب السوق.<br><strong>تنبؤات</strong> — تداول نتائج الأحداث.<br><strong>أسهم</strong> — xStocks مرمّزة.",
      help_faq_swap_q: 'كيف تعمل المبادلة؟', help_faq_swap_a: 'اربط المحفظة واختر التوكنات وقارن العروض ووقّع. التوكنات تصل إلى عنوانك.',
      help_faq_funds_q: 'كيف أضيف أموالاً؟', help_faq_funds_a: 'أرسل عملات إلى محفظتك أو اشترِ عبر on-ramp. لا يوجد إيداع «في GROM».',
      help_faq_fee_q: 'ما الرسوم؟', help_faq_fee_a: 'المبادلة: رسوم التوجيه + الغاز. للمنصات الأخرى رسومها. لا يوجد دفتر أوامر CEX.',
      help_faq_kyc_q: 'هل أحتاج KYC؟', help_faq_kyc_a: 'لا للتداول بالمحفظة. قد تطلب بوابات الدفع تحققًا. بعض المناطق قد تكون مقيدة.',
      help_faq_contact_q: 'كيف أتواصل مع شخص؟', help_faq_contact_a: 'البريد support.grom@gmail.com أو تيليجرام t.me/Grom_DeFi.',
      help_legal_title: 'القانون والمخاطر', help_legal_sub: 'مختصر',
      help_legal_risk_q: 'تداول مسؤول', help_legal_risk_a: 'العقود والتنبؤات والأسهم تحمل مخاطر خسارة. تداول فقط بما تستطيع خسارته.',
      help_legal_terms_q: 'شروط الاستخدام', help_legal_terms_a: 'باستخدام GROM تقبل قواعد الأهلية والمناطق والتسوية على السلسلة.',
      help_legal_priv_q: 'الخصوصية', help_legal_priv_a: 'قد نعالج عنوان المحفظة وبيانات الجلسة. لا نطلب وثائق للهوية لاستخدام DEX الأساسي.',
      nav_predict: 'التوقعات', nav_xstocks: 'الأسهم', nav_packs: 'Gacha',
      pg_predict_bc: 'التوقعات', pg_xstocks_bc: 'الأسهم',
      pg_predict_title: 'أسواق التوقعات', pg_predict_sub: 'تداول نتائج أحداث حقيقية — رياضة وكريبتو ورياضات إلكترونية وسياسة وثقافة ومالية واقتصاد. سعر العقد = احتمال النتيجة.',
      pg_xstocks_title: 'أسهم مُرمّزة',
      px_stock_title: 'الأسهم',
      px_stock_intro: 'أسهم وصناديق ETF مُرمّزة. تداول من محفظتك.',
      pg_xstocks_sub: 'أسهم S&P 500 / NASDAQ مُرمّزة on-chain (Backed). سعر مباشر · مقايضات غير وصائية.',
      px_demo_bal: 'الرصيد', px_vol_24h: 'حجم 24س', px_markets_n: 'أسواق', px_tickers: 'Tickers', px_trading: 'تداول',
      px_search_predict: 'بحث في الأسواق…', px_search_stocks: 'بحث ticker…',
      px_my_bets: 'رهاناتي', px_my_positions: 'مراكزي',
      px_yes: 'نعم', px_no: 'لا', px_draw: 'تعادل', px_chance: 'فرصة', px_vol: 'حجم', px_outcome: 'نتيجة', px_buy: 'شراء', px_sell: 'بيع',
      px_cat_all: 'الكل', px_cat_sport: 'رياضة', px_cat_crypto: 'كريبتو', px_cat_esports: 'رياضات إلكترونية',
      px_cat_politics: 'سياسة', px_cat_culture: 'ثقافة', px_cat_finance: 'مالية', px_cat_economy: 'اقتصاد',
      px_scat_all: 'الكل', px_scat_tech: 'تكنولوجيا', px_scat_finance: 'مالية', px_scat_etf: 'ETF',
      px_scat_auto: 'سيارات', px_scat_consumer: 'استهلاك', px_scat_crypto: 'قطاع كريبتو',
      px_scat_energy: 'طاقة', px_scat_health: 'صحة',
      px_col_ticker: 'Ticker', px_col_price: 'السعر', px_col_chg: '24س %', px_col_vol: 'حجم 24س', px_col_mc: 'القيمة السوقية',
      px_reference_price: "سعر إرشادي",
      px_reference_help: "سعر إرشادي للسهم. يُحسب سعر الصفقة النهائي للمبلغ الذي تختاره.",
      px_buy_quote_help: 'متوسط سعر الشراء حسب المسار المتاح. يعيد مربع التداول حساب السعر للمبلغ الذي تدخله؛ رسوم الشبكة منفصلة.',
      px_buy_quote_unavailable: 'لا يتوفر الآن عرض شراء قابل للتنفيذ.',
      px_none: 'لا نتائج لهذا الفلتر 🔍', px_none_stocks: 'لا نتائج 🔍',
 px_foot_predict: 'احتمالات مباشرة · رسوم GROM {pct}% · تسوية عبر oracle (Chainlink / UMA).',
      px_foot_xstocks: 'مقايضات Backed xStocks الحقيقية عبر LiFi · عمولة 0.20% · غير وصائية.',
      px_live: 'LIVE',
      px_view_all: 'كل الأسواق', px_view_live: 'تقويم مباشر',
      px_cal_today: 'اليوم', px_cal_tomorrow: 'غدًا', px_cal_later: 'لاحقًا',
 px_cal_empty: 'جاري تحميل أحداث المباشرة…',
      dash_px_title: 'أسواق التوقعات', dash_px_sub: 'احتمالات مباشرة لأحداث حقيقية — رياضة وكريبتو وسياسة.',
      dash_px_link: 'كل الأسواق →',
      dash_banner_px_eyebrow: 'أسواق التوقعات', dash_banner_px_h: 'رياضة · كريبتو · سياسة',
 dash_banner_px_p: 'احتمالات مباشرة . راهن على نتائج حقيقية.',
      dash_banner_px_cta: 'فتح التوقعات →',
 qa_predict_t: 'أسواق التوقعات', qa_predict_d: 'احتمالات مباشرة',
 lp_predict_eyebrow: '🎯 مباشر', lp_predict_h2: 'أسواق التوقعات',
      lp_predict_sub: 'تداول نتائج الرياضة والكريبتو والسياسة والاقتصاد. سعر العقد = الاحتمال.',
      lp_predict_cta1: 'فتح كل التوقعات →', lp_predict_cta2: 'أسهم مُرمّزة',
      gtm_cancel: 'إلغاء', gtm_demo_bal: 'الرصيد:', gtm_buy_shares: 'شراء احتمالات',
      px_bet_title: 'رهان:', px_close: 'إغلاق', px_sell_bet: 'بيع',
      px_empty_bets: 'لا رهانات بعد. اختر نتيجة أعلاه لوضع رهان.',
      px_empty_stocks: 'لا مراكز بعد. اشترِ xStock أعلاه — يظهر هنا وفي المحفظة.',
      px_pos_closed: 'تم إغلاق المركز', px_market_closed: 'السوق مغلق، ولم يعد الرهان متاحًا.', px_bet_sold: 'تم بيع الرهان (−5% رسوم)',
      px_enter_amount: 'أدخل المبلغ', px_insufficient: 'رصيد غير كافٍ',
      px_now: 'الآن', px_price_unavail: 'السعر غير متاح',
      px_prob_line: 'السعر {n}¢ = احتمال {n}%.',
      px_payout_line: 'ستحصل على {sh} عقود · أقصى دفع {pay} إذا تحقق النتيجة.',
      px_load_more: 'تحميل المزيد'
    },
    zh: {
      landing_kicker: 'DEFI HUB', landing_logo_img_alt: 'GROM DeFi Hub', landing_title: '更聪明地交易。与 GROM 同行。',
      landing_lead: '非托管 DEX。跨链元聚合兑换。密钥在你手中。',
      landing_cta_trade: '开始交易', landing_cta_demo: '模拟账户',
      feat1_title: '现货', feat1_desc: "比较可用路径。在钱包中签名，链上结算。",
      feat2_title: '预测市场', feat2_desc: '短到期，赔付最高 92%。',
      feat3_title: '冷存储', feat3_desc: '最多 95% 资金存放在多签冷钱包。',
      feat4_title: '专业分析', feat4_desc: '指标、订单簿与信号，一屏搞定。',
      dash_bc: '仪表盘', dash_title: '早上好，交易者', dash_sub: '投资组合与自选概览。',
      dash_welcome_h: '欢迎使用 GROM DeFi Hub', dash_welcome_p: '现货、预测市场与 DeFi — 一个非托管钱包搞定。',


      pg_spot_title: 'BTC/USDT', pg_spot_sub: '实时订单簿与K线 — Binance、Kraken、Coinbase 自动切换。',
      pg_markets_title: '全部市场', pg_markets_sub: 'Hyperliquid 实时市场 — 与 Trade 相同的交易对。',
      pg_wallet_title: '你的投资组合', pg_wallet_sub: '交易余额用于即时 Spot、合约与二元成交。链上兑换与提现使用你连接的钱包。',
      pg_history_title: '交易历史', pg_history_sub: 'GROM 上的全部交易、充值与提现。',
      pg_futures_bc: '合约', pg_futures_title: 'USDT 本位合约', pg_futures_sub: '逐仓与全仓、聚合深度、bracket / OCO 出场 — 与现货相同的风控引擎。',
      fut_pos_title: '持仓', fut_pos_empty: '暂无持仓 — 从阶梯设置数量或使用快速做多/做空。',
      fut_ladder_title: '快速阶梯', fut_btn_long: '快速做多', fut_btn_short: '快速做空',
      pg_referral_bc: '推荐计划', pg_referral_title: '推荐计划暂未启用', pg_referral_sub: '启用推荐跟踪和付款前，我们会公布相关条款。',
      ref_link_title: '你的链接', ref_copy: '复制', ref_stat_inv: '已邀请', ref_stat_vol: '他们的成交量(30天)', ref_stat_earn: '你的返佣',
      pg_help_bc: '帮助', pg_help_title: '帮助与支持', pg_help_sub: '如何使用 DEX 中心：兑换、永续、预测、股票 — 以及联系团队。',
      help_card_wallet_t: '钱包 = 账户', help_card_wallet_d: 'GROM 非托管：无交易所充值、无提现队列。资金在你的钱包，交易链上结算。', help_card_wallet_f: 'Self-custody · on-chain',
      help_card_markets_t: '四个市场，一个钱包', help_card_markets_d: "兑换、现货与永续合约、预测及代币化股票 — 一个已连接的钱包即可使用。",
      help_card_support_t: '支持', help_card_support_d: '通过 Telegram 或邮箱联系。请注明产品、钱包地址、UTC 时间与 tx hash。',
      help_qa_dash: '打开仪表盘', help_qa_tg: 'Telegram', help_qa_tg_d: '官方频道', help_qa_email: '邮箱', help_qa_contact: '如何联系', help_qa_contact_d: '下方 FAQ',
      help_faq_title: '常见问题', help_faq_sub: 'DEX',
      help_faq_cust_q: 'GROM 是托管的吗？', help_faq_cust_a: '不是。非托管 DEX 中心。兑换经聚合器直达钱包；永续保证金在 Hyperliquid。',
      help_faq_do_q: '我能做什么？', help_faq_do_a: "<strong>兑换</strong> — 代币与网络之间的可用路径。<br><strong>Trade</strong> — Hyperliquid 现货与永续合约，杠杆取决于市场。<br><strong>预测</strong> — 交易事件结果。<br><strong>股票</strong> — 代币化 xStocks。",
      help_faq_swap_q: '兑换如何工作？', help_faq_swap_a: '连接钱包、选择代币、比较报价并签名。代币到账你的地址。',
      help_faq_funds_q: '如何入金？', help_faq_funds_a: '向自己的钱包转币，或通过 your wallet 法币入金。没有「充值到 GROM」。',
      help_faq_fee_q: '有哪些费用？', help_faq_fee_a: '兑换：路由费 + Gas。Hyperliquid、Predict、xStocks 另有场地费。无 CEX 订单簿。',
      help_faq_kyc_q: '需要 KYC 吗？', help_faq_kyc_a: '钱包交易不需要。法币通道可能自行核验。部分地区可能受限。',
      help_faq_contact_q: '如何联系人工？', help_faq_contact_a: '邮箱 support.grom@gmail.com 或 Telegram t.me/Grom_DeFi。',
      help_legal_title: '法律与风险', help_legal_sub: '简要',
      help_legal_risk_q: '负责任交易', help_legal_risk_a: '永续、预测与代币化股票有亏损风险，包括杠杆清算。只用可承受损失的资金交易。',
      help_legal_terms_q: '使用条款', help_legal_terms_a: '使用 GROM 即表示接受资格、地区与链上结算规则。第三方场所与桥接风险自负。',
      help_legal_priv_q: '隐私', help_legal_priv_a: '可能处理钱包地址与会话数据。核心 DEX 使用不需要身份证件。',
      nav_predict: '预测', nav_xstocks: '股票', nav_packs: 'Gacha',
      pg_predict_bc: '预测', pg_xstocks_bc: '股票',
      pg_predict_title: '预测市场', pg_predict_sub: '交易真实事件结果 — 体育、加密、电竞、政治、文化、金融与宏观。合约价格 = 结果概率。',
      pg_xstocks_title: '代币化股票',
      px_stock_title: '股票',
      px_stock_intro: '代币化股票与 ETF，直接使用你的钱包交易。',
      pg_xstocks_sub: '真实 S&P 500 / NASDAQ 股票的链上代币（Backed）。实时价格 · 非托管兑换。',
      px_demo_bal: '余额', px_vol_24h: '24小时成交量', px_markets_n: '市场数', px_tickers: 'Ticker 数', px_trading: '交易',
      px_search_predict: '搜索市场…', px_search_stocks: '搜索 ticker…',
      px_my_bets: '我的下注', px_my_positions: '我的持仓',
      px_yes: '是', px_no: '否', px_draw: '平局', px_chance: '概率', px_vol: '成交量', px_outcome: '结果', px_buy: '买入', px_sell: '卖出',
      px_cat_all: '全部', px_cat_sport: '体育', px_cat_crypto: '加密', px_cat_esports: '电竞',
      px_cat_politics: '政治', px_cat_culture: '文化', px_cat_finance: '金融', px_cat_economy: '经济',
      px_scat_all: '全部', px_scat_tech: '科技', px_scat_finance: '金融', px_scat_etf: 'ETF',
      px_scat_auto: '汽车', px_scat_consumer: '消费', px_scat_crypto: '加密板块',
      px_scat_energy: '能源', px_scat_health: '医疗',
      px_col_ticker: 'Ticker', px_col_price: '价格', px_col_chg: '24h %', px_col_vol: '24h 量', px_col_mc: '市值',
      px_reference_price: "参考价格",
      px_reference_help: "每股参考价格。最终交易价格根据您的金额计算。",
      px_buy_quote_help: '根据当前可用路线计算的平均买入价格。交易窗口会按输入金额重新计算；网络 Gas 另计。',
      px_buy_quote_unavailable: '当前没有可执行的买入报价。',
      px_none: '此筛选无结果 🔍', px_none_stocks: '未找到 🔍',
 px_foot_predict: '实时概率 · GROM 手续费 {pct}% · 通过 oracle（Chainlink / UMA）结算。',
      px_foot_xstocks: 'Backed xStocks 真实链上兑换（LiFi）· 手续费 0.20% · 非托管。',
      px_live: 'LIVE',
      px_view_all: '全部市场', px_view_live: 'Live 日历',
      px_cal_today: '今天', px_cal_tomorrow: '明天', px_cal_later: '稍后',
 px_cal_empty: '正在加载 实时事件…',
      dash_px_title: '预测市场', dash_px_sub: '真实事件的实时概率 — 体育、加密、政治。',
      dash_px_link: '全部市场 →',
      dash_banner_px_eyebrow: '预测市场', dash_banner_px_h: '体育 · 加密 · 政治',
 dash_banner_px_p: '实时概率。押注真实事件结果。',
      dash_banner_px_cta: '打开预测 →',
 qa_predict_t: '预测市场', qa_predict_d: '实时概率',
 lp_predict_eyebrow: '🎯 实时', lp_predict_h2: '预测市场',
      lp_predict_sub: '交易体育、加密、政治与宏观结果。合约价格 = 概率。',
      lp_predict_cta1: '打开全部预测 →', lp_predict_cta2: '代币化股票',
      gtm_cancel: '取消', gtm_demo_bal: '余额：', gtm_buy_shares: '买入概率',
      px_bet_title: '下注：', px_close: '平仓', px_sell_bet: '卖出',
      px_empty_bets: '暂无下注。在上方选择结果以下注。',
      px_empty_stocks: '暂无持仓。在上方买入 xStock — 将显示在此处和钱包中。',
      px_pos_closed: '持仓已平', px_market_closed: '市场已关闭，无法继续下注。', px_bet_sold: '下注已卖出（−5% 手续费）',
      px_enter_amount: '请输入金额', px_insufficient: '余额不足',
      px_now: '现价', px_price_unavail: '价格不可用',
      px_prob_line: '价格 {n}¢ = 概率 {n}%。',
      px_payout_line: '将获得 {sh} 份合约 · 最高赔付 {pay}，若结果成立。',
      px_load_more: '加载更多'
    },
    hi: {
      landing_kicker: 'DEFI HUB', landing_logo_img_alt: 'GROM DeFi Hub', landing_title: 'समझदारी से ट्रेड करें। GROM के साथ।',
      landing_lead: 'नॉन-कस्टोडियल DEX। क्रॉस-चेन मेटा-एग्रीगेटर स्वैप। आपकी कुंजियाँ।',
      landing_cta_trade: 'ट्रेडिंग शुरू करें', landing_cta_demo: 'डेमो अकाउंट',
      feat1_title: 'SPOT', feat1_desc: "उपलब्ध रूट की तुलना करें। वॉलेट में साइन करें और ऑन-चेन सेटल करें।",
      feat2_title: 'प्रेडिक्शन मार्केट', feat2_desc: 'छोटी एक्सपायरी, 92% तक पेआउट।',
      feat3_title: 'कोल्ड स्टोरेज', feat3_desc: '95% तक फंड मल्टी-सिग कोल्ड वॉलेट में।',
      feat4_title: 'PRO एनालिटिक्स', feat4_desc: 'इंडिकेटर, ऑर्डरबुक और सिग्नल एक डेस्क में।',
      dash_bc: 'डैशबोर्ड', dash_title: 'सुप्रभात, ट्रेडर', dash_sub: 'पोर्टफोलियो और वॉचलिस्ट का सारांश।',
      dash_welcome_h: 'GROM DeFi Hub में आपका स्वागत है', dash_welcome_p: 'Spot, बाइनरी और DeFi — एक नॉन-कस्टोडियल वॉलेट से।',


      pg_spot_title: 'BTC/USDT', pg_spot_sub: 'लाइव ऑर्डरबुक और कैंडल — Binance, Kraken और Coinbase failover के साथ।',
      pg_markets_title: 'सभी मार्केट', pg_markets_sub: 'लाइव Hyperliquid मार्केट — Trade जैसे ही पेयर।',
      pg_wallet_title: 'आपका पोर्टफ़ोलियो', pg_wallet_sub: 'ट्रेडिंग बैलेंस तुरंत Spot और Futures के लिए। ऑन-चेन स्वैप और निकासी आपके वॉलेट से।',
      pg_history_title: 'ट्रेड इतिहास', pg_history_sub: 'GROM पर सभी ट्रेड, जमा और निकासी।',
      pg_futures_bc: 'फ्यूचर्स', pg_futures_title: 'USDT-मार्जिन फ्यूचर्स', pg_futures_sub: 'आइसोलेटेड और क्रॉस मार्जिन, एग्रीगेटेड डेप्थ, bracket / OCO — Spot जैसा रिस्क इंजन।',
      fut_pos_title: 'खुली पोजीशन', fut_pos_empty: 'कोई खुला कॉन्ट्रैक्ट नहीं — लैडर से साइज़ करें या Quick long / short।',
      fut_ladder_title: 'क्विक लैडर', fut_btn_long: 'क्विक long', fut_btn_short: 'क्विक short',
      pg_referral_bc: 'रेफ़रल प्रोग्राम', pg_referral_title: 'रेफ़रल प्रोग्राम अभी सक्रिय नहीं है', pg_referral_sub: 'ट्रैकिंग और भुगतान शुरू होने से पहले शर्तें प्रकाशित की जाएँगी।',
      ref_link_title: 'आपका लिंक', ref_copy: 'कॉपी', ref_stat_inv: 'आमंत्रित', ref_stat_vol: 'उनका वॉल्यूम (30d)', ref_stat_earn: 'आपके rebates',
      pg_help_bc: 'सहायता', pg_help_title: 'सहायता और सपोर्ट', pg_help_sub: 'DEX हब कैसे इस्तेमाल करें: स्वैप, फ्यूचर्स, प्रेडिक्शन्स, स्टॉक्स — और टीम से संपर्क।',
      help_card_wallet_t: 'वॉलेट = अकाउंट', help_card_wallet_d: 'GROM नॉन-कस्टोडियल है: एक्सचेंज डिपॉज़िट नहीं। फंड आपके वॉलेट में रहते हैं।', help_card_wallet_f: 'Self-custody · on-chain',
      help_card_markets_t: 'चार मार्केट, एक वॉलेट', help_card_markets_d: "स्वैप, स्पॉट और परपेचुअल, प्रेडिक्शन और टोकनाइज़्ड स्टॉक्स — एक जुड़े हुए वॉलेट से।",
      help_card_support_t: 'सपोर्ट', help_card_support_d: 'Telegram या ईमेल लिखें। प्रॉडक्ट, पता, UTC समय और tx hash बताएँ।',
      help_qa_dash: 'डैशबोर्ड खोलें', help_qa_tg: 'Telegram', help_qa_tg_d: 'आधिकारिक चैनल', help_qa_email: 'ईमेल', help_qa_contact: 'संपर्क कैसे करें', help_qa_contact_d: 'नीचे FAQ',
      help_faq_title: 'अक्सर पूछे जाने वाले', help_faq_sub: 'DEX',
      help_faq_cust_q: 'क्या GROM कस्टोडियल है?', help_faq_cust_a: 'नहीं। नॉन-कस्टोडियल DEX हब। स्वैप एग्रीगेटर से सीधे आपके वॉलेट में।',
      help_faq_do_q: 'मैं क्या कर सकता हूँ?', help_faq_do_a: "<strong>स्वैप</strong> — टोकन और नेटवर्क के बीच उपलब्ध रूट।<br><strong>Trade</strong> — Hyperliquid स्पॉट और परपेचुअल; लीवरेज मार्केट पर निर्भर है।<br><strong>प्रेडिक्शन</strong> — इवेंट के नतीजों पर ट्रेड।<br><strong>स्टॉक्स</strong> — टोकनाइज़्ड xStocks।",
      help_faq_swap_q: 'स्वैप कैसे काम करता है?', help_faq_swap_a: 'वॉलेट कनेक्ट करें, टोकन चुनें, कोट तुलना करें और साइन करें।',
      help_faq_funds_q: 'फंड कैसे जोड़ें?', help_faq_funds_a: 'अपने वॉलेट पर क्रिप्टो भेजें या your wallet से खरीदें।',
      help_faq_fee_q: 'फीस क्या हैं?', help_faq_fee_a: 'स्वैप: रूटिंग फीस + गैस। कोई CEX ऑर्डर बुक नहीं।',
      help_faq_kyc_q: 'क्या KYC चाहिए?', help_faq_kyc_a: 'वॉलेट ट्रेडिंग के लिए नहीं। फिएट ऑन-रैंप अपनी जाँच कर सकते हैं।',
      help_faq_contact_q: 'व्यक्ति से कैसे संपर्क करें?', help_faq_contact_a: 'ईमेल support.grom@gmail.com या Telegram t.me/Grom_DeFi।',
      help_legal_title: 'कानूनी और जोखिम', help_legal_sub: 'संक्षेप',
      help_legal_risk_q: 'जिम्मेदार ट्रेडिंग', help_legal_risk_a: 'फ्यूचर्स और प्रेडिक्शन्स में नुकसान का जोखिम है। केवल वही ट्रेड करें जो खो सकते हैं।',
      help_legal_terms_q: 'उपयोग की शर्तें', help_legal_terms_a: 'GROM उपयोग का मतलब पात्रता और ऑन-चेन सेटलमेंट नियमों को स्वीकार करना है।',
      help_legal_priv_q: 'गोपनीयता', help_legal_priv_a: 'हम वॉलेट पता और सेशन डेटा प्रोसेस कर सकते हैं।',
      nav_predict: 'भविष्यवाणी', nav_xstocks: 'स्टॉक', nav_packs: 'Gacha',
      pg_predict_bc: 'भविष्यवाणी', pg_xstocks_bc: 'स्टॉक',
      pg_predict_title: '_prediction markets', pg_predict_sub: 'वास्तविक इवेंट के परिणामों पर ट्रेड — खेल, क्रिप्टो, esports, राजनीति, संस्कृति, वित्त और अर्थव्यवस्था। कॉन्ट्रैक्ट कीमत = संभावना।',
      pg_xstocks_title: 'टोकनाइज़्ड स्टॉक',
      px_stock_title: 'स्टॉक',
      px_stock_intro: 'टोकनाइज़्ड स्टॉक और ETF। अपने वॉलेट से ट्रेड करें।',
      pg_xstocks_sub: 'वास्तविक S&P 500 / NASDAQ स्टॉक on-chain (Backed)। लाइव कीमत · non-custodial स्वैप।',
      px_demo_bal: 'बैलेंस', px_vol_24h: '24घं वॉल्यूम', px_markets_n: 'मार्केट', px_tickers: 'Tickers', px_trading: 'ट्रेडिंग',
      px_search_predict: 'मार्केट खोजें…', px_search_stocks: 'Ticker खोजें…',
      px_my_bets: 'मेरे दांव', px_my_positions: 'मेरी पोजीशन',
      px_yes: 'हाँ', px_no: 'नहीं', px_draw: 'ड्रॉ', px_chance: 'संभावना', px_vol: 'वॉल्यूम', px_outcome: 'परिणाम', px_buy: 'खरीदें', px_sell: 'बेचें',
      px_cat_all: 'सभी', px_cat_sport: 'खेल', px_cat_crypto: 'क्रिप्टो', px_cat_esports: 'Esports',
      px_cat_politics: 'राजनीति', px_cat_culture: 'संस्कृति', px_cat_finance: 'वित्त', px_cat_economy: 'अर्थव्यवस्था',
      px_scat_all: 'सभी', px_scat_tech: 'टेक', px_scat_finance: 'वित्त', px_scat_etf: 'ETF',
      px_scat_auto: 'ऑटो', px_scat_consumer: 'उपभोक्ता', px_scat_crypto: 'क्रिप्टो सेक्टर',
      px_scat_energy: 'ऊर्जा', px_scat_health: 'स्वास्थ्य',
      px_col_ticker: 'Ticker', px_col_price: 'कीमत', px_col_chg: '24घं %', px_col_vol: '24घं vol', px_col_mc: 'मार्केट कैप',
      px_reference_price: "सांकेतिक मूल्य",
      px_reference_help: "प्रति शेयर संदर्भ मूल्य। अंतिम सौदे का मूल्य आपकी राशि के लिए निकाला जाता है।",
      px_buy_quote_help: 'उपलब्ध रूट के आधार पर औसत खरीद मूल्य। ट्रेड विंडो आपकी राशि के अनुसार कोट फिर से गणना करती है; नेटवर्क गैस अलग है।',
      px_buy_quote_unavailable: 'अभी कोई निष्पादन योग्य खरीद कोट उपलब्ध नहीं है।',
      px_none: 'इस फ़िल्टर में कुछ नहीं 🔍', px_none_stocks: 'कुछ नहीं मिला 🔍',
 px_foot_predict: 'Live संभावनाएँ · GROM फीस {pct}% · oracle (Chainlink / UMA) से सेटल।',
      px_foot_xstocks: 'Backed xStocks के असली on-chain स्वैप (LiFi) · शुल्क 0.20% · non-custodial।',
      px_live: 'LIVE',
      px_view_all: 'सभी मार्केट', px_view_live: 'Live कैलेंडर',
      px_cal_today: 'आज', px_cal_tomorrow: 'कल', px_cal_later: 'बाद में',
 px_cal_empty: ' live इवेंट लोड हो रहे हैं…',
      dash_px_title: '_prediction markets', dash_px_sub: 'वास्तविक इवेंट की लाइव संभावनाएँ — खेल, क्रिप्टो, राजनीति।',
      dash_px_link: 'सभी मार्केट →',
      dash_banner_px_eyebrow: 'PREDICTION MARKETS', dash_banner_px_h: 'खेल · क्रिप्टो · राजनीति',
 dash_banner_px_p: ' लाइव संभावनाएँ। वास्तविक परिणामों पर दांव।',
      dash_banner_px_cta: 'भविष्यवाणी खोलें →',
 qa_predict_t: '_prediction markets', qa_predict_d: 'लाइव संभावनाएँ',
 lp_predict_eyebrow: '🎯 Live', lp_predict_h2: '_prediction markets',
      lp_predict_sub: 'खेल, क्रिप्टो, राजनीति और अर्थव्यवस्था के परिणाम। कॉन्ट्रैक्ट = संभावना।',
      lp_predict_cta1: 'सभी भविष्यवाणी खोलें →', lp_predict_cta2: 'टोकनाइज़्ड स्टॉक',
      gtm_cancel: 'रद्द', gtm_demo_bal: 'बैलेंस:', gtm_buy_shares: 'संभावना खरीदें',
      px_bet_title: 'दांव:', px_close: 'बंद', px_sell_bet: 'बेचें',
      px_empty_bets: 'अभी कोई दांव नहीं। ऊपर परिणाम चुनें।',
      px_empty_stocks: 'अभी कोई पोजीशन नहीं। ऊपर xStock खरीदें — यहाँ और Wallet में दिखेगा।',
      px_pos_closed: 'पोजीशन बंद', px_market_closed: 'बाज़ार बंद है — अब दांव नहीं लगाए जा सकते।', px_bet_sold: 'दांव बेचा गया (−5% फीस)',
      px_enter_amount: 'राशि दर्ज करें', px_insufficient: 'अपर्याप्त बैलेंस',
      px_now: 'अभी', px_price_unavail: 'कीमत उपलब्ध नहीं',
      px_prob_line: 'कीमत {n}¢ = संभावना {n}%.',
      px_payout_line: 'आपको {sh} कॉन्ट्रैक्ट मिलेंगे · अधिकतम भुगतान {pay}, यदि परिणाम सही हो।',
      px_load_more: 'और दिखाएँ'
    },
    tr: {
      landing_kicker: 'DEFI HUB', landing_logo_img_alt: 'GROM DeFi Hub', landing_title: 'Daha akıllı işlem yapın. GROM ile.',
      landing_lead: 'Non-custodial DEX. Cross-chain meta-agregatör swap. Anahtarlar sende.',
      landing_cta_trade: 'İşleme başla', landing_cta_demo: 'Demo hesap',
      feat1_title: 'SPOT', feat1_desc: "Mevcut rotaları karşılaştırın. Cüzdanınızda imzalayın, zincir üzerinde sonuçlandırın.",
      feat2_title: 'TAHMİN PİYASALARI', feat2_desc: 'Kısa vadeler, %92\'ye kadar getiri.',
      feat3_title: 'SOĞUK DEPOLAMA', feat3_desc: 'Fonların %95\'ine kadar multisig soğuk cüzdan.',
      feat4_title: 'PRO ANALİZ', feat4_desc: 'Göstergeler, emir defteri ve sinyaller tek masada.',
      dash_bc: 'Panel', dash_title: 'Günaydın, trader', dash_sub: 'Portföy ve izleme listesi özeti.',
      dash_welcome_h: "GROM DeFi Hub'a hoş geldiniz", dash_welcome_p: 'Spot, ikili opsiyon ve DeFi — tek non-custodial cüzdandan.',


      pg_spot_title: 'BTC/USDT', pg_spot_sub: 'Canlı emir defteri ve mumlar — Binance, Kraken ve Coinbase otomatik yedekleme.',
      pg_markets_title: 'Tüm piyasalar', pg_markets_sub: 'Canlı Hyperliquid piyasaları — Trade ile aynı pariteler.',
      pg_wallet_title: 'Portföyünüz', pg_wallet_sub: 'İşlem bakiyeleri anında Spot ve Futures için. Zincir üstü takas ve çekim bağlı cüzdanınızdan.',
      pg_history_title: 'İşlem geçmişi', pg_history_sub: "GROM'daki tüm işlemler, yatırma ve çekmeler.",
      pg_futures_bc: 'Vadeli', pg_futures_title: 'USDT marjlı vadeli', pg_futures_sub: 'İzole ve çapraz marj, birleşik derinlik, bracket / OCO — Spot ile aynı risk motoru.',
      fut_pos_title: 'Açık pozisyonlar', fut_pos_empty: 'Açık sözleşme yok — merdivenden boyutlandırın veya Quick long / short.',
      fut_ladder_title: 'Hızlı merdiven', fut_btn_long: 'Hızlı long', fut_btn_short: 'Hızlı short',
      pg_referral_bc: 'Referans programı', pg_referral_title: 'Referans programı henüz etkin değil', pg_referral_sub: 'Takip ve ödeme koşulları program başlamadan önce duyurulacak.',
      ref_link_title: 'Linkiniz', ref_copy: 'Kopyala', ref_stat_inv: 'Davetliler', ref_stat_vol: 'Hacimleri (30g)', ref_stat_earn: 'Rebate\'leriniz',
      pg_help_bc: 'Yardım', pg_help_title: 'Yardım ve destek', pg_help_sub: 'DEX hub nasıl kullanılır: swap, vadeli, tahminler, hisseler — ve ekibe ulaşım.',
      help_card_wallet_t: 'Cüzdan = hesap', help_card_wallet_d: 'GROM saklama yapmaz: borsaya yatırma yok. Fonlar cüzdanınızda, işlemler zincirde.', help_card_wallet_f: 'Self-custody · on-chain',
      help_card_markets_t: 'Dört piyasa, bir cüzdan', help_card_markets_d: "Swap, spot ve sürekli vadeli, tahminler ve tokenleştirilmiş hisseler — tek bağlı cüzdandan.",
      help_card_support_t: 'Destek', help_card_support_d: 'Telegram veya e-posta yazın. Ürün, adres, UTC saati ve tx hash ekleyin.',
      help_qa_dash: 'Paneli aç', help_qa_tg: 'Telegram', help_qa_tg_d: 'Resmi kanal', help_qa_email: 'E-posta', help_qa_contact: 'Nasıl iletişim', help_qa_contact_d: 'Aşağıda SSS',
      help_faq_title: 'Sık sorulanlar', help_faq_sub: 'DEX',
      help_faq_cust_q: 'GROM saklama yapıyor mu?', help_faq_cust_a: 'Hayır. Non-custodial DEX hub. Swap’ler cüzdanınıza gider. Vadeli marj Hyperliquid’de.',
      help_faq_do_q: 'Ne yapabilirim?', help_faq_do_a: "<strong>Swap</strong> — tokenler ve ağlar arasındaki mevcut rotalar.<br><strong>Trade</strong> — Hyperliquid spot ve sürekli vadeli; kaldıraç piyasaya bağlıdır.<br><strong>Tahminler</strong> — olay sonuçları üzerine işlem.<br><strong>Hisseler</strong> — tokenleştirilmiş xStocks.",
      help_faq_swap_q: 'Swap nasıl çalışır?', help_faq_swap_a: 'Cüzdan bağlayın, token seçin, teklifleri karşılaştırın ve imzalayın.',
      help_faq_funds_q: 'Nasıl fon eklerim?', help_faq_funds_a: 'Kendi cüzdanınıza kripto gönderin veya your wallet ile alın.',
      help_faq_fee_q: 'Ücretler neler?', help_faq_fee_a: 'Swap: routing ücreti + gas. CEX order book yok.',
      help_faq_kyc_q: 'KYC gerekir mi?', help_faq_kyc_a: 'Cüzdan ticareti için hayır. Üçüncü taraf servislerin kendi kuralları olabilir.',
      help_faq_contact_q: 'İnsanla nasıl iletişim?', help_faq_contact_a: 'E-posta support.grom@gmail.com veya Telegram t.me/Grom_DeFi.',
      help_legal_title: 'Hukuki ve risk', help_legal_sub: 'Kısa',
      help_legal_risk_q: 'Sorumlu trading', help_legal_risk_a: 'Vadeli ve tahminler kayıp riski taşır. Sadece kaybedebileceğinizle işlem yapın.',
      help_legal_terms_q: 'Kullanım şartları', help_legal_terms_a: 'GROM kullanımı uygunluk ve on-chain settlement kurallarını kabul etmek demektir.',
      help_legal_priv_q: 'Gizlilik', help_legal_priv_a: 'Cüzdan adresi ve oturum verilerini işleyebiliriz.',
      nav_predict: 'Tahminler', nav_xstocks: 'Hisse', nav_packs: 'Gacha',
      pg_predict_bc: 'Tahminler', pg_xstocks_bc: 'Hisse',
      pg_predict_title: 'Tahmin piyasaları', pg_predict_sub: 'Gerçek olay sonuçları — spor, kripto, esports, siyaset, kültür, finans ve ekonomi. Sözleşme fiyatı = olasılık.',
      pg_xstocks_title: 'Tokenize hisseler',
      px_stock_title: 'Hisseler',
      px_stock_intro: 'Tokenize hisseler ve ETF’ler. Cüzdanınızdan işlem yapın.',
      pg_xstocks_sub: 'Gerçek S&P 500 / NASDAQ hisseleri on-chain (Backed). Canlı fiyat · non-custodial swap.',
      px_demo_bal: 'Bakiye', px_vol_24h: '24s hacim', px_markets_n: 'Piyasa', px_tickers: 'Ticker', px_trading: 'İşlem',
      px_search_predict: 'Piyasa ara…', px_search_stocks: 'Ticker ara…',
      px_my_bets: 'Bahislerim', px_my_positions: 'Pozisyonlarım',
      px_yes: 'Evet', px_no: 'Hayır', px_draw: 'Beraberlik', px_chance: 'şans', px_vol: 'Hacim', px_outcome: 'Sonuç', px_buy: 'Al', px_sell: 'Sat',
      px_cat_all: 'Tümü', px_cat_sport: 'Spor', px_cat_crypto: 'Kripto', px_cat_esports: 'Esports',
      px_cat_politics: 'Siyaset', px_cat_culture: 'Kültür', px_cat_finance: 'Finans', px_cat_economy: 'Ekonomi',
      px_scat_all: 'Tümü', px_scat_tech: 'Teknoloji', px_scat_finance: 'Finans', px_scat_etf: 'ETF',
      px_scat_auto: 'Otomotiv', px_scat_consumer: 'Tüketim', px_scat_crypto: 'Kripto sektör',
      px_scat_energy: 'Enerji', px_scat_health: 'Sağlık',
      px_col_ticker: 'Ticker', px_col_price: 'Fiyat', px_col_chg: '24s %', px_col_vol: '24s hacim', px_col_mc: 'Piyasa değeri',
      px_reference_price: "Gösterge fiyatı",
      px_reference_help: "Hisse başına referans fiyat. Nihai işlem fiyatı tutarınız için hesaplanır.",
      px_buy_quote_help: 'Mevcut rota üzerinden ortalama alış fiyatı. İşlem penceresi kotasyonu girdiğiniz tutara göre yeniden hesaplar; ağ gas ücreti ayrıca ödenir.',
      px_buy_quote_unavailable: 'Şu anda yürütülebilir alış kotasyonu yok.',
      px_none: 'Bu filtrede sonuç yok 🔍', px_none_stocks: 'Sonuç yok 🔍',
 px_foot_predict: 'Canlı olasılıkları · GROM ücreti %{pct} · oracle (Chainlink / UMA) ile kapanış.',
      px_foot_xstocks: 'Backed xStocks gerçek on-chain swap (LiFi) · %0.20 ücret · non-custodial.',
      px_live: 'LIVE',
      px_view_all: 'Tüm piyasalar', px_view_live: 'Live takvim',
      px_cal_today: 'Bugün', px_cal_tomorrow: 'Yarın', px_cal_later: 'Daha sonra',
 px_cal_empty: 'canlı etkinlikleri yükleniyor…',
      dash_px_title: 'Tahmin piyasaları', dash_px_sub: 'Gerçek olayların canlı olasılıkları — spor, kripto, siyaset.',
      dash_px_link: 'Tüm piyasalar →',
      dash_banner_px_eyebrow: 'TAHMIN PIYASALARI', dash_banner_px_h: 'Spor · Kripto · Siyaset',
 dash_banner_px_p: 'canlı olasılıkları. Gerçek sonuçlara bahis.',
      dash_banner_px_cta: 'Tahminleri aç →',
 qa_predict_t: 'Tahmin piyasaları', qa_predict_d: 'Canlı olasılıklar',
 lp_predict_eyebrow: '🎯 Canlı', lp_predict_h2: 'Tahmin piyasaları',
      lp_predict_sub: 'Spor, kripto, siyaset ve makro sonuçları. Sözleşme fiyatı = olasılık.',
      lp_predict_cta1: 'Tüm tahminleri aç →', lp_predict_cta2: 'Tokenize hisseler',
      gtm_cancel: 'İptal', gtm_demo_bal: 'Bakiye:', gtm_buy_shares: 'Olasılık satın al',
      px_bet_title: 'Bahis:', px_close: 'Kapat', px_sell_bet: 'Sat',
      px_empty_bets: 'Henüz bahis yok. Yukarıdan sonuç seçerek bahis yapın.',
      px_empty_stocks: 'Henüz pozisyon yok. Yukarıdan xStock alın — burada ve Cüzdan’da görünür.',
      px_pos_closed: 'Pozisyon kapatıldı', px_market_closed: 'Piyasa kapandı; artık bahis yapılamaz.', px_bet_sold: 'Bahis satıldı (−%5 ücret)',
      px_enter_amount: 'Tutar girin', px_insufficient: 'Yetersiz bakiye',
      px_now: 'şimdi', px_price_unavail: 'Fiyat kullanılamıyor',
      px_prob_line: 'Fiyat {n}¢ = olasılık {n}%.',
      px_payout_line: '{sh} sözleşme alırsınız · maks. ödeme {pay}, sonuç tutarsa.',
      px_load_more: 'Daha fazla yükle'
    }
    };

  // Fix Hindi typos (_prediction -> proper Hindi)
  EXTRA.hi.pg_predict_title = 'भविष्यवाणी बाज़ार';
  EXTRA.hi.dash_px_title = 'भविष्यवाणी बाज़ार';
  EXTRA.en.help_legal_rwa_q = 'Tokenized stocks and LI.FI';
  EXTRA.en.help_legal_rwa_a = 'GROM is an independent interface; some routes, including transfers between networks, use LI.FI, which GROM integrates independently and without association with LI.FI. LI.FI is a technology infrastructure provider: it does not issue, distribute, market, promote, recommend or endorse any tokenized stock, provides no financial, investment or advisory services to users, and has no contractual relationship with users and no relationship with any token issuer. The smart contracts are non-custodial and transactions are executed by independent third-party protocols and solvers; LI.FI does not warrant the availability, reliability or operation of any third-party protocol, solver or token issuer at any time. Tokenized stocks may be regulated financial instruments in some jurisdictions and may not be suitable for all investors; blockchain transactions carry smart-contract, liquidity and regulatory risks. Seek independent legal and financial advice before trading tokenized stocks.';
  EXTRA.ru.help_legal_rwa_q = 'Токенизированные акции и LI.FI';
  EXTRA.ru.help_legal_rwa_a = 'GROM — независимый интерфейс; часть маршрутов, включая переводы между сетями, работает через LI.FI, который GROM интегрирует самостоятельно и без связи с LI.FI. LI.FI — поставщик технологической инфраструктуры: не выпускает, не распространяет, не продвигает, не рекламирует, не рекомендует и не одобряет токенизированные акции, не оказывает пользователям финансовых, инвестиционных или консультационных услуг, не имеет договорных отношений с пользователями и отношений с эмитентами токенов. Смарт-контракты некастодиальные, транзакции исполняют независимые сторонние протоколы и солверы; LI.FI не гарантирует доступность, надёжность и работу сторонних протоколов, солверов и эмитентов токенов. Токенизированные акции в ряде юрисдикций могут быть регулируемыми финансовыми инструментами и подходят не всем инвесторам; операции в блокчейне несут риски смарт-контрактов, ликвидности и регулирования. Перед сделками получите независимую юридическую и финансовую консультацию.';
  ['es', 'ar', 'zh', 'hi', 'tr'].forEach(function (l) { if (EXTRA[l]) { EXTRA[l].help_legal_rwa_q = EXTRA.en.help_legal_rwa_q; EXTRA[l].help_legal_rwa_a = EXTRA.en.help_legal_rwa_a; } });
  EXTRA.hi.qa_predict_t = 'भविष्यवाणी बाज़ार';
  EXTRA.hi.lp_predict_h2 = 'भविष्यवाणी बाज़ार';
  EXTRA.hi.pg_predict_sub = 'वास्तविक इवेंट के परिणामों पर ट्रेड — खेल, क्रिप्टो, esports, राजनीति, संस्कृति, वित्त और अर्थव्यवस्था। कॉन्ट्रैक्ट कीमत = संभावना।';
  EXTRA.hi.dash_px_sub = 'वास्तविक इवेंट की लाइव संभावनाएँ — खेल, क्रिप्टो, राजनीति।';

  var SHARED = {
    ru: {
      mkt_intro: "Котировки и изменение цен за 24 часа.", mkt_search: "Поиск тикера или названия…", mkt_favorites: "Избранное", mkt_gainers: "Растут", mkt_losers: "Падают",
      auth_login: 'Connect Wallet', lang_switched: 'Язык', mkt_trade: 'Торговать',
    },
    en: {
      mkt_intro: "Live prices and 24-hour market moves.", mkt_search: "Search ticker or name…", mkt_favorites: "Favorites", mkt_gainers: "Gainers", mkt_losers: "Losers",
      auth_login: 'Connect Wallet', lang_switched: 'Language', mkt_trade: 'Trade',
    },
    es: {
      mkt_intro: "Cotizaciones y cambios de precio en 24 horas.", mkt_search: "Buscar símbolo o nombre…", mkt_favorites: "Favoritos", mkt_gainers: "Al alza", mkt_losers: "A la baja",
      auth_login: 'Connect Wallet', lang_switched: 'Idioma', mkt_trade: 'Operar',
    },
    ar: {
      mkt_intro: "أسعار مباشرة وتغيرات السوق خلال 24 ساعة.", mkt_search: "ابحث بالرمز أو الاسم…", mkt_favorites: "المفضلة", mkt_gainers: "الرابحون", mkt_losers: "الخاسرون",
      auth_login: 'Connect Wallet', lang_switched: 'اللغة', mkt_trade: 'تداول',
    },
    zh: {
      mkt_intro: "实时价格与 24 小时市场涨跌。", mkt_search: "搜索代码或名称…", mkt_favorites: "自选", mkt_gainers: "涨幅", mkt_losers: "跌幅",
      auth_login: 'Connect Wallet', lang_switched: '语言', mkt_trade: '交易',
    },
    hi: {
      mkt_intro: "लाइव कीमतें और 24 घंटे का बदलाव।", mkt_search: "टिकर या नाम खोजें…", mkt_favorites: "पसंदीदा", mkt_gainers: "बढ़ने वाले", mkt_losers: "गिरने वाले",
      auth_login: 'Connect Wallet', lang_switched: 'भाषा', mkt_trade: 'ट्रेड',
    },
    tr: {
      mkt_intro: "Canlı fiyatlar ve 24 saatlik değişimler.", mkt_search: "Sembol veya ad ara…", mkt_favorites: "Favoriler", mkt_gainers: "Yükselenler", mkt_losers: "Düşenler",
      auth_login: 'Connect Wallet', lang_switched: 'Dil', mkt_trade: 'İşlem',
    }
    };
  ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr'].forEach(function (lng) {
    if (EXTRA[lng] && SHARED[lng]) Object.assign(EXTRA[lng], SHARED[lng]);
  });

  // Dashboard / settings / help — page strings for all langs
  var PAGE_UI = {
    ru: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "Своп между сетями", dash_banner_spot_p: "Сравниваем доступные маршруты. Подпись в кошельке, расчёт в блокчейне.", dash_banner_spot_cta: 'Свопнуть →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "Spot и фьючерсы", dash_banner_fut_p: "Торговля на Hyperliquid. Плечо зависит от выбранного рынка.", dash_banner_fut_cta: 'Открыть Trade →',
      dash_stat_portfolio: 'Стоимость портфеля', dash_stat_pnl: 'P&L за 24ч', dash_stat_open: 'Открытые позиции', dash_stat_assets: 'Активы',
      dash_ms_title: 'Снимок рынка', dash_ms_live: 'LIVE', dash_ms_swipe: '← свайп →',
      ms_cat_crypto: 'Крипто', ms_cat_fx: 'Форекс', ms_cat_index: 'Индексы', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: 'Быстрые действия', dash_qa_sub: 'Нажмите <span class="kbd">⌘K</span> для поиска',
        qa_spot_t: 'Мгновенный своп', qa_spot_d: 'Лучший маршрут on-chain',
      qa_dep_t: 'Пополнить кошелёк', qa_dep_d: 'Пополните кошелёк · ваш кошелёк', qa_mkt_t: 'Обзор рынков', qa_mkt_d: '10 000+ токенов',
      qa_hist_t: 'История', qa_hist_d: 'Все сделки и переводы', qa_tour_t: 'Помощь', qa_tour_d: 'Справка и поддержка',
    },
    en: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "Swap across networks", dash_banner_spot_p: "Compare available routes. Sign in your wallet and settle on-chain.", dash_banner_spot_cta: 'Swap now →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "Spot and perpetuals", dash_banner_fut_p: "Trade on Hyperliquid. Leverage depends on the selected market.", dash_banner_fut_cta: 'Open Trade →',
      dash_stat_portfolio: 'Portfolio value', dash_stat_pnl: '24h P&L', dash_stat_open: 'Open positions', dash_stat_assets: 'Assets',
      dash_ms_title: 'Market snapshot', dash_ms_live: 'Live', dash_ms_swipe: '← swipe →',
      ms_cat_crypto: 'Crypto', ms_cat_fx: 'Forex', ms_cat_index: 'Indices', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: 'Quick actions', dash_qa_sub: 'Press <span class="kbd">⌘K</span> to search any action',
        qa_spot_t: 'Instant Swap', qa_spot_d: 'Best on-chain route',
      qa_dep_t: 'Fund wallet', qa_dep_d: 'Fund in your wallet app · your wallet', qa_mkt_t: 'Browse markets', qa_mkt_d: '10 000+ tokens',
      qa_hist_t: 'View history', qa_hist_d: 'All trades & transfers', qa_tour_t: 'Help', qa_tour_d: 'Docs & support',
    },
    es: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "Swap entre redes", dash_banner_spot_p: "Comparamos las rutas disponibles. Firma en tu billetera y liquida en la cadena.", dash_banner_spot_cta: 'Swap ahora →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "Spot y perpetuos", dash_banner_fut_p: "Opera en Hyperliquid. El apalancamiento depende del mercado elegido.", dash_banner_fut_cta: 'Abrir Futuros →',
      dash_stat_portfolio: 'Valor del portafolio', dash_stat_pnl: 'P&L 24h', dash_stat_open: 'Posiciones abiertas',
      dash_ms_title: 'Resumen de mercado', dash_ms_live: 'Live', dash_ms_swipe: '← deslizar →',
      ms_cat_crypto: 'Cripto', ms_cat_fx: 'Forex', ms_cat_index: 'Índices', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: 'Acciones rápidas', dash_qa_sub: 'Pulsa <span class="kbd">⌘K</span> para buscar',
        qa_spot_t: 'Instant Swap', qa_spot_d: 'Mejor ruta on-chain',
      qa_dep_t: 'Fondear wallet', qa_dep_d: 'Fondea en tu wallet · tu wallet', qa_mkt_t: 'Explorar mercados', qa_mkt_d: '10 000+ tokens',
      qa_hist_t: 'Ver historial', qa_hist_d: 'Todas las operaciones', qa_tour_t: 'Ayuda', qa_tour_d: 'Docs y soporte',
    },
    ar: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "مبادلة عبر الشبكات", dash_banner_spot_p: "نقارن المسارات المتاحة. وقّع في محفظتك لتتم التسوية على السلسلة.", dash_banner_spot_cta: 'بدّل الآن →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "التداول الفوري والعقود الدائمة", dash_banner_fut_p: "تداول على Hyperliquid. تعتمد الرافعة المالية على السوق المختار.", dash_banner_fut_cta: 'افتح العقود →',
      dash_stat_portfolio: 'قيمة المحفظة', dash_stat_pnl: 'P&L 24س', dash_stat_open: 'مراكز مفتوحة',
      dash_ms_title: 'لمحة السوق', dash_ms_live: 'Live', dash_ms_swipe: '← اسحب →',
      ms_cat_crypto: 'كريبتو', ms_cat_fx: 'فوركس', ms_cat_index: 'مؤشرات', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: 'إجراءات سريعة', dash_qa_sub: 'اضغط <span class="kbd">⌘K</span> للبحث',
        qa_spot_t: 'Instant Swap', qa_spot_d: 'أفضل مسار on-chain',
      qa_dep_t: 'تمويل المحفظة', qa_dep_d: 'موّل محفظتك · محفظتك', qa_mkt_t: 'تصفح الأسواق', qa_mkt_d: 'أكثر من 10 000 توكن',
      qa_hist_t: 'عرض السجل', qa_hist_d: 'كل الصفقات والتحويلات', qa_tour_t: 'مساعدة', qa_tour_d: 'الدعم والوثائق',
    },
    zh: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "跨网络兑换", dash_banner_spot_p: "比较可用路径。在钱包中签名，链上结算。", dash_banner_spot_cta: '立即兑换 →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "现货与永续合约", dash_banner_fut_p: "在 Hyperliquid 交易。杠杆上限取决于所选市场。", dash_banner_fut_cta: '打开合约 →',
      dash_stat_portfolio: '组合价值', dash_stat_pnl: '24小时盈亏', dash_stat_open: '未平仓位',
      dash_ms_title: '市场快照', dash_ms_live: 'Live', dash_ms_swipe: '← 滑动 →',
      ms_cat_crypto: '加密', ms_cat_fx: '外汇', ms_cat_index: '指数', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: '快捷操作', dash_qa_sub: '按 <span class="kbd">⌘K</span> 搜索',
        qa_spot_t: 'Instant Swap', qa_spot_d: '最优链上路由',
      qa_dep_t: '充值钱包', qa_dep_d: "在钱包应用中充值", qa_mkt_t: '浏览市场', qa_mkt_d: '10 000+ 代币',
      qa_hist_t: '查看历史', qa_hist_d: '全部成交与划转', qa_tour_t: '帮助', qa_tour_d: '文档与支持',
    },
    hi: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "नेटवर्क के बीच स्वैप", dash_banner_spot_p: "उपलब्ध रूट की तुलना करें। वॉलेट में साइन करें और ऑन-चेन सेटल करें।", dash_banner_spot_cta: 'अभी स्वैप →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "स्पॉट और परपेचुअल", dash_banner_fut_p: "Hyperliquid पर ट्रेड करें। लीवरेज चुने गए मार्केट पर निर्भर है।", dash_banner_fut_cta: 'Futures खोलें →',
      dash_stat_portfolio: 'पोर्टफोलियो मूल्य', dash_stat_pnl: '24h P&L', dash_stat_open: 'खुली पोज़िशन',
      dash_ms_title: 'मार्केट स्नैपशॉट', dash_ms_live: 'Live', dash_ms_swipe: '← स्वाइप →',
      ms_cat_crypto: 'क्रिप्टो', ms_cat_fx: 'फॉरेक्स', ms_cat_index: 'इंडेक्स', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: 'त्वरित कार्य', dash_qa_sub: '<span class="kbd">⌘K</span> दबाकर खोजें',
        qa_spot_t: 'Instant Swap', qa_spot_d: 'बेस्ट on-chain रूट',
      qa_dep_t: 'वॉलेट फंड', qa_dep_d: 'वॉलेट ऐप से फंड · आपका वॉलेट', qa_mkt_t: 'मार्केट देखें', qa_mkt_d: '10 000+ टोकन',
      qa_hist_t: 'इतिहास', qa_hist_d: 'सभी ट्रेड और ट्रांसफर', qa_tour_t: 'मदद', qa_tour_d: 'डॉक्स और सपोर्ट',
    },
    tr: {
      dash_banner_spot_eyebrow: 'INSTANT SWAP', dash_banner_spot_h: "Ağlar arası swap", dash_banner_spot_p: "Mevcut rotaları karşılaştırın. Cüzdanınızda imzalayın, zincir üzerinde sonuçlandırın.", dash_banner_spot_cta: 'Şimdi swap →',

      dash_banner_fut_eyebrow: "TRADE · PERP & SPOT", dash_banner_fut_h: "Spot ve sürekli vadeli", dash_banner_fut_p: "Hyperliquid üzerinde işlem yapın. Kaldıraç seçilen piyasaya bağlıdır.", dash_banner_fut_cta: 'Vadeli aç →',
      dash_stat_portfolio: 'Portföy değeri', dash_stat_pnl: '24s K/Z', dash_stat_open: 'Açık pozisyonlar',
      dash_ms_title: 'Piyasa özeti', dash_ms_live: 'Live', dash_ms_swipe: '← kaydır →',
      ms_cat_crypto: 'Kripto', ms_cat_fx: 'Forex', ms_cat_index: 'Endeksler', ms_cat_etf: 'ETF', ms_cat_live: 'live',
      ms_cat_tradfi: 'TradFi', ms_cat_hip3: 'HIP-3', ms_cat_trending: 'Trending', ms_cat_prelaunch: 'Pre-launch',
      dash_qa_title: 'Hızlı işlemler', dash_qa_sub: 'Aramak için <span class="kbd">⌘K</span>',
        qa_spot_t: 'Instant Swap', qa_spot_d: 'En iyi on-chain rota',
      qa_dep_t: 'Cüzdan fonla', qa_dep_d: 'Cüzdan uygulamasından fonla · senin cüzdanın', qa_mkt_t: 'Piyasalara göz at', qa_mkt_d: '10 000+ token',
      qa_hist_t: 'Geçmişi gör', qa_hist_d: 'Tüm işlemler ve transferler', qa_tour_t: 'Yardım', qa_tour_d: 'Doküman ve destek',
    }
    };
  ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr'].forEach(function (lng) {
    if (EXTRA[lng] && PAGE_UI[lng]) Object.assign(EXTRA[lng], PAGE_UI[lng]);
  });

  var HIST_REF_UI = {
    es: {
      pg_history_sub: 'Swaps, spot, futuros, predicciones y acciones tokenizadas en GROM.',
      hist_sum_pnl: 'P&L 30d', hist_sum_pnl_sub: 'Resultado realizado de operaciones',
      hist_sum_trades: 'Operaciones', hist_sum_trades_sub: 'En el filtro actual',
      hist_sum_swaps: 'Swaps', hist_sum_swaps_sub: 'Intercambios on-chain',
      hist_all_activity: 'Toda la actividad',
      hist_f_all: 'Todos', hist_f_swap: 'Swap', hist_f_spot: 'Spot', hist_f_fut: 'Futuros', hist_f_predict: 'Predicciones', hist_f_xstocks: 'Acciones',
      hist_export: 'Exportar CSV',
      hist_empty: 'Conecta la billetera y opera — el historial aparecerá aquí.',
      hist_empty_activity: 'Sin actividad aún — swaps y operaciones aparecerán aquí.',
      ref_title: 'Programa de referidos', ref_tag: 'Inactivo',
      ref_invite_code: 'Tu código', ref_invite_link: 'Enlace de invitación', ref_copy_link: 'Copiar enlace', ref_scan_join: 'Escanea para unirte',
      ref_total_referred: 'Total referidos', ref_active_30d: 'Activos (30d)', ref_total_earned: 'Total ganado', ref_pending_payout: 'Pendiente de pago',
      ref_paid_daily: 'Pagos aún no disponibles',
      ref_commission_status: 'Estado de comisiones', ref_status_live: 'Inactivo', ref_today_accrual: 'Acumulado hoy',
      ref_awaiting: 'El seguimiento aún no está activo', ref_onchain_rebate: 'Los pagos aún no están activos',
      ref_pending_label: 'Pendiente', ref_paid_onchain: 'Los pagos se anunciarán al activar el programa',
      ref_your_referrals: 'Tus referidos', ref_last_10: 'últimos 10',
      ref_tbl_user: 'Usuario', ref_tbl_joined: 'Registro', ref_tbl_volume_30d: 'Volumen 30d', ref_tbl_tier: 'Nivel', ref_tbl_earnings: 'Tus ganancias',
      ref_empty_list: 'Aún no hay referidos — comparte tu enlace',
      ref_connect_wallet_code: 'Conecta la billetera para generar', ref_connect_wallet_link: 'Conecta la billetera para ver tu enlace',
      ref_sign_for_code: 'Firma un mensaje para generar tu código', ref_sign_for_link: 'Firma un mensaje para ver tu enlace', ref_sign_to_load: 'Inicia sesión con tu billetera'
    },
    ar: {
      pg_history_sub: 'المبادلات والسبوت والعقود والتنبؤات والأسهم على GROM.',
      hist_sum_pnl: 'P&L 30ي', hist_sum_pnl_sub: 'النتيجة المحققة من الصفقات',
      hist_sum_trades: 'صفقات', hist_sum_trades_sub: 'في الفلتر الحالي',
      hist_sum_swaps: 'مبادلات', hist_sum_swaps_sub: 'تبادلات on-chain',
      hist_all_activity: 'كل النشاط',
      hist_f_all: 'الكل', hist_f_swap: 'مبادلة', hist_f_spot: 'سبوت', hist_f_fut: 'عقود', hist_f_predict: 'تنبؤات', hist_f_xstocks: 'أسهم',
      hist_export: 'تصدير CSV',
      hist_empty: 'اربط المحفظة ونفّذ صفقة — سيظهر السجل هنا.',
      hist_empty_activity: 'لا نشاط بعد — المبادلات والصفقات ستظهر هنا.',
      ref_title: 'برنامج الإحالة', ref_tag: 'غير نشط',
      ref_invite_code: 'رمز الدعوة', ref_invite_link: 'رابط الدعوة', ref_copy_link: 'نسخ الرابط', ref_scan_join: 'امسح للانضمام',
      ref_total_referred: 'إجمالي المدعوين', ref_active_30d: 'نشط (30ي)', ref_total_earned: 'إجمالي الأرباح', ref_pending_payout: 'قيد الدفع',
      ref_paid_daily: 'المدفوعات غير متاحة بعد',
      ref_commission_status: 'حالة العمولة', ref_status_live: 'غير نشط', ref_today_accrual: 'تراكم اليوم',
      ref_awaiting: 'التتبع غير مفعّل بعد', ref_onchain_rebate: 'المدفوعات غير مفعّلة بعد',
      ref_pending_label: 'قيد الدفع', ref_paid_onchain: 'سيُعلن عن المدفوعات بعد الإطلاق',
      ref_your_referrals: 'إحالاتك', ref_last_10: 'آخر 10',
      ref_tbl_user: 'المستخدم', ref_tbl_joined: 'الانضمام', ref_tbl_volume_30d: 'الحجم 30ي', ref_tbl_tier: 'المستوى', ref_tbl_earnings: 'أرباحك',
      ref_empty_list: 'لا إحالات بعد — شارك رابطك',
      ref_connect_wallet_code: 'اربط المحفظة لإنشاء الرمز', ref_connect_wallet_link: 'اربط المحفظة لإظهار الرابط',
      ref_sign_for_code: 'وقّع رسالة لإنشاء رمزك', ref_sign_for_link: 'وقّع رسالة لإظهار رابطك', ref_sign_to_load: 'سجّل الدخول بالمحفظة'
    },
    zh: {
      pg_history_sub: 'GROM 上的兑换、现货、永续、预测与代币化股票。',
      hist_sum_pnl: '30天盈亏', hist_sum_pnl_sub: '已实现交易结果',
      hist_sum_trades: '成交', hist_sum_trades_sub: '当前筛选',
      hist_sum_swaps: '兑换', hist_sum_swaps_sub: '链上交换',
      hist_all_activity: '全部活动',
      hist_f_all: '全部', hist_f_swap: '兑换', hist_f_spot: '现货', hist_f_fut: '永续', hist_f_predict: '预测', hist_f_xstocks: '股票',
      hist_export: '导出 CSV',
      hist_empty: '连接钱包并交易 — 历史将显示在此。',
      hist_empty_activity: '暂无活动 — 兑换与交易将显示在此。',
      ref_title: '推荐计划', ref_tag: '暂未启用',
      ref_invite_code: '邀请码', ref_invite_link: '邀请链接', ref_copy_link: '复制链接', ref_scan_join: '扫码加入',
      ref_total_referred: '总邀请', ref_active_30d: '活跃 (30天)', ref_total_earned: '总收益', ref_pending_payout: '待支付',
      ref_paid_daily: '付款暂不可用',
      ref_commission_status: '佣金状态', ref_status_live: '暂未启用', ref_today_accrual: '今日累计',
      ref_awaiting: '推荐跟踪暂未启用', ref_onchain_rebate: '付款暂未启用',
      ref_pending_label: '待支付', ref_paid_onchain: '计划启用后公布付款安排',
      ref_your_referrals: '你的推荐', ref_last_10: '最近 10',
      ref_tbl_user: '用户', ref_tbl_joined: '加入', ref_tbl_volume_30d: '30天成交量', ref_tbl_tier: '等级', ref_tbl_earnings: '你的收益',
      ref_empty_list: '暂无推荐 — 分享你的链接',
      ref_connect_wallet_code: '连接钱包以生成', ref_connect_wallet_link: '连接钱包以显示链接',
      ref_sign_for_code: '签署消息以生成邀请码', ref_sign_for_link: '签署消息以显示邀请链接', ref_sign_to_load: '使用钱包签名登录'
    },
    hi: {
      pg_history_sub: 'GROM पर स्वैप, स्पॉट, फ्यूचर्स, प्रेडिक्शन्स और स्टॉक्स।',
      hist_sum_pnl: '30d P&L', hist_sum_pnl_sub: 'ट्रेड से realized परिणाम',
      hist_sum_trades: 'ट्रेड', hist_sum_trades_sub: 'वर्तमान फ़िल्टर में',
      hist_sum_swaps: 'स्वैप', hist_sum_swaps_sub: 'On-chain एक्सचेंज',
      hist_all_activity: 'सारी गतिविधि',
      hist_f_all: 'सभी', hist_f_swap: 'स्वैप', hist_f_spot: 'स्पॉट', hist_f_fut: 'फ्यूचर्स', hist_f_predict: 'प्रेडिक्शन्स', hist_f_xstocks: 'स्टॉक्स',
      hist_export: 'CSV निर्यात',
      hist_empty: 'वॉलेट कनेक्ट करें और ट्रेड करें — इतिहास यहाँ दिखेगा।',
      hist_empty_activity: 'अभी कोई गतिविधि नहीं — स्वैप और ट्रेड यहाँ दिखेंगे।',
      ref_title: 'रेफ़रल प्रोग्राम', ref_tag: 'अभी सक्रिय नहीं',
      ref_invite_code: 'आपका कोड', ref_invite_link: 'आमंत्रण लिंक', ref_copy_link: 'लिंक कॉपी', ref_scan_join: 'जुड़ने के लिए स्कैन',
      ref_total_referred: 'कुल रेफ़र', ref_active_30d: 'सक्रिय (30d)', ref_total_earned: 'कुल कमाई', ref_pending_payout: 'लंबित भुगतान',
      ref_paid_daily: 'भुगतान अभी उपलब्ध नहीं हैं',
      ref_commission_status: 'कमीशन स्थिति', ref_status_live: 'अभी सक्रिय नहीं', ref_today_accrual: 'आज का accrual',
      ref_awaiting: 'ट्रैकिंग अभी सक्रिय नहीं है', ref_onchain_rebate: 'भुगतान अभी सक्रिय नहीं हैं',
      ref_pending_label: 'लंबित', ref_paid_onchain: 'लॉन्च के बाद भुगतान की घोषणा होगी',
      ref_your_referrals: 'आपके रेफ़रल', ref_last_10: 'अंतिम 10',
      ref_tbl_user: 'उपयोगकर्ता', ref_tbl_joined: 'शामिल', ref_tbl_volume_30d: 'वॉल्यूम 30d', ref_tbl_tier: 'स्तर', ref_tbl_earnings: 'आपकी कमाई',
      ref_empty_list: 'अभी कोई रेफ़रल नहीं — लिंक साझा करें',
      ref_connect_wallet_code: 'कोड के लिए वॉलेट कनेक्ट करें', ref_connect_wallet_link: 'लिंक के लिए वॉलेट कनेक्ट करें',
      ref_sign_for_code: 'कोड बनाने के लिए संदेश पर हस्ताक्षर करें', ref_sign_for_link: 'लिंक देखने के लिए संदेश पर हस्ताक्षर करें', ref_sign_to_load: 'वॉलेट से साइन इन करें'
    },
    tr: {
      pg_history_sub: "GROM'da swap, spot, vadeli, tahminler ve tokenleştirilmiş hisseler.",
      hist_sum_pnl: '30g K/Z', hist_sum_pnl_sub: 'İşlemlerden realize sonuç',
      hist_sum_trades: 'İşlem', hist_sum_trades_sub: 'Mevcut filtrede',
      hist_sum_swaps: 'Swap', hist_sum_swaps_sub: 'On-chain takaslar',
      hist_all_activity: 'Tüm aktivite',
      hist_f_all: 'Tümü', hist_f_swap: 'Swap', hist_f_spot: 'Spot', hist_f_fut: 'Vadeli', hist_f_predict: 'Tahminler', hist_f_xstocks: 'Hisseler',
      hist_export: 'CSV dışa aktar',
      hist_empty: 'Cüzdan bağla ve işlem yap — geçmiş burada görünür.',
      hist_empty_activity: 'Henüz aktivite yok — swap ve işlemler burada görünür.',
      ref_title: 'Referans programı', ref_tag: 'Etkin değil',
      ref_invite_code: 'Davet kodun', ref_invite_link: 'Davet linki', ref_copy_link: 'Linki kopyala', ref_scan_join: 'Katılmak için tara',
      ref_total_referred: 'Toplam davet', ref_active_30d: 'Aktif (30g)', ref_total_earned: 'Toplam kazanç', ref_pending_payout: 'Bekleyen ödeme',
      ref_paid_daily: 'Ödeme planı henüz etkin değil',
      ref_commission_status: 'Komisyon durumu', ref_status_live: 'Etkin değil', ref_today_accrual: 'Bugün biriken',
      ref_awaiting: 'Takip henüz etkin değil', ref_onchain_rebate: 'Ödemeler henüz etkin değil',
      ref_pending_label: 'Bekleyen', ref_paid_onchain: 'Ödeme bilgileri lansmanda duyurulacak',
      ref_your_referrals: 'Referansların', ref_last_10: 'son 10',
      ref_tbl_user: 'Kullanıcı', ref_tbl_joined: 'Katılım', ref_tbl_volume_30d: 'Hacim 30g', ref_tbl_tier: 'Seviye', ref_tbl_earnings: 'Kazancın',
      ref_empty_list: 'Henüz referans yok — linkini paylaş',
      ref_connect_wallet_code: 'Kod için cüzdan bağla', ref_connect_wallet_link: 'Link için cüzdan bağla',
      ref_sign_for_code: 'Kod oluşturmak için mesajı imzala', ref_sign_for_link: 'Bağlantıyı görmek için mesajı imzala', ref_sign_to_load: 'Cüzdanla giriş yap'
    }
    };
  ['es', 'ar', 'zh', 'hi', 'tr'].forEach(function (lng) {
    if (EXTRA[lng] && HIST_REF_UI[lng]) Object.assign(EXTRA[lng], HIST_REF_UI[lng]);
  });

  const REFERRAL_TRACKING = {
    es: {
      ref_title: 'Seguimiento de referidos', ref_tag: 'Solo seguimiento',
      ref_tracking_disclosure: 'Invita a tus amigos con tu enlace. Las nuevas billeteras se cuentan una vez; las recompensas y los pagos no están habilitados.',
      ref_how_title: 'Cómo funciona el seguimiento',
      ref_how_sub: 'Una billetera nueva se atribuye una sola vez al iniciar sesión desde tu enlace. Las cuentas existentes no se reasignan.',
      ref_step_1: 'Comparte tu enlace único.', ref_step_2: 'El primer registro de una billetera nueva se atribuye una vez.',
      ref_step_3: 'Se rechazan las autorreferencias. Las recompensas y los pagos no están habilitados.', ref_rewards_inactive: 'Recompensas inactivas',
      ref_total_invited_note: 'Cuentas atribuidas a tu código', ref_signups_30d: 'Nuevos registros (30d)',
      ref_signups_note: 'Creadas en los últimos 30 días', ref_active_30d: 'Vistas (30d)', ref_active_note: 'Última visita en los últimos 30 días'
    },
    ar: {
      ref_title: 'تتبع الإحالات', ref_tag: 'تتبع فقط',
      ref_tracking_disclosure: 'ادعُ أصدقاءك عبر رابطك. تُحتسب المحافظ الجديدة مرة واحدة؛ المكافآت والمدفوعات غير مفعّلة.',
      ref_how_title: 'كيف يعمل تتبع الدعوات',
      ref_how_sub: 'تُنسب المحفظة الجديدة مرة واحدة عند تسجيل الدخول عبر رابطك. لا يُعاد إسناد الحسابات الموجودة.',
      ref_step_1: 'شارك رابط الدعوة الخاص بك.', ref_step_2: 'يُنسب تسجيل المحفظة الجديدة مرة واحدة.',
      ref_step_3: 'يُرفض الإحالة الذاتية. المكافآت والمدفوعات غير مفعّلة.', ref_rewards_inactive: 'المكافآت غير مفعّلة',
      ref_total_invited_note: 'الحسابات المرتبطة برمزك', ref_signups_30d: 'تسجيلات جديدة (30 يومًا)',
      ref_signups_note: 'أُنشئت خلال آخر 30 يومًا', ref_active_30d: 'ظهرت (30 يومًا)', ref_active_note: 'آخر ظهور خلال آخر 30 يومًا'
    },
    zh: {
      ref_title: '邀请跟踪', ref_tag: '仅跟踪',
      ref_tracking_disclosure: '通过邀请链接邀请朋友。新钱包注册只计一次；奖励和付款尚未启用。',
      ref_how_title: '邀请跟踪方式',
      ref_how_sub: '新钱包首次通过链接登录时只归属一次，现有账户不会重新归属。',
      ref_step_1: '分享你的专属邀请链接。', ref_step_2: '新钱包首次注册时计入一次。',
      ref_step_3: '拒绝自我邀请。奖励和付款尚未启用。', ref_rewards_inactive: '奖励未启用',
      ref_total_invited_note: '归属于此邀请码的账户', ref_signups_30d: '近30天新增',
      ref_signups_note: '过去30天创建', ref_active_30d: '近30天出现', ref_active_note: '过去30天内最后登录'
    },
    hi: {
      ref_title: 'रेफ़रल ट्रैकिंग', ref_tag: 'केवल ट्रैकिंग',
      ref_tracking_disclosure: 'अपने लिंक से दोस्तों को आमंत्रित करें। नए वॉलेट एक बार गिने जाते हैं; पुरस्कार और भुगतान चालू नहीं हैं।',
      ref_how_title: 'आमंत्रण ट्रैकिंग कैसे काम करती है',
      ref_how_sub: 'नया वॉलेट पहली बार आपके लिंक से साइन इन करने पर एक बार जोड़ा जाता है। मौजूदा खाते दोबारा नहीं जोड़े जाते।',
      ref_step_1: 'अपना अनोखा लिंक साझा करें।', ref_step_2: 'नए वॉलेट का पहला साइनअप एक बार जोड़ा जाता है।',
      ref_step_3: 'सेल्फ-रेफ़रल अस्वीकार होते हैं। पुरस्कार और भुगतान चालू नहीं हैं।', ref_rewards_inactive: 'पुरस्कार निष्क्रिय',
      ref_total_invited_note: 'आपके कोड से जुड़े खाते', ref_signups_30d: 'नए साइनअप (30d)',
      ref_signups_note: 'पिछले 30 दिनों में बनाए गए', ref_active_30d: 'देखे गए (30d)', ref_active_note: 'पिछले 30 दिनों में अंतिम बार देखे गए'
    },
    tr: {
      ref_title: 'Davet takibi', ref_tag: 'Yalnızca takip',
      ref_tracking_disclosure: 'Bağlantınızla arkadaşlarınızı davet edin. Yeni cüzdan kayıtları bir kez sayılır; ödüller ve ödemeler etkin değildir.',
      ref_how_title: 'Davet takibi nasıl çalışır',
      ref_how_sub: 'Yeni bir cüzdan bağlantınızdan ilk kez giriş yaptığında bir kez ilişkilendirilir. Mevcut hesaplar yeniden atanmaz.',
      ref_step_1: 'Benzersiz davet bağlantınızı paylaşın.', ref_step_2: 'Yeni cüzdanın ilk kaydı bir kez ilişkilendirilir.',
      ref_step_3: 'Kendi kendine davet reddedilir. Ödüller ve ödemeler etkin değildir.', ref_rewards_inactive: 'Ödüller etkin değil',
      ref_total_invited_note: 'Kodunuza bağlanan hesaplar', ref_signups_30d: 'Yeni kayıt (30g)',
      ref_signups_note: 'Son 30 günde oluşturuldu', ref_active_30d: 'Görülen (30g)', ref_active_note: 'Son 30 gündeki son etkinlik'
    }
  };
  Object.keys(REFERRAL_TRACKING).forEach(function (lng) {
    if (EXTRA[lng]) Object.assign(EXTRA[lng], REFERRAL_TRACKING[lng]);
  });

  var LOCAL_SETTINGS_COPY = {
  "en": {
    "notif_local_body": "Only notices received while this page is open appear here. See History for your transactions.",
  },
  "ru": {
    "notif_local_body": "Здесь видны уведомления, полученные при открытой странице. Операции смотрите в Истории.",
  },
  "es": {
    "notif_local_body": "Aquí solo aparecen avisos recibidos con esta página abierta. Consulta tus operaciones en Historial.",
  },
  "tr": {
    "notif_local_body": "Burada yalnızca bu sayfa açıkken alınan bildirimler görünür. İşlemler için Geçmiş bölümüne bakın.",
  },
  "ar": {
    "notif_local_body": "تظهر هنا الإشعارات المستلمة أثناء فتح هذه الصفحة فقط. راجع السجل للاطلاع على معاملاتك.",
  },
  "zh": {
    "notif_local_body": "这里只显示此页面打开时收到的通知。请在历史记录中查看交易。",
  },
  "hi": {
    "notif_local_body": "यहाँ केवल इस पेज के खुले रहने पर मिली सूचनाएँ दिखती हैं। लेनदेन के लिए इतिहास देखें।",
  }
};
  Object.keys(LOCAL_SETTINGS_COPY).forEach(function (lng) { Object.assign(EXTRA[lng], LOCAL_SETTINGS_COPY[lng]); });

  function refreshAuthLoginLabel() {
    try { if (localStorage.getItem('grom_jwt')) return; } catch (_) {}
    var el = document.getElementById('walletLabel');
    if (el && typeof window.t === 'function') el.textContent = window.t('auth_login');
  }


  /* Swap UI strings shown through gwUxText(ru, en) in grom-wallet.js, keyed by the
   * English text; RU comes from the call itself, EN is the key. */
  window.GROM_UX_TR = {"es":{"Opening {w}…":"Abriendo {w}…","Keep this tab open.":"No cierres esta pestaña.","Confirm in {w}, then return here.":"Confirma en {w} y vuelve aquí.","If the app did not open, tap the button again.":"Si la app no se abrió, pulsa el botón otra vez.","Preparing QR for {w}…":"Preparando el QR para {w}…","Preparing QR…":"Preparando el QR…","Loading WalletConnect… Safari may take a few seconds.":"Cargando WalletConnect… Safari puede tardar unos segundos.","Keep this window open.":"No cierres esta ventana.","Scan with your phone camera to open {w}.":"Escanea con la cámara del teléfono para abrir {w}.","Preparing {w}…":"Preparando {w}…","Scan once in {w} to sign this swap. You are not logging in again.":"Escanea una vez en {w} para firmar este intercambio. No es un nuevo inicio de sesión.","Open {w}":"Abrir {w}","Active: ":"Activo: ","Awaiting signature":"Esperando firma","Balances are currently unavailable.":"Los saldos no están disponibles en este momento.","Bridge in progress":"Transferencia en curso","Bridge is delivering to the destination network.":"El puente está entregando en la red de destino.","Bridging":"En tránsito","Check balance and gas":"Revisa el saldo y el gas","Check the unresolved wallet request. A new swap is unavailable until its result is known.":"Revisa la solicitud pendiente en tu billetera. No podrás hacer otro swap hasta conocer su resultado.","Check wallet":"Revisa la billetera","Check wallet request":"Revisa la solicitud en la billetera","Choose a destination network. Timing depends on the route.":"Elige la red de destino. El tiempo depende de la ruta.","Choose a same-chain EVM pair for a limit.":"Para una orden límite elige un par EVM en la misma red.","Choose another token":"Elige otro token","Confirm in wallet":"Confirma en la billetera","Confirm sign-in in your wallet…":"Confirma el inicio de sesión en tu billetera…","Confirm the request in your wallet.":"Confirma la solicitud en tu billetera.","Confirmation rejected.":"Confirmación rechazada.","Confirmed":"Confirmado","Connect the wallet bound to this plan.":"Conecta la billetera vinculada a este plan.","Connect wallet":"Conectar billetera","Connect wallet, choose a pair and amount.":"Conecta la billetera y elige el par y la cantidad.","Could not load invite link. Try again.":"No se pudo cargar el enlace de invitación. Inténtalo de nuevo.","Create plan":"Crear plan","Cross-chain options":"Opciones entre redes","Cross-chain swap · Receive:":"Swap entre redes · Recibes:","Daily":"Diario","Depends on network":"Depende de la red","Enter a minimum rate.":"Introduce un tipo mínimo.","Enter amount":"Introduce la cantidad","Estimated time":"Tiempo estimado","Failed · review to retry":"Fallido · revisa para reintentar","Favorite: ":"Favorito: ","Favorites":"Favoritos","Filled":"Ejecutado","Finding route…":"Buscando ruta…","Full token list temporarily unavailable. ":"La lista completa de tokens no está disponible temporalmente. ","Funding gas…":"Cargando gas…","Gas · ":"Gas · ","Have you rejected or closed this wallet request, with no transaction sent?":"¿Has rechazado o cerrado esta solicitud sin enviar ninguna transacción?","Hourly":"Cada hora","Legacy plan · recreate":"Plan antiguo · vuelve a crearlo","Limit":"Límite","Limit plan":"Plan límite","Loading invite link…":"Cargando enlace de invitación…","Loading network tokens…":"Cargando tokens de la red…","Looking up this contract on every network…":"Buscando este contrato en todas las redes…","Minimum":"Mínimo","Minimum received":"Mínimo a recibir","More network tokens":"Más tokens de la red","My assets":"Mis activos","Network / route costs":"Costes de red / ruta","Network confirmation":"Confirmación de la red","Network: ":"Red: ","No assets here. Choose another network or Popular.":"No hay activos aquí. Elige otra red o Populares.","No fee-verified aggregator route — try another pair or network":"No hay una ruta lista — prueba otro par u otra red","No network found":"No se encontró ninguna red","No plans of this type yet.":"Aún no hay planes de este tipo.","Nothing matches: ":"Sin resultados: ","On selected network":"En la red seleccionada","Open wallet":"Abrir billetera","Order pair, amount or wallet changed.":"Cambió el par, la cantidad o la billetera de la orden.","Pair or amount changed. Review the plan again.":"Cambió el par o la cantidad. Revisa el plan de nuevo.","Partially completed":"Completado parcialmente","Partially updated":"Actualizado parcialmente","Pending":"Pendiente","Popular":"Populares","Preparing":"Preparando","Preparing route and checking balance. No request has been sent to the wallet yet.":"Preparando la ruta y comprobando el saldo. Aún no se ha enviado ninguna solicitud a la billetera.","Preparing swap…":"Preparando el swap…","Previous request · ":"Solicitud anterior · ","Previous swap unresolved":"Swap anterior sin resolver","Price pending":"Precio pendiente","Provided by route":"Lo indica la ruta","Ready for review":"Listo para revisar","Receipt confirmed by the network.":"La red confirmó la transacción.","Recent":"Recientes","Reconnect and swap":"Reconectar y hacer swap","Refresh route":"Actualizar ruta","Refunded":"Reembolsado","Remove plan":"Eliminar plan","Repeat":"Repetir","Request rejected":"Solicitud rechazada","Retry":"Reintentar","Review":"Revisar","Review and sign":"Revisa y firma","Route does not guarantee the limit price. Plan retained.":"La ruta no garantiza el precio límite. El plan se mantiene.","Route partially completed.":"La ruta se completó parcialmente.","Route preparation timed out before a wallet request was sent. Refresh the quote and try again.":"La preparación de la ruta tardó demasiado y no se envió ninguna solicitud a la billetera. Actualiza la cotización e inténtalo de nuevo.","Route refunded funds.":"La ruta devolvió los fondos.","Scheduled":"Programado","Search networks":"Buscar redes","Search tokens":"Buscar tokens","Sign in to view private statistics. Your invite link is already ready to share.":"Inicia sesión para ver las estadísticas privadas. Tu enlace de invitación ya está listo para compartir.","Sign-in declined. No transaction will be sent.":"Inicio de sesión rechazado. No se enviará ninguna transacción.","Signature declined":"Firma rechazada","Some networks did not respond. Known balances are retained; refresh to check the others.":"Algunas redes no respondieron. Se mantienen los saldos conocidos; actualiza para revisar el resto.","Some networks did not respond; known balances are retained.":"Algunas redes no respondieron; se mantienen los saldos conocidos.","Statistics are temporarily unavailable. Your invite link still works.":"Las estadísticas no están disponibles temporalmente. Tu enlace de invitación sigue funcionando.","Status unknown":"Estado desconocido","Submitted":"Enviado","Submitted · awaiting confirmation":"Enviado · esperando confirmación","Swap":"Intercambiar","Swap details":"Detalles del swap","Swap failed. Review error details.":"El swap falló. Revisa los detalles del error.","Swap in progress…":"Swap en curso…","Swap mode":"Modo de swap","Token approval submitted; waiting for network confirmation. The swap has not been sent yet.":"Aprobación del token enviada; esperando confirmación de la red. El swap aún no se ha enviado.","Token lists":"Listas de tokens","Transaction":"Transacción","Transaction found on-chain":"Transacción encontrada en la red","Updating other networks…":"Actualizando otras redes…","Uses the tokens and amount above. Keep this tab open; every swap needs wallet confirmation.":"Usa los tokens y la cantidad de arriba. Mantén esta pestaña abierta; cada swap necesita confirmación en la billetera.","View invite statistics":"Ver estadísticas de invitaciones","Wait for the current swap.":"Espera a que termine el swap actual.","Waiting for source-chain gas. The main swap has not been sent.":"Esperando gas en la red de origen. El swap principal aún no se ha enviado.","Watching":"Vigilando","Weekly":"Semanal","Works for a same-chain EVM pair. The fresh route minimum is verified before signing.":"Funciona con un par EVM en la misma red. El mínimo de la ruta actual se verifica antes de firmar.","Your invite link is ready to share.":"Tu enlace de invitación está listo para compartir.","Your wallet holds no token at this address.":"Tu billetera no tiene ningún token con esta dirección.","min":"min","sources responded":"fuentes respondieron","Unverified token — check the contract address":"Token no verificado: comprueba la dirección del contrato","unverified":"no verificado","On other networks":"En otras redes","Your wallet refused the request without showing it — its link with this site went stale. Reconnect the wallet and tap Swap again.":"Tu billetera rechazó la solicitud sin mostrarla: su conexión con este sitio caducó. Vuelve a conectar la billetera y pulsa «Intercambiar» de nuevo.","Reconnect wallet":"Volver a conectar la billetera","Sell in swap":"Vender en el intercambio","Loss on this swap ≈ {pct}%: you give ≈ {in} and get ≈ {out}. There is little liquidity for this pair — try a smaller amount.":"Pérdida en este intercambio ≈ {pct}%: entregas ≈ {in} y recibes ≈ {out}. Hay poca liquidez para este par: prueba con una cantidad menor.","Found on DEX":"Encontrado en DEX","Searching DEX for this token…":"Buscando este token en DEX…","Searching DEX…":"Buscando en DEX…","Stopped for your safety: the amount in the request does not match yours. If the wallet shows a request, reject it and refresh the quote":"Detenido por tu seguridad: el importe de la solicitud no coincide con el tuyo. Si la billetera muestra una solicitud, recházala y actualiza la cotización","Gas":"Gas","Permission":"Permiso","Fees":"Comisiones","Network gas":"Gas de la red","Bridge fee":"Tarifa del puente","Gas transfer":"Envío de gas","Gas top-up":"Recarga de gas","≈ ${usd} in {sym}, the rest stays yours":"≈ ${usd} en {sym}, el resto es tuyo","Your wallet needs {n} set aside for gas. Tap MAX, the rest stays yours.":"La billetera necesita {n} reservados para gas. Pulsa MAX, lo que sobre es tuyo.","Gas on Ethereum needs about {n}, you have {m}. With less the wallet may refuse to send.":"El gas en Ethereum requiere unos {n} y tienes {m}. Con menos, la billetera puede no enviar la operación.","Kept for gas: {n}, the rest stays yours":"Reservado para gas: {n}, lo que sobre es tuyo","Trust Wallet may show “0 HYPE”. The amount that leaves is {n}.":"Trust Wallet puede mostrar «0 HYPE». En realidad saldrán {n}.","Fees are noticeable for this amount. The larger the amount, the smaller their share.":"Las comisiones pesan en este importe. Cuanto mayor sea, menor será su parte.","Wallet confirmations: {n}. We will guide you through each one.":"Confirmaciones en la billetera: {n}. Te guiaremos en cada una.","One wallet confirmation":"Una confirmación en la billetera","Step {i} of {n}":"Paso {i} de {n}","Funding gas. Nothing to confirm now, the next request will come by itself.":"Recargando gas. No hay nada que confirmar ahora, la siguiente solicitud llegará sola.","Permission sent, waiting for the network. Nothing to confirm now.":"Permiso enviado, esperando a la red. No hay nada que confirmar ahora.","Swap sent, waiting for the network. Nothing more to confirm.":"Intercambio enviado, esperando a la red. No queda nada por confirmar.","Preparing the swap, it takes a few seconds.":"Preparando el intercambio, tardará unos segundos.","Waiting for the network…":"Esperando a la red…","Confirm the gas top-up in {wallet}":"Confirma la recarga de gas en {wallet}","Scanning bridges across networks…":"Buscando una ruta entre redes…","You cancelled the request in your wallet. Nothing was sent.":"Cancelaste la solicitud en la billetera. No se envió nada.","The wallet has not answered yet. Check its history and do not repeat the swap until the result is clear.":"La billetera aún no responde. Revisa su historial y no repitas el intercambio hasta conocer el resultado.","Not enough {sym} for the amount and the network fee.":"No hay suficiente {sym} para el importe y la comisión de red.","The wallet connection was lost. Connect it again and repeat the swap.":"Se perdió la conexión con la billetera. Conéctala de nuevo y repite el intercambio.","Stopped for your safety: the request did not match your swap. Nothing was sent, refresh the quote.":"Detenido por tu seguridad: la solicitud no coincidía con tu intercambio. No se envió nada, actualiza la cotización.","The price has moved. Check the new amount and tap Swap again.":"El precio cambió. Revisa el nuevo importe y pulsa Intercambiar otra vez.","This swap would not go through on the network now. Try a smaller amount or another pair.":"Este intercambio no pasaría ahora en la red. Prueba un importe menor u otro par.","Switch the wallet to {net} and tap Swap again.":"Cambia la billetera a {net} y pulsa Intercambiar otra vez.","There is no route for this pair now. Try another network or coin.":"No hay ruta para este par ahora. Prueba otra red o moneda.","Could not prepare gas for this network. Try again.":"No se pudo preparar el gas para esta red. Inténtalo de nuevo.","The swap was not completed. Refresh the quote and try again.":"El intercambio no se completó. Actualiza la cotización e inténtalo de nuevo."},"ar":{"Opening {w}…":"جارٍ فتح {w}…","Keep this tab open.":"لا تغلق علامة التبويب هذه.","Confirm in {w}, then return here.":"أكّد في {w} ثم عد إلى هنا.","If the app did not open, tap the button again.":"إذا لم يُفتح التطبيق، اضغط الزر مرة أخرى.","Preparing QR for {w}…":"جارٍ تجهيز رمز QR لـ {w}…","Preparing QR…":"جارٍ تجهيز رمز QR…","Loading WalletConnect… Safari may take a few seconds.":"جارٍ تحميل WalletConnect… قد يستغرق Safari بضع ثوانٍ.","Keep this window open.":"لا تغلق هذه النافذة.","Scan with your phone camera to open {w}.":"امسح الرمز بكاميرا هاتفك لفتح {w}.","Preparing {w}…":"جارٍ تجهيز {w}…","Scan once in {w} to sign this swap. You are not logging in again.":"امسح الرمز مرة واحدة في {w} لتوقيع هذه المبادلة. هذا ليس تسجيل دخول جديدًا.","Open {w}":"افتح {w}","Active: ":"نشط: ","Awaiting signature":"بانتظار التوقيع","Balances are currently unavailable.":"الأرصدة غير متاحة حاليًا.","Bridge in progress":"التحويل قيد التنفيذ","Bridge is delivering to the destination network.":"يجري التسليم إلى الشبكة المستلِمة.","Bridging":"قيد التحويل","Check balance and gas":"تحقق من الرصيد والغاز","Check the unresolved wallet request. A new swap is unavailable until its result is known.":"تحقق من الطلب المعلّق في المحفظة. لا يمكن إجراء مبادلة جديدة حتى تُعرف نتيجته.","Check wallet":"تحقق من المحفظة","Check wallet request":"تحقق من طلب المحفظة","Choose a destination network. Timing depends on the route.":"اختر شبكة الاستلام. المدة تعتمد على المسار.","Choose a same-chain EVM pair for a limit.":"لأمر الحد اختر زوج EVM على الشبكة نفسها.","Choose another token":"اختر رمزًا آخر","Confirm in wallet":"أكّد في المحفظة","Confirm sign-in in your wallet…":"أكّد تسجيل الدخول في محفظتك…","Confirm the request in your wallet.":"أكّد الطلب في محفظتك.","Confirmation rejected.":"تم رفض التأكيد.","Confirmed":"تم التأكيد","Connect the wallet bound to this plan.":"اربط المحفظة المرتبطة بهذه الخطة.","Connect wallet":"ربط المحفظة","Connect wallet, choose a pair and amount.":"اربط المحفظة واختر الزوج والمبلغ.","Could not load invite link. Try again.":"تعذّر تحميل رابط الدعوة. حاول مرة أخرى.","Create plan":"إنشاء خطة","Cross-chain options":"خيارات بين الشبكات","Cross-chain swap · Receive:":"مبادلة بين الشبكات · تستلم:","Daily":"يوميًا","Depends on network":"يعتمد على الشبكة","Enter a minimum rate.":"أدخل حدًا أدنى للسعر.","Enter amount":"أدخل المبلغ","Estimated time":"الوقت المتوقع","Failed · review to retry":"فشل · راجع لإعادة المحاولة","Favorite: ":"المفضلة: ","Favorites":"المفضلة","Filled":"تم التنفيذ","Finding route…":"جارٍ البحث عن مسار…","Full token list temporarily unavailable. ":"قائمة الرموز الكاملة غير متاحة مؤقتًا. ","Funding gas…":"جارٍ تمويل الغاز…","Gas · ":"الغاز · ","Have you rejected or closed this wallet request, with no transaction sent?":"هل رفضت هذا الطلب أو أغلقته دون إرسال أي معاملة؟","Hourly":"كل ساعة","Legacy plan · recreate":"خطة قديمة · أعد إنشاءها","Limit":"حد","Limit plan":"خطة الحد","Loading invite link…":"جارٍ تحميل رابط الدعوة…","Loading network tokens…":"جارٍ تحميل رموز الشبكة…","Looking up this contract on every network…":"جارٍ البحث عن هذا العقد في كل الشبكات…","Minimum":"الحد الأدنى","Minimum received":"الحد الأدنى المستلم","More network tokens":"مزيد من رموز الشبكة","My assets":"أصولي","Network / route costs":"تكاليف الشبكة / المسار","Network confirmation":"تأكيد الشبكة","Network: ":"الشبكة: ","No assets here. Choose another network or Popular.":"لا توجد أصول هنا. اختر شبكة أخرى أو «الشائعة».","No fee-verified aggregator route — try another pair or network":"لا يوجد مسار جاهز — جرّب زوجًا أو شبكة أخرى","No network found":"لم يتم العثور على شبكة","No plans of this type yet.":"لا توجد خطط من هذا النوع بعد.","Nothing matches: ":"لا نتائج: ","On selected network":"على الشبكة المختارة","Open wallet":"فتح المحفظة","Order pair, amount or wallet changed.":"تغيّر زوج الأمر أو المبلغ أو المحفظة.","Pair or amount changed. Review the plan again.":"تغيّر الزوج أو المبلغ. راجع الخطة مرة أخرى.","Partially completed":"اكتمل جزئيًا","Partially updated":"تم التحديث جزئيًا","Pending":"قيد الانتظار","Popular":"الشائعة","Preparing":"جارٍ التحضير","Preparing route and checking balance. No request has been sent to the wallet yet.":"جارٍ تحضير المسار والتحقق من الرصيد. لم يُرسل أي طلب إلى المحفظة بعد.","Preparing swap…":"جارٍ تحضير المبادلة…","Previous request · ":"الطلب السابق · ","Previous swap unresolved":"مبادلة سابقة غير محسومة","Price pending":"السعر قيد التحديد","Provided by route":"يحدده المسار","Ready for review":"جاهز للمراجعة","Receipt confirmed by the network.":"أكّدت الشبكة المعاملة.","Recent":"الأخيرة","Reconnect and swap":"أعد الربط وبادِل","Refresh route":"تحديث المسار","Refunded":"تم الاسترداد","Remove plan":"حذف الخطة","Repeat":"تكرار","Request rejected":"تم رفض الطلب","Retry":"إعادة المحاولة","Review":"مراجعة","Review and sign":"راجع ووقّع","Route does not guarantee the limit price. Plan retained.":"المسار لا يضمن سعر الحد. تم الاحتفاظ بالخطة.","Route partially completed.":"اكتمل المسار جزئيًا.","Route preparation timed out before a wallet request was sent. Refresh the quote and try again.":"انتهت مهلة تحضير المسار قبل إرسال أي طلب إلى المحفظة. حدّث السعر وحاول مرة أخرى.","Route refunded funds.":"أعاد المسار الأموال.","Scheduled":"مجدول","Search networks":"ابحث عن شبكة","Search tokens":"ابحث عن رمز","Sign in to view private statistics. Your invite link is already ready to share.":"سجّل الدخول لعرض الإحصاءات الخاصة. رابط دعوتك جاهز للمشاركة.","Sign-in declined. No transaction will be sent.":"تم رفض تسجيل الدخول. لن تُرسل أي معاملة.","Signature declined":"تم رفض التوقيع","Some networks did not respond. Known balances are retained; refresh to check the others.":"بعض الشبكات لم تستجب. تم الاحتفاظ بالأرصدة المعروفة؛ حدّث للتحقق من الباقي.","Some networks did not respond; known balances are retained.":"بعض الشبكات لم تستجب؛ تم الاحتفاظ بالأرصدة المعروفة.","Statistics are temporarily unavailable. Your invite link still works.":"الإحصاءات غير متاحة مؤقتًا. رابط دعوتك ما زال يعمل.","Status unknown":"الحالة غير معروفة","Submitted":"تم الإرسال","Submitted · awaiting confirmation":"تم الإرسال · بانتظار التأكيد","Swap":"مبادلة","Swap details":"تفاصيل المبادلة","Swap failed. Review error details.":"فشلت المبادلة. راجع تفاصيل الخطأ.","Swap in progress…":"المبادلة جارية…","Swap mode":"وضع المبادلة","Token approval submitted; waiting for network confirmation. The swap has not been sent yet.":"تم إرسال موافقة الرمز؛ بانتظار تأكيد الشبكة. لم تُرسل المبادلة بعد.","Token lists":"قوائم الرموز","Transaction":"المعاملة","Transaction found on-chain":"تم العثور على المعاملة في الشبكة","Updating other networks…":"جارٍ تحديث الشبكات الأخرى…","Uses the tokens and amount above. Keep this tab open; every swap needs wallet confirmation.":"يستخدم الرموز والمبلغ أعلاه. أبقِ هذه الصفحة مفتوحة؛ كل مبادلة تحتاج تأكيدًا في المحفظة.","View invite statistics":"عرض إحصاءات الدعوات","Wait for the current swap.":"انتظر انتهاء المبادلة الحالية.","Waiting for source-chain gas. The main swap has not been sent.":"بانتظار الغاز في الشبكة المرسِلة. لم تُرسل المبادلة الرئيسية.","Watching":"قيد المراقبة","Weekly":"أسبوعيًا","Works for a same-chain EVM pair. The fresh route minimum is verified before signing.":"يعمل مع زوج EVM على الشبكة نفسها. يتم التحقق من الحد الأدنى للمسار الحالي قبل التوقيع.","Your invite link is ready to share.":"رابط دعوتك جاهز للمشاركة.","Your wallet holds no token at this address.":"لا تحتوي محفظتك على رمز بهذا العنوان.","min":"د","sources responded":"مصادر استجابت","Unverified token — check the contract address":"رمز غير موثّق — تحقّق من عنوان العقد","unverified":"غير موثّق","On other networks":"على شبكات أخرى","Your wallet refused the request without showing it — its link with this site went stale. Reconnect the wallet and tap Swap again.":"رفضت محفظتك الطلب دون أن تعرضه — انتهت صلاحية ربطها بهذا الموقع. أعد ربط المحفظة واضغط «مبادلة» مرة أخرى.","Reconnect wallet":"إعادة ربط المحفظة","Sell in swap":"بيع عبر المبادلة","Loss on this swap ≈ {pct}%: you give ≈ {in} and get ≈ {out}. There is little liquidity for this pair — try a smaller amount.":"الخسارة في هذه المبادلة ≈ {pct}%: تدفع ≈ {in} وتحصل على ≈ {out}. السيولة لهذا الزوج قليلة — جرّب مبلغًا أصغر.","Found on DEX":"وُجد على DEX","Searching DEX for this token…":"نبحث عن هذا الرمز على DEX…","Searching DEX…":"نبحث على DEX…","Stopped for your safety: the amount in the request does not match yours. If the wallet shows a request, reject it and refresh the quote":"أُوقف لحمايتك: المبلغ في الطلب لا يطابق مبلغك. إذا أظهرت المحفظة طلبًا فارفضه وحدّث السعر","Gas":"الغاز","Permission":"الإذن","Fees":"الرسوم","Network gas":"غاز الشبكة","Bridge fee":"رسوم الجسر","Gas transfer":"تحويل الغاز","Gas top-up":"تعبئة الغاز","≈ ${usd} in {sym}, the rest stays yours":"≈ ${usd} بعملة {sym}، والباقي لك","Your wallet needs {n} set aside for gas. Tap MAX, the rest stays yours.":"تحتاج المحفظة إلى إبقاء {n} للغاز. اضغط MAX، والباقي لك.","Gas on Ethereum needs about {n}, you have {m}. With less the wallet may refuse to send.":"يحتاج الغاز على Ethereum إلى نحو {n} ولديك {m}. بأقل من ذلك قد ترفض المحفظة الإرسال.","Kept for gas: {n}, the rest stays yours":"محجوز للغاز: {n}، والباقي لك","Trust Wallet may show “0 HYPE”. The amount that leaves is {n}.":"قد تعرض Trust Wallet «0 HYPE». المبلغ الفعلي الذي سيُخصم هو {n}.","Fees are noticeable for this amount. The larger the amount, the smaller their share.":"الرسوم ملحوظة لهذا المبلغ. كلما كبر المبلغ صغرت حصتها.","Wallet confirmations: {n}. We will guide you through each one.":"التأكيدات في المحفظة: {n}. سنرشدك في كل خطوة.","One wallet confirmation":"تأكيد واحد في المحفظة","Step {i} of {n}":"الخطوة {i} من {n}","Funding gas. Nothing to confirm now, the next request will come by itself.":"تعبئة الغاز جارية. لا شيء لتأكيده الآن، وسيصل الطلب التالي تلقائيًا.","Permission sent, waiting for the network. Nothing to confirm now.":"أُرسل الإذن وننتظر الشبكة. لا شيء لتأكيده الآن.","Swap sent, waiting for the network. Nothing more to confirm.":"أُرسل التبادل وننتظر الشبكة. لا شيء آخر لتأكيده.","Preparing the swap, it takes a few seconds.":"نجهّز التبادل، يستغرق بضع ثوانٍ.","Waiting for the network…":"بانتظار الشبكة…","Confirm the gas top-up in {wallet}":"أكّد تعبئة الغاز في {wallet}","Scanning bridges across networks…":"نبحث عن مسار بين الشبكات…","You cancelled the request in your wallet. Nothing was sent.":"ألغيت الطلب في المحفظة. لم يُرسل شيء.","The wallet has not answered yet. Check its history and do not repeat the swap until the result is clear.":"لم تجب المحفظة بعد. راجع سجلها ولا تكرر التبادل حتى تتضح النتيجة.","Not enough {sym} for the amount and the network fee.":"رصيد {sym} لا يكفي للمبلغ ورسوم الشبكة.","The wallet connection was lost. Connect it again and repeat the swap.":"انقطع الاتصال بالمحفظة. أعد توصيلها وكرر التبادل.","Stopped for your safety: the request did not match your swap. Nothing was sent, refresh the quote.":"أُوقف لحمايتك: الطلب لا يطابق تبادلك. لم يُرسل شيء، حدّث السعر.","The price has moved. Check the new amount and tap Swap again.":"تغيّر السعر. راجع المبلغ الجديد واضغط على التبادل مرة أخرى.","This swap would not go through on the network now. Try a smaller amount or another pair.":"لن ينجح هذا التبادل على الشبكة الآن. جرّب مبلغًا أصغر أو زوجًا آخر.","Switch the wallet to {net} and tap Swap again.":"بدّل المحفظة إلى {net} واضغط على التبادل مرة أخرى.","There is no route for this pair now. Try another network or coin.":"لا يوجد مسار لهذا الزوج الآن. جرّب شبكة أو عملة أخرى.","Could not prepare gas for this network. Try again.":"تعذر تجهيز الغاز لهذه الشبكة. حاول مرة أخرى.","The swap was not completed. Refresh the quote and try again.":"لم يكتمل التبادل. حدّث السعر وحاول مرة أخرى."},"zh":{"Opening {w}…":"正在打开 {w}…","Keep this tab open.":"请勿关闭此标签页。","Confirm in {w}, then return here.":"在 {w} 中确认，然后返回此处。","If the app did not open, tap the button again.":"如果应用没有打开，请再次点击按钮。","Preparing QR for {w}…":"正在为 {w} 准备二维码…","Preparing QR…":"正在准备二维码…","Loading WalletConnect… Safari may take a few seconds.":"正在加载 WalletConnect… Safari 可能需要几秒钟。","Keep this window open.":"请勿关闭此窗口。","Scan with your phone camera to open {w}.":"用手机相机扫码打开 {w}。","Preparing {w}…":"正在准备 {w}…","Scan once in {w} to sign this swap. You are not logging in again.":"在 {w} 中扫码一次即可签署此次兑换，无需重新登录。","Open {w}":"打开 {w}","Active: ":"进行中：","Awaiting signature":"等待签名","Balances are currently unavailable.":"余额暂时不可用。","Bridge in progress":"跨链转账进行中","Bridge is delivering to the destination network.":"跨链桥正在向目标网络交付。","Bridging":"跨链中","Check balance and gas":"检查余额和 Gas","Check the unresolved wallet request. A new swap is unavailable until its result is known.":"请检查钱包中未完成的请求。在其结果确定前无法发起新的兑换。","Check wallet":"检查钱包","Check wallet request":"检查钱包请求","Choose a destination network. Timing depends on the route.":"选择目标网络。用时取决于路由。","Choose a same-chain EVM pair for a limit.":"限价单请选择同一 EVM 网络内的交易对。","Choose another token":"选择其他代币","Confirm in wallet":"在钱包中确认","Confirm sign-in in your wallet…":"请在钱包中确认登录…","Confirm the request in your wallet.":"请在钱包中确认请求。","Confirmation rejected.":"确认已被拒绝。","Confirmed":"已确认","Connect the wallet bound to this plan.":"请连接与此计划绑定的钱包。","Connect wallet":"连接钱包","Connect wallet, choose a pair and amount.":"连接钱包，选择交易对和数量。","Could not load invite link. Try again.":"无法加载邀请链接，请重试。","Create plan":"创建计划","Cross-chain options":"跨链选项","Cross-chain swap · Receive:":"跨链兑换 · 收到：","Daily":"每天","Depends on network":"取决于网络","Enter a minimum rate.":"请输入最低汇率。","Enter amount":"输入数量","Estimated time":"预计时间","Failed · review to retry":"失败 · 检查后重试","Favorite: ":"收藏：","Favorites":"收藏","Filled":"已成交","Finding route…":"正在寻找路由…","Full token list temporarily unavailable. ":"完整代币列表暂时不可用。","Funding gas…":"正在补充 Gas…","Gas · ":"Gas · ","Have you rejected or closed this wallet request, with no transaction sent?":"你是否已拒绝或关闭此钱包请求，且未发送任何交易？","Hourly":"每小时","Legacy plan · recreate":"旧计划 · 请重新创建","Limit":"限价","Limit plan":"限价计划","Loading invite link…":"正在加载邀请链接…","Loading network tokens…":"正在加载网络代币…","Looking up this contract on every network…":"正在所有网络中查找此合约…","Minimum":"最低","Minimum received":"最少收到","More network tokens":"更多网络代币","My assets":"我的资产","Network / route costs":"网络 / 路由费用","Network confirmation":"网络确认","Network: ":"网络：","No assets here. Choose another network or Popular.":"这里没有资产。请选择其他网络或「热门」。","No fee-verified aggregator route — try another pair or network":"暂无可用路由 — 请尝试其他交易对或网络","No network found":"未找到网络","No plans of this type yet.":"暂无此类计划。","Nothing matches: ":"无匹配结果：","On selected network":"所选网络","Open wallet":"打开钱包","Order pair, amount or wallet changed.":"订单的交易对、数量或钱包已更改。","Pair or amount changed. Review the plan again.":"交易对或数量已更改，请重新检查计划。","Partially completed":"部分完成","Partially updated":"部分已更新","Pending":"待处理","Popular":"热门","Preparing":"准备中","Preparing route and checking balance. No request has been sent to the wallet yet.":"正在准备路由并检查余额。尚未向钱包发送任何请求。","Preparing swap…":"正在准备兑换…","Previous request · ":"上一个请求 · ","Previous swap unresolved":"上一笔兑换未完成","Price pending":"价格待定","Provided by route":"由路由提供","Ready for review":"待检查","Receipt confirmed by the network.":"网络已确认交易。","Recent":"最近","Reconnect and swap":"重新连接并兑换","Refresh route":"刷新路由","Refunded":"已退款","Remove plan":"删除计划","Repeat":"重复","Request rejected":"请求已被拒绝","Retry":"重试","Review":"检查","Review and sign":"检查并签名","Route does not guarantee the limit price. Plan retained.":"路由无法保证限价，计划已保留。","Route partially completed.":"路由部分完成。","Route preparation timed out before a wallet request was sent. Refresh the quote and try again.":"路由准备超时，未向钱包发送请求。请刷新报价后重试。","Route refunded funds.":"路由已退回资金。","Scheduled":"已排程","Search networks":"搜索网络","Search tokens":"搜索代币","Sign in to view private statistics. Your invite link is already ready to share.":"登录后可查看私人统计。你的邀请链接已可分享。","Sign-in declined. No transaction will be sent.":"登录已被拒绝，不会发送任何交易。","Signature declined":"签名已被拒绝","Some networks did not respond. Known balances are retained; refresh to check the others.":"部分网络未响应。已保留已知余额，刷新以检查其余网络。","Some networks did not respond; known balances are retained.":"部分网络未响应，已保留已知余额。","Statistics are temporarily unavailable. Your invite link still works.":"统计暂时不可用，你的邀请链接仍然有效。","Status unknown":"状态未知","Submitted":"已提交","Submitted · awaiting confirmation":"已提交 · 等待确认","Swap":"兑换","Swap details":"兑换详情","Swap failed. Review error details.":"兑换失败，请查看错误详情。","Swap in progress…":"兑换进行中…","Swap mode":"兑换模式","Token approval submitted; waiting for network confirmation. The swap has not been sent yet.":"代币授权已提交，等待网络确认。兑换尚未发送。","Token lists":"代币列表","Transaction":"交易","Transaction found on-chain":"已在链上找到交易","Updating other networks…":"正在更新其他网络…","Uses the tokens and amount above. Keep this tab open; every swap needs wallet confirmation.":"使用上方的代币和数量。请保持此页面打开，每笔兑换都需要在钱包中确认。","View invite statistics":"查看邀请统计","Wait for the current swap.":"请等待当前兑换完成。","Waiting for source-chain gas. The main swap has not been sent.":"正在等待源网络的 Gas。主兑换尚未发送。","Watching":"监控中","Weekly":"每周","Works for a same-chain EVM pair. The fresh route minimum is verified before signing.":"适用于同一 EVM 网络内的交易对。签名前会校验最新路由的最低值。","Your invite link is ready to share.":"你的邀请链接已可分享。","Your wallet holds no token at this address.":"你的钱包中没有此地址的代币。","min":"分钟","sources responded":"个来源已响应","Unverified token — check the contract address":"未验证的代币 — 请核对合约地址","unverified":"未验证","On other networks":"其他网络","Your wallet refused the request without showing it — its link with this site went stale. Reconnect the wallet and tap Swap again.":"钱包没有显示请求就拒绝了它——钱包与本站的连接已失效。请重新连接钱包，然后再次点击「兑换」。","Reconnect wallet":"重新连接钱包","Sell in swap":"在兑换中卖出","Loss on this swap ≈ {pct}%: you give ≈ {in} and get ≈ {out}. There is little liquidity for this pair — try a smaller amount.":"本次兑换损失约 {pct}%：付出约 {in}，得到约 {out}。该交易对流动性很少——请尝试更小的金额。","Found on DEX":"在 DEX 上找到","Searching DEX for this token…":"正在 DEX 上搜索此代币…","Searching DEX…":"正在搜索 DEX…","Stopped for your safety: the amount in the request does not match yours. If the wallet shows a request, reject it and refresh the quote":"已为您的安全停止:请求金额与您输入的不一致。如果钱包显示请求,请拒绝并刷新报价","Gas":"Gas","Permission":"授权","Fees":"费用","Network gas":"网络 Gas","Bridge fee":"跨链桥费用","Gas transfer":"Gas 转账","Gas top-up":"补充 Gas","≈ ${usd} in {sym}, the rest stays yours":"≈ ${usd} 的 {sym},剩余归您","Your wallet needs {n} set aside for gas. Tap MAX, the rest stays yours.":"钱包需预留 {n} 作为 Gas。点按 MAX，剩余归你。","Gas on Ethereum needs about {n}, you have {m}. With less the wallet may refuse to send.":"以太坊 Gas 约需 {n}，你有 {m}。不足时钱包可能拒绝发送。","Kept for gas: {n}, the rest stays yours":"已预留 Gas：{n}，剩余归你","Trust Wallet may show “0 HYPE”. The amount that leaves is {n}.":"Trust Wallet 可能显示“0 HYPE”，实际转出 {n}。","Fees are noticeable for this amount. The larger the amount, the smaller their share.":"对此金额来说费用占比较高。金额越大,占比越小。","Wallet confirmations: {n}. We will guide you through each one.":"钱包确认次数:{n}。每一步都会有提示。","One wallet confirmation":"只需钱包确认一次","Step {i} of {n}":"第 {i} 步,共 {n} 步","Funding gas. Nothing to confirm now, the next request will come by itself.":"正在补充 Gas。现在无需确认,下一个请求会自动出现。","Permission sent, waiting for the network. Nothing to confirm now.":"授权已发送,等待网络确认。现在无需操作。","Swap sent, waiting for the network. Nothing more to confirm.":"兑换已发送,等待网络确认。无需再确认。","Preparing the swap, it takes a few seconds.":"正在准备兑换,需要几秒钟。","Waiting for the network…":"等待网络确认…","Confirm the gas top-up in {wallet}":"请在 {wallet} 中确认补充 Gas","Scanning bridges across networks…":"正在查找跨链路线…","You cancelled the request in your wallet. Nothing was sent.":"您在钱包中取消了请求。未发送任何资金。","The wallet has not answered yet. Check its history and do not repeat the swap until the result is clear.":"钱包尚未响应。请查看钱包记录,结果明确前不要重复兑换。","Not enough {sym} for the amount and the network fee.":"{sym} 不足以支付金额和网络费用。","The wallet connection was lost. Connect it again and repeat the swap.":"与钱包的连接已断开。请重新连接后再兑换。","Stopped for your safety: the request did not match your swap. Nothing was sent, refresh the quote.":"已为您的安全停止:请求与您的兑换不一致。未发送资金,请刷新报价。","The price has moved. Check the new amount and tap Swap again.":"价格已变动。请确认新金额后再次点击兑换。","This swap would not go through on the network now. Try a smaller amount or another pair.":"此兑换目前无法在网络上完成。请尝试更小金额或其他交易对。","Switch the wallet to {net} and tap Swap again.":"请将钱包切换到 {net},然后再次点击兑换。","There is no route for this pair now. Try another network or coin.":"此交易对目前没有路线。请尝试其他网络或代币。","Could not prepare gas for this network. Try again.":"无法为此网络准备 Gas。请重试。","The swap was not completed. Refresh the quote and try again.":"兑换未完成。请刷新报价后重试。"},"hi":{"Opening {w}…":"{w} खोला जा रहा है…","Keep this tab open.":"यह टैब बंद न करें।","Confirm in {w}, then return here.":"{w} में पुष्टि करें, फिर यहाँ लौटें।","If the app did not open, tap the button again.":"अगर ऐप नहीं खुला, तो बटन फिर दबाएँ।","Preparing QR for {w}…":"{w} के लिए QR तैयार हो रहा है…","Preparing QR…":"QR तैयार हो रहा है…","Loading WalletConnect… Safari may take a few seconds.":"WalletConnect लोड हो रहा है… Safari में कुछ सेकंड लग सकते हैं।","Keep this window open.":"यह विंडो बंद न करें।","Scan with your phone camera to open {w}.":"{w} खोलने के लिए फ़ोन के कैमरे से स्कैन करें।","Preparing {w}…":"{w} तैयार हो रहा है…","Scan once in {w} to sign this swap. You are not logging in again.":"इस स्वैप पर हस्ताक्षर के लिए {w} में एक बार स्कैन करें। यह दोबारा लॉगिन नहीं है।","Open {w}":"{w} खोलें","Active: ":"सक्रिय: ","Awaiting signature":"हस्ताक्षर की प्रतीक्षा","Balances are currently unavailable.":"बैलेंस अभी उपलब्ध नहीं हैं।","Bridge in progress":"ब्रिज जारी है","Bridge is delivering to the destination network.":"ब्रिज गंतव्य नेटवर्क पर पहुँचा रहा है।","Bridging":"ब्रिज हो रहा है","Check balance and gas":"बैलेंस और गैस जाँचें","Check the unresolved wallet request. A new swap is unavailable until its result is known.":"वॉलेट में लंबित अनुरोध जाँचें। उसका परिणाम पता चलने तक नया स्वैप उपलब्ध नहीं है।","Check wallet":"वॉलेट जाँचें","Check wallet request":"वॉलेट अनुरोध जाँचें","Choose a destination network. Timing depends on the route.":"गंतव्य नेटवर्क चुनें। समय रूट पर निर्भर करता है।","Choose a same-chain EVM pair for a limit.":"लिमिट के लिए एक ही नेटवर्क की EVM जोड़ी चुनें।","Choose another token":"दूसरा टोकन चुनें","Confirm in wallet":"वॉलेट में पुष्टि करें","Confirm sign-in in your wallet…":"अपने वॉलेट में साइन-इन की पुष्टि करें…","Confirm the request in your wallet.":"अपने वॉलेट में अनुरोध की पुष्टि करें।","Confirmation rejected.":"पुष्टि अस्वीकार की गई।","Confirmed":"पुष्टि हुई","Connect the wallet bound to this plan.":"इस योजना से जुड़ा वॉलेट कनेक्ट करें।","Connect wallet":"वॉलेट कनेक्ट करें","Connect wallet, choose a pair and amount.":"वॉलेट कनेक्ट करें, जोड़ी और राशि चुनें।","Could not load invite link. Try again.":"आमंत्रण लिंक लोड नहीं हुआ। फिर से कोशिश करें।","Create plan":"योजना बनाएँ","Cross-chain options":"क्रॉस-चेन विकल्प","Cross-chain swap · Receive:":"क्रॉस-चेन स्वैप · मिलेगा:","Daily":"रोज़ाना","Depends on network":"नेटवर्क पर निर्भर","Enter a minimum rate.":"न्यूनतम दर दर्ज करें।","Enter amount":"राशि दर्ज करें","Estimated time":"अनुमानित समय","Failed · review to retry":"विफल · दोबारा कोशिश के लिए जाँचें","Favorite: ":"पसंदीदा: ","Favorites":"पसंदीदा","Filled":"पूरा हुआ","Finding route…":"रूट खोजा जा रहा है…","Full token list temporarily unavailable. ":"पूरी टोकन सूची अस्थायी रूप से उपलब्ध नहीं है। ","Funding gas…":"गैस भरी जा रही है…","Gas · ":"गैस · ","Have you rejected or closed this wallet request, with no transaction sent?":"क्या आपने यह वॉलेट अनुरोध बिना कोई लेनदेन भेजे अस्वीकार या बंद किया?","Hourly":"हर घंटे","Legacy plan · recreate":"पुरानी योजना · फिर से बनाएँ","Limit":"लिमिट","Limit plan":"लिमिट योजना","Loading invite link…":"आमंत्रण लिंक लोड हो रहा है…","Loading network tokens…":"नेटवर्क टोकन लोड हो रहे हैं…","Looking up this contract on every network…":"यह कॉन्ट्रैक्ट सभी नेटवर्क पर खोजा जा रहा है…","Minimum":"न्यूनतम","Minimum received":"न्यूनतम प्राप्त","More network tokens":"नेटवर्क के और टोकन","My assets":"मेरी संपत्तियाँ","Network / route costs":"नेटवर्क / रूट लागत","Network confirmation":"नेटवर्क पुष्टि","Network: ":"नेटवर्क: ","No assets here. Choose another network or Popular.":"यहाँ कोई संपत्ति नहीं। दूसरा नेटवर्क या लोकप्रिय चुनें।","No fee-verified aggregator route — try another pair or network":"कोई तैयार रूट नहीं — दूसरी जोड़ी या नेटवर्क आज़माएँ","No network found":"कोई नेटवर्क नहीं मिला","No plans of this type yet.":"इस प्रकार की कोई योजना अभी नहीं है।","Nothing matches: ":"कोई मेल नहीं: ","On selected network":"चुने गए नेटवर्क पर","Open wallet":"वॉलेट खोलें","Order pair, amount or wallet changed.":"ऑर्डर की जोड़ी, राशि या वॉलेट बदल गया।","Pair or amount changed. Review the plan again.":"जोड़ी या राशि बदल गई। योजना फिर से जाँचें।","Partially completed":"आंशिक रूप से पूरा","Partially updated":"आंशिक रूप से अपडेट","Pending":"लंबित","Popular":"लोकप्रिय","Preparing":"तैयारी","Preparing route and checking balance. No request has been sent to the wallet yet.":"रूट तैयार हो रहा है और बैलेंस जाँचा जा रहा है। वॉलेट को अभी कोई अनुरोध नहीं भेजा गया।","Preparing swap…":"स्वैप तैयार हो रहा है…","Previous request · ":"पिछला अनुरोध · ","Previous swap unresolved":"पिछला स्वैप अनसुलझा है","Price pending":"कीमत लंबित","Provided by route":"रूट द्वारा दिया गया","Ready for review":"जाँच के लिए तैयार","Receipt confirmed by the network.":"नेटवर्क ने लेनदेन की पुष्टि की।","Recent":"हाल के","Reconnect and swap":"फिर से कनेक्ट करें और स्वैप करें","Refresh route":"रूट रीफ़्रेश करें","Refunded":"धनवापसी हुई","Remove plan":"योजना हटाएँ","Repeat":"दोहराएँ","Request rejected":"अनुरोध अस्वीकार हुआ","Retry":"फिर कोशिश करें","Review":"जाँचें","Review and sign":"जाँचें और हस्ताक्षर करें","Route does not guarantee the limit price. Plan retained.":"रूट लिमिट कीमत की गारंटी नहीं देता। योजना बनी रहेगी।","Route partially completed.":"रूट आंशिक रूप से पूरा हुआ।","Route preparation timed out before a wallet request was sent. Refresh the quote and try again.":"वॉलेट अनुरोध भेजने से पहले रूट की तैयारी का समय खत्म हो गया। कोट रीफ़्रेश करके फिर कोशिश करें।","Route refunded funds.":"रूट ने धनवापसी कर दी।","Scheduled":"निर्धारित","Search networks":"नेटवर्क खोजें","Search tokens":"टोकन खोजें","Sign in to view private statistics. Your invite link is already ready to share.":"निजी आँकड़े देखने के लिए साइन इन करें। आपका आमंत्रण लिंक शेयर करने के लिए तैयार है।","Sign-in declined. No transaction will be sent.":"साइन-इन अस्वीकार हुआ। कोई लेनदेन नहीं भेजा जाएगा।","Signature declined":"हस्ताक्षर अस्वीकार हुआ","Some networks did not respond. Known balances are retained; refresh to check the others.":"कुछ नेटवर्क ने जवाब नहीं दिया। ज्ञात बैलेंस रखे गए हैं; बाकी जाँचने के लिए रीफ़्रेश करें।","Some networks did not respond; known balances are retained.":"कुछ नेटवर्क ने जवाब नहीं दिया; ज्ञात बैलेंस रखे गए हैं।","Statistics are temporarily unavailable. Your invite link still works.":"आँकड़े अस्थायी रूप से उपलब्ध नहीं हैं। आपका आमंत्रण लिंक काम कर रहा है।","Status unknown":"स्थिति अज्ञात","Submitted":"भेजा गया","Submitted · awaiting confirmation":"भेजा गया · पुष्टि की प्रतीक्षा","Swap":"स्वैप","Swap details":"स्वैप विवरण","Swap failed. Review error details.":"स्वैप विफल हुआ। त्रुटि का विवरण देखें।","Swap in progress…":"स्वैप जारी है…","Swap mode":"स्वैप मोड","Token approval submitted; waiting for network confirmation. The swap has not been sent yet.":"टोकन अनुमति भेजी गई; नेटवर्क पुष्टि की प्रतीक्षा। स्वैप अभी नहीं भेजा गया।","Token lists":"टोकन सूचियाँ","Transaction":"लेनदेन","Transaction found on-chain":"लेनदेन नेटवर्क पर मिला","Updating other networks…":"अन्य नेटवर्क अपडेट हो रहे हैं…","Uses the tokens and amount above. Keep this tab open; every swap needs wallet confirmation.":"ऊपर दिए टोकन और राशि का उपयोग होता है। यह टैब खुला रखें; हर स्वैप के लिए वॉलेट पुष्टि चाहिए।","View invite statistics":"आमंत्रण आँकड़े देखें","Wait for the current swap.":"मौजूदा स्वैप पूरा होने तक प्रतीक्षा करें।","Waiting for source-chain gas. The main swap has not been sent.":"स्रोत नेटवर्क पर गैस की प्रतीक्षा। मुख्य स्वैप अभी नहीं भेजा गया।","Watching":"निगरानी में","Weekly":"साप्ताहिक","Works for a same-chain EVM pair. The fresh route minimum is verified before signing.":"एक ही नेटवर्क की EVM जोड़ी के लिए। हस्ताक्षर से पहले ताज़ा रूट का न्यूनतम जाँचा जाता है।","Your invite link is ready to share.":"आपका आमंत्रण लिंक शेयर करने के लिए तैयार है।","Your wallet holds no token at this address.":"आपके वॉलेट में इस पते का कोई टोकन नहीं है।","min":"मिनट","sources responded":"स्रोतों ने जवाब दिया","Unverified token — check the contract address":"असत्यापित टोकन — कॉन्ट्रैक्ट पता जाँचें","unverified":"असत्यापित","On other networks":"अन्य नेटवर्क पर","Your wallet refused the request without showing it — its link with this site went stale. Reconnect the wallet and tap Swap again.":"आपके वॉलेट ने अनुरोध दिखाए बिना अस्वीकार कर दिया — इस साइट से उसका कनेक्शन पुराना हो गया है। वॉलेट फिर से कनेक्ट करें और दोबारा «स्वैप» दबाएँ।","Reconnect wallet":"वॉलेट फिर से कनेक्ट करें","Sell in swap":"स्वैप में बेचें","Loss on this swap ≈ {pct}%: you give ≈ {in} and get ≈ {out}. There is little liquidity for this pair — try a smaller amount.":"इस स्वैप में नुकसान ≈ {pct}%: आप ≈ {in} देंगे और ≈ {out} पाएँगे। इस जोड़ी में लिक्विडिटी बहुत कम है — छोटी राशि आज़माएँ।","Found on DEX":"DEX पर मिला","Searching DEX for this token…":"DEX पर यह टोकन खोज रहे हैं…","Searching DEX…":"DEX पर खोज रहे हैं…","Stopped for your safety: the amount in the request does not match yours. If the wallet shows a request, reject it and refresh the quote":"आपकी सुरक्षा के लिए रोका गया: अनुरोध की राशि आपकी राशि से मेल नहीं खाती। वॉलेट में अनुरोध दिखे तो अस्वीकार करें और भाव रीफ़्रेश करें","Gas":"गैस","Permission":"अनुमति","Fees":"शुल्क","Network gas":"नेटवर्क गैस","Bridge fee":"ब्रिज शुल्क","Gas transfer":"गैस ट्रांसफ़र","Gas top-up":"गैस टॉप-अप","≈ ${usd} in {sym}, the rest stays yours":"{sym} में ≈ ${usd}, बाकी आपका","Your wallet needs {n} set aside for gas. Tap MAX, the rest stays yours.":"वॉलेट को गैस के लिए {n} बचाकर रखना है। MAX दबाएँ, बचा हुआ आपका।","Gas on Ethereum needs about {n}, you have {m}. With less the wallet may refuse to send.":"Ethereum पर गैस के लिए लगभग {n} चाहिए, आपके पास {m} है। इससे कम पर वॉलेट भेजने से मना कर सकता है।","Kept for gas: {n}, the rest stays yours":"गैस के लिए रखा: {n}, बचा हुआ आपका","Trust Wallet may show “0 HYPE”. The amount that leaves is {n}.":"Trust Wallet “0 HYPE” दिखा सकता है। असल में {n} कटेगा।","Fees are noticeable for this amount. The larger the amount, the smaller their share.":"इस राशि पर शुल्क ज़्यादा हैं। राशि जितनी बड़ी, हिस्सा उतना छोटा।","Wallet confirmations: {n}. We will guide you through each one.":"वॉलेट में पुष्टियाँ: {n}। हर कदम पर हम बताएँगे।","One wallet confirmation":"वॉलेट में एक पुष्टि","Step {i} of {n}":"चरण {i} / {n}","Funding gas. Nothing to confirm now, the next request will come by itself.":"गैस भरी जा रही है। अभी कुछ पुष्टि नहीं करना, अगला अनुरोध अपने आप आएगा।","Permission sent, waiting for the network. Nothing to confirm now.":"अनुमति भेज दी गई, नेटवर्क की प्रतीक्षा है। अभी कुछ पुष्टि नहीं करना।","Swap sent, waiting for the network. Nothing more to confirm.":"स्वैप भेज दिया गया, नेटवर्क की प्रतीक्षा है। अब कुछ पुष्टि नहीं करना।","Preparing the swap, it takes a few seconds.":"स्वैप तैयार हो रहा है, कुछ सेकंड लगेंगे।","Waiting for the network…":"नेटवर्क की प्रतीक्षा…","Confirm the gas top-up in {wallet}":"{wallet} में गैस टॉप-अप की पुष्टि करें","Scanning bridges across networks…":"नेटवर्कों के बीच मार्ग खोज रहे हैं…","You cancelled the request in your wallet. Nothing was sent.":"आपने वॉलेट में अनुरोध रद्द किया। कुछ नहीं भेजा गया।","The wallet has not answered yet. Check its history and do not repeat the swap until the result is clear.":"वॉलेट ने अभी जवाब नहीं दिया। उसका इतिहास देखें और नतीजा साफ़ होने तक स्वैप न दोहराएँ।","Not enough {sym} for the amount and the network fee.":"राशि और नेटवर्क शुल्क के लिए {sym} कम है।","The wallet connection was lost. Connect it again and repeat the swap.":"वॉलेट से कनेक्शन टूट गया। फिर से कनेक्ट करें और स्वैप दोहराएँ।","Stopped for your safety: the request did not match your swap. Nothing was sent, refresh the quote.":"आपकी सुरक्षा के लिए रोका गया: अनुरोध आपके स्वैप से मेल नहीं खाया। कुछ नहीं भेजा गया, भाव रीफ़्रेश करें।","The price has moved. Check the new amount and tap Swap again.":"भाव बदल गया। नई राशि देखें और फिर से स्वैप दबाएँ।","This swap would not go through on the network now. Try a smaller amount or another pair.":"यह स्वैप अभी नेटवर्क पर पूरा नहीं होगा। छोटी राशि या दूसरी जोड़ी आज़माएँ।","Switch the wallet to {net} and tap Swap again.":"वॉलेट को {net} पर बदलें और फिर से स्वैप दबाएँ।","There is no route for this pair now. Try another network or coin.":"इस जोड़ी के लिए अभी मार्ग नहीं है। दूसरा नेटवर्क या कॉइन आज़माएँ।","Could not prepare gas for this network. Try again.":"इस नेटवर्क के लिए गैस तैयार नहीं हो सकी। फिर कोशिश करें।","The swap was not completed. Refresh the quote and try again.":"स्वैप पूरा नहीं हुआ। भाव रीफ़्रेश करके फिर कोशिश करें।"},"tr":{"Opening {w}…":"{w} açılıyor…","Keep this tab open.":"Bu sekmeyi kapatma.","Confirm in {w}, then return here.":"{w} içinde onayla, sonra buraya dön.","If the app did not open, tap the button again.":"Uygulama açılmadıysa düğmeye tekrar bas.","Preparing QR for {w}…":"{w} için QR hazırlanıyor…","Preparing QR…":"QR hazırlanıyor…","Loading WalletConnect… Safari may take a few seconds.":"WalletConnect yükleniyor… Safari birkaç saniye sürebilir.","Keep this window open.":"Bu pencereyi kapatma.","Scan with your phone camera to open {w}.":"{w} uygulamasını açmak için telefon kameranla tara.","Preparing {w}…":"{w} hazırlanıyor…","Scan once in {w} to sign this swap. You are not logging in again.":"Bu takası imzalamak için {w} içinde bir kez tara. Bu yeni bir giriş değil.","Open {w}":"{w} aç","Active: ":"Aktif: ","Awaiting signature":"İmza bekleniyor","Balances are currently unavailable.":"Bakiyeler şu anda kullanılamıyor.","Bridge in progress":"Köprü işlemi sürüyor","Bridge is delivering to the destination network.":"Köprü, hedef ağa teslim ediyor.","Bridging":"Köprüleniyor","Check balance and gas":"Bakiyeyi ve gas'ı kontrol edin","Check the unresolved wallet request. A new swap is unavailable until its result is known.":"Cüzdandaki bekleyen isteği kontrol edin. Sonucu belli olana kadar yeni takas yapılamaz.","Check wallet":"Cüzdanı kontrol et","Check wallet request":"Cüzdan isteğini kontrol et","Choose a destination network. Timing depends on the route.":"Hedef ağı seçin. Süre rotaya bağlıdır.","Choose a same-chain EVM pair for a limit.":"Limit için aynı ağda bir EVM çifti seçin.","Choose another token":"Başka bir token seçin","Confirm in wallet":"Cüzdanda onaylayın","Confirm sign-in in your wallet…":"Cüzdanınızda girişi onaylayın…","Confirm the request in your wallet.":"Cüzdanınızda isteği onaylayın.","Confirmation rejected.":"Onay reddedildi.","Confirmed":"Onaylandı","Connect the wallet bound to this plan.":"Bu plana bağlı cüzdanı bağlayın.","Connect wallet":"Cüzdan bağla","Connect wallet, choose a pair and amount.":"Cüzdanı bağlayın, çift ve miktar seçin.","Could not load invite link. Try again.":"Davet bağlantısı yüklenemedi. Tekrar deneyin.","Create plan":"Plan oluştur","Cross-chain options":"Ağlar arası seçenekler","Cross-chain swap · Receive:":"Ağlar arası takas · Alacağınız:","Daily":"Günlük","Depends on network":"Ağa bağlı","Enter a minimum rate.":"Minimum kur girin.","Enter amount":"Miktar girin","Estimated time":"Tahmini süre","Failed · review to retry":"Başarısız · tekrar için inceleyin","Favorite: ":"Favori: ","Favorites":"Favoriler","Filled":"Gerçekleşti","Finding route…":"Rota aranıyor…","Full token list temporarily unavailable. ":"Tam token listesi geçici olarak kullanılamıyor. ","Funding gas…":"Gas yükleniyor…","Gas · ":"Gas · ","Have you rejected or closed this wallet request, with no transaction sent?":"Bu cüzdan isteğini hiçbir işlem göndermeden reddettiniz veya kapattınız mı?","Hourly":"Saatlik","Legacy plan · recreate":"Eski plan · yeniden oluşturun","Limit":"Limit","Limit plan":"Limit planı","Loading invite link…":"Davet bağlantısı yükleniyor…","Loading network tokens…":"Ağ tokenları yükleniyor…","Looking up this contract on every network…":"Bu sözleşme tüm ağlarda aranıyor…","Minimum":"Minimum","Minimum received":"Minimum alınacak","More network tokens":"Ağdaki diğer tokenlar","My assets":"Varlıklarım","Network / route costs":"Ağ / rota maliyeti","Network confirmation":"Ağ onayı","Network: ":"Ağ: ","No assets here. Choose another network or Popular.":"Burada varlık yok. Başka bir ağ veya Popüler'i seçin.","No fee-verified aggregator route — try another pair or network":"Hazır rota yok — başka bir çift veya ağ deneyin","No network found":"Ağ bulunamadı","No plans of this type yet.":"Bu türde henüz plan yok.","Nothing matches: ":"Eşleşme yok: ","On selected network":"Seçili ağda","Open wallet":"Cüzdanı aç","Order pair, amount or wallet changed.":"Emrin çifti, miktarı veya cüzdanı değişti.","Pair or amount changed. Review the plan again.":"Çift veya miktar değişti. Planı yeniden inceleyin.","Partially completed":"Kısmen tamamlandı","Partially updated":"Kısmen güncellendi","Pending":"Bekliyor","Popular":"Popüler","Preparing":"Hazırlanıyor","Preparing route and checking balance. No request has been sent to the wallet yet.":"Rota hazırlanıyor ve bakiye kontrol ediliyor. Cüzdana henüz istek gönderilmedi.","Preparing swap…":"Takas hazırlanıyor…","Previous request · ":"Önceki istek · ","Previous swap unresolved":"Önceki takas sonuçlanmadı","Price pending":"Fiyat bekleniyor","Provided by route":"Rota tarafından verilir","Ready for review":"İncelemeye hazır","Receipt confirmed by the network.":"Ağ işlemi onayladı.","Recent":"Son kullanılan","Reconnect and swap":"Yeniden bağlan ve takas et","Refresh route":"Rotayı yenile","Refunded":"İade edildi","Remove plan":"Planı kaldır","Repeat":"Tekrarla","Request rejected":"İstek reddedildi","Retry":"Tekrar dene","Review":"İncele","Review and sign":"İncele ve imzala","Route does not guarantee the limit price. Plan retained.":"Rota limit fiyatı garanti etmiyor. Plan korundu.","Route partially completed.":"Rota kısmen tamamlandı.","Route preparation timed out before a wallet request was sent. Refresh the quote and try again.":"Rota hazırlığı cüzdana istek gönderilmeden zaman aşımına uğradı. Teklifi yenileyip tekrar deneyin.","Route refunded funds.":"Rota fonları iade etti.","Scheduled":"Planlandı","Search networks":"Ağ ara","Search tokens":"Token ara","Sign in to view private statistics. Your invite link is already ready to share.":"Özel istatistikleri görmek için giriş yapın. Davet bağlantınız paylaşıma hazır.","Sign-in declined. No transaction will be sent.":"Giriş reddedildi. Hiçbir işlem gönderilmeyecek.","Signature declined":"İmza reddedildi","Some networks did not respond. Known balances are retained; refresh to check the others.":"Bazı ağlar yanıt vermedi. Bilinen bakiyeler korunuyor; diğerleri için yenileyin.","Some networks did not respond; known balances are retained.":"Bazı ağlar yanıt vermedi; bilinen bakiyeler korunuyor.","Statistics are temporarily unavailable. Your invite link still works.":"İstatistikler geçici olarak kullanılamıyor. Davet bağlantınız hâlâ çalışıyor.","Status unknown":"Durum bilinmiyor","Submitted":"Gönderildi","Submitted · awaiting confirmation":"Gönderildi · onay bekleniyor","Swap":"Takas","Swap details":"Takas ayrıntıları","Swap failed. Review error details.":"Takas başarısız. Hata ayrıntılarını inceleyin.","Swap in progress…":"Takas sürüyor…","Swap mode":"Takas modu","Token approval submitted; waiting for network confirmation. The swap has not been sent yet.":"Token onayı gönderildi; ağ onayı bekleniyor. Takas henüz gönderilmedi.","Token lists":"Token listeleri","Transaction":"İşlem","Transaction found on-chain":"İşlem ağda bulundu","Updating other networks…":"Diğer ağlar güncelleniyor…","Uses the tokens and amount above. Keep this tab open; every swap needs wallet confirmation.":"Yukarıdaki token ve miktarı kullanır. Bu sekmeyi açık tutun; her takas cüzdan onayı gerektirir.","View invite statistics":"Davet istatistiklerini gör","Wait for the current swap.":"Mevcut takasın bitmesini bekleyin.","Waiting for source-chain gas. The main swap has not been sent.":"Kaynak ağda gas bekleniyor. Ana takas henüz gönderilmedi.","Watching":"İzleniyor","Weekly":"Haftalık","Works for a same-chain EVM pair. The fresh route minimum is verified before signing.":"Aynı ağdaki EVM çifti için çalışır. İmzadan önce güncel rota minimumu doğrulanır.","Your invite link is ready to share.":"Davet bağlantınız paylaşıma hazır.","Your wallet holds no token at this address.":"Cüzdanınızda bu adreste token yok.","min":"dk","sources responded":"kaynak yanıt verdi","Unverified token — check the contract address":"Doğrulanmamış token — sözleşme adresini kontrol edin","unverified":"doğrulanmamış","On other networks":"Diğer ağlarda","Your wallet refused the request without showing it — its link with this site went stale. Reconnect the wallet and tap Swap again.":"Cüzdanın isteği göstermeden reddetti — bu siteyle bağlantısı eskidi. Cüzdanı yeniden bağla ve tekrar «Takas»a dokun.","Reconnect wallet":"Cüzdanı yeniden bağla","Sell in swap":"Takasta sat","Loss on this swap ≈ {pct}%: you give ≈ {in} and get ≈ {out}. There is little liquidity for this pair — try a smaller amount.":"Bu takasta kayıp ≈ %{pct}: ≈ {in} veriyorsun, ≈ {out} alıyorsun. Bu çiftte likidite çok az — daha küçük bir tutar dene.","Found on DEX":"DEX'te bulundu","Searching DEX for this token…":"Bu token DEX'te aranıyor…","Searching DEX…":"DEX'te aranıyor…","Stopped for your safety: the amount in the request does not match yours. If the wallet shows a request, reject it and refresh the quote":"Güvenliğiniz için durduruldu: istekteki tutar sizinkiyle eşleşmiyor. Cüzdan bir istek gösterirse reddedin ve teklifi yenileyin","Gas":"Gas","Permission":"İzin","Fees":"Ücretler","Network gas":"Ağ gas ücreti","Bridge fee":"Köprü ücreti","Gas transfer":"Gas transferi","Gas top-up":"Gas yükleme","≈ ${usd} in {sym}, the rest stays yours":"≈ ${usd} {sym}, kalanı sizin","Your wallet needs {n} set aside for gas. Tap MAX, the rest stays yours.":"Cüzdan gas için {n} ayrılmasını istiyor. MAX’a dokun, kalanı senin.","Gas on Ethereum needs about {n}, you have {m}. With less the wallet may refuse to send.":"Ethereum’da gas için yaklaşık {n} gerekir, sende {m} var. Daha azıyla cüzdan işlemi göndermeyebilir.","Kept for gas: {n}, the rest stays yours":"Gas için ayrılan: {n}, kalanı senin","Trust Wallet may show “0 HYPE”. The amount that leaves is {n}.":"Trust Wallet “0 HYPE” gösterebilir. Gerçekte çıkacak tutar: {n}.","Fees are noticeable for this amount. The larger the amount, the smaller their share.":"Bu tutar için ücretler belirgin. Tutar büyüdükçe payları azalır.","Wallet confirmations: {n}. We will guide you through each one.":"Cüzdan onayı: {n}. Her adımda size yol göstereceğiz.","One wallet confirmation":"Cüzdanda tek onay","Step {i} of {n}":"Adım {i}/{n}","Funding gas. Nothing to confirm now, the next request will come by itself.":"Gas yükleniyor. Şu an onaylanacak bir şey yok, sonraki istek kendiliğinden gelecek.","Permission sent, waiting for the network. Nothing to confirm now.":"İzin gönderildi, ağ bekleniyor. Şu an onaylanacak bir şey yok.","Swap sent, waiting for the network. Nothing more to confirm.":"Takas gönderildi, ağ bekleniyor. Onaylanacak başka bir şey yok.","Preparing the swap, it takes a few seconds.":"Takas hazırlanıyor, birkaç saniye sürer.","Waiting for the network…":"Ağ bekleniyor…","Confirm the gas top-up in {wallet}":"{wallet} içinde gas yüklemesini onayla","Scanning bridges across networks…":"Ağlar arasında rota aranıyor…","You cancelled the request in your wallet. Nothing was sent.":"Cüzdandaki isteği iptal ettiniz. Hiçbir şey gönderilmedi.","The wallet has not answered yet. Check its history and do not repeat the swap until the result is clear.":"Cüzdan henüz yanıt vermedi. Geçmişini kontrol edin ve sonuç netleşene kadar takası tekrarlamayın.","Not enough {sym} for the amount and the network fee.":"Tutar ve ağ ücreti için {sym} yetersiz.","The wallet connection was lost. Connect it again and repeat the swap.":"Cüzdan bağlantısı koptu. Yeniden bağlayıp takası tekrarlayın.","Stopped for your safety: the request did not match your swap. Nothing was sent, refresh the quote.":"Güvenliğiniz için durduruldu: istek takasınızla eşleşmedi. Hiçbir şey gönderilmedi, teklifi yenileyin.","The price has moved. Check the new amount and tap Swap again.":"Fiyat değişti. Yeni tutarı kontrol edip tekrar takasa basın.","This swap would not go through on the network now. Try a smaller amount or another pair.":"Bu takas şu an ağda gerçekleşmez. Daha küçük bir tutar veya başka bir çift deneyin.","Switch the wallet to {net} and tap Swap again.":"Cüzdanı {net} ağına geçirin ve tekrar takasa basın.","There is no route for this pair now. Try another network or coin.":"Bu çift için şu an rota yok. Başka bir ağ veya coin deneyin.","Could not prepare gas for this network. Try again.":"Bu ağ için gas hazırlanamadı. Tekrar deneyin.","The swap was not completed. Refresh the quote and try again.":"Takas tamamlanmadı. Teklifi yenileyip tekrar deneyin."}};
  /* Swap notices with values ({amt}, {from}, {to}, {chain}…) — used via gwTx(key, vars). */
  EXTRA.ru.swap_toast_bridge_sent = "Отправлено: {amt} {from} → {to}. Ждём зачисления в сети получения, обычно 1–2 мин.";
  EXTRA.en.swap_toast_bridge_sent = "Sent {amt} {from} → {to}. Waiting for delivery on the destination network, usually 1–2 min.";
  EXTRA.es.swap_toast_bridge_sent = "Enviado {amt} {from} → {to}. Esperando la entrega en la red de destino, normalmente 1–2 min.";
  EXTRA.ar.swap_toast_bridge_sent = "تم إرسال {amt} {from} → {to}. بانتظار الوصول إلى الشبكة المستلِمة، عادةً خلال 1–2 دقيقة.";
  EXTRA.zh.swap_toast_bridge_sent = "已发送 {amt} {from} → {to}。正在等待目标网络到账，通常需要 1–2 分钟。";
  EXTRA.hi.swap_toast_bridge_sent = "{amt} {from} → {to} भेजा गया। गंतव्य नेटवर्क पर पहुँचने की प्रतीक्षा, आमतौर पर 1–2 मिनट।";
  EXTRA.tr.swap_toast_bridge_sent = "{amt} {from} → {to} gönderildi. Hedef ağa teslim bekleniyor, genellikle 1–2 dk.";
  EXTRA.ru.swap_toast_submitted = "Отправлено · ждём подтверждения сети…";
  EXTRA.en.swap_toast_submitted = "Submitted · waiting for confirmation…";
  EXTRA.es.swap_toast_submitted = "Enviado · esperando confirmación…";
  EXTRA.ar.swap_toast_submitted = "تم الإرسال · بانتظار التأكيد…";
  EXTRA.zh.swap_toast_submitted = "已提交 · 等待确认…";
  EXTRA.hi.swap_toast_submitted = "भेजा गया · पुष्टि की प्रतीक्षा…";
  EXTRA.tr.swap_toast_submitted = "Gönderildi · onay bekleniyor…";
  EXTRA.ru.swap_toast_submitted_bridge = "Отправлено · ждём зачисления в сети получения";
  EXTRA.en.swap_toast_submitted_bridge = "Submitted · delivery to the destination network is pending";
  EXTRA.es.swap_toast_submitted_bridge = "Enviado · entrega pendiente en la red de destino";
  EXTRA.ar.swap_toast_submitted_bridge = "تم الإرسال · الوصول إلى الشبكة المستلِمة قيد الانتظار";
  EXTRA.zh.swap_toast_submitted_bridge = "已提交 · 等待目标网络到账";
  EXTRA.hi.swap_toast_submitted_bridge = "भेजा गया · गंतव्य नेटवर्क पर पहुँचना बाकी है";
  EXTRA.tr.swap_toast_submitted_bridge = "Gönderildi · hedef ağa teslim bekleniyor";
  EXTRA.ru.swap_toast_bridge_done = "Готово: средства зачислены";
  EXTRA.en.swap_toast_bridge_done = "Bridge complete";
  EXTRA.es.swap_toast_bridge_done = "Listo: fondos recibidos";
  EXTRA.ar.swap_toast_bridge_done = "تم: وصلت الأموال";
  EXTRA.zh.swap_toast_bridge_done = "完成：资金已到账";
  EXTRA.hi.swap_toast_bridge_done = "पूरा: राशि जमा हो गई";
  EXTRA.tr.swap_toast_bridge_done = "Tamamlandı: fonlar ulaştı";
  EXTRA.ru.swap_no_liq_chain = "Сейчас нет ликвидности {from} → {to} в сети {chain}. Выберите другой токен для получения или другую сеть.";
  EXTRA.en.swap_no_liq_chain = "No liquidity for {from} → {to} on {chain} right now. Pick another receive token or network.";
  EXTRA.es.swap_no_liq_chain = "Ahora no hay liquidez para {from} → {to} en {chain}. Elige otro token a recibir u otra red.";
  EXTRA.ar.swap_no_liq_chain = "لا توجد سيولة لـ {from} → {to} على {chain} حاليًا. اختر رمزًا آخر للاستلام أو شبكة أخرى.";
  EXTRA.zh.swap_no_liq_chain = "{chain} 上暂时没有 {from} → {to} 的流动性。请选择其他接收代币或网络。";
  EXTRA.hi.swap_no_liq_chain = "{chain} पर अभी {from} → {to} के लिए लिक्विडिटी नहीं है। प्राप्ति के लिए दूसरा टोकन या नेटवर्क चुनें।";
  EXTRA.tr.swap_no_liq_chain = "{chain} ağında şu an {from} → {to} için likidite yok. Başka bir alınacak token veya ağ seçin.";
  /* Solana / TRON leg without that wallet connected (24.11). */
  EXTRA.ru.swap_cta_connect_net = "Подключить кошелёк {net}";
  EXTRA.en.swap_cta_connect_net = "Connect {net} wallet";
  EXTRA.es.swap_cta_connect_net = "Conectar wallet de {net}";
  EXTRA.ar.swap_cta_connect_net = "ربط محفظة {net}";
  EXTRA.zh.swap_cta_connect_net = "连接 {net} 钱包";
  EXTRA.hi.swap_cta_connect_net = "{net} वॉलेट कनेक्ट करें";
  EXTRA.tr.swap_cta_connect_net = "{net} cüzdanı bağla";
  EXTRA.ru.swap_need_sol_wallet = "Подключите кошелёк Solana (например, Phantom) — для этого маршрута нужен ваш адрес в Solana.";
  EXTRA.en.swap_need_sol_wallet = "Connect a Solana wallet (for example Phantom) — this route needs your Solana address.";
  EXTRA.es.swap_need_sol_wallet = "Conecta una wallet de Solana (por ejemplo, Phantom): esta ruta necesita tu dirección de Solana.";
  EXTRA.ar.swap_need_sol_wallet = "اربط محفظة Solana (مثل Phantom) — يحتاج هذا المسار إلى عنوانك على Solana.";
  EXTRA.zh.swap_need_sol_wallet = "请连接 Solana 钱包（例如 Phantom）——此路线需要您的 Solana 地址。";
  EXTRA.hi.swap_need_sol_wallet = "Solana वॉलेट (जैसे Phantom) कनेक्ट करें — इस रूट के लिए आपका Solana पता चाहिए।";
  EXTRA.tr.swap_need_sol_wallet = "Bir Solana cüzdanı bağlayın (örneğin Phantom) — bu rota için Solana adresiniz gerekiyor.";
  EXTRA.ru.swap_need_tron_wallet = "Подключите кошелёк TRON (например, TronLink) — для этого маршрута нужен ваш адрес в TRON.";
  EXTRA.en.swap_need_tron_wallet = "Connect a TRON wallet (for example TronLink) — this route needs your TRON address.";
  EXTRA.es.swap_need_tron_wallet = "Conecta una wallet de TRON (por ejemplo, TronLink): esta ruta necesita tu dirección de TRON.";
  EXTRA.ar.swap_need_tron_wallet = "اربط محفظة TRON (مثل TronLink) — يحتاج هذا المسار إلى عنوانك على TRON.";
  EXTRA.zh.swap_need_tron_wallet = "请连接 TRON 钱包（例如 TronLink）——此路线需要您的 TRON 地址。";
  EXTRA.hi.swap_need_tron_wallet = "TRON वॉलेट (जैसे TronLink) कनेक्ट करें — इस रूट के लिए आपका TRON पता चाहिए।";
  EXTRA.tr.swap_need_tron_wallet = "Bir TRON cüzdanı bağlayın (örneğin TronLink) — bu rota için TRON adresiniz gerekiyor.";
  EXTRA.ru.swap_fee_unavailable = "Обмен недоступен: на этом маршруте нельзя взять комиссию GROM. Выберите другую пару или сеть.";
  EXTRA.en.swap_fee_unavailable = "Swap unavailable — GROM fee not configured on this route. Choose another pair or network.";
  EXTRA.es.swap_fee_unavailable = "Intercambio no disponible: esta ruta no admite la comisión de GROM. Elige otro par u otra red.";
  EXTRA.ar.swap_fee_unavailable = "المبادلة غير متاحة: لا يمكن تطبيق رسوم GROM على هذا المسار. اختر زوجًا أو شبكة أخرى.";
  EXTRA.zh.swap_fee_unavailable = "无法兑换：此路线无法收取 GROM 手续费。请选择其他交易对或网络。";
  EXTRA.hi.swap_fee_unavailable = "स्वैप उपलब्ध नहीं: इस रूट पर GROM शुल्क नहीं लिया जा सकता। कोई दूसरी जोड़ी या नेटवर्क चुनें।";
  EXTRA.tr.swap_fee_unavailable = "Takas kullanılamıyor: bu rotada GROM ücreti alınamıyor. Başka bir çift veya ağ seçin.";
  EXTRA.ru.swap_dest_reconnect = "Кошелёк отключился, поэтому адрес получения не проверить. Подключите его снова и нажмите «Обменять».";
  EXTRA.en.swap_dest_reconnect = "Your wallet disconnected, so the receiving address cannot be checked. Reconnect it and tap Swap again.";
  EXTRA.es.swap_dest_reconnect = "Tu wallet se desconectó y no se puede comprobar la dirección de recepción. Vuelve a conectarla y pulsa Swap otra vez.";
  EXTRA.ar.swap_dest_reconnect = "انقطع اتصال محفظتك، لذا لا يمكن التحقق من عنوان الاستلام. أعد توصيلها ثم اضغط على المبادلة مرة أخرى.";
  EXTRA.zh.swap_dest_reconnect = "钱包已断开连接，无法核对收款地址。请重新连接钱包，然后再次点击兑换。";
  EXTRA.hi.swap_dest_reconnect = "आपका वॉलेट डिस्कनेक्ट हो गया, इसलिए प्राप्त करने का पता जाँचा नहीं जा सकता। उसे फिर से कनेक्ट करें और दोबारा स्वैप दबाएँ।";
  EXTRA.tr.swap_dest_reconnect = "Cüzdanınızın bağlantısı kesildi, bu yüzden alıcı adres doğrulanamıyor. Yeniden bağlayıp tekrar Takas'a dokunun.";
  EXTRA.ru.bnav_swap = "Своп"; EXTRA.ru.bnav_more = "Ещё";
  EXTRA.en.bnav_swap = "Swap"; EXTRA.en.bnav_more = "More";
  EXTRA.es.bnav_swap = "Swap"; EXTRA.es.bnav_more = "Más";
  EXTRA.ar.bnav_swap = "مبادلة"; EXTRA.ar.bnav_more = "المزيد";
  EXTRA.zh.bnav_swap = "兑换"; EXTRA.zh.bnav_more = "更多";
  EXTRA.hi.bnav_swap = "स्वैप"; EXTRA.hi.bnav_more = "और";
  EXTRA.tr.bnav_swap = "Takas"; EXTRA.tr.bnav_more = "Diğer";
  EXTRA.ru.swap_dest_mismatch = "Адрес получения не совпадает с вашим подключённым кошельком — обновите маршрут и попробуйте снова.";
  EXTRA.en.swap_dest_mismatch = "The receiving address is not your connected wallet — refresh the route and try again.";
  EXTRA.es.swap_dest_mismatch = "La dirección de recepción no es tu wallet conectada: actualiza la ruta e inténtalo de nuevo.";
  EXTRA.ar.swap_dest_mismatch = "عنوان الاستلام ليس محفظتك المتصلة — حدّث المسار وحاول مرة أخرى.";
  EXTRA.zh.swap_dest_mismatch = "收款地址不是您已连接的钱包——请刷新路线后重试。";
  EXTRA.hi.swap_dest_mismatch = "प्राप्त करने का पता आपका कनेक्ट किया हुआ वॉलेट नहीं है — रूट रीफ़्रेश करें और फिर से कोशिश करें।";
  EXTRA.tr.swap_dest_mismatch = "Alıcı adres bağlı cüzdanınız değil — rotayı yenileyip tekrar deneyin.";
  EXTRA.ru.swap_route_repriced = "Маршрут {agg} не исполнится. Через {via} получите ≈ {amt} {sym}. Обновите котировку, чтобы увидеть её.";
  EXTRA.en.swap_route_repriced = "The {agg} route would fail. Through {via} you would get ≈ {amt} {sym}. Refresh the quote to see it.";
  EXTRA.es.swap_route_repriced = "La ruta de {agg} fallaría. Con {via} recibirías ≈ {amt} {sym}. Actualiza la cotización para verla.";
  EXTRA.ar.swap_route_repriced = "مسار {agg} سيفشل. عبر {via} ستحصل على ≈ {amt} {sym}. حدّث التسعيرة لرؤيتها.";
  EXTRA.zh.swap_route_repriced = "{agg} 路线将会失败。通过 {via} 你将获得约 {amt} {sym}。请刷新报价查看。";
  EXTRA.hi.swap_route_repriced = "{agg} रूट विफल हो जाएगा। {via} से आपको ≈ {amt} {sym} मिलेंगे। इसे देखने के लिए कोट रीफ़्रेश करें।";
  EXTRA.tr.swap_route_repriced = "{agg} rotası başarısız olur. {via} ile ≈ {amt} {sym} alırsınız. Görmek için teklifi yenileyin.";
  EXTRA.ru.swap_bridge_min_amount = "На эту сумму обмен {from} → {to} сейчас недоступен — увеличьте сумму.";
  EXTRA.en.swap_bridge_min_amount = "{from} → {to} is not available for this amount right now — try a larger amount.";
  EXTRA.es.swap_bridge_min_amount = "El intercambio {from} → {to} no está disponible para esta cantidad ahora: prueba una cantidad mayor.";
  EXTRA.ar.swap_bridge_min_amount = "المبادلة {from} → {to} غير متاحة لهذا المبلغ حاليًا — جرّب مبلغًا أكبر.";
  EXTRA.zh.swap_bridge_min_amount = "{from} → {to} 目前不支持此金额——请尝试更大的金额。";
  EXTRA.hi.swap_bridge_min_amount = "इस राशि पर {from} → {to} स्वैप अभी उपलब्ध नहीं है — बड़ी राशि आज़माएँ।";
  EXTRA.tr.swap_bridge_min_amount = "{from} → {to} takası şu an bu tutar için yapılamıyor — daha büyük bir tutar deneyin.";
  EXTRA.ru.swap_bridge_wait = "Ищем маршрут {from} → {to} для {sym}… Если через несколько секунд он не появится, попробуйте сумму больше.";
  EXTRA.en.swap_bridge_wait = "Looking for a {from} → {to} route for {sym}… If none appears in a few seconds, try a larger amount.";
  EXTRA.es.swap_bridge_wait = "Buscando una ruta {from} → {to} para {sym}… Si no aparece en unos segundos, prueba una cantidad mayor.";
  EXTRA.ar.swap_bridge_wait = "نبحث عن مسار {from} → {to} لـ {sym}… إذا لم يظهر خلال ثوانٍ، جرّب مبلغًا أكبر.";
  EXTRA.zh.swap_bridge_wait = "正在寻找 {from} → {to} 的 {sym} 路线……如果几秒后仍未出现，请尝试更大的金额。";
  EXTRA.hi.swap_bridge_wait = "{sym} के लिए {from} → {to} रूट खोजा जा रहा है… अगर कुछ सेकंड में न दिखे तो बड़ी राशि आज़माएँ।";
  EXTRA.tr.swap_bridge_wait = "{sym} için {from} → {to} rotası aranıyor… Birkaç saniye içinde çıkmazsa daha büyük bir tutar deneyin.";
  EXTRA.ru.swap_need_evm_wallet = "Подключите EVM-кошелёк (например, MetaMask или Trust Wallet) — монеты придут на его адрес в сети {to}.";
  EXTRA.en.swap_need_evm_wallet = "Connect an EVM wallet (for example MetaMask or Trust Wallet) — the coins arrive at its address on {to}.";
  EXTRA.es.swap_need_evm_wallet = "Conecta una wallet EVM (por ejemplo, MetaMask o Trust Wallet): las monedas llegarán a su dirección en {to}.";
  EXTRA.ar.swap_need_evm_wallet = "اربط محفظة EVM (مثل MetaMask أو Trust Wallet) — ستصل العملات إلى عنوانها على {to}.";
  EXTRA.zh.swap_need_evm_wallet = "请连接 EVM 钱包（例如 MetaMask 或 Trust Wallet）——币将到达其在 {to} 上的地址。";
  EXTRA.hi.swap_need_evm_wallet = "EVM वॉलेट (जैसे MetaMask या Trust Wallet) कनेक्ट करें — सिक्के {to} पर उसके पते पर आएँगे।";
  EXTRA.tr.swap_need_evm_wallet = "Bir EVM cüzdanı bağlayın (örneğin MetaMask veya Trust Wallet) — coinler {to} ağındaki adresine gelir.";
  EXTRA.ru.swap_bridge_no_tx = "Мост не смог подготовить транзакцию с вашего кошелька в сети {from} — проверьте, что на нём хватает средств на сумму и комиссию сети.";
  EXTRA.en.swap_bridge_no_tx = "The bridge could not prepare a transaction from your wallet on {from} — check that it holds enough for the amount and network fees.";
  EXTRA.es.swap_bridge_no_tx = "El puente no pudo preparar la transacción desde tu wallet en {from}: comprueba que tenga saldo suficiente para el importe y la comisión de red.";
  EXTRA.ar.swap_bridge_no_tx = "تعذّر على الجسر تجهيز معاملة من محفظتك على {from} — تأكد من وجود رصيد كافٍ للمبلغ ورسوم الشبكة.";
  EXTRA.zh.swap_bridge_no_tx = "跨链桥无法从您在 {from} 上的钱包生成交易——请确认余额足以支付金额和网络手续费。";
  EXTRA.hi.swap_bridge_no_tx = "ब्रिज {from} पर आपके वॉलेट से ट्रांज़ैक्शन तैयार नहीं कर सका — जाँचें कि उसमें राशि और नेटवर्क शुल्क के लिए पर्याप्त बैलेंस है।";
  EXTRA.tr.swap_bridge_no_tx = "Köprü {from} ağındaki cüzdanınızdan işlem hazırlayamadı — tutar ve ağ ücreti için yeterli bakiye olduğundan emin olun.";
  EXTRA.ru.swap_bridge_min_known = "Обмен {from} → {to} доступен от ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.en.swap_bridge_min_known = "{from} → {to} swap is available from ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.es.swap_bridge_min_known = "El intercambio {from} → {to} está disponible desde ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.ar.swap_bridge_min_known = "المبادلة {from} → {to} متاحة ابتداءً من ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.zh.swap_bridge_min_known = "{from} → {to} 兑换约 {amt} {fromSym}（≈ ${usd}）起可用。";
  EXTRA.hi.swap_bridge_min_known = "{from} → {to} स्वैप ≈ {amt} {fromSym} (≈ ${usd}) से उपलब्ध है।";
  EXTRA.tr.swap_bridge_min_known = "{from} → {to} takası ≈ {amt} {fromSym} (≈ ${usd}) tutarından itibaren yapılabilir.";
  EXTRA.ru.swap_bridge_min_above = "Обмен {from} → {to} сейчас доступен только от суммы больше ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.en.swap_bridge_min_above = "{from} → {to} swap is currently available only above ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.es.swap_bridge_min_above = "El intercambio {from} → {to} ahora solo está disponible por encima de ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.ar.swap_bridge_min_above = "المبادلة {from} → {to} متاحة حاليًا فقط لمبالغ أكبر من ≈ {amt} {fromSym} (≈ ${usd}).";
  EXTRA.zh.swap_bridge_min_above = "{from} → {to} 兑换目前仅支持高于约 {amt} {fromSym}（≈ ${usd}）的金额。";
  EXTRA.hi.swap_bridge_min_above = "{from} → {to} स्वैप अभी केवल ≈ {amt} {fromSym} (≈ ${usd}) से ज़्यादा पर उपलब्ध है।";
  EXTRA.tr.swap_bridge_min_above = "{from} → {to} takası şu an yalnızca ≈ {amt} {fromSym} (≈ ${usd}) üzerindeki tutarlarda yapılabilir.";
  EXTRA.tr.swap_min_badge_above = "min. > {amt} {sym}";
  EXTRA.hi.swap_min_badge_above = "न्यूनतम > {amt} {sym}";
  EXTRA.zh.swap_min_badge_above = "最低 > {amt} {sym}";
  EXTRA.ar.swap_min_badge_above = "الحد الأدنى > {amt} {sym}";
  EXTRA.es.swap_min_badge_above = "mín. > {amt} {sym}";
  EXTRA.en.swap_min_badge_above = "min > {amt} {sym}";
  EXTRA.ru.swap_min_badge_above = "мин. > {amt} {sym}";
  EXTRA.tr.swap_min_badge = "min. ≈ {amt} {sym}";
  EXTRA.hi.swap_min_badge = "न्यूनतम ≈ {amt} {sym}";
  EXTRA.zh.swap_min_badge = "最低 ≈ {amt} {sym}";
  EXTRA.ar.swap_min_badge = "الحد الأدنى ≈ {amt} {sym}";
  EXTRA.es.swap_min_badge = "mín. ≈ {amt} {sym}";
  EXTRA.en.swap_min_badge = "min ≈ {amt} {sym}";
  EXTRA.ru.swap_min_badge = "мин. ≈ {amt} {sym}";
  EXTRA.ru.swap_bridge_min_checking = "Проверяем, с какой суммы доступен обмен {from} → {to}…";
  EXTRA.en.swap_bridge_min_checking = "Checking from what amount {from} → {to} works…";
  EXTRA.es.swap_bridge_min_checking = "Comprobando desde qué cantidad funciona {from} → {to}…";
  EXTRA.ar.swap_bridge_min_checking = "نتحقق من الحد الأدنى للمبلغ لمبادلة {from} → {to}…";
  EXTRA.zh.swap_bridge_min_checking = "正在查询 {from} → {to} 的最低可兑换金额…";
  EXTRA.hi.swap_bridge_min_checking = "जाँच रहे हैं कि {from} → {to} स्वैप किस राशि से उपलब्ध है…";
  EXTRA.tr.swap_bridge_min_checking = "{from} → {to} takasının hangi tutardan itibaren yapılabildiği kontrol ediliyor…";
  EXTRA.ru.swap_badge_checking = "проверяем…";
  EXTRA.en.swap_badge_checking = "checking…";
  EXTRA.es.swap_badge_checking = "comprobando…";
  EXTRA.ar.swap_badge_checking = "جارٍ التحقق…";
  EXTRA.zh.swap_badge_checking = "查询中…";
  EXTRA.hi.swap_badge_checking = "जाँच जारी…";
  EXTRA.tr.swap_badge_checking = "kontrol ediliyor…";
  EXTRA.ru.swap_badge_searching = "поиск…";
  EXTRA.en.swap_badge_searching = "searching…";
  EXTRA.es.swap_badge_searching = "buscando…";
  EXTRA.ar.swap_badge_searching = "جارٍ البحث…";
  EXTRA.zh.swap_badge_searching = "搜索中…";
  EXTRA.hi.swap_badge_searching = "खोज जारी…";
  EXTRA.tr.swap_badge_searching = "aranıyor…";
  EXTRA.ru.swap_badge_no_route = "нет маршрута";
  EXTRA.en.swap_badge_no_route = "no route";
  EXTRA.es.swap_badge_no_route = "sin ruta";
  EXTRA.ar.swap_badge_no_route = "لا يوجد مسار";
  EXTRA.zh.swap_badge_no_route = "无路由";
  EXTRA.hi.swap_badge_no_route = "कोई रूट नहीं";
  EXTRA.tr.swap_badge_no_route = "rota yok";
  EXTRA.ru.swap_badge_need_wallet = "нужен кошелёк";
  EXTRA.en.swap_badge_need_wallet = "wallet needed";
  EXTRA.es.swap_badge_need_wallet = "falta wallet";
  EXTRA.ar.swap_badge_need_wallet = "المحفظة مطلوبة";
  EXTRA.zh.swap_badge_need_wallet = "需要钱包";
  EXTRA.hi.swap_badge_need_wallet = "वॉलेट चाहिए";
  EXTRA.tr.swap_badge_need_wallet = "cüzdan gerekli";
  EXTRA.ru.swap_tron_fee_need = "Нужно ≈ {need} TRX на комиссию сети Tron, а на кошельке {bal} TRX. Пополните TRX и нажмите «Начать».";
  EXTRA.en.swap_tron_fee_need = "About {need} TRX is needed for Tron network fees; the wallet has {bal} TRX. Add TRX and tap Start again.";
  EXTRA.es.swap_tron_fee_need = "Se necesitan ≈ {need} TRX para las comisiones de la red Tron; la wallet tiene {bal} TRX. Añade TRX y pulsa Iniciar de nuevo.";
  EXTRA.ar.swap_tron_fee_need = "يلزم نحو {need} TRX لرسوم شبكة Tron، وفي المحفظة {bal} TRX. أضف TRX ثم اضغط «ابدأ» مجددًا.";
  EXTRA.zh.swap_tron_fee_need = "Tron 网络手续费约需 {need} TRX，钱包中只有 {bal} TRX。请补充 TRX 后再点「开始」。";
  EXTRA.hi.swap_tron_fee_need = "Tron नेटवर्क शुल्क के लिए लगभग {need} TRX चाहिए; वॉलेट में {bal} TRX है। TRX जोड़ें और फिर से «शुरू करें» दबाएँ।";
  EXTRA.tr.swap_tron_fee_need = "Tron ağ ücretleri için yaklaşık {need} TRX gerekiyor; cüzdanda {bal} TRX var. TRX ekleyin ve yeniden Başlat’a dokunun.";
  EXTRA.ru.swap_tron_fee_reduce = "Нужно ≈ {need} TRX на комиссию сети Tron. Уменьшите сумму до ≈ {max} TRX и нажмите «Начать».";
  EXTRA.en.swap_tron_fee_reduce = "About {need} TRX is needed for Tron network fees. Lower the amount to ≈ {max} TRX and tap Start again.";
  EXTRA.es.swap_tron_fee_reduce = "Se necesitan ≈ {need} TRX para las comisiones de la red Tron. Reduce la cantidad a ≈ {max} TRX y pulsa Iniciar de nuevo.";
  EXTRA.ar.swap_tron_fee_reduce = "يلزم نحو {need} TRX لرسوم شبكة Tron. خفّض المبلغ إلى نحو {max} TRX ثم اضغط «ابدأ» مجددًا.";
  EXTRA.zh.swap_tron_fee_reduce = "Tron 网络手续费约需 {need} TRX。请把数量减到约 {max} TRX 后再点「开始」。";
  EXTRA.hi.swap_tron_fee_reduce = "Tron नेटवर्क शुल्क के लिए लगभग {need} TRX चाहिए। राशि घटाकर लगभग {max} TRX करें और फिर से «शुरू करें» दबाएँ।";
  EXTRA.tr.swap_tron_fee_reduce = "Tron ağ ücretleri için yaklaşık {need} TRX gerekiyor. Tutarı yaklaşık {max} TRX’e düşürün ve yeniden Başlat’a dokunun.";
  EXTRA.ru.swap_tron_max_reserve = "MAX: ≈ {need} TRX оставлено на комиссию сети Tron.";
  EXTRA.en.swap_tron_max_reserve = "MAX leaves ≈ {need} TRX for Tron network fees.";
  EXTRA.es.swap_tron_max_reserve = "MAX deja ≈ {need} TRX para las comisiones de la red Tron.";
  EXTRA.ar.swap_tron_max_reserve = "MAX يترك نحو {need} TRX لرسوم شبكة Tron.";
  EXTRA.zh.swap_tron_max_reserve = "MAX 已预留约 {need} TRX 作为 Tron 网络手续费。";
  EXTRA.hi.swap_tron_max_reserve = "MAX में Tron नेटवर्क शुल्क के लिए लगभग {need} TRX छोड़ा गया है।";
  EXTRA.tr.swap_tron_max_reserve = "MAX, Tron ağ ücretleri için yaklaşık {need} TRX bırakır.";
  EXTRA.ru.swap_sol_fee_need = "На комиссию сети Solana нужно ≈ {need} SOL. Пополните SOL и нажмите «Начать».";
  EXTRA.en.swap_sol_fee_need = "Solana network fees need about {need} SOL. Add SOL and tap Start again.";
  EXTRA.es.swap_sol_fee_need = "Las comisiones de la red Solana necesitan ≈ {need} SOL. Añade SOL y pulsa Iniciar de nuevo.";
  EXTRA.ar.swap_sol_fee_need = "تحتاج رسوم شبكة Solana إلى نحو {need} SOL. أضف SOL ثم اضغط «ابدأ» مجددًا.";
  EXTRA.zh.swap_sol_fee_need = "Solana 网络手续费约需 {need} SOL。请补充 SOL 后再点「开始」。";
  EXTRA.hi.swap_sol_fee_need = "Solana नेटवर्क शुल्क के लिए लगभग {need} SOL चाहिए। SOL जोड़ें और फिर से «शुरू करें» दबाएँ।";
  EXTRA.tr.swap_sol_fee_need = "Solana ağ ücretleri için yaklaşık {need} SOL gerekiyor. SOL ekleyin ve yeniden Başlat’a dokunun.";
  EXTRA.ru.swap_sol_max_reserve = "MAX: {need} SOL оставлено на комиссию сети Solana.";
  EXTRA.en.swap_sol_max_reserve = "MAX leaves {need} SOL for Solana network fees.";
  EXTRA.es.swap_sol_max_reserve = "MAX deja {need} SOL para las comisiones de la red Solana.";
  EXTRA.ar.swap_sol_max_reserve = "MAX يترك {need} SOL لرسوم شبكة Solana.";
  EXTRA.zh.swap_sol_max_reserve = "MAX 已预留 {need} SOL 作为 Solana 网络手续费。";
  EXTRA.hi.swap_sol_max_reserve = "MAX में Solana नेटवर्क शुल्क के लिए {need} SOL छोड़ा गया है।";
  EXTRA.tr.swap_sol_max_reserve = "MAX, Solana ağ ücretleri için {need} SOL bırakır.";
  EXTRA.ru.swap_fee_balance_low = "Баланс слишком мал для комиссии в этой сети.";
  EXTRA.en.swap_fee_balance_low = "Balance is too low for network fees.";
  EXTRA.es.swap_fee_balance_low = "El saldo es demasiado bajo para las comisiones de la red.";
  EXTRA.ar.swap_fee_balance_low = "الرصيد أقل من رسوم الشبكة.";
  EXTRA.zh.swap_fee_balance_low = "余额不足以支付网络手续费。";
  EXTRA.hi.swap_fee_balance_low = "नेटवर्क शुल्क के लिए बैलेंस बहुत कम है।";
  EXTRA.tr.swap_fee_balance_low = "Bakiye ağ ücretleri için çok düşük.";
  EXTRA.ru.swap_thor_confirm = "Подтвердите в кошельке · THORChain · одна подпись";
  EXTRA.en.swap_thor_confirm = "Confirm in wallet · THORChain · one signature";
  EXTRA.es.swap_thor_confirm = "Confirma en la wallet · THORChain · una firma";
  EXTRA.ar.swap_thor_confirm = "أكّد في المحفظة · THORChain · توقيع واحد";
  EXTRA.zh.swap_thor_confirm = "在钱包中确认 · THORChain · 一次签名";
  EXTRA.hi.swap_thor_confirm = "वॉलेट में पुष्टि करें · THORChain · एक हस्ताक्षर";
  EXTRA.tr.swap_thor_confirm = "Cüzdanda onaylayın · THORChain · tek imza";
  EXTRA.ru.swap_thor_sent = "Отправлено в THORChain · идёт обмен…";
  EXTRA.en.swap_thor_sent = "Sent to THORChain · swap in progress…";
  EXTRA.es.swap_thor_sent = "Enviado a THORChain · intercambio en curso…";
  EXTRA.ar.swap_thor_sent = "أُرسل إلى THORChain · المبادلة جارية…";
  EXTRA.zh.swap_thor_sent = "已发送至 THORChain · 兑换进行中…";
  EXTRA.hi.swap_thor_sent = "THORChain को भेजा गया · स्वैप जारी है…";
  EXTRA.tr.swap_thor_sent = "THORChain’e gönderildi · takas sürüyor…";
  EXTRA.ru.swap_thor_requote = "Маршрут THORChain изменился — обновите маршрут.";
  EXTRA.en.swap_thor_requote = "THORChain route changed — refresh the route.";
  EXTRA.es.swap_thor_requote = "La ruta de THORChain cambió: actualiza la ruta.";
  EXTRA.ar.swap_thor_requote = "تغيّر مسار THORChain — حدّث المسار.";
  EXTRA.zh.swap_thor_requote = "THORChain 路由已变化——请刷新路由。";
  EXTRA.hi.swap_thor_requote = "THORChain रूट बदल गया — रूट रिफ़्रेश करें।";
  EXTRA.tr.swap_thor_requote = "THORChain rotası değişti — rotayı yenileyin.";
  EXTRA.ru.swap_thor_need_dest = "Подключите кошелёк сети получения — монеты придут на его адрес.";
  EXTRA.en.swap_thor_need_dest = "Connect the wallet of the receiving network — the coins arrive at its address.";
  EXTRA.es.swap_thor_need_dest = "Conecta la wallet de la red de destino: las monedas llegan a su dirección.";
  EXTRA.ar.swap_thor_need_dest = "اربط محفظة شبكة الاستلام — تصل العملات إلى عنوانها.";
  EXTRA.zh.swap_thor_need_dest = "请连接接收网络的钱包——币会到达该地址。";
  EXTRA.hi.swap_thor_need_dest = "प्राप्त करने वाले नेटवर्क का वॉलेट कनेक्ट करें — सिक्के उसी पते पर आएँगे।";
  EXTRA.tr.swap_thor_need_dest = "Alıcı ağın cüzdanını bağlayın — coinler onun adresine gelir.";
  EXTRA.ru.swap_tron_fee_confirm = "Подтвердите в кошельке · комиссия GROM {fee} TRX (0,2 %), затем обмен";
  EXTRA.en.swap_tron_fee_confirm = "Confirm in wallet · GROM fee {fee} TRX (0.2 %), then the swap";
  EXTRA.es.swap_tron_fee_confirm = "Confirma en la wallet · comisión de GROM {fee} TRX (0,2 %), luego el intercambio";
  EXTRA.ar.swap_tron_fee_confirm = "أكّد في المحفظة · رسوم GROM {fee} TRX (0.2 %)، ثم المبادلة";
  EXTRA.zh.swap_tron_fee_confirm = "在钱包中确认 · GROM 手续费 {fee} TRX（0.2%），然后兑换";
  EXTRA.hi.swap_tron_fee_confirm = "वॉलेट में पुष्टि करें · GROM शुल्क {fee} TRX (0.2 %), फिर स्वैप";
  EXTRA.tr.swap_tron_fee_confirm = "Cüzdanda onaylayın · GROM ücreti {fee} TRX (%0,2), ardından takas";
  EXTRA.ru.swap_thor_gas_note = "Комиссия сети Tron ≈ {trx} TRX (один перевод с припиской)";
  EXTRA.en.swap_thor_gas_note = "Tron network fee ≈ {trx} TRX (one transfer with a memo)";
  EXTRA.es.swap_thor_gas_note = "Comisión de la red Tron ≈ {trx} TRX (una transferencia con memo)";
  EXTRA.ar.swap_thor_gas_note = "رسوم شبكة Tron ≈ {trx} TRX (تحويل واحد مع مذكرة)";
  EXTRA.zh.swap_thor_gas_note = "Tron 网络手续费 ≈ {trx} TRX（一笔带备注的转账）";
  EXTRA.hi.swap_thor_gas_note = "Tron नेटवर्क शुल्क ≈ {trx} TRX (मेमो के साथ एक ट्रांसफ़र)";
  EXTRA.tr.swap_thor_gas_note = "Tron ağ ücreti ≈ {trx} TRX (notlu tek transfer)";
  EXTRA.ru.swap_tron_fee_warn = "Комиссия сети Tron ≈ {fee} — больше суммы обмена ({amt}).";
  EXTRA.en.swap_tron_fee_warn = "Tron network fee ≈ {fee} — more than the swap itself ({amt}).";
  EXTRA.es.swap_tron_fee_warn = "Comisión de la red Tron ≈ {fee}: más que el propio intercambio ({amt}).";
  EXTRA.ar.swap_tron_fee_warn = "رسوم شبكة Tron ≈ {fee} — أكثر من مبلغ المبادلة نفسه ({amt}).";
  EXTRA.zh.swap_tron_fee_warn = "Tron 网络手续费 ≈ {fee}，高于兑换金额本身（{amt}）。";
  EXTRA.hi.swap_tron_fee_warn = "Tron नेटवर्क शुल्क ≈ {fee} — स्वैप की राशि ({amt}) से ज़्यादा।";
  EXTRA.tr.swap_tron_fee_warn = "Tron ağ ücreti ≈ {fee} — takas tutarının kendisinden ({amt}) fazla.";
  EXTRA.ru.swap_tron_fee_better = "Выгоднее:";
  EXTRA.en.swap_tron_fee_better = "Cheaper options:";
  EXTRA.es.swap_tron_fee_better = "Opciones más baratas:";
  EXTRA.ar.swap_tron_fee_better = "خيارات أرخص:";
  EXTRA.zh.swap_tron_fee_better = "更划算的选择：";
  EXTRA.hi.swap_tron_fee_better = "सस्ते विकल्प:";
  EXTRA.tr.swap_tron_fee_better = "Daha ucuz seçenekler:";
  EXTRA.ru.swap_tron_alt_bsc_out = "{to} в другой сети, BSC, через THORChain: ≈ {out} {to}, комиссия сети Tron ≈ {fee} TRX";
  EXTRA.en.swap_tron_alt_bsc_out = "{to} on another network, BSC, via THORChain: ≈ {out} {to}, Tron network fee ≈ {fee} TRX";
  EXTRA.es.swap_tron_alt_bsc_out = "{to} en BSC vía THORChain: ≈ {out} {to}, comisión de red ≈ {fee} TRX";
  EXTRA.ar.swap_tron_alt_bsc_out = "{to} على BSC عبر THORChain: ≈ {out} {to}، رسوم الشبكة ≈ {fee} TRX";
  EXTRA.zh.swap_tron_alt_bsc_out = "经 THORChain 换成 BSC 上的 {to}：≈ {out} {to}，网络手续费 ≈ {fee} TRX";
  EXTRA.hi.swap_tron_alt_bsc_out = "THORChain से BSC पर {to}: ≈ {out} {to}, नेटवर्क शुल्क ≈ {fee} TRX";
  EXTRA.tr.swap_tron_alt_bsc_out = "THORChain ile BSC’de {to}: ≈ {out} {to}, ağ ücreti ≈ {fee} TRX";
  EXTRA.ru.swap_tron_alt_bsc_min = "{to} в другой сети, BSC, через THORChain — от ≈ {min} TRX, комиссия сети Tron ≈ {fee} TRX";
  EXTRA.en.swap_tron_alt_bsc_min = "{to} on another network, BSC, via THORChain — from ≈ {min} TRX, Tron network fee ≈ {fee} TRX";
  EXTRA.es.swap_tron_alt_bsc_min = "{to} en BSC vía THORChain: desde ≈ {min} TRX, comisión de red ≈ {fee} TRX";
  EXTRA.ar.swap_tron_alt_bsc_min = "{to} على BSC عبر THORChain — من ≈ {min} TRX، رسوم الشبكة ≈ {fee} TRX";
  EXTRA.zh.swap_tron_alt_bsc_min = "经 THORChain 换成 BSC 上的 {to}：≈ {min} TRX 起，网络手续费 ≈ {fee} TRX";
  EXTRA.hi.swap_tron_alt_bsc_min = "THORChain से BSC पर {to} — ≈ {min} TRX से, नेटवर्क शुल्क ≈ {fee} TRX";
  EXTRA.tr.swap_tron_alt_bsc_min = "THORChain ile BSC’de {to} — ≈ {min} TRX’ten itibaren, ağ ücreti ≈ {fee} TRX";
  EXTRA.ru.swap_tron_alt_bsc = "{to} в BSC через THORChain — комиссия сети ≈ {fee} TRX";
  EXTRA.en.swap_tron_alt_bsc = "{to} on BSC via THORChain — network fee ≈ {fee} TRX";
  EXTRA.es.swap_tron_alt_bsc = "{to} en BSC vía THORChain: comisión de red ≈ {fee} TRX";
  EXTRA.ar.swap_tron_alt_bsc = "{to} على BSC عبر THORChain — رسوم الشبكة ≈ {fee} TRX";
  EXTRA.zh.swap_tron_alt_bsc = "经 THORChain 换成 BSC 上的 {to}：网络手续费 ≈ {fee} TRX";
  EXTRA.hi.swap_tron_alt_bsc = "THORChain से BSC पर {to} — नेटवर्क शुल्क ≈ {fee} TRX";
  EXTRA.tr.swap_tron_alt_bsc = "THORChain ile BSC’de {to} — ağ ücreti ≈ {fee} TRX";
  EXTRA.ru.swap_tron_alt_same = "{to} в Tron через THORChain — при сумме от ≈ {min} {from}, комиссия сети ≈ {fee} TRX";
  EXTRA.en.swap_tron_alt_same = "{to} on Tron via THORChain — for amounts from ≈ {min} {from}, network fee ≈ {fee} TRX";
  EXTRA.es.swap_tron_alt_same = "{to} en Tron vía THORChain: para importes desde ≈ {min} {from}, comisión de red ≈ {fee} TRX";
  EXTRA.ar.swap_tron_alt_same = "{to} على Tron عبر THORChain — للمبالغ من ≈ {min} {from}، رسوم الشبكة ≈ {fee} TRX";
  EXTRA.zh.swap_tron_alt_same = "经 THORChain 换成 Tron 上的 {to}：金额 ≈ {min} {from} 起，网络手续费 ≈ {fee} TRX";
  EXTRA.hi.swap_tron_alt_same = "THORChain से Tron पर {to} — ≈ {min} {from} या उससे ज़्यादा राशि पर, नेटवर्क शुल्क ≈ {fee} TRX";
  EXTRA.tr.swap_tron_alt_same = "THORChain ile Tron’da {to} — ≈ {min} {from} ve üzeri tutarlarda, ağ ücreti ≈ {fee} TRX";
  EXTRA.ru.swap_no_route_pair = "Сейчас нет маршрута {from} ({a}) → {to} ({b}). Попробуйте другую сумму, другой токен для получения или оплату в USDC/ETH.";
  EXTRA.en.swap_no_route_pair = "No route {from} ({a}) → {to} ({b}) right now. Try another amount, another receive token, or pay with USDC/ETH.";
  EXTRA.es.swap_no_route_pair = "Ahora no hay ruta {from} ({a}) → {to} ({b}). Prueba otra cantidad, otro token a recibir o paga con USDC/ETH.";
  EXTRA.ar.swap_no_route_pair = "لا يوجد مسار {from} ({a}) → {to} ({b}) حاليًا. جرّب مبلغًا آخر أو رمز استلام آخر أو الدفع بـ USDC/ETH.";
  EXTRA.zh.swap_no_route_pair = "暂无 {from}（{a}）→ {to}（{b}）的路由。请尝试其他数量、其他接收代币，或用 USDC/ETH 支付。";
  EXTRA.hi.swap_no_route_pair = "अभी {from} ({a}) → {to} ({b}) का कोई रूट नहीं है। दूसरी राशि, दूसरा प्राप्ति टोकन या USDC/ETH से भुगतान आज़माएँ।";
  EXTRA.tr.swap_no_route_pair = "Şu an {from} ({a}) → {to} ({b}) rotası yok. Başka bir miktar, başka bir alınacak token deneyin veya USDC/ETH ile ödeyin.";
  EXTRA.ru.swap_hint_no_liq = "Сейчас нет ликвидности для {sym} в сети {chain}. Попробуйте другую сумму, оплату в USDT/USDC или другую сеть.";
  EXTRA.en.swap_hint_no_liq = "No live route for {sym} on {chain} right now. Try another amount, USDT/USDC, or another network.";
  EXTRA.es.swap_hint_no_liq = "Ahora no hay ruta para {sym} en {chain}. Prueba otra cantidad, USDT/USDC u otra red.";
  EXTRA.ar.swap_hint_no_liq = "لا يوجد مسار لـ {sym} على {chain} حاليًا. جرّب مبلغًا آخر أو USDT/USDC أو شبكة أخرى.";
  EXTRA.zh.swap_hint_no_liq = "{chain} 上暂时没有 {sym} 的路由。请尝试其他数量、USDT/USDC 或其他网络。";
  EXTRA.hi.swap_hint_no_liq = "{chain} पर अभी {sym} का कोई रूट नहीं है। दूसरी राशि, USDT/USDC या दूसरा नेटवर्क आज़माएँ।";
  EXTRA.tr.swap_hint_no_liq = "{chain} ağında şu an {sym} için rota yok. Başka bir miktar, USDT/USDC veya başka bir ağ deneyin.";
  EXTRA.ru.swap_hint_not_on = "{sym} нет в сети {chain}. Выберите другую сеть или другой токен.";
  EXTRA.en.swap_hint_not_on = "{sym} is not available on {chain}. Switch network above, or pick another token.";
  EXTRA.es.swap_hint_not_on = "{sym} no está disponible en {chain}. Cambia de red o elige otro token.";
  EXTRA.ar.swap_hint_not_on = "{sym} غير متاح على {chain}. غيّر الشبكة أو اختر رمزًا آخر.";
  EXTRA.zh.swap_hint_not_on = "{chain} 上没有 {sym}。请切换网络或选择其他代币。";
  EXTRA.hi.swap_hint_not_on = "{chain} पर {sym} उपलब्ध नहीं है। नेटवर्क बदलें या दूसरा टोकन चुनें।";
  EXTRA.tr.swap_hint_not_on = "{sym}, {chain} ağında yok. Ağı değiştirin veya başka bir token seçin.";
  EXTRA.ru.swap_hint_available = "{sym} нет в сети {chain}. Есть в: {list}. Переключите сеть и повторите.";
  EXTRA.en.swap_hint_available = "{sym} is not on {chain}. Available on: {list}. Switch network above, then retry.";
  EXTRA.es.swap_hint_available = "{sym} no está en {chain}. Disponible en: {list}. Cambia de red e inténtalo de nuevo.";
  EXTRA.ar.swap_hint_available = "{sym} غير موجود على {chain}. متاح على: {list}. غيّر الشبكة ثم أعد المحاولة.";
  EXTRA.zh.swap_hint_available = "{chain} 上没有 {sym}。可用网络：{list}。请切换网络后重试。";
  EXTRA.hi.swap_hint_available = "{chain} पर {sym} नहीं है। उपलब्ध: {list}। नेटवर्क बदलकर फिर कोशिश करें।";
  EXTRA.tr.swap_hint_available = "{sym}, {chain} ağında yok. Mevcut olduğu ağlar: {list}. Ağı değiştirip tekrar deneyin.";
  EXTRA.ru.tk_search_count = "Поиск среди {n} токенов";
  EXTRA.en.tk_search_count = "Search {n} tokens";
  EXTRA.es.tk_search_count = "Buscar entre {n} tokens";
  EXTRA.ar.tk_search_count = "ابحث بين {n} رمز";
  EXTRA.zh.tk_search_count = "在 {n} 个代币中搜索";
  EXTRA.hi.tk_search_count = "{n} टोकन में खोजें";
  EXTRA.tr.tk_search_count = "{n} token içinde ara";
  EXTRA.ru.tk_group_verified_other = "Проверено · другая сеть";
  EXTRA.en.tk_group_verified_other = "Verified · another network";
  EXTRA.es.tk_group_verified_other = "Verificado · otra red";
  EXTRA.ar.tk_group_verified_other = "موثّق · شبكة أخرى";
  EXTRA.zh.tk_group_verified_other = "已验证 · 其他网络";
  EXTRA.hi.tk_group_verified_other = "सत्यापित · दूसरा नेटवर्क";
  EXTRA.tr.tk_group_verified_other = "Doğrulanmış · başka ağ";
  EXTRA.ru.tk_search_other_none = "{sym} нет в сети {chain} — нашли в других сетях";
  EXTRA.en.tk_search_other_none = "{sym} is not on {chain} — found on other networks";
  EXTRA.es.tk_search_other_none = "{sym} no está en {chain}: lo encontramos en otras redes";
  EXTRA.ar.tk_search_other_none = "{sym} غير موجود على {chain} — وجدناه على شبكات أخرى";
  EXTRA.zh.tk_search_other_none = "{chain} 上没有 {sym} — 已在其他网络找到";
  EXTRA.hi.tk_search_other_none = "{chain} पर {sym} नहीं है — अन्य नेटवर्क पर मिला";
  EXTRA.tr.tk_search_other_none = "{sym}, {chain} ağında yok — diğer ağlarda bulundu";

  
// Swap/wallet toasts: English source → all site languages (gwToast localizes at display time)
window.GROM_TOAST_TR = {"exact": {"Approved ✓": {"ru": "Разрешение подтверждено ✓", "es": "Aprobado ✓", "ar": "تمت الموافقة ✓", "zh": "已授权 ✓", "hi": "स्वीकृत ✓", "tr": "Onaylandı ✓"}, "Confirmed ✓": {"ru": "Подтверждено ✓", "es": "Confirmado ✓", "ar": "تم التأكيد ✓", "zh": "已确认 ✓", "hi": "पुष्टि हुई ✓", "tr": "Onaylandı ✓"}, "Waiting for approve…": {"ru": "Ждём подтверждения разрешения…", "es": "Esperando la aprobación…", "ar": "بانتظار الموافقة…", "zh": "等待授权…", "hi": "स्वीकृति की प्रतीक्षा…", "tr": "Onay bekleniyor…"}, "Waiting for confirmation…": {"ru": "Ждём подтверждения в сети…", "es": "Esperando confirmación…", "ar": "بانتظار التأكيد…", "zh": "等待确认…", "hi": "पुष्टि की प्रतीक्षा…", "tr": "Onay bekleniyor…"}, "Confirm the transaction in your wallet…": {"ru": "Подтвердите транзакцию в кошельке…", "es": "Confirma la transacción en tu billetera…", "ar": "أكّد المعاملة في محفظتك…", "zh": "请在钱包中确认交易…", "hi": "अपने वॉलेट में लेनदेन की पुष्टि करें…", "tr": "İşlemi cüzdanında onayla…"}, "You cancelled the transaction": {"ru": "Вы отменили транзакцию", "es": "Cancelaste la transacción", "ar": "لقد ألغيت المعاملة", "zh": "你已取消交易", "hi": "आपने लेनदेन रद्द कर दिया", "tr": "İşlemi iptal ettin"}, "Insufficient balance (or not enough for gas)": {"ru": "Недостаточно средств (или не хватает на газ)", "es": "Saldo insuficiente (o no alcanza para el gas)", "ar": "رصيد غير كافٍ (أو لا يكفي للغاز)", "zh": "余额不足（或不够支付 Gas）", "hi": "अपर्याप्त बैलेंस (या गैस के लिए कम)", "tr": "Yetersiz bakiye (veya gas için yetersiz)"}, "Invalid amount": {"ru": "Неверная сумма", "es": "Importe no válido", "ar": "مبلغ غير صالح", "zh": "金额无效", "hi": "अमान्य राशि", "tr": "Geçersiz tutar"}, "Recipient and amount required": {"ru": "Укажите получателя и сумму", "es": "Indica destinatario e importe", "ar": "أدخل المستلم والمبلغ", "zh": "请填写收款地址和金额", "hi": "प्राप्तकर्ता और राशि आवश्यक है", "tr": "Alıcı ve tutar gerekli"}, "Send currently supports EVM 0x… addresses only": {"ru": "Отправка пока поддерживает только EVM-адреса 0x…", "es": "Por ahora el envío solo admite direcciones EVM 0x…", "ar": "الإرسال يدعم حاليًا عناوين EVM ‏0x… فقط", "zh": "发送目前仅支持 EVM 0x… 地址", "hi": "भेजना अभी केवल EVM 0x… पतों का समर्थन करता है", "tr": "Gönderim şu an yalnızca EVM 0x… adreslerini destekler"}, "Active wallet has no accounts — reconnect and retry": {"ru": "В кошельке нет активного аккаунта — переподключите и повторите", "es": "La billetera activa no tiene cuentas: vuelve a conectarla e inténtalo de nuevo", "ar": "لا توجد حسابات في المحفظة النشطة — أعد الاتصال وحاول مجددًا", "zh": "当前钱包没有账户——请重新连接后重试", "hi": "सक्रिय वॉलेट में कोई खाता नहीं — फिर से कनेक्ट करें और दोबारा कोशिश करें", "tr": "Aktif cüzdanda hesap yok — yeniden bağlanıp tekrar dene"}, "Send failed": {"ru": "Не удалось отправить", "es": "No se pudo enviar", "ar": "فشل الإرسال", "zh": "发送失败", "hi": "भेजना विफल रहा", "tr": "Gönderilemedi"}, "Sign in required to continue.": {"ru": "Чтобы продолжить, подключите кошелёк.", "es": "Conecta tu billetera para continuar.", "ar": "اربط محفظتك للمتابعة.", "zh": "请连接钱包以继续。", "hi": "जारी रखने के लिए वॉलेट कनेक्ट करें।", "tr": "Devam etmek için cüzdanını bağla."}, "Solana Instant Swap is temporarily unavailable": {"ru": "Мгновенный своп в Solana временно недоступен", "es": "El swap instantáneo en Solana no está disponible por ahora", "ar": "التبديل الفوري على Solana غير متاح مؤقتًا", "zh": "Solana 即时兑换暂时不可用", "hi": "Solana इंस्टेंट स्वैप अस्थायी रूप से उपलब्ध नहीं है", "tr": "Solana anında takas geçici olarak kullanılamıyor"}, "Cross-chain swap delivered to the destination network": {"ru": "Межсетевой обмен доставлен в сеть получения", "es": "El swap entre redes llegó a la red de destino", "ar": "وصل التبديل بين الشبكات إلى شبكة الوجهة", "zh": "跨链兑换已到达目标网络", "hi": "क्रॉस-चेन स्वैप गंतव्य नेटवर्क पर पहुंच गया", "tr": "Ağlar arası takas hedef ağa ulaştı"}, "Token approval confirmed. The swap was not sent; review the quote and tap Swap again.": {"ru": "Разрешение на токен подтверждено. Обмен не отправлен — проверьте курс и нажмите «Обменять» ещё раз.", "es": "Aprobación del token confirmada. El swap no se envió: revisa la cotización y pulsa Swap de nuevo.", "ar": "تم تأكيد الموافقة على الرمز. لم يُرسل التبديل؛ راجع السعر واضغط تبديل مرة أخرى.", "zh": "代币授权已确认。兑换尚未发送；请检查报价后再次点击兑换。", "hi": "टोकन स्वीकृति की पुष्टि हुई। स्वैप नहीं भेजा गया; कोट देखें और फिर से स्वैप दबाएं।", "tr": "Token onayı tamamlandı. Takas gönderilmedi; fiyatı kontrol edip tekrar Takas'a bas."}, "Token approval reverted. The swap was not sent; check gas and try again.": {"ru": "Разрешение на токен не прошло. Обмен не отправлен — проверьте газ и повторите.", "es": "La aprobación del token falló. El swap no se envió: revisa el gas e inténtalo de nuevo.", "ar": "فشلت الموافقة على الرمز. لم يُرسل التبديل؛ تحقق من الغاز وحاول مجددًا.", "zh": "代币授权失败。兑换未发送；请检查 Gas 后重试。", "hi": "टोकन स्वीकृति विफल रही। स्वैप नहीं भेजा गया; गैस जांचें और फिर कोशिश करें।", "tr": "Token onayı başarısız oldu. Takas gönderilmedi; gas'ı kontrol edip tekrar dene."}, "Refreshing route after reconnect…": {"ru": "Обновляем маршрут после переподключения…", "es": "Actualizando la ruta tras reconectar…", "ar": "جارٍ تحديث المسار بعد إعادة الاتصال…", "zh": "重新连接后正在刷新路线…", "hi": "फिर से कनेक्ट होने के बाद रूट अपडेट हो रहा है…", "tr": "Yeniden bağlandıktan sonra rota yenileniyor…"}, "Reconnecting wallet…": {"ru": "Переподключаем кошелёк…", "es": "Reconectando la billetera…", "ar": "جارٍ إعادة ربط المحفظة…", "zh": "正在重新连接钱包…", "hi": "वॉलेट फिर से कनेक्ट हो रहा है…", "tr": "Cüzdan yeniden bağlanıyor…"}, "Could not calculate MAX": {"ru": "Не удалось рассчитать MAX", "es": "No se pudo calcular el MAX", "ar": "تعذّر حساب الحد الأقصى", "zh": "无法计算最大值", "hi": "MAX की गणना नहीं हो सकी", "tr": "MAX hesaplanamadı"}, "Confirm in Phantom": {"ru": "Подтвердите в Phantom", "es": "Confirma en Phantom", "ar": "أكّد في Phantom", "zh": "请在 Phantom 中确认", "hi": "Phantom में पुष्टि करें", "tr": "Phantom'da onayla"}, "Submitted on Solana…": {"ru": "Отправлено в сеть Solana…", "es": "Enviado en Solana…", "ar": "تم الإرسال على Solana…", "zh": "已在 Solana 提交…", "hi": "Solana पर भेजा गया…", "tr": "Solana'da gönderildi…"}, "Swap unavailable — GROM fee not configured on this route": {"ru": "Обмен недоступен — для этого маршрута не настроена комиссия GROM", "es": "Swap no disponible: la comisión de GROM no está configurada en esta ruta", "ar": "التبديل غير متاح — رسوم GROM غير مهيأة لهذا المسار", "zh": "无法兑换——此路线未配置 GROM 手续费", "hi": "स्वैप उपलब्ध नहीं — इस रूट पर GROM शुल्क सेट नहीं है", "tr": "Takas kullanılamıyor — bu rotada GROM ücreti ayarlı değil"}, "Previous tx reverted — retrying with LiFi…": {"ru": "Прошлая транзакция не прошла — пробуем через LiFi…", "es": "La transacción anterior falló: reintentando con LiFi…", "ar": "فشلت المعاملة السابقة — إعادة المحاولة عبر LiFi…", "zh": "上一笔交易失败——正在通过 LiFi 重试…", "hi": "पिछला लेनदेन विफल — LiFi से फिर कोशिश…", "tr": "Önceki işlem başarısız — LiFi ile tekrar deneniyor…"}, "Submitted on Solana · bridge in progress…": {"ru": "Отправлено в Solana · идёт перевод между сетями…", "es": "Enviado en Solana · puente en curso…", "ar": "تم الإرسال على Solana · الجسر قيد التنفيذ…", "zh": "已在 Solana 提交 · 跨链进行中…", "hi": "Solana पर भेजा गया · ब्रिज जारी है…", "tr": "Solana'da gönderildi · köprü sürüyor…"}, "Submitted on Tron · bridge in progress…": {"ru": "Отправлено в Tron · идёт перевод между сетями…", "es": "Enviado en Tron · puente en curso…", "ar": "تم الإرسال على Tron · الجسر قيد التنفيذ…", "zh": "已在 Tron 提交 · 跨链进行中…", "hi": "Tron पर भेजा गया · ब्रिज जारी है…", "tr": "Tron'da gönderildi · köprü sürüyor…"}, "Enter an amount": {"ru": "Введите сумму", "es": "Introduce un importe", "ar": "أدخل المبلغ", "zh": "请输入金额", "hi": "राशि दर्ज करें", "tr": "Tutar gir"}, "That looks like a dollar amount in the ETH field — set ~0.004 ETH for a $10 swap": {"ru": "Похоже, в поле ETH введена сумма в долларах — для обмена на $10 укажите ~0.004 ETH", "es": "Parece un importe en dólares en el campo ETH: pon ~0.004 ETH para un swap de $10", "ar": "يبدو أنك أدخلت مبلغًا بالدولار في حقل ETH — ضع ~0.004 ETH لتبديل بقيمة $10", "zh": "ETH 栏里好像填的是美元金额——$10 的兑换约为 0.004 ETH", "hi": "ETH फ़ील्ड में डॉलर राशि लगती है — $10 के स्वैप के लिए ~0.004 ETH डालें", "tr": "ETH alanına dolar tutarı girilmiş gibi — $10'lık takas için ~0.004 ETH yaz"}, "Choose different assets": {"ru": "Выберите разные токены", "es": "Elige activos distintos", "ar": "اختر أصولًا مختلفة", "zh": "请选择不同的资产", "hi": "अलग-अलग एसेट चुनें", "tr": "Farklı varlıklar seç"}, "Still preparing the route — no request has been sent to your wallet yet": {"ru": "Маршрут ещё готовится — в кошелёк пока ничего не отправлено", "es": "Aún preparando la ruta: todavía no se ha enviado nada a tu billetera", "ar": "لا يزال المسار قيد التحضير — لم يُرسل أي طلب إلى محفظتك بعد", "zh": "路线仍在准备中——尚未向你的钱包发送请求", "hi": "रूट अभी तैयार हो रहा है — आपके वॉलेट को अभी कोई अनुरोध नहीं भेजा गया", "tr": "Rota hâlâ hazırlanıyor — cüzdanına henüz istek gönderilmedi"}, "No wallet response yet — check wallet activity; do not retry until the result is clear": {"ru": "Кошелёк пока не ответил — проверьте активность в кошельке и не повторяйте, пока результат не ясен", "es": "La billetera aún no responde: revisa su actividad y no lo repitas hasta saber el resultado", "ar": "لا رد من المحفظة بعد — تحقق من نشاط المحفظة ولا تُعد المحاولة حتى تتضح النتيجة", "zh": "钱包尚未响应——请查看钱包活动，结果明确前不要重试", "hi": "वॉलेट से अभी जवाब नहीं — वॉलेट गतिविधि देखें; परिणाम स्पष्ट होने तक दोबारा न करें", "tr": "Cüzdandan henüz yanıt yok — cüzdan etkinliğini kontrol et; sonuç netleşene kadar tekrar deneme"}, "Use Instant Swap (on-chain)": {"ru": "Используйте мгновенный своп (в сети)", "es": "Usa el swap instantáneo (on-chain)", "ar": "استخدم التبديل الفوري (على السلسلة)", "zh": "请使用即时兑换（链上）", "hi": "इंस्टेंट स्वैप (ऑन-चेन) इस्तेमाल करें", "tr": "Anında takası kullan (zincir üstü)"}, "Tron linked — loading TRX balances…": {"ru": "Tron подключён — загружаем балансы TRX…", "es": "Tron vinculado: cargando saldos de TRX…", "ar": "تم ربط Tron — جارٍ تحميل أرصدة TRX…", "zh": "Tron 已连接——正在加载 TRX 余额…", "hi": "Tron जुड़ गया — TRX बैलेंस लोड हो रहे हैं…", "tr": "Tron bağlandı — TRX bakiyeleri yükleniyor…"}, "Tron connect failed": {"ru": "Не удалось подключить Tron", "es": "No se pudo conectar Tron", "ar": "فشل ربط Tron", "zh": "Tron 连接失败", "hi": "Tron कनेक्ट नहीं हो सका", "tr": "Tron bağlanamadı"}, "Opening TronLink…": {"ru": "Открываем TronLink…", "es": "Abriendo TronLink…", "ar": "جارٍ فتح TronLink…", "zh": "正在打开 TronLink…", "hi": "TronLink खुल रहा है…", "tr": "TronLink açılıyor…"}, "Opening Trust (Tron)…": {"ru": "Открываем Trust (Tron)…", "es": "Abriendo Trust (Tron)…", "ar": "جارٍ فتح Trust (Tron)…", "zh": "正在打开 Trust（Tron）…", "hi": "Trust (Tron) खुल रहा है…", "tr": "Trust (Tron) açılıyor…"}, "Tron WalletConnect cancelled": {"ru": "Подключение Tron через WalletConnect отменено", "es": "WalletConnect de Tron cancelado", "ar": "تم إلغاء WalletConnect لـ Tron", "zh": "Tron WalletConnect 已取消", "hi": "Tron WalletConnect रद्द किया गया", "tr": "Tron WalletConnect iptal edildi"}, "Enable Tron in this wallet (network / DApp browser), then tap TronLink again": {"ru": "Включите Tron в этом кошельке (сеть / DApp-браузер) и снова нажмите TronLink", "es": "Activa Tron en esta billetera (red / navegador DApp) y vuelve a pulsar TronLink", "ar": "فعّل Tron في هذه المحفظة (الشبكة / متصفح DApp) ثم اضغط TronLink مجددًا", "zh": "请在此钱包中启用 Tron（网络 / DApp 浏览器），然后再次点击 TronLink", "hi": "इस वॉलेट में Tron चालू करें (नेटवर्क / DApp ब्राउज़र), फिर TronLink दोबारा दबाएं", "tr": "Bu cüzdanda Tron'u aç (ağ / DApp tarayıcı), sonra tekrar TronLink'e bas"}, "Reconnect Trust once — enable Tron in the approval, then Confirm the swap": {"ru": "Переподключите Trust один раз — включите Tron при подтверждении, затем подтвердите обмен", "es": "Reconecta Trust una vez: activa Tron en la aprobación y confirma el swap", "ar": "أعد ربط Trust مرة واحدة — فعّل Tron في الموافقة ثم أكّد التبديل", "zh": "重新连接 Trust 一次——在授权中启用 Tron，然后确认兑换", "hi": "Trust को एक बार फिर कनेक्ट करें — स्वीकृति में Tron चालू करें, फिर स्वैप की पुष्टि करें", "tr": "Trust'ı bir kez yeniden bağla — onayda Tron'u aç, sonra takası onayla"}, "Tron wallet not ready — open Trust, enable Tron, then tap Start again": {"ru": "Кошелёк Tron не готов — откройте Trust, включите Tron и снова нажмите «Старт»", "es": "La billetera Tron no está lista: abre Trust, activa Tron y vuelve a pulsar Iniciar", "ar": "محفظة Tron غير جاهزة — افتح Trust وفعّل Tron ثم اضغط ابدأ مجددًا", "zh": "Tron 钱包未就绪——打开 Trust 并启用 Tron，然后再次点击开始", "hi": "Tron वॉलेट तैयार नहीं — Trust खोलें, Tron चालू करें, फिर Start दोबारा दबाएं", "tr": "Tron cüzdanı hazır değil — Trust'ı aç, Tron'u etkinleştir, sonra tekrar Başlat'a bas"}, "No executable route after reconnect — wait for the rate, then Start again": {"ru": "После переподключения маршрута нет — дождитесь курса и снова нажмите «Старт»", "es": "No hay ruta ejecutable tras reconectar: espera la cotización y vuelve a Iniciar", "ar": "لا يوجد مسار قابل للتنفيذ بعد إعادة الاتصال — انتظر السعر ثم ابدأ مجددًا", "zh": "重新连接后没有可执行路线——请等待报价后再次开始", "hi": "फिर से कनेक्ट होने के बाद कोई रूट नहीं — रेट का इंतज़ार करें, फिर Start दबाएं", "tr": "Yeniden bağlandıktan sonra uygulanabilir rota yok — fiyatı bekle, sonra tekrar Başlat"}, "Submitted to Solana — waiting for confirmation…": {"ru": "Отправлено в Solana — ждём подтверждения…", "es": "Enviado a Solana: esperando confirmación…", "ar": "تم الإرسال إلى Solana — بانتظار التأكيد…", "zh": "已提交到 Solana——等待确认…", "hi": "Solana पर भेजा गया — पुष्टि की प्रतीक्षा…", "tr": "Solana'ya gönderildi — onay bekleniyor…"}, "Jupiter · confirm in Phantom": {"ru": "Jupiter · подтвердите в Phantom", "es": "Jupiter · confirma en Phantom", "ar": "Jupiter · أكّد في Phantom", "zh": "Jupiter · 请在 Phantom 中确认", "hi": "Jupiter · Phantom में पुष्टि करें", "tr": "Jupiter · Phantom'da onayla"}, "Jupiter sell · confirm in Phantom": {"ru": "Продажа через Jupiter · подтвердите в Phantom", "es": "Venta en Jupiter · confirma en Phantom", "ar": "بيع عبر Jupiter · أكّد في Phantom", "zh": "Jupiter 卖出 · 请在 Phantom 中确认", "hi": "Jupiter बिक्री · Phantom में पुष्टि करें", "tr": "Jupiter satışı · Phantom'da onayla"}, "BTC → EVM settled! Check your destination wallet.": {"ru": "BTC → EVM зачислено! Проверьте кошелёк получения.", "es": "¡BTC → EVM completado! Revisa tu billetera de destino.", "ar": "تمت تسوية BTC → EVM! تحقق من محفظة الوجهة.", "zh": "BTC → EVM 已到账！请查看目标钱包。", "hi": "BTC → EVM पूरा हुआ! अपना गंतव्य वॉलेट देखें।", "tr": "BTC → EVM tamamlandı! Hedef cüzdanını kontrol et."}, "Refunded to source BTC address — destination not delivered": {"ru": "Средства возвращены на исходный BTC-адрес — до получателя не дошли", "es": "Reembolsado a la dirección BTC de origen: no llegó al destino", "ar": "تمت الإعادة إلى عنوان BTC المصدر — لم يصل إلى الوجهة", "zh": "已退回到来源 BTC 地址——未到达目标", "hi": "स्रोत BTC पते पर वापस किया गया — गंतव्य तक नहीं पहुंचा", "tr": "Kaynak BTC adresine iade edildi — hedefe ulaşmadı"}, "Partial fill — check received asset": {"ru": "Частичное исполнение — проверьте полученный актив", "es": "Ejecución parcial: revisa el activo recibido", "ar": "تنفيذ جزئي — تحقق من الأصل المستلم", "zh": "部分成交——请检查收到的资产", "hi": "आंशिक भराव — प्राप्त एसेट जांचें", "tr": "Kısmi gerçekleşme — alınan varlığı kontrol et"}, "Swap failed on THORchain": {"ru": "Обмен через THORchain не удался", "es": "El swap falló en THORchain", "ar": "فشل التبديل على THORchain", "zh": "THORchain 兑换失败", "hi": "THORchain पर स्वैप विफल रहा", "tr": "THORchain'de takas başarısız oldu"}, "Requesting THORchain route via LiFi…": {"ru": "Запрашиваем маршрут THORchain через LiFi…", "es": "Solicitando ruta THORchain vía LiFi…", "ar": "جارٍ طلب مسار THORchain عبر LiFi…", "zh": "正在通过 LiFi 请求 THORchain 路线…", "hi": "LiFi के ज़रिए THORchain रूट मांगा जा रहा है…", "tr": "LiFi üzerinden THORchain rotası isteniyor…"}, "Approve token to THORchain router…": {"ru": "Разрешите токен для роутера THORchain…", "es": "Aprueba el token para el router de THORchain…", "ar": "وافق على الرمز لموجّه THORchain…", "zh": "请授权代币给 THORchain 路由…", "hi": "THORchain राउटर के लिए टोकन स्वीकृत करें…", "tr": "Token'ı THORchain yönlendiricisi için onayla…"}, "Submitted · THORchain confirming — destination not complete yet": {"ru": "Отправлено · THORchain подтверждает — до получателя ещё не дошло", "es": "Enviado · THORchain confirmando: el destino aún no se completó", "ar": "تم الإرسال · THORchain يؤكد — لم تكتمل الوجهة بعد", "zh": "已提交 · THORchain 确认中——目标尚未完成", "hi": "भेजा गया · THORchain पुष्टि कर रहा है — गंतव्य अभी पूरा नहीं", "tr": "Gönderildi · THORchain onaylıyor — hedef henüz tamamlanmadı"}}, "patterns": [["0 (.+?) on (.+?) — your (.+?) is on (.+?)", {"ru": "В $2 0 $1 — ваши $3 в сети $4", "es": "0 $1 en $2 — tus $3 están en $4", "ar": "0 $1 على $2 — عملات $3 لديك على $4", "zh": "$2 上 $1 为 0——你的 $3 在 $4 上", "hi": "$2 पर 0 $1 — आपके $3 $4 पर हैं", "tr": "$2 ağında 0 $1 — $3 varlığınız $4 ağında"}], ["0 (.+?) on (.+?) — choose another network", {"ru": "В $2 0 $1 — выберите другую сеть", "es": "0 $1 en $2 — elige otra red", "ar": "0 $1 على $2 — اختر شبكة أخرى", "zh": "$2 上 $1 为 0——请选择其他网络", "hi": "$2 पर 0 $1 — कोई दूसरा नेटवर्क चुनें", "tr": "$2 ağında 0 $1 — başka bir ağ seçin"}], ["Your (.+?) is on (.+?) — network switched, tap Swap again", {"ru": "Ваши $1 в сети $2 — сеть переключена, нажмите «Обменять» ещё раз", "es": "Tus $1 están en $2 — red cambiada, pulsa Swap de nuevo", "ar": "عملات $1 لديك على $2 — تم تبديل الشبكة، اضغط مبادلة مرة أخرى", "zh": "你的 $1 在 $2 上——已切换网络，请再次点击兑换", "hi": "आपके $1 $2 पर हैं — नेटवर्क बदल दिया गया, फिर से स्वैप दबाएँ", "tr": "$1 varlığınız $2 ağında — ağ değiştirildi, tekrar Swap'a dokunun"}], ["Bridge route · you receive (.+?) on (.+?)", {"ru": "Межсетевой маршрут · получите $1 в сети $2", "es": "Ruta entre redes · recibirás $1 en $2", "ar": "مسار بين الشبكات · ستستلم $1 على $2", "zh": "跨链路线 · 你将在 $2 收到 $1", "hi": "क्रॉस-चेन रूट · आपको $2 पर $1 मिलेगा", "tr": "Ağlar arası rota · $1, $2 ağında gelecek"}], ["Receive (.+?) on (.+?) · bridge route", {"ru": "Получите $1 в сети $2 · межсетевой маршрут", "es": "Recibirás $1 en $2 · ruta entre redes", "ar": "ستستلم $1 على $2 · مسار بين الشبكات", "zh": "在 $2 收到 $1 · 跨链路线", "hi": "$2 पर $1 मिलेगा · क्रॉस-चेन रूट", "tr": "$1, $2 ağında gelecek · ağlar arası rota"}], ["Unsupported or non-EVM chain (.+?)\\. Switch network in your wallet\\.", {"ru": "Сеть $1 не поддерживается. Переключите сеть в кошельке.", "es": "Red $1 no compatible. Cambia de red en tu billetera.", "ar": "الشبكة $1 غير مدعومة. بدّل الشبكة في محفظتك.", "zh": "不支持的网络 $1。请在钱包中切换网络。", "hi": "नेटवर्क $1 समर्थित नहीं है। वॉलेट में नेटवर्क बदलें।", "tr": "$1 ağı desteklenmiyor. Cüzdanında ağı değiştir."}], ["Submitted — waiting for confirmation… (.+?)", {"ru": "Отправлено — ждём подтверждения… $1", "es": "Enviado: esperando confirmación… $1", "ar": "تم الإرسال — بانتظار التأكيد… $1", "zh": "已提交——等待确认… $1", "hi": "भेजा गया — पुष्टि की प्रतीक्षा… $1", "tr": "Gönderildi — onay bekleniyor… $1"}], ["Sent \\(still propagating\\): (.+?)", {"ru": "Отправлено (расходится по сети): $1", "es": "Enviado (propagándose): $1", "ar": "تم الإرسال (قيد الانتشار): $1", "zh": "已发送（正在广播）：$1", "hi": "भेजा गया (नेटवर्क में फैल रहा है): $1", "tr": "Gönderildi (ağda yayılıyor): $1"}], ["Route would revert — trying (.+?)…", {"ru": "Маршрут не пройдёт — пробуем $1…", "es": "La ruta fallaría: probando $1…", "ar": "المسار سيفشل — نجرب $1…", "zh": "该路线会失败——正在尝试 $1…", "hi": "यह रूट विफल होगा — $1 आज़मा रहे हैं…", "tr": "Rota başarısız olacak — $1 deneniyor…"}], ["Confirm in wallet · (.+?) bridge", {"ru": "Подтвердите в кошельке · мост $1", "es": "Confirma en la billetera · puente $1", "ar": "أكّد في المحفظة · جسر $1", "zh": "请在钱包中确认 · $1 跨链桥", "hi": "वॉलेट में पुष्टि करें · $1 ब्रिज", "tr": "Cüzdanında onayla · $1 köprüsü"}], ["Confirm in wallet · (.+?) · Tron bridge", {"ru": "Подтвердите в кошельке · $1 · мост Tron", "es": "Confirma en la billetera · $1 · puente Tron", "ar": "أكّد في المحفظة · $1 · جسر Tron", "zh": "请在钱包中确认 · $1 · Tron 跨链桥", "hi": "वॉलेट में पुष्टि करें · $1 · Tron ब्रिज", "tr": "Cüzdanında onayla · $1 · Tron köprüsü"}], ["Switch wallet to (.+?) — gas is paid in (.+?)", {"ru": "Переключите кошелёк на $1 — газ оплачивается в $2", "es": "Cambia la billetera a $1: el gas se paga en $2", "ar": "بدّل المحفظة إلى $1 — يُدفع الغاز بـ $2", "zh": "请将钱包切换到 $1——Gas 以 $2 支付", "hi": "वॉलेट को $1 पर बदलें — गैस $2 में दी जाती है", "tr": "Cüzdanı $1 ağına geçir — gas $2 ile ödenir"}], ["Amount is bigger than your (.+?) balance \\((.+?)\\)", {"ru": "Сумма больше баланса $1 ($2)", "es": "El importe supera tu saldo de $1 ($2)", "ar": "المبلغ أكبر من رصيد $1 لديك ($2)", "zh": "金额超过你的 $1 余额（$2）", "hi": "राशि आपके $1 बैलेंस ($2) से अधिक है", "tr": "Tutar $1 bakiyenden ($2) fazla"}], ["No (.+?) balance — amount set to 0", {"ru": "Нет баланса $1 — сумма сброшена до 0", "es": "Sin saldo de $1: importe en 0", "ar": "لا يوجد رصيد $1 — تم ضبط المبلغ على 0", "zh": "没有 $1 余额——金额已设为 0", "hi": "$1 बैलेंस नहीं — राशि 0 कर दी गई", "tr": "$1 bakiyesi yok — tutar 0 yapıldı"}], ["No (.+?) balance anywhere yet — deposit first", {"ru": "Баланса $1 пока нет ни в одной сети — сначала пополните", "es": "Aún no tienes saldo de $1 en ninguna red: deposita primero", "ar": "لا يوجد رصيد $1 في أي شبكة بعد — قم بالإيداع أولًا", "zh": "目前任何网络都没有 $1 余额——请先充值", "hi": "अभी किसी नेटवर्क पर $1 बैलेंस नहीं — पहले जमा करें", "tr": "Henüz hiçbir ağda $1 bakiyen yok — önce yatır"}], ["Loaded (.+?) in Instant Swap", {"ru": "$1 добавлен в мгновенный своп", "es": "$1 cargado en el swap instantáneo", "ar": "تم تحميل $1 في التبديل الفوري", "zh": "已将 $1 载入即时兑换", "hi": "$1 इंस्टेंट स्वैप में लोड किया गया", "tr": "$1 anında takasa yüklendi"}], ["Approve (.+?) in your wallet", {"ru": "Разрешите $1 в кошельке", "es": "Aprueba $1 en tu billetera", "ar": "وافق على $1 في محفظتك", "zh": "请在钱包中授权 $1", "hi": "अपने वॉलेट में $1 को स्वीकृति दें", "tr": "$1 için cüzdanında onay ver"}], ["Preparing (.+?)…", {"ru": "Готовим $1…", "es": "Preparando $1…", "ar": "جارٍ تجهيز $1…", "zh": "正在准备 $1…", "hi": "$1 तैयार हो रहा है…", "tr": "$1 hazırlanıyor…"}], ["Open (.+?)…", {"ru": "Откройте $1…", "es": "Abre $1…", "ar": "افتح $1…", "zh": "请打开 $1…", "hi": "$1 खोलें…", "tr": "$1 uygulamasını aç…"}], ["Reconnecting (.+?) to sign…", {"ru": "Переподключаем $1 для подписи…", "es": "Reconectando $1 para firmar…", "ar": "جارٍ إعادة ربط $1 للتوقيع…", "zh": "正在重新连接 $1 以签名…", "hi": "साइन के लिए $1 फिर से कनेक्ट हो रहा है…", "tr": "İmza için $1 yeniden bağlanıyor…"}], ["Open (.+?) to sign", {"ru": "Откройте $1, чтобы подписать", "es": "Abre $1 para firmar", "ar": "افتح $1 للتوقيع", "zh": "请打开 $1 进行签名", "hi": "साइन करने के लिए $1 खोलें", "tr": "İmzalamak için $1 uygulamasını aç"}], ["Connect (.+?) to sign the swap", {"ru": "Подключите $1, чтобы подписать обмен", "es": "Conecta $1 para firmar el swap", "ar": "اربط $1 لتوقيع التبديل", "zh": "请连接 $1 以签署兑换", "hi": "स्वैप साइन करने के लिए $1 कनेक्ट करें", "tr": "Takası imzalamak için $1 bağla"}], ["Connect (.+?) to sign", {"ru": "Подключите $1 для подписи", "es": "Conecta $1 para firmar", "ar": "اربط $1 للتوقيع", "zh": "请连接 $1 进行签名", "hi": "साइन करने के लिए $1 कनेक्ट करें", "tr": "İmzalamak için $1 bağla"}], ["Scan (.+?) once to sign Tron", {"ru": "Отсканируйте $1 один раз, чтобы подписывать в Tron", "es": "Escanea $1 una vez para firmar en Tron", "ar": "امسح $1 مرة واحدة للتوقيع على Tron", "zh": "扫描 $1 一次以签署 Tron", "hi": "Tron पर साइन करने के लिए $1 एक बार स्कैन करें", "tr": "Tron'da imzalamak için $1 ile bir kez tara"}], ["Confirm Tron in (.+?) to swap USDT↔TRX", {"ru": "Подтвердите Tron в $1, чтобы менять USDT↔TRX", "es": "Confirma Tron en $1 para cambiar USDT↔TRX", "ar": "أكّد Tron في $1 لتبديل USDT↔TRX", "zh": "请在 $1 中确认 Tron 以兑换 USDT↔TRX", "hi": "USDT↔TRX स्वैप के लिए $1 में Tron की पुष्टि करें", "tr": "USDT↔TRX takası için $1 içinde Tron'u onayla"}], ["Jupiter route · (.+?) hops · confirm in wallet", {"ru": "Маршрут Jupiter · шагов: $1 · подтвердите в кошельке", "es": "Ruta Jupiter · $1 saltos · confirma en la billetera", "ar": "مسار Jupiter · $1 خطوات · أكّد في المحفظة", "zh": "Jupiter 路线 · $1 跳 · 请在钱包中确认", "hi": "Jupiter रूट · $1 हॉप · वॉलेट में पुष्टि करें", "tr": "Jupiter rotası · $1 adım · cüzdanında onayla"}], ["Phantom connected: (.+?) — fetching Jupiter route…", {"ru": "Phantom подключён: $1 — ищем маршрут Jupiter…", "es": "Phantom conectado: $1 — buscando ruta de Jupiter…", "ar": "تم ربط Phantom: $1 — جارٍ جلب مسار Jupiter…", "zh": "Phantom 已连接：$1——正在获取 Jupiter 路线…", "hi": "Phantom जुड़ गया: $1 — Jupiter रूट लाया जा रहा है…", "tr": "Phantom bağlandı: $1 — Jupiter rotası alınıyor…"}], ["BTC address saved: (.+?)", {"ru": "BTC-адрес сохранён: $1", "es": "Dirección BTC guardada: $1", "ar": "تم حفظ عنوان BTC: $1", "zh": "BTC 地址已保存：$1", "hi": "BTC पता सहेजा गया: $1", "tr": "BTC adresi kaydedildi: $1"}], ["Tron connected: (.+?) — TRX \\/ TRC-20 ready", {"ru": "Tron подключён: $1 — TRX / TRC-20 готовы", "es": "Tron conectado: $1 — TRX / TRC-20 listos", "ar": "تم ربط Tron: $1 — TRX / TRC-20 جاهزة", "zh": "Tron 已连接：$1——TRX / TRC-20 已就绪", "hi": "Tron जुड़ गया: $1 — TRX / TRC-20 तैयार", "tr": "Tron bağlandı: $1 — TRX / TRC-20 hazır"}], ["Confirm in wallet · you'll receive ~(.+?) BTC · ETA approximate", {"ru": "Подтвердите в кошельке · получите ~$1 BTC · время примерное", "es": "Confirma en la billetera · recibirás ~$1 BTC · tiempo aproximado", "ar": "أكّد في المحفظة · ستستلم ~$1 BTC · الوقت تقريبي", "zh": "请在钱包中确认 · 将收到约 $1 BTC · 时间为估算", "hi": "वॉलेट में पुष्टि करें · आपको ~$1 BTC मिलेगा · समय अनुमानित", "tr": "Cüzdanında onayla · ~$1 BTC alacaksın · süre yaklaşık"}], ["TWAP tranche (.+?)\\/(.+?) ready\\. Press Swap to fill\\.", {"ru": "Часть TWAP $1/$2 готова. Нажмите «Обменять», чтобы исполнить.", "es": "Tramo TWAP $1/$2 listo. Pulsa Swap para ejecutarlo.", "ar": "شريحة TWAP ‏$1/$2 جاهزة. اضغط تبديل للتنفيذ.", "zh": "TWAP 第 $1/$2 份已就绪。点击兑换执行。", "hi": "TWAP किश्त $1/$2 तैयार। भरने के लिए स्वैप दबाएं।", "tr": "TWAP dilimi $1/$2 hazır. Gerçekleştirmek için Takas'a bas."}], ["TWAP set — (.+?) × (.+?) (.+?) every (.+?) min", {"ru": "TWAP настроен — $1 × $2 $3 каждые $4 мин", "es": "TWAP configurado: $1 × $2 $3 cada $4 min", "ar": "تم ضبط TWAP — $1 × $2 $3 كل $4 دقيقة", "zh": "TWAP 已设置——每 $4 分钟 $1 × $2 $3", "hi": "TWAP सेट — हर $4 मिनट $1 × $2 $3", "tr": "TWAP ayarlandı — her $4 dk'da $1 × $2 $3"}]]};
try {
  const ux = window.GROM_UX_TR || (window.GROM_UX_TR = {});
  const add = { es: '≈ mercado', ar: '≈ سعر السوق', zh: '≈ 市价', hi: '≈ बाज़ार भाव', tr: '≈ piyasa' };
  for (const l of Object.keys(add)) { ux[l] = ux[l] || {}; ux[l]['≈ market'] = add[l]; }
} catch (_) {}

// Site-wide UI dictionary: English interface text that modules render without i18n keys
// (futures terminal, landing, markets, earn, wallet…) is translated in place.
window.GROM_UI_TR = {"exact": {"No open positions yet — place a futures order to get started.": {"ru": "Открытых позиций пока нет — откройте сделку, чтобы начать.", "es": "Aún no hay posiciones abiertas: abre una orden de futuros para empezar.", "ar": "لا توجد مراكز مفتوحة بعد — افتح أمر عقود آجلة للبدء.", "zh": "暂无持仓——下一笔合约订单即可开始。", "hi": "अभी कोई खुली पोज़िशन नहीं — शुरू करने के लिए फ्यूचर्स ऑर्डर लगाएँ।", "tr": "Henüz açık pozisyon yok — başlamak için bir vadeli emir ver."}, "No spot balances yet — buy to get started.": {"ru": "Спот-балансов пока нет — купите, чтобы начать.", "es": "Aún no hay saldos spot: compra para empezar.", "ar": "لا توجد أرصدة فورية بعد — اشترِ للبدء.", "zh": "暂无现货余额——买入即可开始。", "hi": "अभी कोई स्पॉट बैलेंस नहीं — शुरू करने के लिए खरीदें।", "tr": "Henüz spot bakiye yok — başlamak için satın al."}, "No favorites yet — tap the ★ on any market row to pin it here.": {"ru": "Избранного пока нет — нажмите ★ в строке рынка, чтобы закрепить его здесь.", "es": "Aún no tienes favoritos: toca la ★ en cualquier mercado para fijarlo aquí.", "ar": "لا توجد مفضلة بعد — اضغط ★ في أي سوق لتثبيته هنا.", "zh": "还没有收藏——点击任意市场行的 ★ 即可固定在这里。", "hi": "अभी कोई पसंदीदा नहीं — किसी भी मार्केट की पंक्ति में ★ दबाएँ और वह यहाँ जुड़ जाएगा।", "tr": "Henüz favori yok — burada sabitlemek için herhangi bir piyasa satırındaki ★ işaretine dokun."}, "Loading markets…": {"ru": "Загружаем рынки…", "es": "Cargando mercados…", "ar": "جارٍ تحميل الأسواق…", "zh": "正在加载市场…", "hi": "मार्केट लोड हो रहे हैं…", "tr": "Piyasalar yükleniyor…"}, "No pre-launch markets right now.": {"ru": "Сейчас нет рынков до запуска.", "es": "Ahora no hay mercados de prelanzamiento.", "ar": "لا توجد أسواق ما قبل الإطلاق حاليًا.", "zh": "目前没有预上线市场。", "hi": "अभी कोई प्री-लॉन्च मार्केट नहीं है।", "tr": "Şu an lansman öncesi piyasa yok."}, "HIP-3 / TradFi markets still loading — try All, or reopen Markets in a moment.": {"ru": "Рынки HIP-3 / TradFi ещё загружаются — откройте «Все» или вернитесь в «Рынки» чуть позже.", "es": "Los mercados HIP-3 / TradFi aún se están cargando: prueba «Todo» o vuelve a abrir Mercados en un momento.", "ar": "أسواق HIP-3 / TradFi ما زالت قيد التحميل — جرّب «الكل» أو أعد فتح الأسواق بعد لحظة.", "zh": "HIP-3 / TradFi 市场仍在加载——请试试「全部」，或稍后重新打开市场。", "hi": "HIP-3 / TradFi मार्केट अभी लोड हो रहे हैं — «सभी» आज़माएँ या थोड़ी देर बाद मार्केट फिर खोलें।", "tr": "HIP-3 / TradFi piyasaları hâlâ yükleniyor — «Tümü»nü dene ya da Piyasalar'ı birazdan yeniden aç."}, "No markets match this filter.": {"ru": "Нет рынков под этот фильтр.", "es": "Ningún mercado coincide con este filtro.", "ar": "لا توجد أسواق تطابق هذا الفلتر.", "zh": "没有符合此筛选的市场。", "hi": "इस फ़िल्टर से कोई मार्केट मेल नहीं खाता।", "tr": "Bu filtreye uyan piyasa yok."}, "11 networks · 10 000+ tokens · aggregators · No email · Wallet-only · Self-custody": {"ru": "11 сетей · 10 000+ токенов · агрегаторы · Без email · Только кошелёк · Самохранение", "es": "11 redes · 10 000+ tokens · agregadores · Sin email · Solo wallet · Autocustodia", "ar": "11 شبكة · أكثر من 10 000 رمز · مجمّعات · بلا بريد · المحفظة فقط · حفظ ذاتي", "zh": "11 个网络 · 10 000+ 代币 · 聚合器 · 无需邮箱 · 仅钱包 · 自托管", "hi": "11 नेटवर्क · 10 000+ टोकन · एग्रीगेटर · ईमेल नहीं · सिर्फ़ वॉलेट · सेल्फ़-कस्टडी", "tr": "11 ağ · 10 000+ token · toplayıcılar · E-posta yok · Sadece cüzdan · Kendi saklaman"}, "24h Vol": {"ru": "Объём 24ч", "es": "Vol. 24h", "ar": "حجم 24س", "zh": "24h 成交量", "hi": "24घं वॉल्यूम", "tr": "24s hacim"}, "24h trend": {"ru": "Тренд 24ч", "es": "Tendencia 24h", "ar": "اتجاه 24س", "zh": "24h 走势", "hi": "24घं ट्रेंड", "tr": "24s trend"}, "About GROM": {"ru": "О GROM", "es": "Sobre GROM", "ar": "حول GROM", "zh": "关于 GROM", "hi": "GROM के बारे में", "tr": "GROM hakkında"}, "All": {"ru": "Все", "es": "Todo", "ar": "الكل", "zh": "全部", "hi": "सभी", "tr": "Tümü"}, "All of DeFi.": {"ru": "Весь DeFi.", "es": "Todo DeFi.", "ar": "كل DeFi.", "zh": "整个 DeFi。", "hi": "पूरा DeFi.", "tr": "Tüm DeFi."}, "Amount · USDT": {"ru": "Сумма · USDT", "es": "Importe · USDT", "ar": "المبلغ · USDT", "zh": "金额 · USDT", "hi": "राशि · USDT", "tr": "Tutar · USDT"}, "Asset": {"ru": "Актив", "es": "Activo", "ar": "الأصل", "zh": "资产", "hi": "एसेट", "tr": "Varlık"}, "Builder fee": {"ru": "Комиссия билдера", "es": "Comisión del builder", "ar": "رسوم المنشئ", "zh": "构建者费用", "hi": "बिल्डर शुल्क", "tr": "Builder ücreti"}, "Buy": {"ru": "Купить", "es": "Comprar", "ar": "شراء", "zh": "买入", "hi": "खरीदें", "tr": "Al"}, "Sell": {"ru": "Продать", "es": "Vender", "ar": "بيع", "zh": "卖出", "hi": "बेचें", "tr": "Sat"}, "Buy / Long": {"ru": "Купить / Лонг", "es": "Comprar / Largo", "ar": "شراء / شراء طويل", "zh": "买入 / 做多", "hi": "खरीदें / लॉन्ग", "tr": "Al / Long"}, "Sell / Short": {"ru": "Продать / Шорт", "es": "Vender / Corto", "ar": "بيع / بيع على المكشوف", "zh": "卖出 / 做空", "hi": "बेचें / शॉर्ट", "tr": "Sat / Short"}, "Check the network, recipient address, route and amount before signing each transaction.": {"ru": "Перед подписью каждой транзакции проверяйте сеть, адрес получателя, маршрут и сумму.", "es": "Revisa la red, la dirección del destinatario, la ruta y el importe antes de firmar cada transacción.", "ar": "تحقق من الشبكة وعنوان المستلم والمسار والمبلغ قبل توقيع كل معاملة.", "zh": "签署每笔交易前，请检查网络、收款地址、路线和金额。", "hi": "हर लेनदेन पर साइन करने से पहले नेटवर्क, प्राप्तकर्ता का पता, रूट और राशि जाँचें।", "tr": "Her işlemi imzalamadan önce ağı, alıcı adresini, rotayı ve tutarı kontrol et."}, "Connect Wallet": {"ru": "Подключить кошелёк", "es": "Conectar wallet", "ar": "ربط المحفظة", "zh": "连接钱包", "hi": "वॉलेट कनेक्ट करें", "tr": "Cüzdan bağla"}, "Connect wallet": {"ru": "Подключить кошелёк", "es": "Conectar wallet", "ar": "ربط المحفظة", "zh": "连接钱包", "hi": "वॉलेट कनेक्ट करें", "tr": "Cüzdan bağla"}, "Connect wallet →": {"ru": "Подключить кошелёк →", "es": "Conectar wallet →", "ar": "ربط المحفظة ←", "zh": "连接钱包 →", "hi": "वॉलेट कनेक्ट करें →", "tr": "Cüzdan bağla →"}, "Connect wallet to trade": {"ru": "Подключите кошелёк для торговли", "es": "Conecta tu wallet para operar", "ar": "اربط المحفظة للتداول", "zh": "连接钱包以交易", "hi": "ट्रेड करने के लिए वॉलेट कनेक्ट करें", "tr": "İşlem için cüzdan bağla"}, "Connect a wallet to move funds between Wallet, Perp and Spot.": {"ru": "Подключите кошелёк, чтобы переводить средства между Кошельком, Perp и Spot.", "es": "Conecta una wallet para mover fondos entre Wallet, Perp y Spot.", "ar": "اربط محفظة لنقل الأموال بين المحفظة وPerp وSpot.", "zh": "连接钱包以在钱包、Perp 和 Spot 之间转移资金。", "hi": "Wallet, Perp और Spot के बीच फंड ले जाने के लिए वॉलेट कनेक्ट करें।", "tr": "Wallet, Perp ve Spot arasında fon taşımak için cüzdan bağla."}, "Connect to see balances and swap — your keys stay yours.": {"ru": "Подключитесь, чтобы видеть балансы и делать свопы — ключи остаются у вас.", "es": "Conéctate para ver saldos y hacer swaps: tus claves siguen siendo tuyas.", "ar": "اربط لرؤية الأرصدة والتبديل — مفاتيحك تبقى معك.", "zh": "连接后即可查看余额并兑换——私钥始终归你所有。", "hi": "बैलेंस देखने और स्वैप के लिए कनेक्ट करें — आपकी कुंजियाँ आपके पास रहती हैं।", "tr": "Bakiyeleri görmek ve takas için bağlan — anahtarların sende kalır."}, "Connected wallet": {"ru": "Подключённый кошелёк", "es": "Wallet conectada", "ar": "المحفظة المتصلة", "zh": "已连接的钱包", "hi": "कनेक्टेड वॉलेट", "tr": "Bağlı cüzdan"}, "No wallet connected": {"ru": "Кошелёк не подключён", "es": "Ninguna wallet conectada", "ar": "لا توجد محفظة متصلة", "zh": "未连接钱包", "hi": "कोई वॉलेट कनेक्ट नहीं", "tr": "Bağlı cüzdan yok"}, "Contract": {"ru": "Контракт", "es": "Contrato", "ar": "العقد", "zh": "合约", "hi": "कॉन्ट्रैक्ट", "tr": "Kontrat"}, "Contracts": {"ru": "Контракты", "es": "Contratos", "ar": "العقود", "zh": "合约", "hi": "कॉन्ट्रैक्ट", "tr": "Kontratlar"}, "Cross": {"ru": "Кросс", "es": "Cruzado", "ar": "متقاطع", "zh": "全仓", "hi": "क्रॉस", "tr": "Çapraz"}, "Isolated": {"ru": "Изолированная", "es": "Aislado", "ar": "معزول", "zh": "逐仓", "hi": "आइसोलेटेड", "tr": "İzole"}, "Crypto": {"ru": "Крипто", "es": "Cripto", "ar": "كريبتو", "zh": "加密", "hi": "क्रिप्टो", "tr": "Kripto"}, "Each chain uses its native wallet stack — Phantom for Solana, TronLink for Tron, EIP-1193 for EVM.": {"ru": "Каждая сеть использует свой родной кошелёк — Phantom для Solana, TronLink для Tron, EIP-1193 для EVM.", "es": "Cada red usa su propia wallet nativa: Phantom para Solana, TronLink para Tron, EIP-1193 para EVM.", "ar": "تستخدم كل شبكة محفظتها الأصلية — Phantom لـ Solana وTronLink لـ Tron وEIP-1193 لـ EVM.", "zh": "每条链使用其原生钱包——Solana 用 Phantom，Tron 用 TronLink，EVM 用 EIP-1193。", "hi": "हर चेन अपना नेटिव वॉलेट इस्तेमाल करती है — Solana के लिए Phantom, Tron के लिए TronLink, EVM के लिए EIP-1193।", "tr": "Her zincir kendi yerel cüzdanını kullanır — Solana için Phantom, Tron için TronLink, EVM için EIP-1193."}, "Entry / Mark": {"ru": "Вход / Марк", "es": "Entrada / Marca", "ar": "الدخول / العلامة", "zh": "开仓 / 标记", "hi": "एंट्री / मार्क", "tr": "Giriş / İşaret"}, "Est. margin": {"ru": "Ориент. маржа", "es": "Margen est.", "ar": "الهامش التقديري", "zh": "预估保证金", "hi": "अनुमानित मार्जिन", "tr": "Tahmini marj"}, "Every trade is a wallet signature. No internal balances to withdraw.": {"ru": "Каждая сделка — это подпись в кошельке. Нет внутренних балансов, которые нужно выводить.", "es": "Cada operación es una firma de tu wallet. No hay saldos internos que retirar.", "ar": "كل صفقة هي توقيع من المحفظة. لا أرصدة داخلية تحتاج إلى سحب.", "zh": "每笔交易都是一次钱包签名。没有需要提现的内部余额。", "hi": "हर ट्रेड एक वॉलेट सिग्नेचर है। निकालने के लिए कोई आंतरिक बैलेंस नहीं।", "tr": "Her işlem bir cüzdan imzasıdır. Çekilecek dahili bakiye yok."}, "Explore dashboard": {"ru": "Открыть панель", "es": "Explorar el panel", "ar": "استكشف لوحة التحكم", "zh": "浏览控制台", "hi": "डैशबोर्ड देखें", "tr": "Paneli keşfet"}, "Open dashboard": {"ru": "Открыть панель", "es": "Abrir el panel", "ar": "افتح لوحة التحكم", "zh": "打开控制台", "hi": "डैशबोर्ड खोलें", "tr": "Paneli aç"}, "Explore over 300 DeFi vaults by asset, network and yield.": {"ru": "Более 300 DeFi-хранилищ: фильтр по активу, сети и доходности.", "es": "Explora más de 300 vaults DeFi por activo, red y rendimiento.", "ar": "استكشف أكثر من 300 خزنة DeFi حسب الأصل والشبكة والعائد.", "zh": "按资产、网络和收益浏览 300 多个 DeFi 金库。", "hi": "एसेट, नेटवर्क और यील्ड के हिसाब से 300+ DeFi वॉल्ट देखें।", "tr": "Varlık, ağ ve getiriye göre 300'den fazla DeFi kasasını keşfet."}, "Fund Perp": {"ru": "Пополнить Perp", "es": "Fondear Perp", "ar": "تمويل Perp", "zh": "充值 Perp", "hi": "Perp में फंड डालें", "tr": "Perp'e fon ekle"}, "Fund Spot": {"ru": "Пополнить Spot", "es": "Fondear Spot", "ar": "تمويل Spot", "zh": "充值 Spot", "hi": "Spot में फंड डालें", "tr": "Spot'a fon ekle"}, "Futures": {"ru": "Фьючерсы", "es": "Futuros", "ar": "العقود الآجلة", "zh": "合约", "hi": "फ्यूचर्स", "tr": "Vadeli işlemler"}, "General": {"ru": "Общее", "es": "General", "ar": "عام", "zh": "通用", "hi": "सामान्य", "tr": "Genel"}, "Gold": {"ru": "Золото", "es": "Oro", "ar": "الذهب", "zh": "黄金", "hi": "सोना", "tr": "Altın"}, "Oil WTI": {"ru": "Нефть WTI", "es": "Petróleo WTI", "ar": "نفط WTI", "zh": "WTI 原油", "hi": "कच्चा तेल WTI", "tr": "WTI Petrol"}, "GROM is a routing layer, not a custodian. No withdrawal queues. Verify on-chain.": {"ru": "GROM — слой маршрутизации, а не кастодиан. Никаких очередей на вывод. Проверяйте в блокчейне.", "es": "GROM es una capa de enrutamiento, no un custodio. Sin colas de retiro. Verifícalo on-chain.", "ar": "GROM طبقة توجيه وليس جهة حفظ. لا طوابير سحب. تحقّق على السلسلة.", "zh": "GROM 是路由层，不是托管方。没有提现排队。可在链上验证。", "hi": "GROM एक रूटिंग लेयर है, कस्टोडियन नहीं। निकासी की कोई कतार नहीं। ऑन-चेन जाँचें।", "tr": "GROM bir yönlendirme katmanıdır, saklayıcı değil. Çekim kuyruğu yok. Zincir üstünde doğrula."}, "HL margin used": {"ru": "Маржа HL", "es": "Margen HL usado", "ar": "هامش HL المستخدم", "zh": "已用 HL 保证金", "hi": "उपयोग किया गया HL मार्जिन", "tr": "Kullanılan HL marjı"}, "History": {"ru": "История", "es": "Historial", "ar": "السجل", "zh": "历史", "hi": "इतिहास", "tr": "Geçmiş"}, "Important information": {"ru": "Важная информация", "es": "Información importante", "ar": "معلومات مهمة", "zh": "重要信息", "hi": "महत्वपूर्ण जानकारी", "tr": "Önemli bilgiler"}, "Leverage": {"ru": "Плечо", "es": "Apalancamiento", "ar": "الرافعة", "zh": "杠杆", "hi": "लीवरेज", "tr": "Kaldıraç"}, "Limit": {"ru": "Лимит", "es": "Límite", "ar": "حد", "zh": "限价", "hi": "लिमिट", "tr": "Limit"}, "Market": {"ru": "Рынок", "es": "Mercado", "ar": "السوق", "zh": "市价", "hi": "मार्केट", "tr": "Piyasa"}, "Market price": {"ru": "Рыночная цена", "es": "Precio de mercado", "ar": "سعر السوق", "zh": "市场价格", "hi": "मार्केट कीमत", "tr": "Piyasa fiyatı"}, "Liq. price": {"ru": "Цена ликвид.", "es": "Precio liq.", "ar": "سعر التصفية", "zh": "强平价", "hi": "लिक्विडेशन कीमत", "tr": "Tasfiye fiyatı"}, "Live": {"ru": "В эфире", "es": "En vivo", "ar": "مباشر", "zh": "直播", "hi": "लाइव", "tr": "Canlı"}, "Margin": {"ru": "Маржа", "es": "Margen", "ar": "الهامش", "zh": "保证金", "hi": "मार्जिन", "tr": "Marj"}, "Match Winner": {"ru": "Победитель матча", "es": "Ganador del partido", "ar": "الفائز بالمباراة", "zh": "比赛胜者", "hi": "मैच विजेता", "tr": "Maç kazananı"}, "Max lev": {"ru": "Макс. плечо", "es": "Apal. máx.", "ar": "أقصى رافعة", "zh": "最大杠杆", "hi": "अधिकतम लीवरेज", "tr": "Maks. kaldıraç"}, "My positions": {"ru": "Мои позиции", "es": "Mis posiciones", "ar": "مراكزي", "zh": "我的持仓", "hi": "मेरी पोज़िशन", "tr": "Pozisyonlarım"}, "Network": {"ru": "Сеть", "es": "Red", "ar": "الشبكة", "zh": "网络", "hi": "नेटवर्क", "tr": "Ağ"}, "Networks": {"ru": "Сети", "es": "Redes", "ar": "الشبكات", "zh": "网络", "hi": "नेटवर्क", "tr": "Ağlar"}, "No open positions yet. Place a live bet above.": {"ru": "Открытых позиций пока нет. Сделайте ставку выше.", "es": "Aún no hay posiciones abiertas. Haz una apuesta en vivo arriba.", "ar": "لا توجد مراكز مفتوحة بعد. ضع رهانًا مباشرًا أعلاه.", "zh": "暂无持仓。请在上方下注。", "hi": "अभी कोई खुली पोज़िशन नहीं। ऊपर लाइव बेट लगाएँ।", "tr": "Henüz açık pozisyon yok. Yukarıdan canlı bahis yap."}, "Non-custodial": {"ru": "Некастодиальный", "es": "Sin custodia", "ar": "غير احتجازي", "zh": "非托管", "hi": "नॉन-कस्टोडियल", "tr": "Saklamasız"}, "Non-custodial · DEX": {"ru": "Некастодиальный · DEX", "es": "Sin custodia · DEX", "ar": "غير احتجازي · DEX", "zh": "非托管 · DEX", "hi": "नॉन-कस्टोडियल · DEX", "tr": "Saklamasız · DEX"}, "Non-custodial. Cross-chain. Best price every time. Connect your wallet — first swap in 60 seconds.": {"ru": "Некастодиально. Между сетями. Лучшая цена каждый раз. Подключите кошелёк — первый своп за 60 секунд.", "es": "Sin custodia. Entre redes. El mejor precio siempre. Conecta tu wallet: primer swap en 60 segundos.", "ar": "غير احتجازي. بين الشبكات. أفضل سعر في كل مرة. اربط محفظتك — أول تبديل خلال 60 ثانية.", "zh": "非托管。跨链。每次都是最优价格。连接钱包——60 秒完成首次兑换。", "hi": "नॉन-कस्टोडियल। क्रॉस-चेन। हर बार सबसे अच्छी कीमत। वॉलेट कनेक्ट करें — 60 सेकंड में पहला स्वैप।", "tr": "Saklamasız. Zincirler arası. Her seferinde en iyi fiyat. Cüzdanını bağla — ilk takas 60 saniyede."}, "One wallet.": {"ru": "Один кошелёк.", "es": "Una wallet.", "ar": "محفظة واحدة.", "zh": "一个钱包。", "hi": "एक वॉलेट।", "tr": "Tek cüzdan."}, "Open orders": {"ru": "Открытые ордера", "es": "Órdenes abiertas", "ar": "الأوامر المفتوحة", "zh": "当前委托", "hi": "खुले ऑर्डर", "tr": "Açık emirler"}, "Pair": {"ru": "Пара", "es": "Par", "ar": "الزوج", "zh": "交易对", "hi": "जोड़ी", "tr": "Parite"}, "Positions": {"ru": "Позиции", "es": "Posiciones", "ar": "المراكز", "zh": "持仓", "hi": "पोज़िशन", "tr": "Pozisyonlar"}, "Balances & orders": {"ru": "Балансы и ордера", "es": "Saldos y órdenes", "ar": "الأرصدة والأوامر", "zh": "余额与委托", "hi": "बैलेंस और ऑर्डर", "tr": "Bakiyeler ve emirler"}, "Balances": {"ru": "Балансы", "es": "Saldos", "ar": "الأرصدة", "zh": "余额", "hi": "बैलेंस", "tr": "Bakiyeler"}, "Est. cost": {"ru": "Ориент. стоимость", "es": "Coste est.", "ar": "التكلفة التقديرية", "zh": "预估成本", "hi": "अनुमानित लागत", "tr": "Tahmini tutar"}, "Positions & orders": {"ru": "Позиции и ордера", "es": "Posiciones y órdenes", "ar": "المراكز والأوامر", "zh": "持仓与委托", "hi": "पोज़िशन और ऑर्डर", "tr": "Pozisyonlar ve emirler"}, "Post-only": {"ru": "Только мейкер", "es": "Solo maker", "ar": "صانع فقط", "zh": "只做 Maker", "hi": "सिर्फ़ पोस्ट", "tr": "Yalnızca yapıcı"}, "Reduce-only": {"ru": "Только сокращение", "es": "Solo reducir", "ar": "تقليل فقط", "zh": "只减仓", "hi": "सिर्फ़ घटाएँ", "tr": "Yalnızca azalt"}, "Pre-launch": {"ru": "До запуска", "es": "Prelanzamiento", "ar": "قبل الإطلاق", "zh": "预上线", "hi": "प्री-लॉन्च", "tr": "Lansman öncesi"}, "Price": {"ru": "Цена", "es": "Precio", "ar": "السعر", "zh": "价格", "hi": "कीमत", "tr": "Fiyat"}, "Protocol": {"ru": "Протокол", "es": "Protocolo", "ar": "البروتوكول", "zh": "协议", "hi": "प्रोटोकॉल", "tr": "Protokol"}, "Ready to swap smarter?": {"ru": "Готовы обменивать выгоднее?", "es": "¿Listo para hacer swaps más inteligentes?", "ar": "مستعد لتبديل أذكى؟", "zh": "准备好更聪明地兑换了吗？", "hi": "समझदारी से स्वैप करने के लिए तैयार?", "tr": "Daha akıllı takasa hazır mısın?"}, "SIWE signature proves ownership — we never see your private key or seed phrase.": {"ru": "Подпись SIWE подтверждает владение — мы никогда не видим ваш приватный ключ или сид-фразу.", "es": "La firma SIWE demuestra la propiedad: nunca vemos tu clave privada ni tu frase semilla.", "ar": "توقيع SIWE يثبت الملكية — لا نرى أبدًا مفتاحك الخاص أو عبارة الاسترداد.", "zh": "SIWE 签名证明所有权——我们永远看不到你的私钥或助记词。", "hi": "SIWE सिग्नेचर स्वामित्व साबित करता है — हम कभी आपकी प्राइवेट की या सीड फ़्रेज़ नहीं देखते।", "tr": "SIWE imzası sahipliği kanıtlar — özel anahtarını veya kurtarma ifadeni asla görmeyiz."}, "See exactly which DEXes and bridges your quote uses before you sign. No hidden routing.": {"ru": "Перед подписью видно, какие DEX и мосты использует котировка. Никакой скрытой маршрутизации.", "es": "Ve exactamente qué DEX y puentes usa tu cotización antes de firmar. Sin enrutamiento oculto.", "ar": "اعرف بالضبط أي منصات DEX وجسور يستخدمها عرض السعر قبل التوقيع. لا توجيه مخفي.", "zh": "签名前就能看到报价使用了哪些 DEX 和跨链桥。没有隐藏路由。", "hi": "साइन करने से पहले देखें कि आपका कोट कौन-से DEX और ब्रिज इस्तेमाल करता है। कोई छिपी रूटिंग नहीं।", "tr": "İmzalamadan önce teklifinin hangi DEX'leri ve köprüleri kullandığını tam olarak gör. Gizli yönlendirme yok."}, "Self-custody · on-chain": {"ru": "Самохранение · в блокчейне", "es": "Autocustodia · on-chain", "ar": "حفظ ذاتي · على السلسلة", "zh": "自托管 · 链上", "hi": "सेल्फ़-कस्टडी · ऑन-चेन", "tr": "Kendi saklaman · zincir üstü"}, "Self-custody · your keys": {"ru": "Самохранение · ваши ключи", "es": "Autocustodia · tus claves", "ar": "حفظ ذاتي · مفاتيحك", "zh": "自托管 · 你的私钥", "hi": "सेल्फ़-कस्टडी · आपकी कुंजियाँ", "tr": "Kendi saklaman · senin anahtarların"}, "Show more": {"ru": "Показать ещё", "es": "Mostrar más", "ar": "عرض المزيد", "zh": "显示更多", "hi": "और दिखाएँ", "tr": "Daha fazla göster"}, "Size": {"ru": "Размер", "es": "Tamaño", "ar": "الحجم", "zh": "数量", "hi": "साइज़", "tr": "Miktar"}, "Sort": {"ru": "Сортировка", "es": "Ordenar", "ar": "ترتيب", "zh": "排序", "hi": "क्रम", "tr": "Sırala"}, "Swap · Perps · Predict · Stocks": {"ru": "Своп · Перпы · Прогнозы · Акции", "es": "Swap · Perps · Predicciones · Acciones", "ar": "تبديل · Perps · توقعات · أسهم", "zh": "兑换 · 永续 · 预测 · 股票", "hi": "स्वैप · Perps · प्रेडिक्ट · स्टॉक्स", "tr": "Takas · Perps · Tahmin · Hisseler"}, "Top vol": {"ru": "Топ по объёму", "es": "Más volumen", "ar": "الأعلى حجمًا", "zh": "成交量最高", "hi": "टॉप वॉल्यूम", "tr": "En yüksek hacim"}, "Total on-chain": {"ru": "Всего в блокчейне", "es": "Total on-chain", "ar": "الإجمالي على السلسلة", "zh": "链上总计", "hi": "कुल ऑन-चेन", "tr": "Zincir üstü toplam"}, "Trading balance": {"ru": "Торговый баланс", "es": "Saldo de trading", "ar": "رصيد التداول", "zh": "交易余额", "hi": "ट्रेडिंग बैलेंस", "tr": "İşlem bakiyesi"}, "Trending": {"ru": "Тренд", "es": "En alza", "ar": "الرائج", "zh": "热门", "hi": "ट्रेंडिंग", "tr": "Trend"}, "Vaults": {"ru": "Хранилища", "es": "Vaults", "ar": "الخزائن", "zh": "金库", "hi": "वॉल्ट", "tr": "Kasalar"}, "Volume 24h": {"ru": "Объём 24ч", "es": "Volumen 24h", "ar": "حجم 24س", "zh": "24 小时成交量", "hi": "24 घंटे का वॉल्यूम", "tr": "24s hacim"}, "We can't touch your funds — by design": {"ru": "Мы не можем трогать ваши средства — так устроено", "es": "No podemos tocar tus fondos: así está diseñado", "ar": "لا يمكننا لمس أموالك — بحكم التصميم", "zh": "我们无法动用你的资金——设计如此", "hi": "हम आपके फंड छू नहीं सकते — डिज़ाइन से ही", "tr": "Fonlarına dokunamayız — tasarım gereği"}, "Withdrawable": {"ru": "Доступно к выводу", "es": "Retirable", "ar": "قابل للسحب", "zh": "可提取", "hi": "निकाल सकते हैं", "tr": "Çekilebilir"}, "per-position": {"ru": "на позицию", "es": "por posición", "ar": "لكل مركز", "zh": "按仓位", "hi": "प्रति पोज़िशन", "tr": "pozisyon başına"}, "🌐 Multi-chain native": {"ru": "🌐 Мультичейн по умолчанию", "es": "🌐 Multicadena nativo", "ar": "🌐 متعدد الشبكات أصلًا", "zh": "🌐 原生多链", "hi": "🌐 नेटिव मल्टी-चेन", "tr": "🌐 Doğuştan çoklu zincir"}, "🔍 Open routing": {"ru": "🔍 Открытая маршрутизация", "es": "🔍 Enrutamiento abierto", "ar": "🔍 توجيه مفتوح", "zh": "🔍 公开路由", "hi": "🔍 खुली रूटिंग", "tr": "🔍 Açık yönlendirme"}, "🔍 Verify before signing": {"ru": "🔍 Проверка перед подписью", "es": "🔍 Verifica antes de firmar", "ar": "🔍 تحقّق قبل التوقيع", "zh": "🔍 签名前核实", "hi": "🔍 साइन से पहले जाँचें", "tr": "🔍 İmzalamadan önce doğrula"}, "🔐 Self-custody": {"ru": "🔐 Самохранение", "es": "🔐 Autocustodia", "ar": "🔐 حفظ ذاتي", "zh": "🔐 自托管", "hi": "🔐 सेल्फ़-कस्टडी", "tr": "🔐 Kendi saklaman"}, "🔑 Wallet-only auth": {"ru": "🔑 Вход только кошельком", "es": "🔑 Acceso solo con wallet", "ar": "🔑 دخول بالمحفظة فقط", "zh": "🔑 仅钱包登录", "hi": "🔑 सिर्फ़ वॉलेट से लॉगिन", "tr": "🔑 Sadece cüzdanla giriş"}, "🛡 Non-custodial by architecture": {"ru": "🛡 Некастодиально по архитектуре", "es": "🛡 Sin custodia por diseño", "ar": "🛡 غير احتجازي بحكم البنية", "zh": "🛡 架构上即非托管", "hi": "🛡 आर्किटेक्चर से नॉन-कस्टोडियल", "tr": "🛡 Mimarisi gereği saklamasız"}, "Search BTCUSDT…": {"ru": "Поиск BTCUSDT…", "es": "Buscar BTCUSDT…", "ar": "ابحث BTCUSDT…", "zh": "搜索 BTCUSDT…", "hi": "BTCUSDT खोजें…", "tr": "BTCUSDT ara…"}, "chance": {"ru": "шанс", "es": "probabilidad", "ar": "احتمال", "zh": "概率", "hi": "संभावना", "tr": "olasılık"}, "by volume": {"ru": "по объёму", "es": "por volumen", "ar": "حسب الحجم", "zh": "按成交量", "hi": "वॉल्यूम के अनुसार", "tr": "hacme göre"}}, "patterns": [["Show more \\(\\+(.+?)\\)", {"ru": "Показать ещё (+$1)", "es": "Mostrar más (+$1)", "ar": "عرض المزيد (+$1)", "zh": "显示更多 (+$1)", "hi": "और दिखाएँ (+$1)", "tr": "Daha fazla göster (+$1)"}], ["(.+?) · 24h", {"ru": "$1 · 24ч", "es": "$1 · 24h", "ar": "$1 · 24س", "zh": "$1 · 24h", "hi": "$1 · 24घं", "tr": "$1 · 24s"}], ["(.+?) · Pool <24h", {"ru": "$1 · Пул <24ч", "es": "$1 · Pool <24h", "ar": "$1 · مجمّع <24س", "zh": "$1 · 池子 <24h", "hi": "$1 · पूल <24घं", "tr": "$1 · Havuz <24s"}], ["Vol (.+?) \\| MC (.+?)", {"ru": "Объём $1 | Кап. $2", "es": "Vol $1 | Cap. $2", "ar": "الحجم $1 | ق.س $2", "zh": "成交量 $1 | 市值 $2", "hi": "वॉल्यूम $1 | MC $2", "tr": "Hacim $1 | PD $2"}], ["Vol (.+?)", {"ru": "Объём $1", "es": "Vol $1", "ar": "الحجم $1", "zh": "成交量 $1", "hi": "वॉल्यूम $1", "tr": "Hacim $1"}], ["24h volume (.+?)", {"ru": "Объём за 24ч $1", "es": "Volumen 24h $1", "ar": "حجم 24س $1", "zh": "24 小时成交量 $1", "hi": "24 घंटे का वॉल्यूम $1", "tr": "24s hacim $1"}]]};
(function () {
  'use strict';
  if (window.__gromUiTr) return;
  window.__gromUiTr = true;
  var UI = window.GROM_UI_TR || { exact: {}, patterns: [] };
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, OPTION: 0 };
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  var reList = null;
  function lang() {
    try { return (typeof window.getGromLang === 'function' && window.getGromLang()) || localStorage.getItem('grom_lang') || 'en'; }
    catch (_) { return 'en'; }
  }
  function tr(text, l) {
    var hit = UI.exact[text];
    if (hit) return hit[l] || null;
    if (!reList) reList = (UI.patterns || []).map(function (p) { return [new RegExp('^' + p[0] + '$'), p[1]]; });
    for (var i = 0; i < reList.length; i++) {
      var m = text.match(reList[i][0]);
      if (m && reList[i][1][l]) return reList[i][1][l].replace(/\$(\d)/g, function (_, k) { return m[+k] != null ? m[+k] : ''; });
    }
    return null;
  }
  function skipEl(el) {
    for (var e = el, d = 0; e && d < 6; e = e.parentElement, d++) {
      if (SKIP[e.tagName]) return true;
      if (e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-no-tr'))) return true;
    }
    return false;
  }
  function doText(node, l) {
    var v = node.nodeValue;
    if (!v || node.__grTr === v) return;
    var core = v.trim();
    if (core.length < 2 || core.length > 240 || !/[A-Za-z]/.test(core)) return;
    var p = node.parentElement;
    if (!p || skipEl(p)) return;
    var out = tr(core.replace(/\s+/g, ' '), l);
    if (out == null || out === core) return;
    var nv = v.replace(core, out);
    node.__grEn = v; node.__grTr = nv; node.nodeValue = nv;
  }
  function doAttr(el, a, l) {
    var v = el.getAttribute(a);
    if (!v || el['__grTr_' + a] === v) return;
    var core = v.trim();
    if (core.length < 2 || !/[A-Za-z]/.test(core)) return;
    var out = tr(core.replace(/\s+/g, ' '), l);
    if (out == null || out === core) return;
    el['__grEn_' + a] = v; el['__grTr_' + a] = out; el.setAttribute(a, out);
  }
  function each(root, fnText, fnEl) {
    if (!root) return;
    if (root.nodeType === 3) { fnText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) fnEl(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) fnText(n); else fnEl(n); }
  }
  function translate(root, l) {
    if (l === 'en') return;
    each(root, function (t) { doText(t, l); }, function (el) {
      for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute && el.hasAttribute(ATTRS[i])) doAttr(el, ATTRS[i], l);
    });
  }
  function revert(root) {
    each(root, function (t) {
      if (t.__grEn != null && t.nodeValue === t.__grTr) t.nodeValue = t.__grEn;
      t.__grEn = null; t.__grTr = null;
    }, function (el) {
      for (var i = 0; i < ATTRS.length; i++) {
        var a = ATTRS[i];
        if (el['__grEn_' + a] != null && el.getAttribute(a) === el['__grTr_' + a]) el.setAttribute(a, el['__grEn_' + a]);
        el['__grEn_' + a] = null; el['__grTr_' + a] = null;
      }
    });
  }
  var cur = null, mo = null;
  function start() {
    if (!document.body) return;
    cur = lang();
    translate(document.body, cur);
    if (mo) return;
    mo = new MutationObserver(function (ms) {
      var l = cur;
      if (l === 'en') return;
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) translate(m.addedNodes[j], l); }
        else if (m.type === 'characterData') doText(m.target, l);
        else if (m.type === 'attributes' && m.target.nodeType === 1) doAttr(m.target, m.attributeName, l);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  window.addEventListener('grom:lang-change', function () {
    var l = lang();
    if (l === cur) return;
    revert(document.body);
    cur = l;
    translate(document.body, l);
  });
  window.gromUiTranslate = function (root) { translate(root || document.body, lang()); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
  // Keys that only existed in EN (referrals, notifications, predictions trading, picker, help)
  (function () { var A = {"ru": {"auth_login": "Подключить кошелёк", "help_card_wallet_f": "Самохранение · в блокчейне", "help_qa_email": "Email", "ms_cat_live": "в эфире", "ms_cat_prelaunch": "До запуска", "ms_cat_trending": "В тренде", "px_impact": "влияние", "px_poly_bal": "pUSD · Polygon", "px_pm_bridge": "Перевести USDC → Polygon", "px_pm_mode_live": "Live · Polygon"}, "es": {"auth_login": "Conectar wallet", "dash_stat_assets": "Activos", "wallet_deposit": "Recibir", "qa_spot_t": "Swap instantáneo", "help_card_wallet_f": "Autocustodia · on-chain", "help_qa_email": "Email", "ms_cat_live": "en vivo", "ms_cat_prelaunch": "Prelanzamiento", "ms_cat_trending": "Tendencia", "help_legal_rwa_q": "Acciones tokenizadas y LI.FI", "help_legal_rwa_a": "GROM es una interfaz independiente; algunas rutas, incluidas las transferencias entre redes, usan LI.FI, que GROM integra de forma independiente y sin asociación con LI.FI. LI.FI es un proveedor de infraestructura tecnológica: no emite, distribuye, comercializa, promociona, recomienda ni respalda ninguna acción tokenizada, no presta servicios financieros, de inversión ni de asesoramiento a los usuarios, y no tiene relación contractual con los usuarios ni relación con ningún emisor de tokens. Los contratos inteligentes no son custodios y las transacciones las ejecutan protocolos y solvers de terceros independientes; LI.FI no garantiza en ningún momento la disponibilidad, fiabilidad ni funcionamiento de ningún protocolo, solver o emisor de tokens de terceros. Las acciones tokenizadas pueden ser instrumentos financieros regulados en algunas jurisdicciones y pueden no ser adecuadas para todos los inversores; las transacciones en blockchain conllevan riesgos de contratos inteligentes, de liquidez y regulatorios. Busca asesoramiento legal y financiero independiente antes de operar con acciones tokenizadas.", "notif_ago_d": " d", "notif_ago_h": " h", "notif_ago_m": " min", "notif_connect_btn": "Conectar wallet", "notif_empty_body": "Aquí aparecerán las ejecuciones y novedades del producto.", "notif_empty_title": "Aún no hay notificaciones", "notif_just_now": "ahora mismo", "notif_login_body": "Conecta una wallet para ver ejecuciones y alertas.", "notif_login_title": "Conectar wallet", "notif_mark_all": "Marcar todo como leído", "notif_signin_body": "Tu wallet está conectada: firma el mensaje para activar las notificaciones.", "notif_signin_btn": "Iniciar sesión", "notif_signin_reject": "Inicia sesión para ver las notificaciones", "notif_signin_title": "Completa el inicio de sesión", "notif_title": "Notificaciones", "tk_empty_wallet": "Aún no hay tokens en tu wallet: envía cripto a tu dirección y luego elige con qué pagar.", "tk_group_all_vol": "Todos los tokens · mayor → menor volumen", "tk_group_xchain_vol": "Entre redes", "tk_show_more": "Mostrar más", "tk_sort_vol": "por volumen", "tk_xchain_sub": "Misma red = instantáneo. Las rutas entre redes suelen tardar ~30 s–2 min.", "tk_xchain_title": "Ya hay swaps entre redes", "ref_art_caption": "Tu red en GROM", "ref_card_live": "Seguimiento activo", "ref_card_title": "Invita a tus amigos", "ref_copy_code_done": "Código de invitación copiado", "ref_copy_done": "Copiado ✓", "ref_copy_failed": "No se pudo copiar. Selecciona el enlace y cópialo manualmente.", "ref_copy_link_done": "Enlace de invitación copiado", "ref_fee_rewards": "Recompensas por comisiones", "ref_invite_tracking": "Seguimiento de invitaciones", "ref_list_loading": "Cargando invitaciones…", "ref_list_privacy": "Las 10 invitaciones más recientes. Las direcciones se muestran abreviadas; la actividad indica una visita en los últimos 30 días, no una operación completada.", "ref_list_signin": "Inicia sesión para ver tus referidos.", "ref_list_unavailable": "La lista no está disponible por ahora. Tu enlace de invitación sigue funcionando.", "ref_new_details": "Cómo funcionan las invitaciones", "ref_new_join": "Únete a mí en GROM", "ref_new_more": "Más…", "ref_new_poster": "Tu próximo paso empieza en tu wallet.", "ref_new_rewards": "El seguimiento de invitaciones está activo. Las recompensas y los pagos aún no se han lanzado.", "ref_new_save": "Guardar tarjeta", "ref_new_share": "Compartir invitación", "ref_new_sub": "Invita a tus amigos a GROM. Tu enlace, tu comunidad.", "ref_new_title": "Lo bueno se disfruta más compartido.", "ref_not_launched": "Sin lanzar", "ref_overview": "Resumen", "ref_reward_disclosure": "Las invitaciones ya se cuentan. Las recompensas por comisiones y los pagos on-chain aún no se han lanzado; todavía no se acumulan ganancias.", "ref_rules_title": "Reglas", "ref_seen_older": "Sin visitas recientes", "ref_seen_recent": "Visto en 30 días", "ref_share_via": "Compartir vía", "ref_step1_p": "Envía tu enlace o código a un amigo, por Telegram, X o donde chateéis.", "ref_step1_t": "Comparte tu enlace", "ref_step2_p": "Una wallet nueva queda vinculada a ti la primera vez que inicia sesión con tu enlace.", "ref_step2_t": "Tu amigo conecta una wallet", "ref_step3_p": "Sigue tus invitaciones en las estadísticas de abajo. Las recompensas aún no se han lanzado.", "ref_step3_t": "La invitación se cuenta", "ref_steps_title": "Cómo funciona", "ref_tbl_activity": "Actividad", "ref_tracking_available": "Disponible", "ref_tracking_badge": "Una wallet · una invitación", "ref_withdrawals": "Pagos on-chain", "px_available_payment": "Disponible:", "px_balance_loading": "Cargando USDC y USDT disponibles…", "px_bought": "Comprado", "px_sold": "Vendido", "px_cat_us_election": "Elecciones de EE. UU.", "px_col_ticker": "Ticker", "px_connect_for_bal": "Conectar wallet", "px_connect_for_pos": "Conecta tu wallet para ver posiciones", "px_connect_phantom": "Conectar Phantom", "px_connect_wallet": "Conecta tu wallet para operar", "px_empty_bets_live": "Aún no hay posiciones abiertas. Haz una apuesta en vivo arriba.", "px_exec_price": "Ejecución", "px_fee_grom": "Comisión de GROM", "px_impact": "impacto", "px_impact_block_msg": "Liquidez insuficiente: recibes ≈{out} por {inn}. Operación bloqueada.", "px_impact_blocked": "Operación bloqueada: liquidez insuficiente", "px_impact_loss_block": "Liquidez insuficiente: pierdes un {n}%", "px_impact_loss_warn": "Impacto alto: pierdes ~{n}%", "px_insufficient_payment": "No tienes suficiente del token elegido en esta red.", "px_insufficient_token": "{token} insuficiente", "px_insufficient_usdt": "USDT insuficiente", "px_liq_check": "Comprobando…", "px_my_stables": "Disponible para pagar (USDT/USDC)", "px_my_usdt": "Mi saldo de USDT", "px_no_liq": "Sin liquidez", "px_no_liq_hint": "No hay ruta DEX viable / impacto >5%", "px_no_payment_route": "No hay ruta para este token y red. Elige otra cuenta de pago u otro importe.", "px_no_stables": "Sin USDC / USDT", "px_open": "Abrir", "px_pay_with": "Pagar con", "px_payment_separate": "Cada compra usa un token en una red. El gas se paga aparte.", "px_poly_bal": "pUSD · Polygon", "px_quote_value_gap": "Al precio de referencia, los tokens recibidos valen alrededor de un {n}% menos que el pago. Operación bloqueada. Actualiza la cotización o cambia el importe.", "px_quoting": "Buscando ruta…", "px_reference_price_missing": "El precio independiente de la acción no está disponible por ahora. Actualiza la cotización para volver a comprobar.", "px_reference_unavailable": "Precio no disponible", "px_retry_quote": "Actualizar cotización", "px_retry_wait": "Reintentar en {seconds} s", "px_select_payment": "No hay USDC ni USDT disponibles. Revisa el saldo de tu wallet.", "px_signing": "Confirma en tu wallet…", "px_soon": "Pronto", "px_stable_balance": "USDC + USDT · en todas las redes", "px_stock_price": "Precio de la acción", "px_swap_fail": "La operación falló", "px_switch_chain": "Cambiar a", "px_to_buy": "para comprar", "px_trade_unavailable": "Operación no disponible", "px_unfavorable_rate": "Tipo desfavorable", "px_pm_already_poly": "Ya en Polygon", "px_pm_bal_here": "Aquí", "px_pm_bal_poly": "En Polygon", "px_pm_balance_unavailable": "No se pudo actualizar el saldo. Inténtalo de nuevo.", "px_pm_bridge": "Llevar USDC → Polygon", "px_pm_bridge_ok": "Puente enviado: espera 1–5 min y luego apuesta", "px_pm_bridge_topup": "Llevar más USDC → Polygon", "px_pm_bridging": "Moviendo entre redes…", "px_pm_conversion_hint": "Las predicciones usan pUSD en Polygon. Haz swap directo a pUSD cuando haya ruta, o convierte aquí tu USDC.e (USDC puenteado). Si no hay ruta directa, cambia primero a USDC.e y luego convierte. Confirmas cada transacción; POL paga las comisiones de red de Polygon.", "px_pm_converted": "Conversión confirmada", "px_pm_demo_hint": "Solo vista previa · este resultado no tiene token con libro de órdenes activo.", "px_pm_fee_line": "Comisión de GROM {pct}% ({fee})", "px_pm_fund_hint": "Fondea desde otra red: cambia a USDC.e en Polygon y luego conviértelo a pUSD.", "px_pm_fund_hint_empty": "Para operar necesitas pUSD en Polygon. Fondea con swap y conversión.", "px_pm_fund_poly": "Obtener pUSD con swap", "px_pm_funding_help": "Cómo fondear las predicciones", "px_pm_insufficient_liq": "Liquidez insuficiente", "px_pm_insufficient_usdc": "USDC insuficiente en Polygon", "px_pm_live_bal": "Saldo de predicciones · pUSD · Polygon", "px_pm_live_hint": "Orden real en Polygon · firmada en tu wallet.", "px_pm_loading": "cargando…", "px_pm_min_stake": "Mínimo $1", "px_pm_mode_live": "En vivo · Polygon", "px_pm_need_poly_funds": "pUSD insuficiente. Fondea tu saldo de predicciones.", "px_pm_no_token": "no negociable", "px_pm_open_swap": "Abrir Swap → Polygon", "px_pm_order_ok": "Orden enviada", "px_pm_payout_fee": "Recibes ~{sh} participaciones · pago máximo ~{pay}", "px_pm_pending": "La solicitud anterior aún se está comprobando.", "px_pm_reconciled": "Estado de la solicitud actualizado. Revisa tu saldo y posiciones.", "px_pm_recover": "Comprobar la solicitud anterior", "px_pm_recover_hint": "Comprueba la solicitud existente sin enviarla de nuevo. Puede hacer falta autorizar la wallet para leer la orden.", "px_pm_recover_wallet": "Si la transacción se envió, pega su hash desde la actividad de la wallet. Si rechazaste la solicitud, confírmalo abajo.", "px_pm_refresh": "Comprobar saldo", "px_pm_refresh_help": "Comprobar saldo solo lee el saldo de tu wallet; no transfiere fondos ni requiere firma.", "px_pm_rejected": "Rechacé la solicitud en la wallet", "px_pm_rejected_confirm": "Continúa solo si rechazaste la solicitud en tu wallet y no se envió ninguna transacción. Esto borra el estado de espera local; no cancela ninguna transacción.", "px_pm_swap_hint": "Recibe pUSD en Polygon y vuelve a tu predicción.", "px_pm_tx_hash": "Hash de la transacción desde la actividad de la wallet (0x…)", "px_pm_unfilled": "La solicitud no se ejecutó. Revisa tu saldo y posiciones.", "px_pm_wrong_chain": "Red: {n} · las apuestas necesitan Polygon"}, "ar": {"auth_login": "ربط المحفظة", "dash_stat_assets": "الأصول", "wallet_deposit": "استلام", "qa_spot_t": "تبديل فوري", "help_card_wallet_f": "حفظ ذاتي · على السلسلة", "help_qa_email": "البريد الإلكتروني", "ms_cat_live": "مباشر", "ms_cat_prelaunch": "قبل الإطلاق", "ms_cat_trending": "الرائج", "help_legal_rwa_q": "الأسهم المرمّزة وLI.FI", "help_legal_rwa_a": "GROM واجهة مستقلة؛ تستخدم بعض المسارات، ومنها التحويلات بين الشبكات، خدمة LI.FI التي يدمجها GROM بشكل مستقل ودون ارتباط بها. LI.FI مزوّد بنية تحتية تقنية: لا تُصدر أي سهم مرمّز ولا توزّعه ولا تسوّقه ولا تروّج له ولا توصي به ولا تؤيده، ولا تقدّم للمستخدمين خدمات مالية أو استثمارية أو استشارية، ولا تربطها علاقة تعاقدية بالمستخدمين ولا أي علاقة بأي مُصدر للرموز. العقود الذكية غير احتجازية وتُنفَّذ المعاملات بواسطة بروتوكولات ومنفّذين (solvers) مستقلين من أطراف ثالثة؛ ولا تضمن LI.FI في أي وقت توفّر أي بروتوكول أو منفّذ أو مُصدر رموز من طرف ثالث أو موثوقيته أو تشغيله. قد تكون الأسهم المرمّزة أدوات مالية منظَّمة في بعض الولايات القضائية وقد لا تناسب جميع المستثمرين؛ وتنطوي معاملات البلوكتشين على مخاطر العقود الذكية والسيولة والمخاطر التنظيمية. اطلب استشارة قانونية ومالية مستقلة قبل تداول الأسهم المرمّزة.", "notif_ago_d": " ي", "notif_ago_h": " س", "notif_ago_m": " د", "notif_connect_btn": "ربط المحفظة", "notif_empty_body": "ستظهر هنا الصفقات المنفّذة وتحديثات المنتج.", "notif_empty_title": "لا توجد إشعارات بعد", "notif_just_now": "الآن", "notif_login_body": "اربط محفظة لرؤية الصفقات المنفّذة والتنبيهات.", "notif_login_title": "ربط المحفظة", "notif_mark_all": "تعليم الكل كمقروء", "notif_signin_body": "محفظتك متصلة — وقّع الرسالة لتفعيل الإشعارات.", "notif_signin_btn": "تسجيل الدخول", "notif_signin_reject": "سجّل الدخول لرؤية الإشعارات", "notif_signin_title": "أكمل تسجيل الدخول", "notif_title": "الإشعارات", "tk_empty_wallet": "لا توجد رموز في محفظتك بعد — أرسل عملات مشفرة إلى عنوانك ثم اختر ما تدفع به.", "tk_group_all_vol": "كل الرموز · من الأعلى إلى الأدنى حجمًا", "tk_group_xchain_vol": "عبر الشبكات", "tk_show_more": "عرض المزيد", "tk_sort_vol": "حسب الحجم", "tk_xchain_sub": "الشبكة نفسها = فوري. مسارات الجسور تستغرق عادةً ~30 ث–2 د.", "tk_xchain_title": "التبديل بين الشبكات متاح الآن", "ref_art_caption": "شبكتك على GROM", "ref_card_live": "التتبع مفعّل", "ref_card_title": "ادعُ أصدقاءك", "ref_copy_code_done": "تم نسخ رمز الدعوة", "ref_copy_done": "تم النسخ ✓", "ref_copy_failed": "تعذّر النسخ. حدّد الرابط وانسخه يدويًا.", "ref_copy_link_done": "تم نسخ رابط الدعوة", "ref_fee_rewards": "مكافآت الرسوم", "ref_invite_tracking": "تتبع الدعوات", "ref_list_loading": "جارٍ تحميل الدعوات…", "ref_list_privacy": "أحدث 10 دعوات. تُعرض عناوين المحافظ مختصرة؛ النشاط يعني زيارة خلال آخر 30 يومًا وليس صفقة مكتملة.", "ref_list_signin": "سجّل الدخول لرؤية إحالاتك.", "ref_list_unavailable": "القائمة غير متاحة مؤقتًا. رابط دعوتك لا يزال يعمل.", "ref_new_details": "كيف تعمل الدعوات", "ref_new_join": "انضم إليّ على GROM", "ref_new_more": "المزيد…", "ref_new_poster": "خطوتك التالية تبدأ من محفظتك.", "ref_new_rewards": "تتبع الدعوات مفعّل. لم تُطلق المكافآت والمدفوعات بعد.", "ref_new_save": "حفظ البطاقة", "ref_new_share": "مشاركة الدعوة", "ref_new_sub": "ادعُ أصدقاءك إلى GROM. رابطك، مجتمعك.", "ref_new_title": "الأشياء الجيدة أجمل حين تُشارَك.", "ref_not_launched": "لم يُطلق", "ref_overview": "نظرة عامة", "ref_reward_disclosure": "تُحتسب الدعوات الآن. لم تُطلق مكافآت الرسوم والمدفوعات على السلسلة بعد؛ لا تُستحق أي أرباح حتى الآن.", "ref_rules_title": "القواعد", "ref_seen_older": "لا زيارات حديثة", "ref_seen_recent": "زيارة خلال 30 يومًا", "ref_share_via": "مشاركة عبر", "ref_step1_p": "أرسل رابطك أو رمزك إلى صديق — عبر Telegram أو X أو أينما تتحدثون.", "ref_step1_t": "شارك رابطك", "ref_step2_p": "تُربط المحفظة الجديدة بك عند أول تسجيل دخول لها عبر رابطك.", "ref_step2_t": "صديقك يربط محفظة", "ref_step3_p": "تابع دعواتك في الإحصاءات أدناه. لم تُطلق المكافآت بعد.", "ref_step3_t": "تُحتسب الدعوة", "ref_steps_title": "كيف يعمل", "ref_tbl_activity": "النشاط", "ref_tracking_available": "متاح", "ref_tracking_badge": "محفظة واحدة · دعوة واحدة", "ref_withdrawals": "المدفوعات على السلسلة", "px_available_payment": "المتاح:", "px_balance_loading": "جارٍ تحميل USDC وUSDT المتاحة…", "px_bought": "تم الشراء", "px_sold": "تم البيع", "px_cat_us_election": "الانتخابات الأمريكية", "px_col_ticker": "الرمز", "px_connect_for_bal": "ربط المحفظة", "px_connect_for_pos": "اربط المحفظة لرؤية المراكز", "px_connect_phantom": "ربط Phantom", "px_connect_wallet": "اربط المحفظة للتداول", "px_empty_bets_live": "لا توجد مراكز مفتوحة بعد. ضع رهانًا مباشرًا أعلاه.", "px_exec_price": "التنفيذ", "px_fee_grom": "رسوم GROM", "px_impact": "الأثر", "px_impact_block_msg": "سيولة غير كافية: تحصل على ≈{out} مقابل {inn}. تم حظر الصفقة.", "px_impact_blocked": "تم حظر الصفقة — سيولة غير كافية", "px_impact_loss_block": "سيولة غير كافية: تخسر {n}%", "px_impact_loss_warn": "أثر مرتفع: تخسر ~{n}%", "px_insufficient_payment": "الرمز المختار غير كافٍ على هذه الشبكة.", "px_insufficient_token": "{token} غير كافٍ", "px_insufficient_usdt": "USDT غير كافٍ", "px_liq_check": "جارٍ التحقق…", "px_my_stables": "المتاح للدفع (USDT/USDC)", "px_my_usdt": "رصيد USDT الخاص بي", "px_no_liq": "لا سيولة", "px_no_liq_hint": "لا يوجد مسار DEX مناسب / أثر >5%", "px_no_payment_route": "لا يوجد مسار لهذا الرمز والشبكة. اختر حساب دفع آخر أو مبلغًا آخر.", "px_no_stables": "لا USDC / USDT", "px_open": "فتح", "px_pay_with": "الدفع بـ", "px_payment_separate": "كل عملية شراء تستخدم رمزًا واحدًا على شبكة واحدة. يُدفع الغاز بشكل منفصل.", "px_poly_bal": "pUSD · Polygon", "px_quote_value_gap": "بالسعر المرجعي، تساوي الرموز المستلمة أقل بنحو {n}% من المبلغ المدفوع. تم حظر الصفقة. حدّث السعر أو غيّر المبلغ.", "px_quoting": "جارٍ جلب المسار…", "px_reference_price_missing": "سعر السهم المستقل غير متاح مؤقتًا. حدّث السعر للتحقق مجددًا.", "px_reference_unavailable": "السعر غير متاح", "px_retry_quote": "تحديث السعر", "px_retry_wait": "إعادة المحاولة خلال {seconds} ث", "px_select_payment": "لا يوجد USDC أو USDT متاح. تحقق من رصيد محفظتك.", "px_signing": "أكّد في المحفظة…", "px_soon": "قريبًا", "px_stable_balance": "USDC + USDT · عبر الشبكات", "px_stock_price": "سعر السهم", "px_swap_fail": "فشلت الصفقة", "px_switch_chain": "التبديل إلى", "px_to_buy": "للشراء", "px_trade_unavailable": "التداول غير متاح", "px_unfavorable_rate": "سعر غير مناسب", "px_pm_already_poly": "موجود على Polygon بالفعل", "px_pm_bal_here": "هنا", "px_pm_bal_poly": "على Polygon", "px_pm_balance_unavailable": "تعذّر تحديث الرصيد. حاول مجددًا.", "px_pm_bridge": "نقل USDC → Polygon", "px_pm_bridge_ok": "تم إرسال الجسر — انتظر 1–5 د ثم ضع الرهان", "px_pm_bridge_topup": "نقل المزيد من USDC → Polygon", "px_pm_bridging": "جارٍ النقل بين الشبكات…", "px_pm_conversion_hint": "تستخدم التوقعات pUSD على Polygon. بدّل مباشرةً إلى pUSD عند توفر مسار، أو حوّل USDC.e (USDC المنقول عبر الجسر) هنا. إن لم يتوفر مسار مباشر، بدّل إلى USDC.e أولًا ثم حوّله. تؤكد كل معاملة بنفسك؛ ويدفع POL رسوم شبكة Polygon.", "px_pm_converted": "تم تأكيد التحويل", "px_pm_demo_hint": "معاينة فقط · لا يوجد رمز دفتر أوامر نشط لهذه النتيجة.", "px_pm_fee_line": "رسوم GROM {pct}% ({fee})", "px_pm_fund_hint": "موّل من شبكة أخرى: بدّل إلى USDC.e على Polygon ثم حوّله إلى pUSD.", "px_pm_fund_hint_empty": "يتطلب التداول pUSD على Polygon. موّل عبر التبديل والتحويل.", "px_pm_fund_poly": "احصل على pUSD عبر التبديل", "px_pm_funding_help": "كيفية تمويل التوقعات", "px_pm_insufficient_liq": "سيولة غير كافية", "px_pm_insufficient_usdc": "USDC غير كافٍ على Polygon", "px_pm_live_bal": "رصيد التوقعات · pUSD · Polygon", "px_pm_live_hint": "أمر حقيقي على Polygon · موقّع في محفظتك.", "px_pm_loading": "جارٍ التحميل…", "px_pm_min_stake": "الحد الأدنى $1", "px_pm_mode_live": "مباشر · Polygon", "px_pm_need_poly_funds": "pUSD غير كافٍ. موّل رصيد التوقعات.", "px_pm_no_token": "غير قابل للتداول", "px_pm_open_swap": "افتح Swap → Polygon", "px_pm_order_ok": "تم إرسال الأمر", "px_pm_payout_fee": "تحصل على ~{sh} حصة · أقصى عائد ~{pay}", "px_pm_pending": "لا يزال الطلب السابق قيد التحقق.", "px_pm_reconciled": "تم تحديث حالة الطلب. تحقق من رصيدك ومراكزك.", "px_pm_recover": "التحقق من الطلب السابق", "px_pm_recover_hint": "تحقق من الطلب الحالي دون إرساله مرة أخرى. قد يلزم تفويض المحفظة لقراءة الأمر.", "px_pm_recover_wallet": "إذا أُرسلت المعاملة، الصق معرّفها من نشاط المحفظة. إذا رفضت الطلب، أكّد ذلك أدناه.", "px_pm_refresh": "تحقق من الرصيد", "px_pm_refresh_help": "التحقق من الرصيد يقرأ رصيد محفظتك فقط؛ لا ينقل أموالًا ولا يتطلب توقيعًا.", "px_pm_rejected": "رفضتُ طلب المحفظة", "px_pm_rejected_confirm": "تابع فقط إذا رفضت الطلب في محفظتك ولم تُرسل أي معاملة. هذا يمسح حالة الانتظار المحلية ولا يلغي أي معاملة.", "px_pm_swap_hint": "استلم pUSD على Polygon ثم عُد إلى توقعك.", "px_pm_tx_hash": "معرّف المعاملة من نشاط المحفظة (0x…)", "px_pm_unfilled": "لم يُنفَّذ الطلب. تحقق من رصيدك ومراكزك.", "px_pm_wrong_chain": "الشبكة: {n} · الرهانات تتطلب Polygon"}, "zh": {"auth_login": "连接钱包", "dash_stat_assets": "资产", "wallet_deposit": "接收", "qa_spot_t": "即时兑换", "help_card_wallet_f": "自托管 · 链上", "help_qa_email": "邮箱", "ms_cat_live": "直播", "ms_cat_prelaunch": "预上线", "ms_cat_trending": "热门", "help_legal_rwa_q": "代币化股票与 LI.FI", "help_legal_rwa_a": "GROM 是一个独立界面；部分路线（包括跨网络转账）使用 LI.FI，GROM 独立集成 LI.FI，与 LI.FI 不存在关联。LI.FI 是技术基础设施提供方：它不发行、分销、营销、推广、推荐或背书任何代币化股票，不向用户提供金融、投资或咨询服务，与用户之间不存在合同关系，与任何代币发行方也不存在关系。智能合约为非托管合约，交易由独立的第三方协议和求解器（solver）执行；LI.FI 在任何时候都不保证任何第三方协议、求解器或代币发行方的可用性、可靠性或运行。代币化股票在某些司法辖区可能属于受监管的金融工具，并不一定适合所有投资者；区块链交易存在智能合约、流动性和监管风险。交易代币化股票前，请寻求独立的法律和财务意见。", "notif_ago_d": " 天前", "notif_ago_h": " 小时前", "notif_ago_m": " 分钟前", "notif_connect_btn": "连接钱包", "notif_empty_body": "成交和产品更新会显示在这里。", "notif_empty_title": "暂无通知", "notif_just_now": "刚刚", "notif_login_body": "连接钱包以查看成交和提醒。", "notif_login_title": "连接钱包", "notif_mark_all": "全部标为已读", "notif_signin_body": "钱包已连接——签署消息以开启通知。", "notif_signin_btn": "登录", "notif_signin_reject": "登录以查看通知", "notif_signin_title": "完成登录", "notif_title": "通知", "tk_empty_wallet": "钱包里还没有代币——先向你的地址转入加密资产，再选择支付方式。", "tk_group_all_vol": "全部代币 · 成交量从高到低", "tk_group_xchain_vol": "跨网络", "tk_show_more": "显示更多", "tk_sort_vol": "按成交量", "tk_xchain_sub": "同链即时完成。跨链路线通常约 30 秒–2 分钟。", "tk_xchain_title": "跨链兑换来了", "ref_art_caption": "你在 GROM 的人脉", "ref_card_live": "追踪已开启", "ref_card_title": "邀请好友", "ref_copy_code_done": "邀请码已复制", "ref_copy_done": "已复制 ✓", "ref_copy_failed": "复制失败。请选中链接手动复制。", "ref_copy_link_done": "邀请链接已复制", "ref_fee_rewards": "手续费奖励", "ref_invite_tracking": "邀请追踪", "ref_list_loading": "正在加载邀请…", "ref_list_privacy": "最近 10 条邀请。钱包地址已缩写；活跃表示过去 30 天内有访问，并不代表完成了交易。", "ref_list_signin": "登录以查看你的邀请。", "ref_list_unavailable": "列表暂时不可用。你的邀请链接仍然有效。", "ref_new_details": "邀请如何运作", "ref_new_join": "和我一起加入 GROM", "ref_new_more": "更多…", "ref_new_poster": "你的下一步从钱包开始。", "ref_new_rewards": "邀请追踪已开启。奖励和发放尚未上线。", "ref_new_save": "保存卡片", "ref_new_share": "分享邀请", "ref_new_sub": "邀请好友加入 GROM。你的链接，你的社区。", "ref_new_title": "好东西要一起分享。", "ref_not_launched": "未上线", "ref_overview": "概览", "ref_reward_disclosure": "邀请已开始计数。手续费奖励和链上发放尚未上线，目前不会累计收益。", "ref_rules_title": "规则", "ref_seen_older": "近期无访问", "ref_seen_recent": "30 天内访问过", "ref_share_via": "分享到", "ref_step1_p": "把你的链接或邀请码发给朋友——Telegram、X 或任何聊天应用都可以。", "ref_step1_t": "分享你的链接", "ref_step2_p": "新钱包首次通过你的链接登录时，就会与你绑定。", "ref_step2_t": "朋友连接钱包", "ref_step3_p": "在下方统计中查看你的邀请。奖励尚未上线。", "ref_step3_t": "邀请被计入", "ref_steps_title": "运作方式", "ref_tbl_activity": "活跃度", "ref_tracking_available": "可用", "ref_tracking_badge": "一个钱包 · 一次邀请", "ref_withdrawals": "链上发放", "px_available_payment": "可用：", "px_balance_loading": "正在加载可用的 USDC 和 USDT…", "px_bought": "已买入", "px_sold": "已卖出", "px_cat_us_election": "美国大选", "px_col_ticker": "代码", "px_connect_for_bal": "连接钱包", "px_connect_for_pos": "连接钱包以查看持仓", "px_connect_phantom": "连接 Phantom", "px_connect_wallet": "连接钱包以交易", "px_empty_bets_live": "暂无持仓。请在上方下注。", "px_exec_price": "成交价", "px_fee_grom": "GROM 手续费", "px_impact": "影响", "px_impact_block_msg": "流动性不足：{inn} 只能换到约 {out}。交易已阻止。", "px_impact_blocked": "交易已阻止——流动性不足", "px_impact_loss_block": "流动性不足：你将损失 {n}%", "px_impact_loss_warn": "影响较大：你将损失约 {n}%", "px_insufficient_payment": "该网络上所选代币不足。", "px_insufficient_token": "{token} 不足", "px_insufficient_usdt": "USDT 不足", "px_liq_check": "检查中…", "px_my_stables": "可用于支付（USDT/USDC）", "px_my_usdt": "我的 USDT 余额", "px_no_liq": "无流动性", "px_no_liq_hint": "没有可行的 DEX 路线 / 影响 >5%", "px_no_payment_route": "该代币和网络没有路线。请选择其他支付账户或金额。", "px_no_stables": "没有 USDC / USDT", "px_open": "打开", "px_pay_with": "支付方式", "px_payment_separate": "每次购买使用一个网络上的一种代币。Gas 单独支付。", "px_poly_bal": "pUSD · Polygon", "px_quote_value_gap": "按参考价格，收到的代币价值比支付金额低约 {n}%。交易已阻止。请刷新报价或修改金额。", "px_quoting": "正在获取路线…", "px_reference_price_missing": "独立股价暂时不可用。请刷新报价再试。", "px_reference_unavailable": "价格不可用", "px_retry_quote": "刷新报价", "px_retry_wait": "{seconds} 秒后重试", "px_select_payment": "没有可用的 USDC 或 USDT。请检查钱包余额。", "px_signing": "请在钱包中确认…", "px_soon": "即将推出", "px_stable_balance": "USDC + USDT · 全部网络", "px_stock_price": "股价", "px_swap_fail": "交易失败", "px_switch_chain": "切换到", "px_to_buy": "以购买", "px_trade_unavailable": "无法交易", "px_unfavorable_rate": "汇率不利", "px_pm_already_poly": "已在 Polygon 上", "px_pm_bal_here": "此处", "px_pm_bal_poly": "在 Polygon 上", "px_pm_balance_unavailable": "余额刷新失败，请重试。", "px_pm_bridge": "跨链 USDC → Polygon", "px_pm_bridge_ok": "跨链已发送——等待 1–5 分钟后再下注", "px_pm_bridge_topup": "继续跨链 USDC → Polygon", "px_pm_bridging": "跨链中…", "px_pm_conversion_hint": "预测使用 Polygon 上的 pUSD。有路线时可直接兑换成 pUSD，或在此转换现有的 USDC.e（跨链 USDC）。若无直接路线，先兑换成 USDC.e 再转换。每笔交易都由你确认；Polygon 网络费用以 POL 支付。", "px_pm_converted": "转换已确认", "px_pm_demo_hint": "仅预览 · 该结果没有可交易的订单簿代币。", "px_pm_fee_line": "GROM 手续费 {pct}%（{fee}）", "px_pm_fund_hint": "从其他网络充值：先兑换成 Polygon 上的 USDC.e，再转换为 pUSD。", "px_pm_fund_hint_empty": "交易需要 Polygon 上的 pUSD。可通过兑换和转换充值。", "px_pm_fund_poly": "通过兑换获取 pUSD", "px_pm_funding_help": "如何为预测充值", "px_pm_insufficient_liq": "流动性不足", "px_pm_insufficient_usdc": "Polygon 上 USDC 不足", "px_pm_live_bal": "预测余额 · pUSD · Polygon", "px_pm_live_hint": "Polygon 上的实盘订单 · 由你的钱包签名。", "px_pm_loading": "加载中…", "px_pm_min_stake": "最低 $1", "px_pm_mode_live": "实盘 · Polygon", "px_pm_need_poly_funds": "pUSD 不足。请为预测余额充值。", "px_pm_no_token": "不可交易", "px_pm_open_swap": "打开 Swap → Polygon", "px_pm_order_ok": "订单已提交", "px_pm_payout_fee": "约获得 {sh} 份 · 最高赔付约 {pay}", "px_pm_pending": "上一请求仍在核对中。", "px_pm_reconciled": "请求状态已更新。请检查余额和持仓。", "px_pm_recover": "检查上一请求", "px_pm_recover_hint": "检查现有请求而不重复提交。读取订单可能需要钱包授权。", "px_pm_recover_wallet": "如果交易已发送，请从钱包活动中粘贴其哈希。如果你拒绝了请求，请在下方确认。", "px_pm_refresh": "检查余额", "px_pm_refresh_help": "检查余额只读取钱包余额，不会转移资金，也不需要签名。", "px_pm_rejected": "我已在钱包中拒绝请求", "px_pm_rejected_confirm": "仅当你已在钱包中拒绝请求且未发送任何交易时才继续。这只会清除本地等待状态，不会取消交易。", "px_pm_swap_hint": "在 Polygon 上收到 pUSD 后返回你的预测。", "px_pm_tx_hash": "钱包活动中的交易哈希（0x…）", "px_pm_unfilled": "请求未执行。请检查余额和持仓。", "px_pm_wrong_chain": "网络：{n} · 下注需要 Polygon"}, "hi": {"auth_login": "वॉलेट कनेक्ट करें", "dash_stat_assets": "एसेट", "wallet_deposit": "प्राप्त करें", "qa_spot_t": "इंस्टेंट स्वैप", "help_card_wallet_f": "सेल्फ़-कस्टडी · ऑन-चेन", "help_qa_email": "ईमेल", "ms_cat_live": "लाइव", "ms_cat_prelaunch": "प्री-लॉन्च", "ms_cat_trending": "ट्रेंडिंग", "help_legal_rwa_q": "टोकनाइज़्ड स्टॉक्स और LI.FI", "help_legal_rwa_a": "GROM एक स्वतंत्र इंटरफ़ेस है; कुछ रूट, जिनमें नेटवर्क के बीच ट्रांसफ़र शामिल हैं, LI.FI का उपयोग करते हैं, जिसे GROM स्वतंत्र रूप से और LI.FI से बिना किसी संबंध के इंटीग्रेट करता है। LI.FI एक टेक्नोलॉजी इंफ्रास्ट्रक्चर प्रदाता है: यह किसी भी टोकनाइज़्ड स्टॉक को जारी, वितरित, मार्केट, प्रमोट, अनुशंसित या समर्थित नहीं करता, उपयोगकर्ताओं को वित्तीय, निवेश या सलाहकार सेवाएँ नहीं देता, और इसका उपयोगकर्ताओं के साथ कोई अनुबंध संबंध नहीं है तथा किसी भी टोकन जारीकर्ता के साथ कोई संबंध नहीं है। स्मार्ट कॉन्ट्रैक्ट नॉन-कस्टोडियल हैं और लेनदेन स्वतंत्र थर्ड-पार्टी प्रोटोकॉल और सॉल्वर द्वारा किए जाते हैं; LI.FI किसी भी समय किसी थर्ड-पार्टी प्रोटोकॉल, सॉल्वर या टोकन जारीकर्ता की उपलब्धता, विश्वसनीयता या संचालन की गारंटी नहीं देता। कुछ क्षेत्राधिकारों में टोकनाइज़्ड स्टॉक्स विनियमित वित्तीय साधन हो सकते हैं और सभी निवेशकों के लिए उपयुक्त नहीं हो सकते; ब्लॉकचेन लेनदेन में स्मार्ट-कॉन्ट्रैक्ट, लिक्विडिटी और नियामकीय जोखिम होते हैं। टोकनाइज़्ड स्टॉक्स में ट्रेड करने से पहले स्वतंत्र कानूनी और वित्तीय सलाह लें।", "notif_ago_d": " दिन पहले", "notif_ago_h": " घंटे पहले", "notif_ago_m": " मिनट पहले", "notif_connect_btn": "वॉलेट कनेक्ट करें", "notif_empty_body": "फ़िल और प्रोडक्ट अपडेट यहाँ दिखेंगे।", "notif_empty_title": "अभी कोई सूचना नहीं", "notif_just_now": "अभी", "notif_login_body": "फ़िल और अलर्ट देखने के लिए वॉलेट कनेक्ट करें।", "notif_login_title": "वॉलेट कनेक्ट करें", "notif_mark_all": "सभी को पढ़ा हुआ चिह्नित करें", "notif_signin_body": "आपका वॉलेट कनेक्ट है — सूचनाएँ चालू करने के लिए संदेश पर साइन करें।", "notif_signin_btn": "साइन इन", "notif_signin_reject": "सूचनाएँ देखने के लिए साइन इन करें", "notif_signin_title": "साइन-इन पूरा करें", "notif_title": "सूचनाएँ", "tk_empty_wallet": "आपके वॉलेट में अभी कोई टोकन नहीं — अपने पते पर क्रिप्टो भेजें, फिर चुनें कि किससे भुगतान करना है।", "tk_group_all_vol": "सभी टोकन · ज़्यादा → कम वॉल्यूम", "tk_group_xchain_vol": "नेटवर्क के पार", "tk_show_more": "और दिखाएँ", "tk_sort_vol": "वॉल्यूम के अनुसार", "tk_xchain_sub": "एक ही चेन = तुरंत। ब्रिज रूट में आमतौर पर ~30 सेकंड–2 मिनट।", "tk_xchain_title": "क्रॉस-चेन स्वैप आ गए हैं", "ref_art_caption": "GROM पर आपका नेटवर्क", "ref_card_live": "ट्रैकिंग चालू", "ref_card_title": "दोस्तों को आमंत्रित करें", "ref_copy_code_done": "आमंत्रण कोड कॉपी हो गया", "ref_copy_done": "कॉपी हो गया ✓", "ref_copy_failed": "कॉपी नहीं हो सका। लिंक चुनकर खुद कॉपी करें।", "ref_copy_link_done": "आमंत्रण लिंक कॉपी हो गया", "ref_fee_rewards": "शुल्क रिवॉर्ड", "ref_invite_tracking": "आमंत्रण ट्रैकिंग", "ref_list_loading": "आमंत्रण लोड हो रहे हैं…", "ref_list_privacy": "सबसे हाल के 10 आमंत्रण। वॉलेट पते छोटे करके दिखाए गए हैं; एक्टिविटी का मतलब पिछले 30 दिनों में विज़िट है, पूरा ट्रेड नहीं।", "ref_list_signin": "अपने रेफ़रल देखने के लिए साइन इन करें।", "ref_list_unavailable": "सूची अभी उपलब्ध नहीं है। आपका आमंत्रण लिंक अब भी काम करता है।", "ref_new_details": "आमंत्रण कैसे काम करते हैं", "ref_new_join": "GROM पर मेरे साथ जुड़ें", "ref_new_more": "और…", "ref_new_poster": "आपका अगला कदम आपके वॉलेट से शुरू होता है।", "ref_new_rewards": "आमंत्रण ट्रैकिंग चालू है। रिवॉर्ड और भुगतान अभी शुरू नहीं हुए हैं।", "ref_new_save": "कार्ड सेव करें", "ref_new_share": "आमंत्रण शेयर करें", "ref_new_sub": "दोस्तों को GROM पर बुलाएँ। आपका लिंक, आपकी कम्युनिटी।", "ref_new_title": "अच्छी चीज़ें बाँटने से और अच्छी लगती हैं।", "ref_not_launched": "अभी शुरू नहीं", "ref_overview": "सारांश", "ref_reward_disclosure": "आमंत्रण अभी गिने जा रहे हैं। शुल्क रिवॉर्ड और ऑन-चेन भुगतान अभी शुरू नहीं हुए; अभी कोई कमाई जमा नहीं होती।", "ref_rules_title": "नियम", "ref_seen_older": "हाल में कोई विज़िट नहीं", "ref_seen_recent": "30 दिनों में देखा गया", "ref_share_via": "इसके ज़रिए शेयर करें", "ref_step1_p": "अपना लिंक या कोड किसी दोस्त को भेजें — Telegram, X या जहाँ भी आप चैट करते हैं।", "ref_step1_t": "अपना लिंक शेयर करें", "ref_step2_p": "कोई नया वॉलेट पहली बार आपके लिंक से साइन इन करते ही आपसे जुड़ जाता है।", "ref_step2_t": "आपका दोस्त वॉलेट कनेक्ट करता है", "ref_step3_p": "नीचे के आँकड़ों में अपने आमंत्रण देखें। रिवॉर्ड अभी शुरू नहीं हुए हैं।", "ref_step3_t": "आमंत्रण गिना जाता है", "ref_steps_title": "यह कैसे काम करता है", "ref_tbl_activity": "एक्टिविटी", "ref_tracking_available": "उपलब्ध", "ref_tracking_badge": "एक वॉलेट · एक आमंत्रण", "ref_withdrawals": "ऑन-चेन भुगतान", "px_available_payment": "उपलब्ध:", "px_balance_loading": "उपलब्ध USDC और USDT लोड हो रहे हैं…", "px_bought": "खरीदा", "px_sold": "बेचा", "px_cat_us_election": "अमेरिकी चुनाव", "px_col_ticker": "टिकर", "px_connect_for_bal": "वॉलेट कनेक्ट करें", "px_connect_for_pos": "पोज़िशन देखने के लिए वॉलेट कनेक्ट करें", "px_connect_phantom": "Phantom कनेक्ट करें", "px_connect_wallet": "ट्रेड करने के लिए वॉलेट कनेक्ट करें", "px_empty_bets_live": "अभी कोई खुली पोज़िशन नहीं। ऊपर लाइव बेट लगाएँ।", "px_exec_price": "निष्पादन", "px_fee_grom": "GROM शुल्क", "px_impact": "प्रभाव", "px_impact_block_msg": "अपर्याप्त लिक्विडिटी: {inn} के बदले ≈{out} मिलेगा। ट्रेड रोका गया।", "px_impact_blocked": "ट्रेड रोका गया — अपर्याप्त लिक्विडिटी", "px_impact_loss_block": "अपर्याप्त लिक्विडिटी: आपको {n}% का नुकसान", "px_impact_loss_warn": "ज़्यादा प्रभाव: आपको ~{n}% का नुकसान", "px_insufficient_payment": "इस नेटवर्क पर चुना गया टोकन पर्याप्त नहीं है।", "px_insufficient_token": "{token} पर्याप्त नहीं", "px_insufficient_usdt": "USDT पर्याप्त नहीं", "px_liq_check": "जाँच हो रही है…", "px_my_stables": "भुगतान के लिए उपलब्ध (USDT/USDC)", "px_my_usdt": "मेरा USDT बैलेंस", "px_no_liq": "लिक्विडिटी नहीं", "px_no_liq_hint": "कोई उपयुक्त DEX रूट नहीं / प्रभाव >5%", "px_no_payment_route": "इस टोकन और नेटवर्क के लिए कोई रूट नहीं। दूसरा भुगतान खाता या राशि चुनें।", "px_no_stables": "USDC / USDT नहीं", "px_open": "खोलें", "px_pay_with": "इससे भुगतान करें", "px_payment_separate": "हर खरीद एक नेटवर्क पर एक टोकन से होती है। गैस अलग से दी जाती है।", "px_poly_bal": "pUSD · Polygon", "px_quote_value_gap": "रेफ़रेंस कीमत पर, मिलने वाले टोकन भुगतान से लगभग {n}% कम के हैं। ट्रेड रोका गया। कोट रीफ़्रेश करें या राशि बदलें।", "px_quoting": "रूट खोजा जा रहा है…", "px_reference_price_missing": "स्वतंत्र शेयर कीमत अभी उपलब्ध नहीं है। दोबारा जाँचने के लिए कोट रीफ़्रेश करें।", "px_reference_unavailable": "कीमत उपलब्ध नहीं", "px_retry_quote": "कोट रीफ़्रेश करें", "px_retry_wait": "{seconds} सेकंड में फिर कोशिश", "px_select_payment": "कोई USDC या USDT उपलब्ध नहीं। अपना वॉलेट बैलेंस जाँचें।", "px_signing": "वॉलेट में पुष्टि करें…", "px_soon": "जल्द", "px_stable_balance": "USDC + USDT · सभी नेटवर्क पर", "px_stock_price": "शेयर कीमत", "px_swap_fail": "ट्रेड विफल", "px_switch_chain": "इस पर स्विच करें", "px_to_buy": "खरीदने के लिए", "px_trade_unavailable": "ट्रेड उपलब्ध नहीं", "px_unfavorable_rate": "प्रतिकूल रेट", "px_pm_already_poly": "पहले से Polygon पर", "px_pm_bal_here": "यहाँ", "px_pm_bal_poly": "Polygon पर", "px_pm_balance_unavailable": "बैलेंस रीफ़्रेश नहीं हो सका। फिर कोशिश करें।", "px_pm_bridge": "USDC → Polygon ब्रिज करें", "px_pm_bridge_ok": "ब्रिज भेजा गया — 1–5 मिनट रुकें, फिर बेट लगाएँ", "px_pm_bridge_topup": "और USDC → Polygon ब्रिज करें", "px_pm_bridging": "ब्रिज हो रहा है…", "px_pm_conversion_hint": "भविष्यवाणियाँ Polygon पर pUSD का उपयोग करती हैं। रूट उपलब्ध हो तो सीधे pUSD में स्वैप करें, या यहाँ मौजूदा USDC.e (ब्रिज किया USDC) बदलें। सीधा रूट न हो तो पहले USDC.e में स्वैप करें, फिर बदलें। हर लेनदेन आप खुद पुष्टि करते हैं; Polygon नेटवर्क शुल्क POL में दिया जाता है।", "px_pm_converted": "रूपांतरण की पुष्टि हुई", "px_pm_demo_hint": "सिर्फ़ प्रीव्यू · इस परिणाम का कोई लाइव ऑर्डर बुक टोकन नहीं।", "px_pm_fee_line": "GROM शुल्क {pct}% ({fee})", "px_pm_fund_hint": "दूसरे नेटवर्क से फंड करें: Polygon पर USDC.e में स्वैप करें, फिर pUSD में बदलें।", "px_pm_fund_hint_empty": "ट्रेडिंग के लिए Polygon पर pUSD चाहिए। स्वैप और रूपांतरण से फंड करें।", "px_pm_fund_poly": "स्वैप से pUSD लें", "px_pm_funding_help": "भविष्यवाणियों के लिए फंड कैसे करें", "px_pm_insufficient_liq": "अपर्याप्त लिक्विडिटी", "px_pm_insufficient_usdc": "Polygon पर USDC पर्याप्त नहीं", "px_pm_live_bal": "भविष्यवाणी बैलेंस · pUSD · Polygon", "px_pm_live_hint": "Polygon पर लाइव ऑर्डर · आपके वॉलेट में साइन किया गया।", "px_pm_loading": "लोड हो रहा है…", "px_pm_min_stake": "न्यूनतम $1", "px_pm_mode_live": "लाइव · Polygon", "px_pm_need_poly_funds": "pUSD पर्याप्त नहीं। अपना भविष्यवाणी बैलेंस फंड करें।", "px_pm_no_token": "ट्रेड योग्य नहीं", "px_pm_open_swap": "Swap खोलें → Polygon", "px_pm_order_ok": "ऑर्डर भेजा गया", "px_pm_payout_fee": "आपको ~{sh} शेयर मिलेंगे · अधिकतम भुगतान ~{pay}", "px_pm_pending": "पिछला अनुरोध अभी जाँचा जा रहा है।", "px_pm_reconciled": "अनुरोध की स्थिति अपडेट हुई। अपना बैलेंस और पोज़िशन जाँचें।", "px_pm_recover": "पिछला अनुरोध जाँचें", "px_pm_recover_hint": "मौजूदा अनुरोध को दोबारा भेजे बिना जाँचें। ऑर्डर पढ़ने के लिए वॉलेट अनुमति लग सकती है।", "px_pm_recover_wallet": "अगर लेनदेन भेजा गया था, तो वॉलेट एक्टिविटी से उसका हैश पेस्ट करें। अगर आपने अनुरोध अस्वीकार किया, तो नीचे पुष्टि करें।", "px_pm_refresh": "बैलेंस जाँचें", "px_pm_refresh_help": "बैलेंस जाँचना सिर्फ़ आपके वॉलेट का बैलेंस पढ़ता है; यह फंड ट्रांसफ़र नहीं करता और सिग्नेचर नहीं माँगता।", "px_pm_rejected": "मैंने वॉलेट अनुरोध अस्वीकार किया", "px_pm_rejected_confirm": "सिर्फ़ तभी आगे बढ़ें जब आपने वॉलेट में अनुरोध अस्वीकार किया हो और कोई लेनदेन न भेजा गया हो। यह सिर्फ़ लोकल प्रतीक्षा स्थिति हटाता है; किसी लेनदेन को रद्द नहीं करता।", "px_pm_swap_hint": "Polygon पर pUSD प्राप्त करें, फिर अपनी भविष्यवाणी पर लौटें।", "px_pm_tx_hash": "वॉलेट एक्टिविटी से लेनदेन हैश (0x…)", "px_pm_unfilled": "अनुरोध निष्पादित नहीं हुआ। अपना बैलेंस और पोज़िशन जाँचें।", "px_pm_wrong_chain": "नेटवर्क: {n} · बेट के लिए Polygon चाहिए"}, "tr": {"auth_login": "Cüzdan bağla", "dash_stat_assets": "Varlıklar", "wallet_deposit": "Al", "qa_spot_t": "Anında takas", "help_card_wallet_f": "Kendi saklaman · zincir üstü", "help_qa_email": "E-posta", "ms_cat_live": "canlı", "ms_cat_prelaunch": "Lansman öncesi", "ms_cat_trending": "Trend", "help_legal_rwa_q": "Tokenize hisseler ve LI.FI", "help_legal_rwa_a": "GROM bağımsız bir arayüzdür; ağlar arası transferler dahil bazı rotalar, GROM'un bağımsız olarak ve LI.FI ile bağlantısı olmadan entegre ettiği LI.FI'yi kullanır. LI.FI bir teknoloji altyapı sağlayıcısıdır: herhangi bir tokenize hisseyi ihraç etmez, dağıtmaz, pazarlamaz, tanıtmaz, önermez veya desteklemez; kullanıcılara finansal, yatırım veya danışmanlık hizmeti sunmaz ve kullanıcılarla sözleşmesel bir ilişkisi ya da herhangi bir token ihraççısıyla ilişkisi yoktur. Akıllı kontratlar saklama yapmaz ve işlemler bağımsız üçüncü taraf protokoller ve çözücüler (solver) tarafından yürütülür; LI.FI hiçbir üçüncü taraf protokolün, çözücünün veya token ihraççısının erişilebilirliğini, güvenilirliğini veya işleyişini hiçbir zaman garanti etmez. Tokenize hisseler bazı yargı bölgelerinde düzenlenmiş finansal araçlar olabilir ve her yatırımcı için uygun olmayabilir; blokzincir işlemleri akıllı kontrat, likidite ve düzenleyici riskler taşır. Tokenize hisselerle işlem yapmadan önce bağımsız hukuki ve finansal danışmanlık alın.", "notif_ago_d": " g önce", "notif_ago_h": " sa önce", "notif_ago_m": " dk önce", "notif_connect_btn": "Cüzdan bağla", "notif_empty_body": "Gerçekleşen işlemler ve ürün güncellemeleri burada görünür.", "notif_empty_title": "Henüz bildirim yok", "notif_just_now": "az önce", "notif_login_body": "İşlemleri ve uyarıları görmek için cüzdan bağla.", "notif_login_title": "Cüzdan bağla", "notif_mark_all": "Tümünü okundu işaretle", "notif_signin_body": "Cüzdanın bağlı — bildirimleri açmak için mesajı imzala.", "notif_signin_btn": "Giriş yap", "notif_signin_reject": "Bildirimleri görmek için giriş yap", "notif_signin_title": "Girişi tamamla", "notif_title": "Bildirimler", "tk_empty_wallet": "Cüzdanında henüz token yok — adresine kripto gönder, sonra ne ile ödeyeceğini seç.", "tk_group_all_vol": "Tüm tokenlar · yüksek → düşük hacim", "tk_group_xchain_vol": "Ağlar arası", "tk_show_more": "Daha fazla göster", "tk_sort_vol": "hacme göre", "tk_xchain_sub": "Aynı zincir = anında. Köprü rotaları genelde ~30 sn–2 dk.", "tk_xchain_title": "Zincirler arası takas burada", "ref_art_caption": "GROM'daki ağın", "ref_card_live": "Takip açık", "ref_card_title": "Arkadaşlarını davet et", "ref_copy_code_done": "Davet kodu kopyalandı", "ref_copy_done": "Kopyalandı ✓", "ref_copy_failed": "Kopyalanamadı. Bağlantıyı seçip elle kopyala.", "ref_copy_link_done": "Davet bağlantısı kopyalandı", "ref_fee_rewards": "Ücret ödülleri", "ref_invite_tracking": "Davet takibi", "ref_list_loading": "Davetler yükleniyor…", "ref_list_privacy": "Son 10 davet. Cüzdan adresleri kısaltılmıştır; etkinlik son 30 gündeki bir ziyareti gösterir, tamamlanmış bir işlemi değil.", "ref_list_signin": "Davetlerini görmek için giriş yap.", "ref_list_unavailable": "Liste şu an kullanılamıyor. Davet bağlantın hâlâ çalışıyor.", "ref_new_details": "Davetler nasıl çalışır", "ref_new_join": "GROM'da bana katıl", "ref_new_more": "Daha fazla…", "ref_new_poster": "Bir sonraki adımın cüzdanında başlar.", "ref_new_rewards": "Davet takibi açık. Ödüller ve ödemeler henüz başlamadı.", "ref_new_save": "Kartı kaydet", "ref_new_share": "Daveti paylaş", "ref_new_sub": "Arkadaşlarını GROM'a davet et. Senin bağlantın, senin topluluğun.", "ref_new_title": "Güzel şeyler paylaşınca daha güzel.", "ref_not_launched": "Başlamadı", "ref_overview": "Genel bakış", "ref_reward_disclosure": "Davetler şimdiden sayılıyor. Ücret ödülleri ve zincir üstü ödemeler henüz başlamadı; şu an kazanç birikmiyor.", "ref_rules_title": "Kurallar", "ref_seen_older": "Yakın zamanda ziyaret yok", "ref_seen_recent": "30 gün içinde görüldü", "ref_share_via": "Şununla paylaş", "ref_step1_p": "Bağlantını veya kodunu bir arkadaşına gönder — Telegram, X ya da nerede yazışıyorsan.", "ref_step1_t": "Bağlantını paylaş", "ref_step2_p": "Yeni bir cüzdan, bağlantın üzerinden ilk kez giriş yaptığında sana bağlanır.", "ref_step2_t": "Arkadaşın cüzdan bağlar", "ref_step3_p": "Davetlerini aşağıdaki istatistiklerde takip et. Ödüller henüz başlamadı.", "ref_step3_t": "Davet sayılır", "ref_steps_title": "Nasıl çalışır", "ref_tbl_activity": "Etkinlik", "ref_tracking_available": "Kullanılabilir", "ref_tracking_badge": "Tek cüzdan · tek davet", "ref_withdrawals": "Zincir üstü ödemeler", "px_available_payment": "Kullanılabilir:", "px_balance_loading": "Kullanılabilir USDC ve USDT yükleniyor…", "px_bought": "Alındı", "px_sold": "Satıldı", "px_cat_us_election": "ABD seçimleri", "px_col_ticker": "Sembol", "px_connect_for_bal": "Cüzdan bağla", "px_connect_for_pos": "Pozisyonları görmek için cüzdan bağla", "px_connect_phantom": "Phantom bağla", "px_connect_wallet": "İşlem için cüzdan bağla", "px_empty_bets_live": "Henüz açık pozisyon yok. Yukarıdan canlı bahis yap.", "px_exec_price": "Gerçekleşme", "px_fee_grom": "GROM ücreti", "px_impact": "etki", "px_impact_block_msg": "Yetersiz likidite: {inn} karşılığında ≈{out} alırsın. İşlem engellendi.", "px_impact_blocked": "İşlem engellendi — yetersiz likidite", "px_impact_loss_block": "Yetersiz likidite: %{n} kaybedersin", "px_impact_loss_warn": "Yüksek etki: ~%{n} kaybedersin", "px_insufficient_payment": "Bu ağda seçilen token yetersiz.", "px_insufficient_token": "Yetersiz {token}", "px_insufficient_usdt": "Yetersiz USDT", "px_liq_check": "Kontrol ediliyor…", "px_my_stables": "Ödeme için kullanılabilir (USDT/USDC)", "px_my_usdt": "USDT bakiyem", "px_no_liq": "Likidite yok", "px_no_liq_hint": "Uygun DEX rotası yok / etki >%5", "px_no_payment_route": "Bu token ve ağ için rota yok. Başka bir ödeme hesabı veya tutar seç.", "px_no_stables": "USDC / USDT yok", "px_open": "Aç", "px_pay_with": "Ödeme", "px_payment_separate": "Her alım tek ağda tek token kullanır. Gas ayrıca ödenir.", "px_poly_bal": "pUSD · Polygon", "px_quote_value_gap": "Referans fiyatta alınan tokenlar ödemeden yaklaşık %{n} daha az değerde. İşlem engellendi. Teklifi yenile veya tutarı değiştir.", "px_quoting": "Rota alınıyor…", "px_reference_price_missing": "Bağımsız hisse fiyatı şu an yok. Tekrar kontrol için teklifi yenile.", "px_reference_unavailable": "Fiyat yok", "px_retry_quote": "Teklifi yenile", "px_retry_wait": "{seconds} sn sonra tekrar dene", "px_select_payment": "Kullanılabilir USDC veya USDT yok. Cüzdan bakiyeni kontrol et.", "px_signing": "Cüzdanında onayla…", "px_soon": "Yakında", "px_stable_balance": "USDC + USDT · tüm ağlarda", "px_stock_price": "Hisse fiyatı", "px_swap_fail": "İşlem başarısız", "px_switch_chain": "Şuna geç", "px_to_buy": "almak için", "px_trade_unavailable": "İşlem kullanılamıyor", "px_unfavorable_rate": "Elverişsiz kur", "px_pm_already_poly": "Zaten Polygon'da", "px_pm_bal_here": "Burada", "px_pm_bal_poly": "Polygon'da", "px_pm_balance_unavailable": "Bakiye yenilenemedi. Tekrar dene.", "px_pm_bridge": "USDC'yi Polygon'a köprüle", "px_pm_bridge_ok": "Köprü gönderildi — 1–5 dk bekle, sonra bahis yap", "px_pm_bridge_topup": "Daha fazla USDC'yi Polygon'a köprüle", "px_pm_bridging": "Köprüleniyor…", "px_pm_conversion_hint": "Tahminler Polygon'da pUSD kullanır. Rota varsa doğrudan pUSD'ye takas et ya da mevcut USDC.e'yi (köprülenmiş USDC) burada dönüştür. Doğrudan rota yoksa önce USDC.e'ye takas edip sonra dönüştür. Her işlemi sen onaylarsın; Polygon ağ ücretleri POL ile ödenir.", "px_pm_converted": "Dönüşüm onaylandı", "px_pm_demo_hint": "Yalnızca önizleme · bu sonucun canlı emir defteri token'ı yok.", "px_pm_fee_line": "GROM ücreti %{pct} ({fee})", "px_pm_fund_hint": "Başka ağdan fon ekle: Polygon'da USDC.e'ye takas et, sonra pUSD'ye dönüştür.", "px_pm_fund_hint_empty": "İşlem için Polygon'da pUSD gerekir. Takas ve dönüşümle fon ekle.", "px_pm_fund_poly": "Takasla pUSD al", "px_pm_funding_help": "Tahminlere nasıl fon eklenir", "px_pm_insufficient_liq": "Yetersiz likidite", "px_pm_insufficient_usdc": "Polygon'da yetersiz USDC", "px_pm_live_bal": "Tahmin bakiyesi · pUSD · Polygon", "px_pm_live_hint": "Polygon'da canlı emir · cüzdanında imzalanır.", "px_pm_loading": "yükleniyor…", "px_pm_min_stake": "En az $1", "px_pm_mode_live": "Canlı · Polygon", "px_pm_need_poly_funds": "Yetersiz pUSD. Tahmin bakiyene fon ekle.", "px_pm_no_token": "işlem yapılamaz", "px_pm_open_swap": "Swap'ı aç → Polygon", "px_pm_order_ok": "Emir gönderildi", "px_pm_payout_fee": "~{sh} pay alırsın · maks. ödeme ~{pay}", "px_pm_pending": "Önceki istek hâlâ kontrol ediliyor.", "px_pm_reconciled": "İstek durumu güncellendi. Bakiyeni ve pozisyonlarını kontrol et.", "px_pm_recover": "Önceki isteği kontrol et", "px_pm_recover_hint": "Mevcut isteği yeniden göndermeden kontrol et. Emri okumak için cüzdan yetkisi gerekebilir.", "px_pm_recover_wallet": "İşlem gönderildiyse cüzdan etkinliğinden hash'ini yapıştır. İsteği reddettiysen aşağıda onayla.", "px_pm_refresh": "Bakiyeyi kontrol et", "px_pm_refresh_help": "Bakiye kontrolü yalnızca cüzdan bakiyeni okur; fon aktarmaz ve imza gerektirmez.", "px_pm_rejected": "Cüzdan isteğini reddettim", "px_pm_rejected_confirm": "Yalnızca isteği cüzdanında reddettiysen ve hiçbir işlem gönderilmediyse devam et. Bu yerel bekleme durumunu temizler; bir işlemi iptal etmez.", "px_pm_swap_hint": "Polygon'da pUSD al, sonra tahminine dön.", "px_pm_tx_hash": "Cüzdan etkinliğinden işlem hash'i (0x…)", "px_pm_unfilled": "İstek gerçekleşmedi. Bakiyeni ve pozisyonlarını kontrol et.", "px_pm_wrong_chain": "Ağ: {n} · bahisler Polygon gerektirir"}}; Object.keys(A).forEach(function (l) { EXTRA[l] = EXTRA[l] || {}; Object.assign(EXTRA[l], A[l]); }); })();
  (function () { var F = {"en": "By connecting you agree to GROM's <a href=\"/terms\" target=\"_blank\" rel=\"noopener\">Terms</a> and <a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">Privacy</a>. No email, no KYC — sign in with your wallet signature only.", "ru": "Подключаясь, вы соглашаетесь с <a href=\"/terms\" target=\"_blank\" rel=\"noopener\">Условиями</a> и <a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">Политикой конфиденциальности</a> GROM. Без email и KYC — вход только подписью кошелька.", "es": "Al conectarte aceptas los <a href=\"/terms\" target=\"_blank\" rel=\"noopener\">Términos</a> y la <a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">Privacidad</a> de GROM. Sin email ni KYC: solo inicias sesión con la firma de tu wallet.", "ar": "بالاتصال، فإنك توافق على <a href=\"/terms\" target=\"_blank\" rel=\"noopener\">الشروط</a> و<a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">الخصوصية</a> الخاصة بـ GROM. بلا بريد إلكتروني ولا KYC — تسجيل الدخول بتوقيع محفظتك فقط.", "zh": "连接即表示你同意 GROM 的<a href=\"/terms\" target=\"_blank\" rel=\"noopener\">条款</a>和<a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">隐私政策</a>。无需邮箱，无需 KYC——仅用钱包签名登录。", "hi": "कनेक्ट करके आप GROM की <a href=\"/terms\" target=\"_blank\" rel=\"noopener\">शर्तों</a> और <a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">गोपनीयता नीति</a> से सहमत होते हैं। कोई ईमेल नहीं, कोई KYC नहीं — सिर्फ़ वॉलेट सिग्नेचर से साइन इन।", "tr": "Bağlanarak GROM'un <a href=\"/terms\" target=\"_blank\" rel=\"noopener\">Şartlar</a> ve <a href=\"/privacy\" target=\"_blank\" rel=\"noopener\">Gizlilik</a> metinlerini kabul edersin. E-posta yok, KYC yok — yalnızca cüzdan imzanla giriş yap."}; Object.keys(F).forEach(function (l) { EXTRA[l] = EXTRA[l] || {}; EXTRA[l].cn_foot_html = F[l]; }); })();
// Merge all language packs into GROM_STR
  ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr'].forEach(function (lng) {
    if (!window.GROM_STR) return;
    if (!window.GROM_STR[lng]) window.GROM_STR[lng] = {};
    if (EXTRA[lng]) Object.assign(window.GROM_STR[lng], EXTRA[lng]);
  });

  window.refreshAuthLoginLabel = refreshAuthLoginLabel;

  refreshAuthLoginLabel();
  if (typeof window.applyI18n === 'function') window.applyI18n();
})();

// Help center (page-help): FAQ with search, grouped topics and support contacts.
// Every language gets every key; a language without its own block falls back to English.
(function () {
  var HC = {};
  HC.en = {
    pg_help_title: 'Help & support',
    hc_sub: 'Answers about swaps, fees, wallets and every GROM product — and how to reach the team.',
    hc_card_wallet_d: 'GROM is non-custodial: no deposits to the exchange, no withdrawal queues. Funds stay in your wallet and every trade is a transaction you sign.',
    hc_card_markets_t: 'Everything from one wallet',
    hc_card_markets_d: 'Swap, futures and spot, predictions, tokenized stocks, card packs and Earn — all from one connected wallet.',
    hc_card_markets_f: 'Swap · Futures · Predict · Stocks · Packs · Earn',
    hc_card_support_d: 'Email us with the product, wallet address, network, UTC time and transaction hash — that helps us answer faster.',
    hc_qa_email: 'Email support', hc_qa_tg_d: 'News channel · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'What to include', hc_qa_contact_d: 'For a fast answer',
    help_faq_title: 'Frequently asked questions',
    hc_search_ph: 'Search: swap, fee, wallet…', hc_cat_all: 'All',
    hc_empty: 'Nothing found. Try another word, or email support.grom@gmail.com.',
    hc_g_start: 'Getting started', hc_g_swap: 'Swap', hc_g_trade: 'Futures & spot', hc_g_predict: 'Predictions',
    hc_g_stocks: 'Stocks', hc_g_packs: 'Gacha packs', hc_g_earn: 'Earn', hc_g_account: 'Portfolio & referrals',
    hc_g_safety: 'Security', hc_g_support: 'Support',
    hc_q_what: 'What is GROM?',
    hc_a_what: 'GROM is a non-custodial DeFi terminal. From your own wallet you can swap tokens across more than 15 networks, trade futures and spot, trade predictions, buy tokenized stocks 24/7, open card packs and deposit into Earn vaults.',
    hc_q_connect: 'How do I connect a wallet?',
    hc_a_connect: 'Tap Connect wallet at the top and pick yours: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) or TronLink (Tron). Any other wallet connects through WalletConnect: scan the QR code with your phone. On a phone, opening grom.exchange in your wallet\'s built-in browser usually works best.',
    hc_q_signin: 'Why does GROM ask me to sign a message?',
    hc_a_signin: 'Signing proves the wallet is yours and signs you in for 24 hours (notifications, referrals, history). It is free, sends no transaction and cannot move your funds. Swaps work without signing in.',
    hc_q_cust: 'Does GROM hold my funds?',
    hc_a_cust: 'No. GROM is non-custodial: there is no deposit to the exchange and no withdrawal queue. Every trade is a transaction you sign in your own wallet, and the tokens arrive at your address. We never see your keys or seed phrase.',
    hc_q_kyc: 'Is KYC required?',
    hc_a_kyc: 'No. There is no sign-up, email or ID: your wallet is your account. Partner services and some countries have their own rules, so certain products may be unavailable in your region.',
    hc_q_funds: 'How do I add funds?',
    hc_a_funds: 'There is no deposit to GROM: you trade from your own wallet. Send crypto to your wallet address from another wallet or an exchange. To copy your address, open the wallet menu at the top of the page. Keep a little of the network\'s coin (ETH, BNB, SOL, POL…) to pay the network fee.',
    hc_q_swap: 'How does a swap work?',
    hc_a_swap: 'Pick the tokens and networks and enter an amount. GROM compares routes from several aggregators and bridges and shows the best quote: what you receive, the fees and the expected time. Check it and confirm in your wallet; the tokens arrive at your address.',
    hc_q_chains: 'Which networks are supported?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin and Tron, plus newer networks such as HyperEVM, Monad, Robinhood Chain, Plasma, X Layer and Arc. You can swap within one network or between networks.',
    hc_q_fee: 'What are the fees?',
    hc_a_fee: 'Swap: a GROM fee of 0.2% on most routes plus the network fee (gas); routes between networks may add a bridge fee. The quote shows every fee before you sign. Earn: 0.2%. Futures and spot: 0.05% on top of the venue\'s trading fee. Predictions and stocks: the fee is shown in the order window.',
    hc_q_slip: 'What is slippage?',
    hc_a_slip: 'Slippage is how far the price may move between the quote and the execution. The default is 0.5% and you can change it with the ⚙ button at the top of the swap panel. If the price moves further, the swap is cancelled instead of filling at a worse rate. Raise it slightly only for volatile or thinly traded tokens.',
    hc_q_time: 'How long does a swap take?',
    hc_a_time: 'Within one network: usually seconds. Between networks: usually 1–5 minutes, longer when a network is busy. Bitcoin routes wait for block confirmations and take longer. The quote shows the expected time.',
    hc_q_approve: 'Why do I confirm two transactions?',
    hc_a_approve: 'On EVM networks the first transaction for a token is usually an approval that lets the swap contract use that token; the second is the swap itself. The approval is needed once per token.',
    hc_q_failed: 'My swap failed or is stuck. What now?',
    hc_a_failed: 'Check the status in Recent swaps in the swap panel or on the History page. A transfer between networks can take longer than the estimate and GROM keeps tracking it, so wait before swapping again. If a route fails, the bridge usually returns the funds to your wallet on the source network, sometimes as a stablecoin. If nothing has arrived after an hour, email us the transaction hash.',
    hc_q_whyfail: 'Why can a swap fail?',
    hc_a_whyfail: 'Usual reasons: the price moved more than your slippage, there is not enough coin for the network fee, the token charges a transfer tax, liquidity is low, or the request was rejected in the wallet. Refresh the quote, check the network fee balance and try again.',
    hc_q_perps: 'How do futures work?',
    hc_a_perps: 'Perpetual futures let you go long or short with leverage on an on-chain order book; the leverage limit depends on the market. Spot pairs trade in the same place. Your margin is USDC in a trading balance linked to your wallet, and only your wallet can withdraw it.',
    hc_q_deposit: 'How do I fund the trading balance?',
    hc_a_deposit: 'Deposit USDC on Arbitrum from $5 on the Futures or Portfolio page. If you hold another token, GROM first swaps it to USDC on Arbitrum. A deposit usually arrives within a minute or two.',
    hc_q_withdraw: 'How do I withdraw?',
    hc_a_withdraw: 'Withdraw from the trading balance to your wallet on Arbitrum, from $2. The venue charges a $1 fee and it usually takes about 5 minutes. Use Transfer on the Portfolio page to move funds between spot and futures.',
    hc_q_liq: 'What is liquidation?',
    hc_a_liq: 'If the price moves against a leveraged position and your margin falls below the required level, the position is closed automatically and you can lose that margin. Lower leverage keeps the liquidation price further away; watch it on the open position.',
    hc_q_pred: 'How do predictions work?',
    hc_a_pred: 'You buy YES or NO shares in an event outcome. The share price, from $0.01 to $0.99, reflects the probability the market gives that outcome. If your outcome happens, each share pays $1; if not, it pays nothing. Orders are real, on Polygon, signed in your EVM wallet; the minimum is $1.',
    hc_q_pusd: 'How do I fund predictions?',
    hc_a_pusd: 'Predictions use pUSD on Polygon. In the order window you can swap any token to pUSD, or convert USDC.e on Polygon to pUSD. Keep a little POL to pay Polygon network fees.',
    hc_q_predsell: 'How do I sell a position or collect winnings?',
    hc_a_predsell: 'Your positions are listed on the Predictions page. Selling before the result and collecting winnings are not available inside GROM yet. The shares are in your own wallet on Polygon, so nothing is lost: you can sell or redeem them in any app that supports these markets.',
    hc_q_stocks: 'What are tokenized stocks?',
    hc_a_stocks: 'Tokens that track the price of a real share or ETF, such as Apple, Tesla, Nvidia or S&P 500 funds. You buy them with crypto on Solana, Ethereum, BNB Chain, Arbitrum, Base and other networks and keep them in your wallet. Tokens are not shares: rights such as voting depend on the token issuer\'s terms.',
    hc_q_stocks247: 'Can I trade at night and on weekends?',
    hc_a_stocks247: 'Yes, 24/7. When the stock exchange is closed, the token price can differ from the last exchange price; the order window shows this difference before you buy.',
    hc_q_stocksregion: 'Who can buy tokenized stocks?',
    hc_a_stocksregion: 'They are not available in every country. Tokenized stocks may be regulated financial instruments where you live, so check your local rules before buying.',
    hc_q_gacha: 'What is Gacha?',
    hc_a_gacha: 'Gacha is packs of real graded collectible cards kept in a vault. You open a pack, get a random card, and it lands in your wallet as an NFT. You can try a free demo opening first. 18+, and it may be unavailable in your country.',
    hc_q_packpay: 'How do I pay for a pack?',
    hc_a_packpay: 'With USDC on Base, Arbitrum or Solana, or USDG on Robinhood Chain; on these networks the partner pays the network fee. From another network, swap to USDC on Base first.',
    hc_q_buyback: 'Can I sell a card back?',
    hc_a_buyback: 'Yes. Within 72 hours of opening you can sell the card back for the buyback share shown on the pack, usually 85–93% of the card\'s value. After 72 hours the card simply stays in your wallet.',
    hc_q_earn: 'What is Earn?',
    hc_a_earn: 'Earn lets you deposit tokens into DeFi vaults (more than 300 to choose from) for variable yield. Deposits go from your wallet straight into the vault; GROM charges 0.2% plus the network fee. Yield is not guaranteed, and vaults carry protocol and asset risks.',
    hc_q_earnwd: 'How do I withdraw from Earn?',
    hc_a_earnwd: 'Open the vault in Earn and choose Withdraw. If a vault does not allow withdrawal through GROM, you will see a link to the vault\'s own app.',
    hc_q_portfolio: 'Where do I see my balances and trades?',
    hc_a_portfolio: 'Portfolio shows your tokens on all networks, the trading balance and connected wallets. History lists swaps, spot, futures, predictions and stocks with filters and CSV export.',
    hc_q_ref: 'How does the referral program work?',
    hc_a_ref: 'Open Referrals to get your link and invite code. A friend counts as your invite when their new wallet connects and signs in through your link within 30 days. Invite tracking works now; rewards and payouts have not launched yet.',
    hc_q_lang: 'How do I change the language?',
    hc_a_lang: 'Use the globe icon in the top bar.',
    hc_q_safe: 'How do I keep my funds safe?',
    hc_a_safe: 'GROM never asks for your seed phrase or private key, and support never messages you first. Before you sign, check that the address bar shows grom.exchange and read what your wallet asks you to confirm. Official links: grom.exchange, X @GromExchange and the Telegram channel @Grom_DeFi.',
    hc_q_scam: 'Someone offers help in a private message. Is it GROM?',
    hc_a_scam: 'No. GROM support answers only from support.grom@gmail.com and never asks you to send funds, share a seed phrase or install anything. Report such messages to us.',
    hc_q_contact: 'How do I reach the team?',
    hc_q_ai: 'Is there an assistant?',
    hc_a_ai: 'Yes. The AI assistant answers questions about GROM in your language. For anything about your own funds or a stuck transaction, email support with the transaction hash.'
  };
  HC.ru = {
    pg_help_title: 'Помощь и поддержка',
    hc_sub: 'Ответы про свопы, комиссии, кошельки и все разделы GROM — и как связаться с командой.',
    hc_card_wallet_d: 'GROM не хранит ваши средства: нет депозитов на биржу и очередей на вывод. Деньги остаются в вашем кошельке, а каждая сделка — это транзакция, которую подписываете вы.',
    hc_card_markets_t: 'Всё с одного кошелька',
    hc_card_markets_d: 'Своп, фьючерсы и спот, прогнозы, токенизированные акции, паки карт и Earn — с одного подключённого кошелька.',
    hc_card_markets_f: 'Своп · Фьючерсы · Прогнозы · Акции · Паки · Earn',
    hc_card_support_d: 'Напишите на почту: продукт, адрес кошелька, сеть, время UTC и хеш транзакции — так мы ответим быстрее.',
    hc_qa_email: 'Написать в поддержку', hc_qa_tg_d: 'Канал новостей · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'Что указать в письме', hc_qa_contact_d: 'Чтобы ответили быстрее',
    help_faq_title: 'Частые вопросы',
    hc_search_ph: 'Поиск: своп, комиссия, кошелёк…', hc_cat_all: 'Все',
    hc_empty: 'Ничего не нашлось. Попробуйте другое слово или напишите на support.grom@gmail.com.',
    hc_g_start: 'С чего начать', hc_g_swap: 'Своп', hc_g_trade: 'Фьючерсы и спот', hc_g_predict: 'Прогнозы',
    hc_g_stocks: 'Акции', hc_g_packs: 'Паки Gacha', hc_g_earn: 'Earn', hc_g_account: 'Портфель и рефералы',
    hc_g_safety: 'Безопасность', hc_g_support: 'Поддержка',
    hc_q_what: 'Что такое GROM?',
    hc_a_what: 'GROM — некастодиальный DeFi-терминал. Прямо из своего кошелька вы меняете токены в более чем 15 сетях, торгуете фьючерсами и спотом, прогнозами, покупаете токенизированные акции 24/7, открываете паки карт и кладёте средства в хранилища Earn.',
    hc_q_connect: 'Как подключить кошелёк?',
    hc_a_connect: 'Нажмите «Подключить кошелёк» вверху и выберите свой: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) или TronLink (Tron). Любой другой кошелёк подключается через WalletConnect: отсканируйте QR-код телефоном. На телефоне удобнее всего открыть grom.exchange во встроенном браузере кошелька.',
    hc_q_signin: 'Зачем GROM просит подписать сообщение?',
    hc_a_signin: 'Подпись подтверждает, что кошелёк ваш, и входит в аккаунт на 24 часа (уведомления, рефералы, история). Она бесплатная, не отправляет транзакцию и не может списать средства. Свопы работают и без входа.',
    hc_q_cust: 'GROM хранит мои деньги?',
    hc_a_cust: 'Нет. GROM некастодиальный: нет депозита на биржу и нет очереди на вывод. Каждая сделка — транзакция, которую вы подписываете в своём кошельке, и токены приходят на ваш адрес. Мы никогда не видим ваши ключи и сид-фразу.',
    hc_q_kyc: 'Нужна ли верификация (KYC)?',
    hc_a_kyc: 'Нет. Не нужны регистрация, почта и документы: кошелёк и есть аккаунт. У партнёрских сервисов и некоторых стран свои правила, поэтому часть продуктов может быть недоступна в вашем регионе.',
    hc_q_funds: 'Как пополнить баланс?',
    hc_a_funds: 'Пополнять GROM не нужно: вы торгуете из своего кошелька. Переведите криптовалюту на адрес кошелька с другого кошелька или биржи. Скопировать адрес можно в меню кошелька вверху страницы. Оставьте немного монеты сети (ETH, BNB, SOL, POL…) на оплату комиссии сети.',
    hc_q_swap: 'Как работает своп?',
    hc_a_swap: 'Выберите токены и сети и введите сумму. GROM сравнивает маршруты нескольких агрегаторов и мостов и показывает лучшую котировку: сколько вы получите, комиссии и примерное время. Проверьте и подтвердите в кошельке — токены придут на ваш адрес.',
    hc_q_chains: 'Какие сети поддерживаются?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin и Tron, а также новые сети: HyperEVM, Monad, Robinhood Chain, Plasma, X Layer и Arc. Менять можно внутри одной сети и между сетями.',
    hc_q_fee: 'Какие комиссии?',
    hc_a_fee: 'Своп: комиссия GROM 0,2% на большинстве маршрутов плюс комиссия сети (газ); на маршрутах между сетями может добавиться комиссия моста. Все комиссии видны в котировке до подписи. Earn: 0,2%. Фьючерсы и спот: 0,05% сверх торговой комиссии площадки. Прогнозы и акции: комиссия показана в окне сделки.',
    hc_q_slip: 'Что такое проскальзывание?',
    hc_a_slip: 'Это на сколько может сдвинуться цена между котировкой и исполнением. По умолчанию 0,5%, изменить можно кнопкой ⚙ в верхней части окна обмена. Если цена уйдёт дальше, своп отменится, а не исполнится по худшему курсу. Повышайте немного и только для волатильных или малоликвидных токенов.',
    hc_q_time: 'Сколько идёт своп?',
    hc_a_time: 'Внутри одной сети — обычно секунды. Между сетями — обычно 1–5 минут, дольше при загрузке сети. Маршруты с Bitcoin ждут подтверждений блоков и идут дольше. Примерное время видно в котировке.',
    hc_q_approve: 'Почему нужно подтвердить две транзакции?',
    hc_a_approve: 'В сетях EVM первая транзакция для токена обычно — разрешение (approve) контракту свопа использовать этот токен, вторая — сам своп. Разрешение нужно один раз на токен.',
    hc_q_failed: 'Своп не прошёл или завис. Что делать?',
    hc_a_failed: 'Посмотрите статус в «Недавних свопах» в окне свопа или на странице «История». Перевод между сетями может идти дольше оценки, GROM продолжает его отслеживать, поэтому подождите, прежде чем менять снова. Если маршрут не сработал, мост обычно возвращает средства на ваш кошелёк в исходной сети, иногда в виде стейблкоина. Если через час ничего не пришло, пришлите нам хеш транзакции на почту.',
    hc_q_whyfail: 'Почему своп может не пройти?',
    hc_a_whyfail: 'Частые причины: цена сдвинулась сильнее проскальзывания, не хватает монеты на комиссию сети, у токена есть налог на перевод, мало ликвидности или запрос отклонён в кошельке. Обновите котировку, проверьте баланс на газ и попробуйте снова.',
    hc_q_perps: 'Как работают фьючерсы?',
    hc_a_perps: 'Бессрочные фьючерсы позволяют открывать лонг или шорт с плечом на ончейн-книге заявок; максимальное плечо зависит от рынка. Спотовые пары торгуются там же. Маржа — это USDC на торговом балансе, привязанном к вашему кошельку, и вывести её может только ваш кошелёк.',
    hc_q_deposit: 'Как пополнить торговый баланс?',
    hc_a_deposit: 'Внесите USDC в сети Arbitrum от $5 на странице «Фьючерсы» или «Портфель». Если у вас другой токен, GROM сначала обменяет его на USDC в Arbitrum. Обычно депозит приходит за минуту-две.',
    hc_q_withdraw: 'Как вывести средства?',
    hc_a_withdraw: 'Выведите с торгового баланса на свой кошелёк в сети Arbitrum, от $2. Площадка берёт $1 комиссии, обычно вывод занимает около 5 минут. Перевести между спотом и фьючерсами можно кнопкой «Перевод» на странице «Портфель».',
    hc_q_liq: 'Что такое ликвидация?',
    hc_a_liq: 'Если цена идёт против позиции с плечом и маржа падает ниже нужного уровня, позиция закрывается автоматически, и эту маржу можно потерять. Чем меньше плечо, тем дальше цена ликвидации; следите за ней в открытой позиции.',
    hc_q_pred: 'Как работают прогнозы?',
    hc_a_pred: 'Вы покупаете доли «Да» или «Нет» на исход события. Цена доли — от $0,01 до $0,99 — отражает вероятность, которую рынок даёт исходу. Если ваш исход сбылся, каждая доля приносит $1, если нет — ничего. Заявки настоящие, в сети Polygon, подписываются в вашем EVM-кошельке; минимум — $1.',
    hc_q_pusd: 'Как пополнить баланс для прогнозов?',
    hc_a_pusd: 'Прогнозы работают на pUSD в сети Polygon. В окне сделки можно обменять любой токен на pUSD или конвертировать USDC.e в Polygon в pUSD. Оставьте немного POL на комиссии сети Polygon.',
    hc_q_predsell: 'Как продать позицию или забрать выигрыш?',
    hc_a_predsell: 'Ваши позиции видны на странице «Прогнозы». Продажа до результата и получение выигрыша внутри GROM пока недоступны. Доли лежат в вашем кошельке в сети Polygon, поэтому ничего не теряется: продать или погасить их можно в любом приложении, которое поддерживает эти рынки.',
    hc_q_stocks: 'Что такое токенизированные акции?',
    hc_a_stocks: 'Токены, которые повторяют цену настоящей акции или ETF: Apple, Tesla, Nvidia, фонды на S&P 500 и другие. Вы покупаете их за криптовалюту в Solana, Ethereum, BNB Chain, Arbitrum, Base и других сетях и храните в своём кошельке. Токен — не акция: права вроде голосования зависят от условий эмитента токена.',
    hc_q_stocks247: 'Можно торговать ночью и в выходные?',
    hc_a_stocks247: 'Да, 24/7. Когда биржа закрыта, цена токена может отличаться от последней биржевой цены; окно сделки показывает эту разницу до покупки.',
    hc_q_stocksregion: 'Кто может покупать токенизированные акции?',
    hc_a_stocksregion: 'Они доступны не во всех странах. Там, где вы живёте, токенизированные акции могут считаться регулируемыми финансовыми инструментами, поэтому проверьте местные правила до покупки.',
    hc_q_gacha: 'Что такое Gacha (гача)?',
    hc_a_gacha: 'Gacha — паки с настоящими грейдированными коллекционными картами, которые хранятся в хранилище. Вы открываете пак, получаете случайную карту, и она приходит в ваш кошелёк как NFT. Сначала можно бесплатно попробовать демо. 18+, в некоторых странах может быть недоступно.',
    hc_q_packpay: 'Как оплатить пак?',
    hc_a_packpay: 'USDC в сетях Base, Arbitrum или Solana либо USDG в Robinhood Chain; в этих сетях комиссию сети платит партнёр. Из другой сети сначала обменяйте токен на USDC в Base.',
    hc_q_buyback: 'Можно продать карту обратно?',
    hc_a_buyback: 'Да. В течение 72 часов после открытия карту можно продать обратно за долю выкупа, указанную на паке, — обычно 85–93% стоимости карты. После 72 часов карта просто остаётся в вашем кошельке.',
    hc_q_earn: 'Что такое Earn?',
    hc_a_earn: 'Earn — вклад токенов в DeFi-хранилища (на выбор более 300) с плавающей доходностью. Средства идут из кошелька прямо в хранилище; GROM берёт 0,2% плюс комиссию сети. Доходность не гарантирована, у хранилищ есть риски протокола и актива.',
    hc_q_earnwd: 'Как вывести из Earn?',
    hc_a_earnwd: 'Откройте хранилище в Earn и нажмите «Вывести». Если хранилище не позволяет вывод через GROM, появится ссылка на его собственное приложение.',
    hc_q_portfolio: 'Где мои балансы и сделки?',
    hc_a_portfolio: 'В «Портфеле» — токены во всех сетях, торговый баланс и подключённые кошельки. В «Истории» — свопы, спот, фьючерсы, прогнозы и акции с фильтрами и выгрузкой в CSV.',
    hc_q_ref: 'Как работает реферальная программа?',
    hc_a_ref: 'Откройте «Рефералы» — там ваша ссылка и код приглашения. Друг засчитывается, когда его новый кошелёк подключается и входит по вашей ссылке в течение 30 дней. Учёт приглашений уже работает, а награды и выплаты пока не запущены.',
    hc_q_lang: 'Как сменить язык?',
    hc_a_lang: 'Нажмите на значок глобуса в верхней панели.',
    hc_q_safe: 'Как сохранить средства в безопасности?',
    hc_a_safe: 'GROM никогда не спрашивает сид-фразу или приватный ключ, а поддержка никогда не пишет первой. Перед подписью проверьте, что в адресной строке grom.exchange, и прочитайте, что кошелёк просит подтвердить. Официальные ссылки: grom.exchange, X @GromExchange и Telegram-канал @Grom_DeFi.',
    hc_q_scam: 'Мне пишут в личку и предлагают помощь. Это GROM?',
    hc_a_scam: 'Нет. Поддержка GROM отвечает только с support.grom@gmail.com и никогда не просит перевести средства, прислать сид-фразу или что-то установить. Сообщите нам о таких сообщениях.',
    hc_q_contact: 'Как связаться с командой?',
    hc_q_ai: 'Есть ли ассистент?',
    hc_a_ai: 'Да. ИИ-ассистент отвечает на вопросы о GROM на вашем языке. По вопросам о ваших средствах или зависшей транзакции пишите в поддержку с хешем транзакции.'
  };
  HC.es = {
    pg_help_title: 'Ayuda y soporte',
    hc_sub: 'Respuestas sobre swaps, comisiones, wallets y todos los productos de GROM, y cómo contactar al equipo.',
    hc_card_wallet_d: 'GROM no custodia fondos: sin depósitos en el exchange ni colas de retiro. Los fondos siguen en tu wallet y cada operación es una transacción que firmas tú.',
    hc_card_markets_t: 'Todo desde una wallet',
    hc_card_markets_d: 'Swap, futuros y spot, predicciones, acciones tokenizadas, packs de cartas y Earn, todo desde una wallet conectada.',
    hc_card_markets_f: 'Swap · Futuros · Predicciones · Acciones · Packs · Earn',
    hc_card_support_d: 'Escríbenos por email con el producto, la dirección de la wallet, la red, la hora UTC y el hash de la transacción: así respondemos más rápido.',
    hc_qa_email: 'Escribir a soporte', hc_qa_tg_d: 'Canal de noticias · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'Qué incluir', hc_qa_contact_d: 'Para una respuesta rápida',
    help_faq_title: 'Preguntas frecuentes',
    hc_search_ph: 'Buscar: swap, comisión, wallet…', hc_cat_all: 'Todo',
    hc_empty: 'No hay resultados. Prueba otra palabra o escribe a support.grom@gmail.com.',
    hc_g_start: 'Primeros pasos', hc_g_swap: 'Swap', hc_g_trade: 'Futuros y spot', hc_g_predict: 'Predicciones',
    hc_g_stocks: 'Acciones', hc_g_packs: 'Packs Gacha', hc_g_earn: 'Earn', hc_g_account: 'Portafolio y referidos',
    hc_g_safety: 'Seguridad', hc_g_support: 'Soporte',
    hc_q_what: '¿Qué es GROM?',
    hc_a_what: 'GROM es una terminal DeFi sin custodia. Desde tu propia wallet puedes hacer swaps en más de 15 redes, operar futuros y spot, operar predicciones, comprar acciones tokenizadas 24/7, abrir packs de cartas y depositar en vaults de Earn.',
    hc_q_connect: '¿Cómo conecto una wallet?',
    hc_a_connect: 'Pulsa Conectar wallet arriba y elige la tuya: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) o TronLink (Tron). Cualquier otra wallet se conecta con WalletConnect: escanea el código QR con el teléfono. En el móvil suele funcionar mejor abrir grom.exchange en el navegador integrado de tu wallet.',
    hc_q_signin: '¿Por qué GROM me pide firmar un mensaje?',
    hc_a_signin: 'La firma demuestra que la wallet es tuya e inicia sesión durante 24 horas (notificaciones, referidos, historial). Es gratis, no envía ninguna transacción y no puede mover tus fondos. Los swaps funcionan sin iniciar sesión.',
    hc_q_cust: '¿GROM guarda mis fondos?',
    hc_a_cust: 'No. GROM es sin custodia: no hay depósito en el exchange ni cola de retiro. Cada operación es una transacción que firmas en tu wallet y los tokens llegan a tu dirección. Nunca vemos tus claves ni tu frase semilla.',
    hc_q_kyc: '¿Hace falta KYC?',
    hc_a_kyc: 'No. No hay registro, email ni documentos: tu wallet es tu cuenta. Los servicios asociados y algunos países tienen sus propias reglas, así que ciertos productos pueden no estar disponibles en tu región.',
    hc_q_funds: '¿Cómo añado fondos?',
    hc_a_funds: 'No hay depósito en GROM: operas desde tu wallet. Envía cripto a la dirección de tu wallet desde otra wallet o un exchange. Para copiar tu dirección, abre el menú de la wallet arriba en la página. Deja un poco de la moneda de la red (ETH, BNB, SOL, POL…) para pagar la comisión de red.',
    hc_q_swap: '¿Cómo funciona un swap?',
    hc_a_swap: 'Elige los tokens y las redes e introduce un importe. GROM compara rutas de varios agregadores y puentes y muestra la mejor cotización: lo que recibes, las comisiones y el tiempo estimado. Revísala y confirma en tu wallet; los tokens llegan a tu dirección.',
    hc_q_chains: '¿Qué redes se admiten?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin y Tron, además de redes nuevas como HyperEVM, Monad, Robinhood Chain, Plasma, X Layer y Arc. Puedes hacer swaps dentro de una red o entre redes.',
    hc_q_fee: '¿Cuáles son las comisiones?',
    hc_a_fee: 'Swap: comisión de GROM del 0,2% en la mayoría de rutas más la comisión de red (gas); las rutas entre redes pueden añadir una comisión de puente. La cotización muestra todas las comisiones antes de firmar. Earn: 0,2%. Futuros y spot: 0,05% además de la comisión de la plataforma. Predicciones y acciones: la comisión se muestra en la ventana de la orden.',
    hc_q_slip: '¿Qué es el slippage?',
    hc_a_slip: 'Es cuánto puede moverse el precio entre la cotización y la ejecución. Por defecto es 0,5% y puedes cambiarlo con el botón ⚙ en la parte superior del panel de swap. Si el precio se mueve más, el swap se cancela en lugar de ejecutarse a un precio peor. Súbelo un poco solo para tokens volátiles o con poca liquidez.',
    hc_q_time: '¿Cuánto tarda un swap?',
    hc_a_time: 'En una misma red: normalmente segundos. Entre redes: normalmente 1–5 minutos, más si la red está congestionada. Las rutas con Bitcoin esperan confirmaciones de bloque y tardan más. La cotización muestra el tiempo estimado.',
    hc_q_approve: '¿Por qué confirmo dos transacciones?',
    hc_a_approve: 'En redes EVM, la primera transacción de un token suele ser una aprobación que permite al contrato de swap usar ese token; la segunda es el swap. La aprobación se necesita una vez por token.',
    hc_q_failed: 'Mi swap falló o está atascado. ¿Qué hago?',
    hc_a_failed: 'Revisa el estado en Swaps recientes del panel de swap o en la página Historial. Una transferencia entre redes puede tardar más de lo estimado y GROM sigue rastreándola, así que espera antes de repetir. Si una ruta falla, el puente suele devolver los fondos a tu wallet en la red de origen, a veces como stablecoin. Si en una hora no ha llegado nada, envíanos el hash de la transacción por email.',
    hc_q_whyfail: '¿Por qué puede fallar un swap?',
    hc_a_whyfail: 'Motivos habituales: el precio se movió más que tu slippage, no hay suficiente moneda para la comisión de red, el token cobra un impuesto de transferencia, hay poca liquidez o la solicitud se rechazó en la wallet. Actualiza la cotización, revisa el saldo para gas y vuelve a intentarlo.',
    hc_q_perps: '¿Cómo funcionan los futuros?',
    hc_a_perps: 'Los futuros perpetuos permiten ir en largo o en corto con apalancamiento en un libro de órdenes on-chain; el límite de apalancamiento depende del mercado. Los pares spot se operan en el mismo lugar. Tu margen es USDC en un saldo de trading vinculado a tu wallet y solo tu wallet puede retirarlo.',
    hc_q_deposit: '¿Cómo deposito en el saldo de trading?',
    hc_a_deposit: 'Deposita USDC en Arbitrum desde $5 en la página Futuros o Portafolio. Si tienes otro token, GROM primero lo cambia a USDC en Arbitrum. El depósito suele llegar en uno o dos minutos.',
    hc_q_withdraw: '¿Cómo retiro?',
    hc_a_withdraw: 'Retira del saldo de trading a tu wallet en Arbitrum, desde $2. La plataforma cobra $1 y suele tardar unos 5 minutos. Usa Transferir en la página Portafolio para mover fondos entre spot y futuros.',
    hc_q_liq: '¿Qué es la liquidación?',
    hc_a_liq: 'Si el precio va en contra de una posición apalancada y tu margen cae por debajo del nivel requerido, la posición se cierra automáticamente y puedes perder ese margen. Con menos apalancamiento el precio de liquidación queda más lejos; vigílalo en la posición abierta.',
    hc_q_pred: '¿Cómo funcionan las predicciones?',
    hc_a_pred: 'Compras participaciones SÍ o NO sobre el resultado de un evento. El precio, de $0,01 a $0,99, refleja la probabilidad que el mercado da a ese resultado. Si tu resultado ocurre, cada participación paga $1; si no, no paga nada. Las órdenes son reales, en Polygon, firmadas en tu wallet EVM; el mínimo es $1.',
    hc_q_pusd: '¿Cómo fondeo las predicciones?',
    hc_a_pusd: 'Las predicciones usan pUSD en Polygon. En la ventana de la orden puedes cambiar cualquier token a pUSD o convertir USDC.e de Polygon a pUSD. Deja un poco de POL para las comisiones de red de Polygon.',
    hc_q_predsell: '¿Cómo vendo una posición o cobro las ganancias?',
    hc_a_predsell: 'Tus posiciones aparecen en la página Predicciones. Vender antes del resultado y cobrar ganancias todavía no está disponible dentro de GROM. Las participaciones están en tu propia wallet en Polygon, así que no se pierde nada: puedes venderlas o canjearlas en cualquier app que admita estos mercados.',
    hc_q_stocks: '¿Qué son las acciones tokenizadas?',
    hc_a_stocks: 'Tokens que siguen el precio de una acción o ETF real, como Apple, Tesla, Nvidia o fondos del S&P 500. Los compras con cripto en Solana, Ethereum, BNB Chain, Arbitrum, Base y otras redes y los guardas en tu wallet. Un token no es una acción: derechos como el voto dependen de las condiciones del emisor del token.',
    hc_q_stocks247: '¿Puedo operar de noche y los fines de semana?',
    hc_a_stocks247: 'Sí, 24/7. Cuando la bolsa está cerrada, el precio del token puede diferir del último precio de la bolsa; la ventana de la orden muestra esa diferencia antes de comprar.',
    hc_q_stocksregion: '¿Quién puede comprar acciones tokenizadas?',
    hc_a_stocksregion: 'No están disponibles en todos los países. Pueden ser instrumentos financieros regulados donde vives, así que revisa las normas locales antes de comprar.',
    hc_q_gacha: '¿Qué es Gacha?',
    hc_a_gacha: 'Gacha son packs de cartas coleccionables reales y graduadas guardadas en una bóveda. Abres un pack, recibes una carta al azar y llega a tu wallet como NFT. Primero puedes probar una apertura demo gratis. Solo +18 y puede no estar disponible en tu país.',
    hc_q_packpay: '¿Cómo pago un pack?',
    hc_a_packpay: 'Con USDC en Base, Arbitrum o Solana, o USDG en Robinhood Chain; en esas redes el socio paga la comisión de red. Desde otra red, cambia primero a USDC en Base.',
    hc_q_buyback: '¿Puedo revender una carta?',
    hc_a_buyback: 'Sí. Durante las 72 horas posteriores a la apertura puedes revender la carta por el porcentaje de recompra indicado en el pack, normalmente un 85–93% del valor de la carta. Después de 72 horas la carta se queda en tu wallet.',
    hc_q_earn: '¿Qué es Earn?',
    hc_a_earn: 'Earn permite depositar tokens en vaults DeFi (más de 300 para elegir) con rendimiento variable. Los fondos van de tu wallet directamente al vault; GROM cobra 0,2% más la comisión de red. El rendimiento no está garantizado y los vaults tienen riesgos de protocolo y de activo.',
    hc_q_earnwd: '¿Cómo retiro de Earn?',
    hc_a_earnwd: 'Abre el vault en Earn y elige Retirar. Si un vault no permite retirar a través de GROM, verás un enlace a la app del propio vault.',
    hc_q_portfolio: '¿Dónde veo mis saldos y operaciones?',
    hc_a_portfolio: 'Portafolio muestra tus tokens en todas las redes, el saldo de trading y las wallets conectadas. Historial lista swaps, spot, futuros, predicciones y acciones con filtros y exportación CSV.',
    hc_q_ref: '¿Cómo funciona el programa de referidos?',
    hc_a_ref: 'Abre Referidos para obtener tu enlace y código de invitación. Un amigo cuenta como invitación cuando su wallet nueva se conecta e inicia sesión con tu enlace en un plazo de 30 días. El seguimiento ya funciona; las recompensas y los pagos aún no se han lanzado.',
    hc_q_lang: '¿Cómo cambio el idioma?',
    hc_a_lang: 'Usa el icono del globo en la barra superior.',
    hc_q_safe: '¿Cómo mantengo mis fondos seguros?',
    hc_a_safe: 'GROM nunca pide tu frase semilla ni tu clave privada, y soporte nunca te escribe primero. Antes de firmar, comprueba que la barra de direcciones muestra grom.exchange y lee lo que tu wallet te pide confirmar. Enlaces oficiales: grom.exchange, X @GromExchange y el canal de Telegram @Grom_DeFi.',
    hc_q_scam: 'Alguien me ofrece ayuda por mensaje privado. ¿Es GROM?',
    hc_a_scam: 'No. El soporte de GROM solo responde desde support.grom@gmail.com y nunca pide enviar fondos, compartir la frase semilla ni instalar nada. Avísanos de esos mensajes.',
    hc_q_contact: '¿Cómo contacto al equipo?',
    hc_q_ai: '¿Hay un asistente?',
    hc_a_ai: 'Sí. El asistente de IA responde preguntas sobre GROM en tu idioma. Para temas de tus fondos o una transacción atascada, escribe a soporte con el hash de la transacción.'
  };
  HC.tr = {
    pg_help_title: 'Yardım ve destek',
    hc_sub: 'Swap, ücretler, cüzdanlar ve tüm GROM ürünleri hakkında yanıtlar, ve ekibe nasıl ulaşılır.',
    hc_card_wallet_d: 'GROM varlıklarını saklamaz: borsaya yatırma yok, çekim kuyruğu yok. Fonlar cüzdanında kalır ve her işlem senin imzaladığın bir işlemdir.',
    hc_card_markets_t: 'Her şey tek cüzdandan',
    hc_card_markets_d: 'Swap, vadeli ve spot, tahminler, tokenize hisseler, kart paketleri ve Earn — hepsi tek bağlı cüzdandan.',
    hc_card_markets_f: 'Swap · Vadeli · Tahmin · Hisseler · Paketler · Earn',
    hc_card_support_d: 'Bize e-posta ile ürünü, cüzdan adresini, ağı, UTC saatini ve işlem hash\'ini yaz — böylece daha hızlı yanıtlarız.',
    hc_qa_email: 'Desteğe yaz', hc_qa_tg_d: 'Haber kanalı · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'Neler eklenmeli', hc_qa_contact_d: 'Hızlı yanıt için',
    help_faq_title: 'Sık sorulan sorular',
    hc_search_ph: 'Ara: swap, ücret, cüzdan…', hc_cat_all: 'Tümü',
    hc_empty: 'Sonuç bulunamadı. Başka bir kelime dene veya support.grom@gmail.com adresine yaz.',
    hc_g_start: 'Başlarken', hc_g_swap: 'Swap', hc_g_trade: 'Vadeli ve spot', hc_g_predict: 'Tahminler',
    hc_g_stocks: 'Hisseler', hc_g_packs: 'Gacha paketleri', hc_g_earn: 'Earn', hc_g_account: 'Portföy ve davetler',
    hc_g_safety: 'Güvenlik', hc_g_support: 'Destek',
    hc_q_what: 'GROM nedir?',
    hc_a_what: 'GROM, saklama yapmayan bir DeFi terminalidir. Kendi cüzdanından 15\'ten fazla ağda token takası yapabilir, vadeli ve spot işlem yapabilir, tahmin alıp satabilir, 7/24 tokenize hisse alabilir, kart paketi açabilir ve Earn kasalarına yatırabilirsin.',
    hc_q_connect: 'Cüzdanı nasıl bağlarım?',
    hc_a_connect: 'Üstteki Cüzdan bağla düğmesine bas ve cüzdanını seç: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) veya TronLink (Tron). Diğer cüzdanlar WalletConnect ile bağlanır: QR kodu telefonla tara. Telefonda grom.exchange\'i cüzdanının dahili tarayıcısında açmak genelde en iyi sonucu verir.',
    hc_q_signin: 'GROM neden mesaj imzalamamı istiyor?',
    hc_a_signin: 'İmza, cüzdanın sana ait olduğunu kanıtlar ve 24 saat oturum açar (bildirimler, davetler, geçmiş). Ücretsizdir, işlem göndermez ve fonlarını hareket ettiremez. Swap\'lar oturum açmadan da çalışır.',
    hc_q_cust: 'GROM fonlarımı tutuyor mu?',
    hc_a_cust: 'Hayır. GROM saklama yapmaz: borsaya yatırma ve çekim kuyruğu yoktur. Her işlem kendi cüzdanında imzaladığın bir işlemdir ve tokenlar adresine gelir. Anahtarlarını veya kurtarma ifadeni asla görmeyiz.',
    hc_q_kyc: 'KYC gerekli mi?',
    hc_a_kyc: 'Hayır. Kayıt, e-posta veya kimlik yok: cüzdanın senin hesabındır. İş ortağı hizmetlerinin ve bazı ülkelerin kendi kuralları vardır, bu yüzden bazı ürünler bölgende kullanılamayabilir.',
    hc_q_funds: 'Nasıl bakiye eklerim?',
    hc_a_funds: 'GROM\'a yatırma yoktur: kendi cüzdanından işlem yaparsın. Başka bir cüzdandan veya borsadan cüzdan adresine kripto gönder. Adresini kopyalamak için sayfanın üstündeki cüzdan menüsünü aç. Ağ ücreti için ağın coin\'inden (ETH, BNB, SOL, POL…) biraz tut.',
    hc_q_swap: 'Swap nasıl çalışır?',
    hc_a_swap: 'Tokenları ve ağları seç, tutarı gir. GROM birkaç toplayıcı ve köprünün rotalarını karşılaştırır ve en iyi teklifi gösterir: ne alacağın, ücretler ve tahmini süre. Kontrol et ve cüzdanında onayla; tokenlar adresine gelir.',
    hc_q_chains: 'Hangi ağlar destekleniyor?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin ve Tron, ayrıca HyperEVM, Monad, Robinhood Chain, Plasma, X Layer ve Arc gibi yeni ağlar. Tek bir ağ içinde veya ağlar arasında swap yapabilirsin.',
    hc_q_fee: 'Ücretler nelerdir?',
    hc_a_fee: 'Swap: çoğu rotada %0,2 GROM ücreti artı ağ ücreti (gas); ağlar arası rotalarda köprü ücreti eklenebilir. Teklif, imzalamadan önce tüm ücretleri gösterir. Earn: %0,2. Vadeli ve spot: platformun işlem ücretine ek %0,05. Tahminler ve hisseler: ücret emir penceresinde gösterilir.',
    hc_q_slip: 'Kayma (slippage) nedir?',
    hc_a_slip: 'Fiyatın teklif ile gerçekleşme arasında ne kadar oynayabileceğidir. Varsayılan %0,5\'tir ve swap panelinin üstündeki ⚙ düğmesiyle değiştirebilirsin. Fiyat daha fazla oynarsa swap daha kötü kurdan gerçekleşmek yerine iptal edilir. Sadece oynak veya düşük likiditeli tokenlar için biraz artır.',
    hc_q_time: 'Swap ne kadar sürer?',
    hc_a_time: 'Aynı ağda: genelde saniyeler. Ağlar arasında: genelde 1–5 dakika, ağ yoğunsa daha uzun. Bitcoin rotaları blok onaylarını bekler ve daha uzun sürer. Teklif tahmini süreyi gösterir.',
    hc_q_approve: 'Neden iki işlem onaylıyorum?',
    hc_a_approve: 'EVM ağlarında bir token için ilk işlem genelde swap sözleşmesinin o tokenı kullanmasına izin veren onaydır; ikincisi swap\'ın kendisidir. Onay her token için bir kez gerekir.',
    hc_q_failed: 'Swap\'ım başarısız oldu veya takıldı. Ne yapmalıyım?',
    hc_a_failed: 'Durumu swap panelindeki Son swap\'lar bölümünde veya Geçmiş sayfasında kontrol et. Ağlar arası bir transfer tahminden uzun sürebilir ve GROM onu izlemeye devam eder; tekrar denemeden önce bekle. Bir rota başarısız olursa köprü genelde fonları kaynak ağdaki cüzdanına, bazen stablecoin olarak, iade eder. Bir saat içinde hiçbir şey gelmezse bize işlem hash\'ini e-posta ile gönder.',
    hc_q_whyfail: 'Swap neden başarısız olabilir?',
    hc_a_whyfail: 'Yaygın nedenler: fiyat kayma ayarından fazla oynadı, ağ ücreti için yeterli coin yok, token transfer vergisi alıyor, likidite düşük veya istek cüzdanda reddedildi. Teklifi yenile, gas bakiyeni kontrol et ve tekrar dene.',
    hc_q_perps: 'Vadeli işlemler nasıl çalışır?',
    hc_a_perps: 'Süresiz vadeli işlemler, zincir üstü bir emir defterinde kaldıraçla long veya short açmanı sağlar; kaldıraç sınırı piyasaya bağlıdır. Spot pariteler de aynı yerde işlem görür. Teminatın, cüzdanına bağlı bir işlem bakiyesindeki USDC\'dir ve onu yalnızca cüzdanın çekebilir.',
    hc_q_deposit: 'İşlem bakiyesine nasıl para yatırırım?',
    hc_a_deposit: 'Vadeli veya Portföy sayfasından Arbitrum üzerinde en az $5 USDC yatır. Başka bir tokenın varsa GROM önce onu Arbitrum\'da USDC\'ye çevirir. Yatırma genelde bir iki dakikada ulaşır.',
    hc_q_withdraw: 'Nasıl çekerim?',
    hc_a_withdraw: 'İşlem bakiyesinden Arbitrum\'daki cüzdanına en az $2 çek. Platform $1 ücret alır ve genelde yaklaşık 5 dakika sürer. Spot ile vadeli arasında fon taşımak için Portföy sayfasındaki Transfer\'i kullan.',
    hc_q_liq: 'Likidasyon nedir?',
    hc_a_liq: 'Fiyat kaldıraçlı pozisyonun aleyhine gider ve teminatın gerekli seviyenin altına düşerse pozisyon otomatik kapanır ve o teminatı kaybedebilirsin. Daha düşük kaldıraç likidasyon fiyatını uzak tutar; açık pozisyonda bunu takip et.',
    hc_q_pred: 'Tahminler nasıl çalışır?',
    hc_a_pred: 'Bir olayın sonucuna EVET veya HAYIR payı alırsın. $0,01–$0,99 arasındaki pay fiyatı, piyasanın o sonuca verdiği olasılığı yansıtır. Sonucun gerçekleşirse her pay $1 öder, gerçekleşmezse hiçbir şey ödemez. Emirler gerçektir, Polygon üzerindedir ve EVM cüzdanında imzalanır; en az $1.',
    hc_q_pusd: 'Tahminler için nasıl bakiye eklerim?',
    hc_a_pusd: 'Tahminler Polygon üzerinde pUSD kullanır. Emir penceresinde herhangi bir tokenı pUSD\'ye çevirebilir veya Polygon\'daki USDC.e\'yi pUSD\'ye dönüştürebilirsin. Polygon ağ ücretleri için biraz POL tut.',
    hc_q_predsell: 'Pozisyonu nasıl satarım veya kazancı nasıl alırım?',
    hc_a_predsell: 'Pozisyonların Tahminler sayfasında listelenir. Sonuçtan önce satış ve kazancı tahsil etme GROM içinde henüz yok. Paylar Polygon\'daki kendi cüzdanındadır, yani hiçbir şey kaybolmaz: bu piyasaları destekleyen herhangi bir uygulamada satabilir veya bozdurabilirsin.',
    hc_q_stocks: 'Tokenize hisseler nedir?',
    hc_a_stocks: 'Apple, Tesla, Nvidia veya S&P 500 fonları gibi gerçek bir hissenin ya da ETF\'nin fiyatını izleyen tokenlar. Solana, Ethereum, BNB Chain, Arbitrum, Base ve diğer ağlarda kriptoyla alır, cüzdanında tutarsın. Token hisse değildir: oy gibi haklar token ihraççısının koşullarına bağlıdır.',
    hc_q_stocks247: 'Gece ve hafta sonu işlem yapabilir miyim?',
    hc_a_stocks247: 'Evet, 7/24. Borsa kapalıyken token fiyatı son borsa fiyatından farklı olabilir; emir penceresi bu farkı satın almadan önce gösterir.',
    hc_q_stocksregion: 'Tokenize hisseleri kimler alabilir?',
    hc_a_stocksregion: 'Her ülkede kullanılamazlar. Yaşadığın yerde düzenlenmiş finansal araç sayılabilirler, bu yüzden almadan önce yerel kuralları kontrol et.',
    hc_q_gacha: 'Gacha nedir?',
    hc_a_gacha: 'Gacha, bir kasada saklanan gerçek, derecelendirilmiş koleksiyon kartlarından oluşan paketlerdir. Bir paket açarsın, rastgele bir kart alırsın ve kart cüzdanına NFT olarak gelir. Önce ücretsiz demo açılışı deneyebilirsin. 18+ ve ülkende kullanılamayabilir.',
    hc_q_packpay: 'Paketi nasıl öderim?',
    hc_a_packpay: 'Base, Arbitrum veya Solana\'da USDC ya da Robinhood Chain\'de USDG ile; bu ağlarda ağ ücretini iş ortağı öder. Başka bir ağdan önce Base\'de USDC\'ye swap yap.',
    hc_q_buyback: 'Kartı geri satabilir miyim?',
    hc_a_buyback: 'Evet. Açılıştan sonraki 72 saat içinde kartı pakette gösterilen geri alım oranıyla, genelde kart değerinin %85–93\'ü kadar, geri satabilirsin. 72 saatten sonra kart cüzdanında kalır.',
    hc_q_earn: 'Earn nedir?',
    hc_a_earn: 'Earn, tokenlarını değişken getiri için DeFi kasalarına (300\'den fazla seçenek) yatırmanı sağlar. Fonlar cüzdanından doğrudan kasaya gider; GROM %0,2 artı ağ ücreti alır. Getiri garanti değildir ve kasaların protokol ve varlık riskleri vardır.',
    hc_q_earnwd: 'Earn\'den nasıl çekerim?',
    hc_a_earnwd: 'Earn\'de kasayı aç ve Çek\'i seç. Bir kasa GROM üzerinden çekime izin vermiyorsa kasanın kendi uygulamasına bir bağlantı görürsün.',
    hc_q_portfolio: 'Bakiyelerimi ve işlemlerimi nerede görürüm?',
    hc_a_portfolio: 'Portföy, tüm ağlardaki tokenlarını, işlem bakiyesini ve bağlı cüzdanları gösterir. Geçmiş; swap, spot, vadeli, tahmin ve hisse işlemlerini filtreler ve CSV dışa aktarma ile listeler.',
    hc_q_ref: 'Davet programı nasıl çalışır?',
    hc_a_ref: 'Bağlantını ve davet kodunu almak için Davetler\'i aç. Arkadaşının yeni cüzdanı 30 gün içinde senin bağlantınla bağlanıp oturum açtığında davet sayılır. Davet takibi şimdi çalışıyor; ödüller ve ödemeler henüz başlamadı.',
    hc_q_lang: 'Dili nasıl değiştiririm?',
    hc_a_lang: 'Üst çubuktaki küre simgesini kullan.',
    hc_q_safe: 'Fonlarımı nasıl güvende tutarım?',
    hc_a_safe: 'GROM kurtarma ifadeni veya özel anahtarını asla istemez ve destek sana asla ilk yazmaz. İmzalamadan önce adres çubuğunda grom.exchange yazdığını kontrol et ve cüzdanının onaylamanı istediği şeyi oku. Resmi bağlantılar: grom.exchange, X @GromExchange ve Telegram kanalı @Grom_DeFi.',
    hc_q_scam: 'Biri özel mesajla yardım teklif ediyor. Bu GROM mu?',
    hc_a_scam: 'Hayır. GROM desteği yalnızca support.grom@gmail.com adresinden yanıt verir ve asla fon göndermeni, kurtarma ifadeni paylaşmanı veya bir şey yüklemeni istemez. Bu tür mesajları bize bildir.',
    hc_q_contact: 'Ekibe nasıl ulaşırım?',
    hc_q_ai: 'Bir asistan var mı?',
    hc_a_ai: 'Evet. Yapay zekâ asistanı GROM hakkındaki soruları senin dilinde yanıtlar. Kendi fonların veya takılan bir işlem için işlem hash\'iyle desteğe yaz.'
  };
  HC.zh = {
    pg_help_title: '帮助与支持',
    hc_sub: '关于兑换、手续费、钱包和 GROM 各项产品的解答，以及如何联系团队。',
    hc_card_wallet_d: 'GROM 不托管资金：无需充值到交易所，也没有提现排队。资金始终在你的钱包里，每笔交易都由你签名。',
    hc_card_markets_t: '一个钱包搞定一切',
    hc_card_markets_d: '兑换、合约与现货、预测、代币化股票、卡包和 Earn——全部通过一个已连接的钱包完成。',
    hc_card_markets_f: '兑换 · 合约 · 预测 · 股票 · 卡包 · Earn',
    hc_card_support_d: '发邮件时请写明产品、钱包地址、网络、UTC 时间和交易哈希，这样我们能更快回复。',
    hc_qa_email: '联系客服', hc_qa_tg_d: '新闻频道 · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: '需要提供什么', hc_qa_contact_d: '加快回复',
    help_faq_title: '常见问题',
    hc_search_ph: '搜索：兑换、手续费、钱包…', hc_cat_all: '全部',
    hc_empty: '没有找到结果。换个词试试，或发邮件至 support.grom@gmail.com。',
    hc_g_start: '入门', hc_g_swap: '兑换', hc_g_trade: '合约与现货', hc_g_predict: '预测',
    hc_g_stocks: '股票', hc_g_packs: 'Gacha 卡包', hc_g_earn: 'Earn', hc_g_account: '资产与邀请',
    hc_g_safety: '安全', hc_g_support: '支持',
    hc_q_what: 'GROM 是什么？',
    hc_a_what: 'GROM 是非托管 DeFi 终端。你可以直接用自己的钱包在 15 个以上的网络间兑换代币，交易合约和现货，参与预测，全天候购买代币化股票，开卡包，并存入 Earn 金库。',
    hc_q_connect: '如何连接钱包？',
    hc_a_connect: '点击顶部的「连接钱包」并选择你的钱包：MetaMask、Trust Wallet、Binance Web3 Wallet、OKX Wallet、Coinbase Wallet、Phantom（Solana）或 TronLink（Tron）。其他钱包可通过 WalletConnect 连接：用手机扫描二维码。在手机上，用钱包内置浏览器打开 grom.exchange 通常最顺畅。',
    hc_q_signin: '为什么 GROM 要我签名一条消息？',
    hc_a_signin: '签名用于证明钱包属于你，并登录 24 小时（通知、邀请、历史记录）。签名免费，不会发送交易，也无法动用你的资金。不登录也可以兑换。',
    hc_q_cust: 'GROM 会保管我的资金吗？',
    hc_a_cust: '不会。GROM 是非托管的：没有交易所充值，也没有提现排队。每笔交易都是你在自己钱包中签名的交易，代币直接到你的地址。我们永远看不到你的私钥或助记词。',
    hc_q_kyc: '需要 KYC 吗？',
    hc_a_kyc: '不需要。无需注册、邮箱或证件：你的钱包就是你的账户。合作服务和部分国家有自己的规定，因此某些产品在你所在地区可能不可用。',
    hc_q_funds: '如何充值？',
    hc_a_funds: 'GROM 无需充值：你直接用自己的钱包交易。从其他钱包或交易所把加密资产转到你的钱包地址。点击页面顶部的钱包菜单即可复制地址。请保留少量该网络的原生币（ETH、BNB、SOL、POL…）用于支付网络费。',
    hc_q_swap: '兑换如何进行？',
    hc_a_swap: '选择代币和网络并输入数量。GROM 会比较多个聚合器和跨链桥的路线，展示最佳报价：你将收到多少、各项费用和预计时间。确认无误后在钱包中确认，代币会到你的地址。',
    hc_q_chains: '支持哪些网络？',
    hc_a_chains: 'Ethereum、BNB Chain、Arbitrum、Base、Optimism、Polygon、Avalanche、Linea、Solana、Bitcoin 和 Tron，以及 HyperEVM、Monad、Robinhood Chain、Plasma、X Layer 和 Arc 等新网络。可以在同一网络内或跨网络兑换。',
    hc_q_fee: '手续费是多少？',
    hc_a_fee: '兑换：大多数路线收取 0.2% 的 GROM 手续费，另加网络费（gas）；跨网络路线可能另有跨链桥费用。签名前报价会显示全部费用。Earn：0.2%。合约和现货：在平台交易费之外加收 0.05%。预测和股票：费用显示在下单窗口中。',
    hc_q_slip: '什么是滑点？',
    hc_a_slip: '滑点是报价与成交之间价格可能变动的幅度。默认 0.5%，可通过兑换面板顶部的 ⚙ 按钮修改。如果价格变动超过该幅度，兑换会被取消，而不是以更差的价格成交。仅在交易波动大或流动性低的代币时适当调高。',
    hc_q_time: '兑换需要多长时间？',
    hc_a_time: '同一网络内：通常几秒。跨网络：通常 1–5 分钟，网络拥堵时更久。比特币路线需要等待区块确认，耗时更长。报价中会显示预计时间。',
    hc_q_approve: '为什么要确认两笔交易？',
    hc_a_approve: '在 EVM 网络上，某个代币的第一笔交易通常是授权，允许兑换合约使用该代币；第二笔才是兑换本身。每个代币只需授权一次。',
    hc_q_failed: '兑换失败或卡住了怎么办？',
    hc_a_failed: '在兑换面板的「最近兑换」或「历史」页面查看状态。跨网络转账可能比预计更久，GROM 会持续跟踪，请先等待再重新兑换。如果路线失败，跨链桥通常会把资金退回你在源网络的钱包，有时以稳定币形式退回。如果一小时后仍未到账，请把交易哈希发邮件给我们。',
    hc_q_whyfail: '兑换为什么会失败？',
    hc_a_whyfail: '常见原因：价格变动超过滑点、没有足够的币支付网络费、代币收取转账税、流动性不足，或在钱包中拒绝了请求。请刷新报价，检查 gas 余额后重试。',
    hc_q_perps: '合约如何运作？',
    hc_a_perps: '永续合约让你在链上订单簿中使用杠杆做多或做空；杠杆上限取决于市场。现货交易对也在同一处交易。保证金是与你钱包绑定的交易余额中的 USDC，只有你的钱包可以提取。',
    hc_q_deposit: '如何为交易余额充值？',
    hc_a_deposit: '在「合约」或「资产」页面存入 Arbitrum 上的 USDC，最低 $5。如果你持有其他代币，GROM 会先把它兑换为 Arbitrum 上的 USDC。存款通常一两分钟内到账。',
    hc_q_withdraw: '如何提现？',
    hc_a_withdraw: '从交易余额提现到你在 Arbitrum 上的钱包，最低 $2。平台收取 $1 费用，通常约 5 分钟到账。在「资产」页面使用「划转」可在现货和合约之间转移资金。',
    hc_q_liq: '什么是强平？',
    hc_a_liq: '如果价格朝不利于杠杆仓位的方向变动，保证金低于所需水平，仓位会被自动平仓，你可能损失这部分保证金。杠杆越低，强平价格越远；请在持仓中关注强平价格。',
    hc_q_pred: '预测如何运作？',
    hc_a_pred: '你对某个事件结果买入「是」或「否」份额。份额价格在 $0.01 到 $0.99 之间，反映市场对该结果的概率判断。结果发生时每份支付 $1，否则为 0。订单是真实的，在 Polygon 上，由你的 EVM 钱包签名；最低 $1。',
    hc_q_pusd: '如何为预测充值？',
    hc_a_pusd: '预测使用 Polygon 上的 pUSD。在下单窗口可以把任意代币兑换为 pUSD，或把 Polygon 上的 USDC.e 转换为 pUSD。请保留少量 POL 用于支付 Polygon 网络费。',
    hc_q_predsell: '如何卖出仓位或领取收益？',
    hc_a_predsell: '你的仓位会显示在「预测」页面。在结果公布前卖出以及领取收益目前还不能在 GROM 内完成。份额在你自己的 Polygon 钱包中，不会丢失：你可以在任何支持这些市场的应用中卖出或兑付。',
    hc_q_stocks: '什么是代币化股票？',
    hc_a_stocks: '追踪真实股票或 ETF 价格的代币，例如 Apple、Tesla、Nvidia 或标普 500 基金。你可以在 Solana、Ethereum、BNB Chain、Arbitrum、Base 等网络上用加密资产购买，并存放在自己的钱包中。代币不等于股票：投票等权利取决于代币发行方的条款。',
    hc_q_stocks247: '可以在夜间和周末交易吗？',
    hc_a_stocks247: '可以，全天候 24/7。交易所休市时，代币价格可能与最后的交易所价格不同；下单窗口会在购买前显示这一差异。',
    hc_q_stocksregion: '谁可以购买代币化股票？',
    hc_a_stocksregion: '并非所有国家都可用。在你所在地，代币化股票可能属于受监管的金融工具，购买前请查看当地规定。',
    hc_q_gacha: 'Gacha 是什么？',
    hc_a_gacha: 'Gacha 是装有真实评级收藏卡的卡包，实体卡保存在保管库中。你打开卡包，获得一张随机卡，它会以 NFT 形式进入你的钱包。可以先免费试开演示。仅限 18 岁以上，在你所在国家可能不可用。',
    hc_q_packpay: '如何支付卡包？',
    hc_a_packpay: '使用 Base、Arbitrum 或 Solana 上的 USDC，或 Robinhood Chain 上的 USDG；在这些网络上由合作方支付网络费。从其他网络支付时，请先兑换为 Base 上的 USDC。',
    hc_q_buyback: '可以把卡卖回吗？',
    hc_a_buyback: '可以。开卡后 72 小时内，可按卡包上显示的回购比例卖回，通常为卡牌价值的 85–93%。72 小时后卡牌会一直留在你的钱包里。',
    hc_q_earn: 'Earn 是什么？',
    hc_a_earn: 'Earn 让你把代币存入 DeFi 金库（300 多个可选）获取浮动收益。资金从你的钱包直接进入金库；GROM 收取 0.2% 加网络费。收益不保证，金库存在协议和资产风险。',
    hc_q_earnwd: '如何从 Earn 提取？',
    hc_a_earnwd: '在 Earn 中打开金库并选择「提取」。如果某个金库不支持通过 GROM 提取，会显示前往该金库自身应用的链接。',
    hc_q_portfolio: '在哪里查看余额和交易？',
    hc_a_portfolio: '「资产」页面显示你在所有网络上的代币、交易余额和已连接的钱包。「历史」页面列出兑换、现货、合约、预测和股票交易，支持筛选和导出 CSV。',
    hc_q_ref: '邀请计划如何运作？',
    hc_a_ref: '打开「邀请」获取你的链接和邀请码。朋友的新钱包在 30 天内通过你的链接连接并登录，即计为你的邀请。邀请追踪已上线；奖励和发放尚未上线。',
    hc_q_lang: '如何切换语言？',
    hc_a_lang: '点击顶部栏的地球图标。',
    hc_q_safe: '如何保障资金安全？',
    hc_a_safe: 'GROM 绝不会索要你的助记词或私钥，客服也绝不会主动私信你。签名前请确认地址栏显示 grom.exchange，并阅读钱包要求你确认的内容。官方链接：grom.exchange、X @GromExchange 和 Telegram 频道 @Grom_DeFi。',
    hc_q_scam: '有人私信说要帮我，是 GROM 吗？',
    hc_a_scam: '不是。GROM 客服只通过 support.grom@gmail.com 回复，绝不会让你转账、提供助记词或安装任何东西。遇到此类消息请告诉我们。',
    hc_q_contact: '如何联系团队？',
    hc_q_ai: '有助手吗？',
    hc_a_ai: '有。AI 助手会用你的语言回答关于 GROM 的问题。涉及你自己的资金或卡住的交易时，请附上交易哈希发邮件给客服。'
  };
  HC.ar = {
    pg_help_title: 'المساعدة والدعم',
    hc_sub: 'إجابات عن المبادلات والرسوم والمحافظ وكل منتجات GROM، وكيف تتواصل مع الفريق.',
    hc_card_wallet_d: 'GROM لا يحتفظ بأموالك: لا إيداع في المنصة ولا طوابير سحب. تبقى الأموال في محفظتك، وكل صفقة معاملة توقّعها أنت.',
    hc_card_markets_t: 'كل شيء من محفظة واحدة',
    hc_card_markets_d: 'المبادلة، العقود الآجلة والفوري، التوقعات، الأسهم المرمّزة، حزم البطاقات وEarn — كلها من محفظة واحدة متصلة.',
    hc_card_markets_f: 'مبادلة · عقود آجلة · توقعات · أسهم · حزم · Earn',
    hc_card_support_d: 'راسلنا بالبريد مع ذكر المنتج وعنوان المحفظة والشبكة والوقت بتوقيت UTC ومعرّف المعاملة (hash) — هذا يساعدنا على الرد أسرع.',
    hc_qa_email: 'راسل الدعم', hc_qa_tg_d: 'قناة الأخبار · @Grom_DeFi', hc_qa_x: 'X (تويتر)',
    hc_qa_contact: 'ماذا تذكر في رسالتك', hc_qa_contact_d: 'لرد أسرع',
    help_faq_title: 'الأسئلة الشائعة',
    hc_search_ph: 'ابحث: مبادلة، رسوم، محفظة…', hc_cat_all: 'الكل',
    hc_empty: 'لا توجد نتائج. جرّب كلمة أخرى أو راسل support.grom@gmail.com.',
    hc_g_start: 'البداية', hc_g_swap: 'المبادلة', hc_g_trade: 'العقود الآجلة والفوري', hc_g_predict: 'التوقعات',
    hc_g_stocks: 'الأسهم', hc_g_packs: 'حزم Gacha', hc_g_earn: 'Earn', hc_g_account: 'المحفظة والإحالات',
    hc_g_safety: 'الأمان', hc_g_support: 'الدعم',
    hc_q_what: 'ما هو GROM؟',
    hc_a_what: 'GROM منصة DeFi غير احتجازية. من محفظتك مباشرةً يمكنك مبادلة الرموز عبر أكثر من 15 شبكة، وتداول العقود الآجلة والفوري، وتداول التوقعات، وشراء الأسهم المرمّزة على مدار الساعة، وفتح حزم البطاقات والإيداع في خزائن Earn.',
    hc_q_connect: 'كيف أربط محفظتي؟',
    hc_a_connect: 'اضغط «ربط المحفظة» في الأعلى واختر محفظتك: MetaMask أو Trust Wallet أو Binance Web3 Wallet أو OKX Wallet أو Coinbase Wallet أو Phantom (Solana) أو TronLink (Tron). أي محفظة أخرى تتصل عبر WalletConnect: امسح رمز QR بهاتفك. على الهاتف، يعمل فتح grom.exchange من المتصفح المدمج في محفظتك بأفضل شكل عادةً.',
    hc_q_signin: 'لماذا يطلب GROM توقيع رسالة؟',
    hc_a_signin: 'التوقيع يثبت أن المحفظة لك ويسجّل دخولك لمدة 24 ساعة (الإشعارات، الإحالات، السجل). إنه مجاني، ولا يرسل أي معاملة، ولا يمكنه تحريك أموالك. المبادلات تعمل دون تسجيل الدخول.',
    hc_q_cust: 'هل يحتفظ GROM بأموالي؟',
    hc_a_cust: 'لا. GROM غير احتجازي: لا إيداع في المنصة ولا طابور سحب. كل صفقة معاملة توقّعها في محفظتك، وتصل الرموز إلى عنوانك. لا نرى مفاتيحك أو عبارة الاسترداد أبدًا.',
    hc_q_kyc: 'هل التحقق من الهوية (KYC) مطلوب؟',
    hc_a_kyc: 'لا. لا تسجيل ولا بريد ولا وثائق: محفظتك هي حسابك. للخدمات الشريكة وبعض الدول قواعدها الخاصة، لذا قد لا تتوفر بعض المنتجات في منطقتك.',
    hc_q_funds: 'كيف أضيف الأموال؟',
    hc_a_funds: 'لا يوجد إيداع في GROM: أنت تتداول من محفظتك. أرسل العملات المشفرة إلى عنوان محفظتك من محفظة أخرى أو منصة تداول. لنسخ عنوانك افتح قائمة المحفظة أعلى الصفحة. احتفظ بقليل من عملة الشبكة (ETH، BNB، SOL، POL…) لدفع رسوم الشبكة.',
    hc_q_swap: 'كيف تعمل المبادلة؟',
    hc_a_swap: 'اختر الرموز والشبكات وأدخل المبلغ. يقارن GROM مسارات عدة مجمّعات وجسور ويعرض أفضل سعر: ما ستستلمه والرسوم والوقت المتوقع. راجعه وأكّد في محفظتك؛ تصل الرموز إلى عنوانك.',
    hc_q_chains: 'ما الشبكات المدعومة؟',
    hc_a_chains: 'Ethereum وBNB Chain وArbitrum وBase وOptimism وPolygon وAvalanche وLinea وSolana وBitcoin وTron، إضافةً إلى شبكات أحدث مثل HyperEVM وMonad وRobinhood Chain وPlasma وX Layer وArc. يمكنك المبادلة داخل الشبكة نفسها أو بين الشبكات.',
    hc_q_fee: 'ما الرسوم؟',
    hc_a_fee: 'المبادلة: رسوم GROM بنسبة 0.2% في معظم المسارات إضافةً إلى رسوم الشبكة (الغاز)؛ وقد تضيف المسارات بين الشبكات رسوم جسر. يعرض السعر كل الرسوم قبل التوقيع. Earn: ‏0.2%. العقود الآجلة والفوري: 0.05% فوق رسوم المنصة. التوقعات والأسهم: تظهر الرسوم في نافذة الأمر.',
    hc_q_slip: 'ما هو الانزلاق السعري؟',
    hc_a_slip: 'هو مقدار تحرّك السعر المسموح بين السعر المعروض والتنفيذ. القيمة الافتراضية 0.5% ويمكنك تغييرها بزر ⚙ أعلى لوحة المبادلة. إذا تحرك السعر أكثر، تُلغى المبادلة بدل تنفيذها بسعر أسوأ. ارفعه قليلًا فقط للرموز المتقلبة أو قليلة السيولة.',
    hc_q_time: 'كم تستغرق المبادلة؟',
    hc_a_time: 'داخل الشبكة نفسها: ثوانٍ عادةً. بين الشبكات: 1–5 دقائق عادةً، وأكثر عند ازدحام الشبكة. مسارات Bitcoin تنتظر تأكيدات الكتل وتستغرق وقتًا أطول. يعرض السعر الوقت المتوقع.',
    hc_q_approve: 'لماذا أؤكد معاملتين؟',
    hc_a_approve: 'في شبكات EVM تكون أول معاملة لرمز ما عادةً موافقة تسمح لعقد المبادلة باستخدام هذا الرمز، والثانية هي المبادلة نفسها. الموافقة مطلوبة مرة واحدة لكل رمز.',
    hc_q_failed: 'فشلت المبادلة أو علقت. ماذا أفعل؟',
    hc_a_failed: 'تحقّق من الحالة في «المبادلات الأخيرة» في لوحة المبادلة أو في صفحة السجل. قد يستغرق التحويل بين الشبكات وقتًا أطول من المتوقع ويواصل GROM تتبعه، لذا انتظر قبل المحاولة مجددًا. إذا فشل المسار، يعيد الجسر عادةً الأموال إلى محفظتك على الشبكة المصدر، وأحيانًا كعملة مستقرة. إذا لم يصل شيء بعد ساعة، أرسل لنا معرّف المعاملة بالبريد.',
    hc_q_whyfail: 'لماذا قد تفشل المبادلة؟',
    hc_a_whyfail: 'أسباب شائعة: تحرّك السعر أكثر من الانزلاق المسموح، أو لا توجد عملة كافية لرسوم الشبكة، أو للرمز ضريبة تحويل، أو السيولة منخفضة، أو رُفض الطلب في المحفظة. حدّث السعر وتحقّق من رصيد الغاز وحاول مجددًا.',
    hc_q_perps: 'كيف تعمل العقود الآجلة؟',
    hc_a_perps: 'تتيح العقود الآجلة الدائمة الشراء أو البيع على المكشوف برافعة مالية على دفتر أوامر على السلسلة؛ وحد الرافعة يعتمد على السوق. تُتداول أزواج الفوري في المكان نفسه. هامشك هو USDC في رصيد تداول مرتبط بمحفظتك، ولا يمكن سحبه إلا بمحفظتك.',
    hc_q_deposit: 'كيف أموّل رصيد التداول؟',
    hc_a_deposit: 'أودِع USDC على Arbitrum بدءًا من 5$ من صفحة العقود الآجلة أو المحفظة. إذا كان لديك رمز آخر، يبادله GROM أولًا إلى USDC على Arbitrum. يصل الإيداع عادةً خلال دقيقة أو دقيقتين.',
    hc_q_withdraw: 'كيف أسحب؟',
    hc_a_withdraw: 'اسحب من رصيد التداول إلى محفظتك على Arbitrum بدءًا من 2$. تفرض المنصة رسومًا قدرها 1$ ويستغرق ذلك نحو 5 دقائق عادةً. استخدم «تحويل» في صفحة المحفظة لنقل الأموال بين الفوري والعقود الآجلة.',
    hc_q_liq: 'ما هي التصفية؟',
    hc_a_liq: 'إذا تحرك السعر عكس مركز برافعة وانخفض هامشك دون المستوى المطلوب، يُغلق المركز تلقائيًا وقد تخسر ذلك الهامش. الرافعة الأقل تُبعد سعر التصفية؛ راقبه في المركز المفتوح.',
    hc_q_pred: 'كيف تعمل التوقعات؟',
    hc_a_pred: 'تشتري حصص «نعم» أو «لا» على نتيجة حدث. سعر الحصة من 0.01$ إلى 0.99$ ويعكس الاحتمال الذي يمنحه السوق لهذه النتيجة. إذا تحققت نتيجتك تدفع كل حصة 1$، وإلا فلا شيء. الأوامر حقيقية على Polygon وتُوقَّع في محفظة EVM؛ الحد الأدنى 1$.',
    hc_q_pusd: 'كيف أموّل التوقعات؟',
    hc_a_pusd: 'تستخدم التوقعات pUSD على Polygon. في نافذة الأمر يمكنك مبادلة أي رمز إلى pUSD أو تحويل USDC.e على Polygon إلى pUSD. احتفظ بقليل من POL لدفع رسوم شبكة Polygon.',
    hc_q_predsell: 'كيف أبيع مركزًا أو أستلم الأرباح؟',
    hc_a_predsell: 'تظهر مراكزك في صفحة التوقعات. البيع قبل النتيجة واستلام الأرباح غير متاحين داخل GROM بعد. الحصص في محفظتك على Polygon فلا يضيع شيء: يمكنك بيعها أو استردادها في أي تطبيق يدعم هذه الأسواق.',
    hc_q_stocks: 'ما هي الأسهم المرمّزة؟',
    hc_a_stocks: 'رموز تتبع سعر سهم حقيقي أو صندوق متداول، مثل Apple وTesla وNvidia أو صناديق S&P 500. تشتريها بالعملات المشفرة على Solana وEthereum وBNB Chain وArbitrum وBase وشبكات أخرى وتحتفظ بها في محفظتك. الرمز ليس سهمًا: حقوق مثل التصويت تعتمد على شروط مُصدر الرمز.',
    hc_q_stocks247: 'هل يمكنني التداول ليلًا وفي العطلات؟',
    hc_a_stocks247: 'نعم، على مدار الساعة طوال الأسبوع. عندما تكون البورصة مغلقة قد يختلف سعر الرمز عن آخر سعر في البورصة؛ وتعرض نافذة الأمر هذا الفرق قبل الشراء.',
    hc_q_stocksregion: 'من يمكنه شراء الأسهم المرمّزة؟',
    hc_a_stocksregion: 'ليست متاحة في كل الدول. قد تُعد أدوات مالية منظَّمة حيث تعيش، لذا راجع القواعد المحلية قبل الشراء.',
    hc_q_gacha: 'ما هو Gacha؟',
    hc_a_gacha: 'Gacha حزم من بطاقات تجميع حقيقية ومصنّفة محفوظة في خزنة. تفتح حزمة فتحصل على بطاقة عشوائية تصل إلى محفظتك كرمز NFT. يمكنك تجربة فتح تجريبي مجاني أولًا. لمن هم فوق 18 عامًا، وقد لا يكون متاحًا في بلدك.',
    hc_q_packpay: 'كيف أدفع ثمن الحزمة؟',
    hc_a_packpay: 'بـ USDC على Base أو Arbitrum أو Solana، أو USDG على Robinhood Chain؛ وعلى هذه الشبكات يدفع الشريك رسوم الشبكة. من شبكة أخرى، بادِل أولًا إلى USDC على Base.',
    hc_q_buyback: 'هل يمكنني بيع البطاقة مرة أخرى؟',
    hc_a_buyback: 'نعم. خلال 72 ساعة من الفتح يمكنك إعادة بيع البطاقة بنسبة إعادة الشراء الظاهرة على الحزمة، عادةً 85–93% من قيمة البطاقة. بعد 72 ساعة تبقى البطاقة في محفظتك.',
    hc_q_earn: 'ما هو Earn؟',
    hc_a_earn: 'يتيح Earn إيداع الرموز في خزائن DeFi (أكثر من 300 خيار) للحصول على عائد متغير. تذهب الأموال من محفظتك مباشرةً إلى الخزنة؛ ويفرض GROM نسبة 0.2% إضافةً إلى رسوم الشبكة. العائد غير مضمون، وللخزائن مخاطر البروتوكول والأصل.',
    hc_q_earnwd: 'كيف أسحب من Earn؟',
    hc_a_earnwd: 'افتح الخزنة في Earn واختر «سحب». إذا كانت الخزنة لا تسمح بالسحب عبر GROM، سترى رابطًا لتطبيق الخزنة نفسها.',
    hc_q_portfolio: 'أين أرى أرصدتي وصفقاتي؟',
    hc_a_portfolio: 'تعرض صفحة المحفظة رموزك على كل الشبكات ورصيد التداول والمحافظ المتصلة. ويعرض السجل المبادلات والفوري والعقود الآجلة والتوقعات والأسهم مع عوامل تصفية وتصدير CSV.',
    hc_q_ref: 'كيف يعمل برنامج الإحالة؟',
    hc_a_ref: 'افتح «الإحالات» للحصول على رابطك ورمز دعوتك. يُحتسب صديقك دعوةً لك عندما تتصل محفظته الجديدة وتسجّل الدخول عبر رابطك خلال 30 يومًا. تتبع الدعوات يعمل الآن؛ أما المكافآت والمدفوعات فلم تُطلق بعد.',
    hc_q_lang: 'كيف أغيّر اللغة؟',
    hc_a_lang: 'استخدم أيقونة الكرة الأرضية في الشريط العلوي.',
    hc_q_safe: 'كيف أحافظ على أمان أموالي؟',
    hc_a_safe: 'لا يطلب GROM أبدًا عبارة الاسترداد أو المفتاح الخاص، ولا يراسلك الدعم أولًا أبدًا. قبل التوقيع تأكد أن شريط العنوان يعرض grom.exchange واقرأ ما تطلب منك المحفظة تأكيده. الروابط الرسمية: grom.exchange وX ‏@GromExchange وقناة تيليجرام @Grom_DeFi.',
    hc_q_scam: 'شخص يعرض المساعدة في رسالة خاصة. هل هو GROM؟',
    hc_a_scam: 'لا. دعم GROM يرد فقط من support.grom@gmail.com ولا يطلب أبدًا إرسال أموال أو مشاركة عبارة الاسترداد أو تثبيت أي شيء. أبلغنا عن مثل هذه الرسائل.',
    hc_q_contact: 'كيف أتواصل مع الفريق؟',
    hc_q_ai: 'هل يوجد مساعد؟',
    hc_a_ai: 'نعم. يجيب المساعد الذكي عن أسئلة GROM بلغتك. لأي أمر يخص أموالك أو معاملة عالقة، راسل الدعم مع معرّف المعاملة.'
  };
  HC.hi = {
    pg_help_title: 'सहायता और सपोर्ट',
    hc_sub: 'स्वैप, फीस, वॉलेट और GROM के हर प्रोडक्ट के बारे में जवाब, और टीम से कैसे संपर्क करें।',
    hc_card_wallet_d: 'GROM आपके फंड नहीं रखता: न प्लेटफ़ॉर्म डिपॉज़िट, न निकासी की कतार। पैसा आपके वॉलेट में रहता है, और हर ट्रेड एक ट्रांज़ैक्शन है जिसे आप खुद साइन करते हैं।',
    hc_card_markets_t: 'एक वॉलेट से सब कुछ',
    hc_card_markets_d: 'स्वैप, फ्यूचर्स और स्पॉट, प्रेडिक्शन, टोकनाइज़्ड स्टॉक, कार्ड पैक और Earn — सब एक जुड़े हुए वॉलेट से।',
    hc_card_markets_f: 'स्वैप · फ्यूचर्स · प्रेडिक्शन · स्टॉक · पैक · Earn',
    hc_card_support_d: 'हमें ईमेल करें: प्रोडक्ट, वॉलेट एड्रेस, नेटवर्क, UTC में समय और ट्रांज़ैक्शन हैश लिखें — इससे हम जल्दी जवाब दे पाते हैं।',
    hc_qa_email: 'सपोर्ट को ईमेल करें', hc_qa_tg_d: 'न्यूज़ चैनल · @Grom_DeFi', hc_qa_x: 'X (ट्विटर)',
    hc_qa_contact: 'संदेश में क्या लिखें', hc_qa_contact_d: 'जल्दी जवाब के लिए',
    help_faq_title: 'अक्सर पूछे जाने वाले सवाल',
    hc_search_ph: 'खोजें: स्वैप, फीस, वॉलेट…', hc_cat_all: 'सभी',
    hc_empty: 'कुछ नहीं मिला। दूसरा शब्द आज़माएँ या support.grom@gmail.com पर लिखें।',
    hc_g_start: 'शुरुआत', hc_g_swap: 'स्वैप', hc_g_trade: 'फ्यूचर्स और स्पॉट', hc_g_predict: 'प्रेडिक्शन',
    hc_g_stocks: 'स्टॉक', hc_g_packs: 'Gacha पैक', hc_g_earn: 'Earn', hc_g_account: 'पोर्टफोलियो और रेफ़रल',
    hc_g_safety: 'सुरक्षा', hc_g_support: 'सपोर्ट',
    hc_q_what: 'GROM क्या है?',
    hc_a_what: 'GROM एक नॉन-कस्टोडियल DeFi टर्मिनल है। अपने वॉलेट से सीधे आप 15+ नेटवर्क पर टोकन स्वैप कर सकते हैं, फ्यूचर्स और स्पॉट ट्रेड कर सकते हैं, प्रेडिक्शन ट्रेड कर सकते हैं, 24/7 टोकनाइज़्ड स्टॉक खरीद सकते हैं, कार्ड पैक खोल सकते हैं और Earn वॉल्ट में जमा कर सकते हैं।',
    hc_q_connect: 'वॉलेट कैसे जोड़ें?',
    hc_a_connect: 'ऊपर «वॉलेट जोड़ें» दबाएँ और अपना वॉलेट चुनें: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) या TronLink (Tron)। कोई और वॉलेट WalletConnect से जुड़ता है: फ़ोन से QR कोड स्कैन करें। फ़ोन पर grom.exchange को अपने वॉलेट के अंदर के ब्राउज़र में खोलना आमतौर पर सबसे अच्छा रहता है।',
    hc_q_signin: 'GROM मैसेज साइन करने को क्यों कहता है?',
    hc_a_signin: 'साइन करना साबित करता है कि वॉलेट आपका है और आपको 24 घंटे के लिए साइन इन करता है (नोटिफ़िकेशन, रेफ़रल, हिस्ट्री)। यह मुफ़्त है, कोई ट्रांज़ैक्शन नहीं भेजता और आपके फंड नहीं हिला सकता। स्वैप साइन इन के बिना भी काम करते हैं।',
    hc_q_cust: 'क्या GROM मेरे फंड रखता है?',
    hc_a_cust: 'नहीं। GROM नॉन-कस्टोडियल है: न प्लेटफ़ॉर्म डिपॉज़िट, न निकासी की कतार। हर ट्रेड आपके वॉलेट में साइन किया गया ट्रांज़ैक्शन है, और टोकन आपके एड्रेस पर आते हैं। हम आपकी कीज़ या सीड फ़्रेज़ कभी नहीं देखते।',
    hc_q_kyc: 'क्या KYC ज़रूरी है?',
    hc_a_kyc: 'नहीं। न रजिस्ट्रेशन, न ईमेल, न दस्तावेज़: आपका वॉलेट ही आपका अकाउंट है। पार्टनर सेवाओं और कुछ देशों के अपने नियम हैं, इसलिए कुछ प्रोडक्ट आपके क्षेत्र में उपलब्ध नहीं हो सकते।',
    hc_q_funds: 'फंड कैसे जोड़ें?',
    hc_a_funds: 'GROM में कोई डिपॉज़िट नहीं है: आप अपने वॉलेट से ट्रेड करते हैं। किसी दूसरे वॉलेट या एक्सचेंज से अपने वॉलेट एड्रेस पर क्रिप्टो भेजें। एड्रेस कॉपी करने के लिए ऊपर वॉलेट मेन्यू खोलें। नेटवर्क फीस के लिए थोड़ा नेटिव कॉइन (ETH, BNB, SOL, POL…) रखें।',
    hc_q_swap: 'स्वैप कैसे काम करता है?',
    hc_a_swap: 'टोकन और नेटवर्क चुनें, राशि डालें। GROM कई एग्रीगेटर और ब्रिज के रूट की तुलना करके सबसे अच्छा कोट दिखाता है: आपको क्या मिलेगा, फीस और अनुमानित समय। जाँचें और वॉलेट में पुष्टि करें; टोकन आपके एड्रेस पर आते हैं।',
    hc_q_chains: 'कौन से नेटवर्क सपोर्टेड हैं?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin और Tron, साथ ही नए नेटवर्क जैसे HyperEVM, Monad, Robinhood Chain, Plasma, X Layer और Arc। आप एक ही नेटवर्क में या नेटवर्क के बीच स्वैप कर सकते हैं।',
    hc_q_fee: 'फीस कितनी है?',
    hc_a_fee: 'स्वैप: ज़्यादातर रूट पर 0.2% GROM फीस और नेटवर्क (गैस) फीस; क्रॉस-चेन रूट में ब्रिज फीस भी हो सकती है। कोट साइन करने से पहले सारी फीस दिखाता है। Earn: 0.2%। फ्यूचर्स और स्पॉट: प्लेटफ़ॉर्म फीस के ऊपर 0.05%। प्रेडिक्शन और स्टॉक: फीस ऑर्डर विंडो में दिखती है।',
    hc_q_slip: 'स्लिपेज क्या है?',
    hc_a_slip: 'कोट और एग्ज़िक्यूशन के बीच कीमत में कितना बदलाव स्वीकार्य है। डिफ़ॉल्ट 0.5% है, और आप इसे स्वैप पैनल के ऊपर ⚙ बटन से बदल सकते हैं। अगर कीमत ज़्यादा बदलती है, तो स्वैप खराब कीमत पर होने के बजाय रद्द हो जाता है। इसे सिर्फ़ अस्थिर या कम लिक्विडिटी वाले टोकन के लिए थोड़ा बढ़ाएँ।',
    hc_q_time: 'स्वैप में कितना समय लगता है?',
    hc_a_time: 'एक ही नेटवर्क में: आमतौर पर कुछ सेकंड। नेटवर्क के बीच: आमतौर पर 1–5 मिनट, नेटवर्क व्यस्त हो तो ज़्यादा। Bitcoin रूट ब्लॉक कन्फ़र्मेशन का इंतज़ार करते हैं और ज़्यादा समय लेते हैं। कोट अनुमानित समय दिखाता है।',
    hc_q_approve: 'मुझे दो ट्रांज़ैक्शन क्यों पुष्टि करने पड़ते हैं?',
    hc_a_approve: 'EVM नेटवर्क पर किसी टोकन का पहला ट्रांज़ैक्शन आमतौर पर अप्रूवल होता है, जो स्वैप कॉन्ट्रैक्ट को वह टोकन इस्तेमाल करने देता है; दूसरा स्वैप ही है। अप्रूवल हर टोकन के लिए एक बार चाहिए।',
    hc_q_failed: 'स्वैप फ़ेल हुआ या अटक गया। क्या करूँ?',
    hc_a_failed: 'स्वैप पैनल में «हाल के स्वैप» या हिस्ट्री पेज में स्टेटस देखें। क्रॉस-चेन ट्रांसफ़र में अनुमान से ज़्यादा समय लग सकता है और GROM इसे ट्रैक करता रहता है, इसलिए दोबारा कोशिश करने से पहले इंतज़ार करें। रूट फ़ेल होने पर ब्रिज आमतौर पर फंड को सोर्स नेटवर्क पर आपके वॉलेट में लौटा देता है, कभी-कभी स्टेबलकॉइन के रूप में। एक घंटे बाद भी कुछ न आए तो हमें ट्रांज़ैक्शन हैश ईमेल करें।',
    hc_q_whyfail: 'स्वैप फ़ेल क्यों हो सकता है?',
    hc_a_whyfail: 'आम कारण: कीमत स्लिपेज से ज़्यादा बदल गई, नेटवर्क फीस के लिए पर्याप्त कॉइन नहीं, टोकन पर ट्रांसफ़र टैक्स है, लिक्विडिटी कम है, या वॉलेट में अनुरोध अस्वीकार हुआ। कोट रीफ़्रेश करें, गैस बैलेंस जाँचें और फिर कोशिश करें।',
    hc_q_perps: 'फ्यूचर्स कैसे काम करते हैं?',
    hc_a_perps: 'परपेचुअल फ्यूचर्स से आप ऑन-चेन ऑर्डर बुक पर लीवरेज के साथ लॉन्ग या शॉर्ट कर सकते हैं; अधिकतम लीवरेज मार्केट पर निर्भर है। स्पॉट जोड़ियाँ भी वहीं ट्रेड होती हैं। आपका मार्जिन आपके वॉलेट से जुड़े ट्रेडिंग बैलेंस में USDC है, और केवल आपका वॉलेट उसे निकाल सकता है।',
    hc_q_deposit: 'ट्रेडिंग बैलेंस में पैसा कैसे डालें?',
    hc_a_deposit: 'फ्यूचर्स या पोर्टफोलियो पेज से Arbitrum पर $5 से USDC जमा करें। अगर आपके पास कोई और टोकन है, तो GROM पहले उसे Arbitrum पर USDC में स्वैप करता है। डिपॉज़िट आमतौर पर एक-दो मिनट में आ जाता है।',
    hc_q_withdraw: 'निकासी कैसे करें?',
    hc_a_withdraw: 'ट्रेडिंग बैलेंस से Arbitrum पर अपने वॉलेट में $2 से निकालें। प्लेटफ़ॉर्म $1 फीस लेता है और इसमें आमतौर पर लगभग 5 मिनट लगते हैं। स्पॉट और फ्यूचर्स के बीच पैसा ले जाने के लिए पोर्टफोलियो पेज पर «ट्रांसफ़र» इस्तेमाल करें।',
    hc_q_liq: 'लिक्विडेशन क्या है?',
    hc_a_liq: 'अगर कीमत लीवरेज वाली पोज़ीशन के ख़िलाफ़ जाती है और आपका मार्जिन ज़रूरी स्तर से नीचे गिरता है, तो पोज़ीशन अपने आप बंद हो जाती है और आप वह मार्जिन खो सकते हैं। कम लीवरेज लिक्विडेशन कीमत को दूर रखता है; खुली पोज़ीशन में इसे देखते रहें।',
    hc_q_pred: 'प्रेडिक्शन कैसे काम करते हैं?',
    hc_a_pred: 'आप किसी घटना के नतीजे पर «हाँ» या «नहीं» के शेयर खरीदते हैं। शेयर की कीमत $0.01 से $0.99 तक होती है और दिखाती है कि मार्केट उस नतीजे को कितनी संभावना देता है। आपका नतीजा सही निकला तो हर शेयर $1 देता है, नहीं तो कुछ नहीं। ऑर्डर Polygon पर असली होते हैं और EVM वॉलेट में साइन होते हैं; न्यूनतम $1।',
    hc_q_pusd: 'प्रेडिक्शन के लिए पैसा कैसे डालें?',
    hc_a_pusd: 'प्रेडिक्शन Polygon पर pUSD इस्तेमाल करते हैं। ऑर्डर विंडो में आप कोई भी टोकन pUSD में स्वैप कर सकते हैं या Polygon पर USDC.e को pUSD में बदल सकते हैं। Polygon नेटवर्क फीस के लिए थोड़ा POL रखें।',
    hc_q_predsell: 'पोज़ीशन कैसे बेचूँ या जीत कैसे लूँ?',
    hc_a_predsell: 'आपकी पोज़ीशन प्रेडिक्शन पेज पर दिखती हैं। नतीजे से पहले बेचना और जीत क्लेम करना अभी GROM में उपलब्ध नहीं है। शेयर Polygon पर आपके वॉलेट में हैं, इसलिए कुछ नहीं खोता: आप इन मार्केट को सपोर्ट करने वाले किसी भी ऐप में इन्हें बेच या रिडीम कर सकते हैं।',
    hc_q_stocks: 'टोकनाइज़्ड स्टॉक क्या हैं?',
    hc_a_stocks: 'ऐसे टोकन जो असली स्टॉक या ETF की कीमत को ट्रैक करते हैं, जैसे Apple, Tesla, Nvidia या S&P 500 फंड। आप इन्हें Solana, Ethereum, BNB Chain, Arbitrum, Base और दूसरे नेटवर्क पर क्रिप्टो से खरीदते हैं और अपने वॉलेट में रखते हैं। टोकन शेयर नहीं है: वोटिंग जैसे अधिकार टोकन जारीकर्ता की शर्तों पर निर्भर हैं।',
    hc_q_stocks247: 'क्या मैं रात में और वीकेंड पर ट्रेड कर सकता हूँ?',
    hc_a_stocks247: 'हाँ, 24/7। जब एक्सचेंज बंद हो, टोकन की कीमत आख़िरी एक्सचेंज कीमत से अलग हो सकती है; ऑर्डर विंडो खरीदने से पहले यह अंतर दिखाती है।',
    hc_q_stocksregion: 'टोकनाइज़्ड स्टॉक कौन खरीद सकता है?',
    hc_a_stocksregion: 'ये हर देश में उपलब्ध नहीं हैं। जहाँ आप रहते हैं वहाँ ये रेगुलेटेड वित्तीय साधन माने जा सकते हैं, इसलिए खरीदने से पहले स्थानीय नियम जाँचें।',
    hc_q_gacha: 'Gacha क्या है?',
    hc_a_gacha: 'Gacha असली, ग्रेडेड कलेक्टिबल कार्ड के पैक हैं जो एक वॉल्ट में रखे जाते हैं। आप पैक खोलते हैं और एक रैंडम कार्ड पाते हैं, जो NFT के रूप में आपके वॉलेट में आता है। पहले मुफ़्त डेमो से आज़मा सकते हैं। केवल 18+ के लिए, और आपके देश में उपलब्ध न हो सकता है।',
    hc_q_packpay: 'पैक के लिए भुगतान कैसे करें?',
    hc_a_packpay: 'Base, Arbitrum या Solana पर USDC से, या Robinhood Chain पर USDG से; इन नेटवर्क पर पार्टनर नेटवर्क फीस भरता है। किसी और नेटवर्क से पहले Base पर USDC में स्वैप करें।',
    hc_q_buyback: 'क्या मैं कार्ड वापस बेच सकता हूँ?',
    hc_a_buyback: 'हाँ। खोलने के 72 घंटे के भीतर आप कार्ड को पैक पर दिखी बायबैक दर पर वापस बेच सकते हैं, आमतौर पर कार्ड की कीमत का 85–93%। 72 घंटे बाद कार्ड आपके वॉलेट में रहता है।',
    hc_q_earn: 'Earn क्या है?',
    hc_a_earn: 'Earn से आप बदलती आय के लिए टोकन DeFi वॉल्ट (300+ विकल्प) में जमा कर सकते हैं। पैसा आपके वॉलेट से सीधे वॉल्ट में जाता है; GROM 0.2% और नेटवर्क फीस लेता है। आय की गारंटी नहीं है, और वॉल्ट में प्रोटोकॉल और एसेट का जोखिम होता है।',
    hc_q_earnwd: 'Earn से कैसे निकालें?',
    hc_a_earnwd: 'Earn में वॉल्ट खोलें और «निकालें» चुनें। अगर वॉल्ट GROM से निकासी नहीं देता, तो आपको उस वॉल्ट के अपने ऐप का लिंक दिखेगा।',
    hc_q_portfolio: 'अपने बैलेंस और ट्रेड कहाँ देखूँ?',
    hc_a_portfolio: 'पोर्टफोलियो पेज सभी नेटवर्क पर आपके टोकन, ट्रेडिंग बैलेंस और जुड़े वॉलेट दिखाता है। हिस्ट्री फ़िल्टर और CSV एक्सपोर्ट के साथ स्वैप, स्पॉट, फ्यूचर्स, प्रेडिक्शन और स्टॉक दिखाती है।',
    hc_q_ref: 'रेफ़रल प्रोग्राम कैसे काम करता है?',
    hc_a_ref: 'अपना लिंक और इनवाइट कोड पाने के लिए «रेफ़रल» खोलें। जब किसी दोस्त का नया वॉलेट 30 दिनों के भीतर आपके लिंक से जुड़कर साइन इन करता है, तो वह आपके इनवाइट में गिना जाता है। इनवाइट ट्रैकिंग अभी काम करती है; रिवॉर्ड और भुगतान अभी शुरू नहीं हुए हैं।',
    hc_q_lang: 'भाषा कैसे बदलें?',
    hc_a_lang: 'ऊपर की पट्टी में ग्लोब आइकन इस्तेमाल करें।',
    hc_q_safe: 'अपने फंड सुरक्षित कैसे रखूँ?',
    hc_a_safe: 'GROM कभी आपका सीड फ़्रेज़ या प्राइवेट की नहीं माँगता, और सपोर्ट कभी पहले मैसेज नहीं करता। साइन करने से पहले देखें कि एड्रेस बार में grom.exchange है और पढ़ें कि वॉलेट क्या पुष्टि करने को कह रहा है। आधिकारिक लिंक: grom.exchange, X @GromExchange और Telegram चैनल @Grom_DeFi।',
    hc_q_scam: 'कोई DM में मदद की पेशकश कर रहा है। क्या वह GROM है?',
    hc_a_scam: 'नहीं। GROM सपोर्ट केवल support.grom@gmail.com से जवाब देता है और कभी पैसा भेजने, सीड फ़्रेज़ शेयर करने या कुछ इंस्टॉल करने को नहीं कहता। ऐसे मैसेज की हमें रिपोर्ट करें।',
    hc_q_contact: 'टीम से कैसे संपर्क करें?',
    hc_q_ai: 'क्या कोई असिस्टेंट है?',
    hc_a_ai: 'हाँ। AI असिस्टेंट आपकी भाषा में GROM के सवालों के जवाब देता है। आपके फंड या अटके ट्रांज़ैक्शन से जुड़ी किसी भी बात के लिए ट्रांज़ैक्शन हैश के साथ सपोर्ट को ईमेल करें।'
  };
  HC.pt = {
    pg_help_title: 'Ajuda e suporte',
    hc_sub: 'Respostas sobre swaps, taxas, carteiras e cada produto da GROM — e como falar com a equipe.',
    hc_card_wallet_d: 'A GROM não tem custódia: sem depósitos na exchange e sem filas de saque. Os fundos ficam na sua carteira e cada operação é uma transação que você assina.',
    hc_card_markets_t: 'Tudo a partir de uma carteira',
    hc_card_markets_d: 'Swap, futuros e spot, previsões, ações tokenizadas, pacotes de cards e Earn — tudo com uma carteira conectada.',
    hc_card_markets_f: 'Swap · Futuros · Previsões · Ações · Pacotes · Earn',
    hc_card_support_d: 'Envie um e-mail com o produto, o endereço da carteira, a rede, o horário em UTC e o hash da transação — isso nos ajuda a responder mais rápido.',
    hc_qa_email: 'E-mail do suporte', hc_qa_tg_d: 'Canal de notícias · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'O que incluir', hc_qa_contact_d: 'Para uma resposta rápida',
    help_faq_title: 'Perguntas frequentes',
    hc_search_ph: 'Buscar: swap, taxa, carteira…', hc_cat_all: 'Tudo',
    hc_empty: 'Nada encontrado. Tente outra palavra ou escreva para support.grom@gmail.com.',
    hc_g_start: 'Primeiros passos', hc_g_swap: 'Swap', hc_g_trade: 'Futuros e spot', hc_g_predict: 'Previsões',
    hc_g_stocks: 'Ações', hc_g_packs: 'Pacotes Gacha', hc_g_earn: 'Earn', hc_g_account: 'Portfólio e indicações',
    hc_g_safety: 'Segurança', hc_g_support: 'Suporte',
    hc_q_what: 'O que é a GROM?',
    hc_a_what: 'A GROM é um terminal DeFi sem custódia. Com a sua própria carteira você troca tokens em mais de 15 redes, opera futuros e spot, negocia previsões, compra ações tokenizadas 24/7, abre pacotes de cards e deposita em cofres Earn.',
    hc_q_connect: 'Como conecto uma carteira?',
    hc_a_connect: 'Toque em Conectar carteira no topo e escolha a sua: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) ou TronLink (Tron). Qualquer outra carteira conecta via WalletConnect: escaneie o QR code com o celular. No celular, abrir grom.exchange no navegador interno da carteira costuma funcionar melhor.',
    hc_q_signin: 'Por que a GROM pede para eu assinar uma mensagem?',
    hc_a_signin: 'A assinatura prova que a carteira é sua e faz login por 24 horas (notificações, indicações, histórico). É gratuita, não envia nenhuma transação e não pode mover seus fundos. Os swaps funcionam sem login.',
    hc_q_cust: 'A GROM guarda meus fundos?',
    hc_a_cust: 'Não. A GROM não tem custódia: não há depósito na exchange nem fila de saque. Cada operação é uma transação que você assina na sua própria carteira, e os tokens chegam ao seu endereço. Nunca vemos suas chaves nem sua frase-semente.',
    hc_q_kyc: 'É preciso KYC?',
    hc_a_kyc: 'Não. Não há cadastro, e-mail nem documento: a sua carteira é a sua conta. Serviços parceiros e alguns países têm regras próprias, por isso alguns produtos podem não estar disponíveis na sua região.',
    hc_q_funds: 'Como adiciono fundos?',
    hc_a_funds: 'Não há depósito na GROM: você opera a partir da sua carteira. Envie cripto para o endereço da sua carteira a partir de outra carteira ou de uma exchange. Para copiar o endereço, abra o menu da carteira no topo da página. Guarde um pouco da moeda da rede (ETH, BNB, SOL, POL…) para pagar a taxa de rede.',
    hc_q_swap: 'Como funciona um swap?',
    hc_a_swap: 'Escolha os tokens e as redes e digite um valor. A GROM compara rotas de vários agregadores e bridges e mostra a melhor cotação: quanto você recebe, as taxas e o tempo previsto. Confira e confirme na carteira; os tokens chegam ao seu endereço.',
    hc_q_chains: 'Quais redes são suportadas?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin e Tron, além de redes mais novas como HyperEVM, Monad, Robinhood Chain, Plasma, X Layer e Arc. Você pode trocar dentro de uma rede ou entre redes.',
    hc_q_fee: 'Quais são as taxas?',
    hc_a_fee: 'Swap: taxa GROM de 0,2% na maioria das rotas mais a taxa de rede (gas); rotas entre redes podem somar uma taxa de bridge. A cotação mostra todas as taxas antes de você assinar. Earn: 0,2%. Futuros e spot: 0,05% além da taxa de negociação da plataforma. Previsões e ações: a taxa aparece na janela da ordem.',
    hc_q_slip: 'O que é slippage?',
    hc_a_slip: 'Slippage é o quanto o preço pode variar entre a cotação e a execução. O padrão é 0,5% e você pode mudar no botão ⚙ no topo do painel de swap. Se o preço variar mais, o swap é cancelado em vez de ser executado a uma taxa pior. Aumente um pouco só para tokens voláteis ou com pouca liquidez.',
    hc_q_time: 'Quanto tempo leva um swap?',
    hc_a_time: 'Dentro de uma rede: normalmente segundos. Entre redes: normalmente 1–5 minutos, mais quando a rede está congestionada. Rotas com Bitcoin esperam confirmações de bloco e demoram mais. A cotação mostra o tempo previsto.',
    hc_q_approve: 'Por que confirmo duas transações?',
    hc_a_approve: 'Em redes EVM, a primeira transação de um token costuma ser uma aprovação que permite ao contrato de swap usar esse token; a segunda é o swap em si. A aprovação é necessária uma vez por token.',
    hc_q_failed: 'Meu swap falhou ou travou. E agora?',
    hc_a_failed: 'Veja o status em Swaps recentes no painel de swap ou na página Histórico. Uma transferência entre redes pode demorar mais que o previsto e a GROM continua acompanhando, então espere antes de trocar de novo. Se uma rota falha, a bridge normalmente devolve os fundos à sua carteira na rede de origem, às vezes em stablecoin. Se nada chegar depois de uma hora, envie-nos o hash da transação por e-mail.',
    hc_q_whyfail: 'Por que um swap pode falhar?',
    hc_a_whyfail: 'Motivos comuns: o preço variou mais que o seu slippage, falta moeda para a taxa de rede, o token cobra imposto de transferência, a liquidez é baixa ou a solicitação foi recusada na carteira. Atualize a cotação, confira o saldo para a taxa de rede e tente de novo.',
    hc_q_perps: 'Como funcionam os futuros?',
    hc_a_perps: 'Futuros perpétuos permitem abrir long ou short com alavancagem em um livro de ordens on-chain; o limite de alavancagem depende do mercado. Pares spot são negociados no mesmo lugar. Sua margem é USDC em um saldo de trading vinculado à sua carteira, e só a sua carteira pode sacá-la.',
    hc_q_deposit: 'Como abasteço o saldo de trading?',
    hc_a_deposit: 'Deposite USDC na Arbitrum a partir de US$ 5 na página Trade ou Portfólio. Se você tiver outro token, a GROM primeiro o troca por USDC na Arbitrum. Um depósito costuma chegar em um ou dois minutos.',
    hc_q_withdraw: 'Como faço um saque?',
    hc_a_withdraw: 'Saque do saldo de trading para a sua carteira na Arbitrum, a partir de US$ 2. A plataforma cobra US$ 1 e costuma levar cerca de 5 minutos. Use Transferir na página Portfólio para mover fundos entre spot e futuros.',
    hc_q_liq: 'O que é liquidação?',
    hc_a_liq: 'Se o preço vai contra uma posição alavancada e a sua margem cai abaixo do nível exigido, a posição é fechada automaticamente e você pode perder essa margem. Alavancagem menor deixa o preço de liquidação mais distante; acompanhe-o na posição aberta.',
    hc_q_pred: 'Como funcionam as previsões?',
    hc_a_pred: 'Você compra cotas SIM ou NÃO sobre o resultado de um evento. O preço da cota, de US$ 0,01 a US$ 0,99, reflete a probabilidade que o mercado dá a esse resultado. Se o seu resultado acontecer, cada cota paga US$ 1; se não, não paga nada. As ordens são reais, na Polygon, assinadas na sua carteira EVM; o mínimo é US$ 1.',
    hc_q_pusd: 'Como abasteço as previsões?',
    hc_a_pusd: 'As previsões usam pUSD na Polygon. Na janela da ordem você pode trocar qualquer token por pUSD ou converter USDC.e na Polygon em pUSD. Guarde um pouco de POL para pagar as taxas da rede Polygon.',
    hc_q_predsell: 'Como vendo uma posição ou recebo os ganhos?',
    hc_a_predsell: 'Suas posições aparecem na página Previsões. Vender antes do resultado e resgatar ganhos ainda não está disponível dentro da GROM. As cotas estão na sua própria carteira na Polygon, então nada se perde: você pode vendê-las ou resgatá-las em qualquer app que suporte esses mercados.',
    hc_q_stocks: 'O que são ações tokenizadas?',
    hc_a_stocks: 'Tokens que acompanham o preço de uma ação ou ETF real, como Apple, Tesla, Nvidia ou fundos do S&P 500. Você compra com cripto na Solana, Ethereum, BNB Chain, Arbitrum, Base e outras redes e guarda na sua carteira. Tokens não são ações: direitos como voto dependem dos termos do emissor do token.',
    hc_q_stocks247: 'Posso negociar à noite e nos fins de semana?',
    hc_a_stocks247: 'Sim, 24/7. Quando a bolsa está fechada, o preço do token pode diferir do último preço da bolsa; a janela da ordem mostra essa diferença antes da compra.',
    hc_q_stocksregion: 'Quem pode comprar ações tokenizadas?',
    hc_a_stocksregion: 'Não estão disponíveis em todos os países. Ações tokenizadas podem ser instrumentos financeiros regulados onde você mora, então confira as regras locais antes de comprar.',
    hc_q_gacha: 'O que é Gacha?',
    hc_a_gacha: 'Gacha são pacotes de cards colecionáveis reais e avaliados, guardados em um cofre. Você abre um pacote, recebe um card aleatório e ele chega à sua carteira como NFT. Dá para testar primeiro uma abertura demo gratuita. Para maiores de 18 anos, e pode não estar disponível no seu país.',
    hc_q_packpay: 'Como pago um pacote?',
    hc_a_packpay: 'Com USDC na Base, Arbitrum ou Solana, ou USDG na Robinhood Chain; nessas redes o parceiro paga a taxa de rede. Vindo de outra rede, troque primeiro por USDC na Base.',
    hc_q_buyback: 'Posso revender um card?',
    hc_a_buyback: 'Sim. Até 72 horas depois da abertura você pode revender o card pela parcela de recompra indicada no pacote, normalmente 85–93% do valor do card. Depois de 72 horas o card simplesmente fica na sua carteira.',
    hc_q_earn: 'O que é Earn?',
    hc_a_earn: 'Earn permite depositar tokens em cofres DeFi (mais de 300 para escolher) com rendimento variável. Os depósitos vão da sua carteira direto para o cofre; a GROM cobra 0,2% mais a taxa de rede. O rendimento não é garantido e os cofres têm riscos de protocolo e de ativo.',
    hc_q_earnwd: 'Como saco do Earn?',
    hc_a_earnwd: 'Abra o cofre no Earn e escolha Sacar. Se um cofre não permitir saque pela GROM, você verá um link para o app do próprio cofre.',
    hc_q_portfolio: 'Onde vejo meus saldos e operações?',
    hc_a_portfolio: 'O Portfólio mostra seus tokens em todas as redes, o saldo de trading e as carteiras conectadas. O Histórico lista swaps, spot, futuros, previsões e ações, com filtros e exportação CSV.',
    hc_q_ref: 'Como funciona o programa de indicações?',
    hc_a_ref: 'Abra Indicações para obter seu link e código de convite. Um amigo conta como seu convite quando a carteira nova dele se conecta e faz login pelo seu link em até 30 dias. O acompanhamento de convites já funciona; recompensas e pagamentos ainda não foram lançados.',
    hc_q_lang: 'Como mudo o idioma?',
    hc_a_lang: 'Use o ícone de globo na barra superior.',
    hc_q_safe: 'Como mantenho meus fundos seguros?',
    hc_a_safe: 'A GROM nunca pede sua frase-semente ou chave privada, e o suporte nunca escreve para você primeiro. Antes de assinar, confira se a barra de endereço mostra grom.exchange e leia o que a carteira pede para confirmar. Links oficiais: grom.exchange, X @GromExchange e o canal do Telegram @Grom_DeFi.',
    hc_q_scam: 'Alguém oferece ajuda por mensagem privada. É a GROM?',
    hc_a_scam: 'Não. O suporte da GROM responde só a partir de support.grom@gmail.com e nunca pede para você enviar fundos, compartilhar a frase-semente ou instalar algo. Denuncie essas mensagens para nós.',
    hc_q_contact: 'Como falo com a equipe?',
    hc_q_ai: 'Existe um assistente?',
    hc_a_ai: 'Sim. O assistente de IA responde perguntas sobre a GROM no seu idioma. Para qualquer coisa sobre seus próprios fundos ou uma transação travada, escreva para o suporte com o hash da transação.'
  };
  HC.vi = {
    pg_help_title: 'Trợ giúp & hỗ trợ',
    hc_sub: 'Giải đáp về swap, phí, ví và mọi sản phẩm của GROM — cùng cách liên hệ đội ngũ.',
    hc_card_wallet_d: 'GROM không lưu ký: không nạp tiền vào sàn, không xếp hàng rút tiền. Tiền nằm trong ví của bạn và mỗi giao dịch là một giao dịch do bạn ký.',
    hc_card_markets_t: 'Mọi thứ từ một ví',
    hc_card_markets_d: 'Swap, hợp đồng tương lai và spot, dự đoán, cổ phiếu token hóa, gói thẻ và Earn — tất cả từ một ví đã kết nối.',
    hc_card_markets_f: 'Swap · Futures · Dự đoán · Cổ phiếu · Gói · Earn',
    hc_card_support_d: 'Gửi email kèm sản phẩm, địa chỉ ví, mạng, thời gian UTC và mã hash giao dịch — như vậy chúng tôi trả lời nhanh hơn.',
    hc_qa_email: 'Email hỗ trợ', hc_qa_tg_d: 'Kênh tin tức · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'Cần gửi những gì', hc_qa_contact_d: 'Để được trả lời nhanh',
    help_faq_title: 'Câu hỏi thường gặp',
    hc_search_ph: 'Tìm: swap, phí, ví…', hc_cat_all: 'Tất cả',
    hc_empty: 'Không tìm thấy. Hãy thử từ khác hoặc gửi email tới support.grom@gmail.com.',
    hc_g_start: 'Bắt đầu', hc_g_swap: 'Swap', hc_g_trade: 'Futures & spot', hc_g_predict: 'Dự đoán',
    hc_g_stocks: 'Cổ phiếu', hc_g_packs: 'Gói Gacha', hc_g_earn: 'Earn', hc_g_account: 'Danh mục & giới thiệu',
    hc_g_safety: 'Bảo mật', hc_g_support: 'Hỗ trợ',
    hc_q_what: 'GROM là gì?',
    hc_a_what: 'GROM là một terminal DeFi không lưu ký. Từ chính ví của mình, bạn có thể swap token trên hơn 15 mạng, giao dịch futures và spot, giao dịch dự đoán, mua cổ phiếu token hóa 24/7, mở gói thẻ và gửi vào các vault Earn.',
    hc_q_connect: 'Làm sao để kết nối ví?',
    hc_a_connect: 'Nhấn Kết nối ví ở trên cùng và chọn ví của bạn: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana) hoặc TronLink (Tron). Ví khác kết nối qua WalletConnect: quét mã QR bằng điện thoại. Trên điện thoại, mở grom.exchange trong trình duyệt tích hợp của ví thường hoạt động tốt nhất.',
    hc_q_signin: 'Vì sao GROM yêu cầu tôi ký một tin nhắn?',
    hc_a_signin: 'Việc ký chứng minh ví là của bạn và đăng nhập trong 24 giờ (thông báo, giới thiệu, lịch sử). Ký miễn phí, không gửi giao dịch nào và không thể di chuyển tiền của bạn. Swap vẫn hoạt động khi chưa đăng nhập.',
    hc_q_cust: 'GROM có giữ tiền của tôi không?',
    hc_a_cust: 'Không. GROM không lưu ký: không có nạp tiền vào sàn và không có hàng chờ rút. Mỗi giao dịch là một giao dịch bạn ký trong ví của mình, và token về thẳng địa chỉ của bạn. Chúng tôi không bao giờ thấy khóa hay cụm từ khôi phục của bạn.',
    hc_q_kyc: 'Có cần KYC không?',
    hc_a_kyc: 'Không. Không cần đăng ký, email hay giấy tờ: ví chính là tài khoản của bạn. Các dịch vụ đối tác và một số quốc gia có quy định riêng, nên một số sản phẩm có thể không khả dụng ở khu vực của bạn.',
    hc_q_funds: 'Làm sao để nạp tiền?',
    hc_a_funds: 'Không có nạp tiền vào GROM: bạn giao dịch từ chính ví của mình. Hãy gửi crypto đến địa chỉ ví của bạn từ ví khác hoặc từ sàn. Để sao chép địa chỉ, mở menu ví ở đầu trang. Giữ một ít coin của mạng (ETH, BNB, SOL, POL…) để trả phí mạng.',
    hc_q_swap: 'Swap hoạt động thế nào?',
    hc_a_swap: 'Chọn token và mạng, nhập số lượng. GROM so sánh tuyến từ nhiều aggregator và bridge rồi hiển thị báo giá tốt nhất: số bạn nhận, các khoản phí và thời gian dự kiến. Kiểm tra và xác nhận trong ví; token sẽ về địa chỉ của bạn.',
    hc_q_chains: 'Hỗ trợ những mạng nào?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin và Tron, cùng các mạng mới hơn như HyperEVM, Monad, Robinhood Chain, Plasma, X Layer và Arc. Bạn có thể swap trong một mạng hoặc giữa các mạng.',
    hc_q_fee: 'Phí là bao nhiêu?',
    hc_a_fee: 'Swap: phí GROM 0,2% trên hầu hết các tuyến cộng phí mạng (gas); tuyến giữa các mạng có thể thêm phí bridge. Báo giá hiển thị mọi khoản phí trước khi bạn ký. Earn: 0,2%. Futures và spot: 0,05% cộng thêm phí giao dịch của sàn. Dự đoán và cổ phiếu: phí hiển thị trong cửa sổ lệnh.',
    hc_q_slip: 'Trượt giá (slippage) là gì?',
    hc_a_slip: 'Trượt giá là mức giá có thể thay đổi giữa lúc báo giá và lúc khớp. Mặc định là 0,5% và bạn có thể đổi bằng nút ⚙ ở đầu bảng swap. Nếu giá biến động nhiều hơn, swap sẽ bị hủy thay vì khớp ở tỷ giá tệ hơn. Chỉ nên tăng nhẹ với token biến động mạnh hoặc thanh khoản thấp.',
    hc_q_time: 'Một lần swap mất bao lâu?',
    hc_a_time: 'Trong một mạng: thường vài giây. Giữa các mạng: thường 1–5 phút, lâu hơn khi mạng bận. Tuyến Bitcoin phải chờ xác nhận khối nên lâu hơn. Báo giá hiển thị thời gian dự kiến.',
    hc_q_approve: 'Vì sao tôi phải xác nhận hai giao dịch?',
    hc_a_approve: 'Trên các mạng EVM, giao dịch đầu tiên với một token thường là phê duyệt (approve) cho phép hợp đồng swap dùng token đó; giao dịch thứ hai là swap. Mỗi token chỉ cần phê duyệt một lần.',
    hc_q_failed: 'Swap của tôi thất bại hoặc bị treo. Phải làm gì?',
    hc_a_failed: 'Xem trạng thái trong Swap gần đây ở bảng swap hoặc trên trang Lịch sử. Chuyển giữa các mạng có thể lâu hơn dự kiến và GROM vẫn tiếp tục theo dõi, nên hãy chờ trước khi swap lại. Nếu tuyến thất bại, bridge thường hoàn tiền về ví của bạn trên mạng nguồn, đôi khi dưới dạng stablecoin. Nếu sau một giờ vẫn chưa nhận được gì, hãy gửi email cho chúng tôi kèm mã hash giao dịch.',
    hc_q_whyfail: 'Vì sao swap có thể thất bại?',
    hc_a_whyfail: 'Lý do thường gặp: giá biến động vượt mức trượt giá, không đủ coin trả phí mạng, token thu thuế chuyển, thanh khoản thấp hoặc yêu cầu bị từ chối trong ví. Làm mới báo giá, kiểm tra số dư phí mạng rồi thử lại.',
    hc_q_perps: 'Futures hoạt động thế nào?',
    hc_a_perps: 'Hợp đồng tương lai vĩnh cửu cho phép mở long hoặc short có đòn bẩy trên sổ lệnh on-chain; giới hạn đòn bẩy tùy theo thị trường. Các cặp spot giao dịch cùng nơi. Ký quỹ của bạn là USDC trong số dư giao dịch gắn với ví, và chỉ ví của bạn mới rút được.',
    hc_q_deposit: 'Làm sao nạp số dư giao dịch?',
    hc_a_deposit: 'Nạp USDC trên Arbitrum từ 5 USD ở trang Trade hoặc Danh mục. Nếu bạn giữ token khác, GROM sẽ swap nó sang USDC trên Arbitrum trước. Khoản nạp thường đến trong một đến hai phút.',
    hc_q_withdraw: 'Làm sao để rút?',
    hc_a_withdraw: 'Rút từ số dư giao dịch về ví của bạn trên Arbitrum, từ 2 USD. Sàn thu phí 1 USD và thường mất khoảng 5 phút. Dùng Chuyển trên trang Danh mục để chuyển tiền giữa spot và futures.',
    hc_q_liq: 'Thanh lý là gì?',
    hc_a_liq: 'Nếu giá đi ngược vị thế có đòn bẩy và ký quỹ giảm dưới mức yêu cầu, vị thế sẽ tự động bị đóng và bạn có thể mất số ký quỹ đó. Đòn bẩy thấp hơn giúp giá thanh lý ở xa hơn; hãy theo dõi nó trên vị thế đang mở.',
    hc_q_pred: 'Dự đoán hoạt động thế nào?',
    hc_a_pred: 'Bạn mua cổ phần CÓ hoặc KHÔNG cho kết quả của một sự kiện. Giá cổ phần, từ 0,01 đến 0,99 USD, phản ánh xác suất thị trường dành cho kết quả đó. Nếu kết quả của bạn xảy ra, mỗi cổ phần trả 1 USD; nếu không, không trả gì. Lệnh là thật, trên Polygon, được ký bằng ví EVM của bạn; tối thiểu 1 USD.',
    hc_q_pusd: 'Làm sao nạp tiền cho dự đoán?',
    hc_a_pusd: 'Dự đoán dùng pUSD trên Polygon. Trong cửa sổ lệnh, bạn có thể swap bất kỳ token nào sang pUSD hoặc đổi USDC.e trên Polygon sang pUSD. Giữ một ít POL để trả phí mạng Polygon.',
    hc_q_predsell: 'Làm sao bán vị thế hoặc nhận tiền thắng?',
    hc_a_predsell: 'Các vị thế của bạn hiển thị trên trang Dự đoán. Bán trước khi có kết quả và nhận tiền thắng hiện chưa có trong GROM. Cổ phần nằm trong ví của bạn trên Polygon nên không mất gì: bạn có thể bán hoặc đổi chúng trong bất kỳ ứng dụng nào hỗ trợ các thị trường này.',
    hc_q_stocks: 'Cổ phiếu token hóa là gì?',
    hc_a_stocks: 'Là token theo giá của một cổ phiếu hoặc ETF thật, như Apple, Tesla, Nvidia hay các quỹ S&P 500. Bạn mua bằng crypto trên Solana, Ethereum, BNB Chain, Arbitrum, Base và các mạng khác, rồi giữ trong ví. Token không phải là cổ phiếu: các quyền như biểu quyết tùy theo điều khoản của bên phát hành token.',
    hc_q_stocks247: 'Tôi có thể giao dịch ban đêm và cuối tuần không?',
    hc_a_stocks247: 'Có, 24/7. Khi sàn chứng khoán đóng cửa, giá token có thể khác giá đóng cửa gần nhất; cửa sổ lệnh hiển thị chênh lệch này trước khi bạn mua.',
    hc_q_stocksregion: 'Ai có thể mua cổ phiếu token hóa?',
    hc_a_stocksregion: 'Không phải quốc gia nào cũng có. Cổ phiếu token hóa có thể là công cụ tài chính được quản lý ở nơi bạn sống, vì vậy hãy kiểm tra quy định địa phương trước khi mua.',
    hc_q_gacha: 'Gacha là gì?',
    hc_a_gacha: 'Gacha là các gói thẻ sưu tầm thật đã được chấm điểm, cất trong kho. Bạn mở gói, nhận một thẻ ngẫu nhiên và thẻ về ví của bạn dưới dạng NFT. Bạn có thể thử mở demo miễn phí trước. Dành cho người từ 18 tuổi và có thể không khả dụng ở quốc gia của bạn.',
    hc_q_packpay: 'Thanh toán gói thế nào?',
    hc_a_packpay: 'Bằng USDC trên Base, Arbitrum hoặc Solana, hoặc USDG trên Robinhood Chain; trên các mạng này đối tác trả phí mạng. Nếu từ mạng khác, hãy swap sang USDC trên Base trước.',
    hc_q_buyback: 'Tôi có thể bán lại thẻ không?',
    hc_a_buyback: 'Có. Trong 72 giờ sau khi mở, bạn có thể bán lại thẻ theo tỷ lệ mua lại ghi trên gói, thường 85–93% giá trị thẻ. Sau 72 giờ, thẻ đơn giản là nằm lại trong ví của bạn.',
    hc_q_earn: 'Earn là gì?',
    hc_a_earn: 'Earn cho phép gửi token vào các vault DeFi (hơn 300 lựa chọn) để nhận lợi suất thay đổi. Tiền gửi đi thẳng từ ví của bạn vào vault; GROM thu 0,2% cộng phí mạng. Lợi suất không được đảm bảo và vault có rủi ro giao thức và tài sản.',
    hc_q_earnwd: 'Làm sao rút khỏi Earn?',
    hc_a_earnwd: 'Mở vault trong Earn và chọn Rút. Nếu vault không cho rút qua GROM, bạn sẽ thấy liên kết tới ứng dụng riêng của vault.',
    hc_q_portfolio: 'Xem số dư và giao dịch ở đâu?',
    hc_a_portfolio: 'Danh mục hiển thị token của bạn trên mọi mạng, số dư giao dịch và các ví đã kết nối. Lịch sử liệt kê swap, spot, futures, dự đoán và cổ phiếu, có bộ lọc và xuất CSV.',
    hc_q_ref: 'Chương trình giới thiệu hoạt động thế nào?',
    hc_a_ref: 'Mở Giới thiệu để lấy liên kết và mã mời. Một người bạn được tính là lời mời của bạn khi ví mới của họ kết nối và đăng nhập qua liên kết của bạn trong vòng 30 ngày. Theo dõi lời mời đã hoạt động; phần thưởng và chi trả chưa ra mắt.',
    hc_q_lang: 'Làm sao đổi ngôn ngữ?',
    hc_a_lang: 'Dùng biểu tượng quả địa cầu trên thanh trên cùng.',
    hc_q_safe: 'Làm sao giữ tiền an toàn?',
    hc_a_safe: 'GROM không bao giờ hỏi cụm từ khôi phục hay khóa riêng của bạn, và bộ phận hỗ trợ không bao giờ nhắn tin cho bạn trước. Trước khi ký, hãy kiểm tra thanh địa chỉ hiển thị grom.exchange và đọc kỹ điều ví yêu cầu xác nhận. Liên kết chính thức: grom.exchange, X @GromExchange và kênh Telegram @Grom_DeFi.',
    hc_q_scam: 'Có người đề nghị giúp qua tin nhắn riêng. Đó có phải GROM?',
    hc_a_scam: 'Không. Hỗ trợ GROM chỉ trả lời từ support.grom@gmail.com và không bao giờ yêu cầu bạn gửi tiền, chia sẻ cụm từ khôi phục hay cài đặt bất cứ thứ gì. Hãy báo cho chúng tôi về những tin nhắn như vậy.',
    hc_q_contact: 'Làm sao liên hệ đội ngũ?',
    hc_q_ai: 'Có trợ lý không?',
    hc_a_ai: 'Có. Trợ lý AI trả lời câu hỏi về GROM bằng ngôn ngữ của bạn. Với mọi vấn đề về tiền của bạn hoặc giao dịch bị treo, hãy gửi email cho bộ phận hỗ trợ kèm mã hash giao dịch.'
  };
  HC.id = {
    pg_help_title: 'Bantuan & dukungan',
    hc_sub: 'Jawaban tentang swap, biaya, dompet, dan setiap produk GROM — serta cara menghubungi tim.',
    hc_card_wallet_d: 'GROM non-kustodian: tidak ada setoran ke bursa, tidak ada antrean penarikan. Dana tetap di dompet Anda dan setiap transaksi adalah transaksi yang Anda tanda tangani.',
    hc_card_markets_t: 'Semuanya dari satu dompet',
    hc_card_markets_d: 'Swap, futures dan spot, prediksi, saham tokenisasi, paket kartu, dan Earn — semuanya dari satu dompet yang terhubung.',
    hc_card_markets_f: 'Swap · Futures · Prediksi · Saham · Paket · Earn',
    hc_card_support_d: 'Kirim email berisi produk, alamat dompet, jaringan, waktu UTC, dan hash transaksi — itu membantu kami menjawab lebih cepat.',
    hc_qa_email: 'Email dukungan', hc_qa_tg_d: 'Kanal berita · @Grom_DeFi', hc_qa_x: 'X (Twitter)',
    hc_qa_contact: 'Apa yang perlu disertakan', hc_qa_contact_d: 'Agar cepat dijawab',
    help_faq_title: 'Pertanyaan umum',
    hc_search_ph: 'Cari: swap, biaya, dompet…', hc_cat_all: 'Semua',
    hc_empty: 'Tidak ditemukan. Coba kata lain atau kirim email ke support.grom@gmail.com.',
    hc_g_start: 'Memulai', hc_g_swap: 'Swap', hc_g_trade: 'Futures & spot', hc_g_predict: 'Prediksi',
    hc_g_stocks: 'Saham', hc_g_packs: 'Paket Gacha', hc_g_earn: 'Earn', hc_g_account: 'Portofolio & referral',
    hc_g_safety: 'Keamanan', hc_g_support: 'Dukungan',
    hc_q_what: 'Apa itu GROM?',
    hc_a_what: 'GROM adalah terminal DeFi non-kustodian. Dari dompet Anda sendiri, Anda bisa swap token di lebih dari 15 jaringan, trading futures dan spot, trading prediksi, membeli saham tokenisasi 24/7, membuka paket kartu, dan menyetor ke vault Earn.',
    hc_q_connect: 'Bagaimana cara menghubungkan dompet?',
    hc_a_connect: 'Ketuk Hubungkan Dompet di bagian atas dan pilih dompet Anda: MetaMask, Trust Wallet, Binance Web3 Wallet, OKX Wallet, Coinbase Wallet, Phantom (Solana), atau TronLink (Tron). Dompet lain terhubung lewat WalletConnect: pindai kode QR dengan ponsel. Di ponsel, membuka grom.exchange di browser bawaan dompet biasanya paling lancar.',
    hc_q_signin: 'Mengapa GROM meminta saya menandatangani pesan?',
    hc_a_signin: 'Tanda tangan membuktikan dompet itu milik Anda dan membuat Anda masuk selama 24 jam (notifikasi, referral, riwayat). Gratis, tidak mengirim transaksi, dan tidak dapat memindahkan dana Anda. Swap tetap berfungsi tanpa masuk.',
    hc_q_cust: 'Apakah GROM menyimpan dana saya?',
    hc_a_cust: 'Tidak. GROM non-kustodian: tidak ada setoran ke bursa dan tidak ada antrean penarikan. Setiap transaksi Anda tanda tangani di dompet sendiri, dan token masuk ke alamat Anda. Kami tidak pernah melihat kunci atau frasa pemulihan Anda.',
    hc_q_kyc: 'Apakah perlu KYC?',
    hc_a_kyc: 'Tidak. Tidak ada pendaftaran, email, atau identitas: dompet Anda adalah akun Anda. Layanan mitra dan beberapa negara punya aturan sendiri, jadi produk tertentu mungkin tidak tersedia di wilayah Anda.',
    hc_q_funds: 'Bagaimana cara menambah dana?',
    hc_a_funds: 'Tidak ada setoran ke GROM: Anda trading dari dompet sendiri. Kirim kripto ke alamat dompet Anda dari dompet lain atau dari bursa. Untuk menyalin alamat, buka menu dompet di bagian atas halaman. Simpan sedikit koin jaringan (ETH, BNB, SOL, POL…) untuk membayar biaya jaringan.',
    hc_q_swap: 'Bagaimana swap bekerja?',
    hc_a_swap: 'Pilih token dan jaringan, lalu masukkan jumlah. GROM membandingkan rute dari beberapa agregator dan bridge lalu menampilkan penawaran terbaik: jumlah yang Anda terima, biaya, dan perkiraan waktu. Periksa dan konfirmasi di dompet; token akan masuk ke alamat Anda.',
    hc_q_chains: 'Jaringan apa saja yang didukung?',
    hc_a_chains: 'Ethereum, BNB Chain, Arbitrum, Base, Optimism, Polygon, Avalanche, Linea, Solana, Bitcoin, dan Tron, ditambah jaringan baru seperti HyperEVM, Monad, Robinhood Chain, Plasma, X Layer, dan Arc. Anda bisa swap dalam satu jaringan atau antarjaringan.',
    hc_q_fee: 'Berapa biayanya?',
    hc_a_fee: 'Swap: biaya GROM 0,2% di sebagian besar rute ditambah biaya jaringan (gas); rute antarjaringan bisa menambah biaya bridge. Penawaran menampilkan semua biaya sebelum Anda menandatangani. Earn: 0,2%. Futures dan spot: 0,05% di atas biaya trading platform. Prediksi dan saham: biaya ditampilkan di jendela order.',
    hc_q_slip: 'Apa itu slippage?',
    hc_a_slip: 'Slippage adalah seberapa jauh harga boleh bergerak antara penawaran dan eksekusi. Bawaannya 0,5% dan bisa diubah lewat tombol ⚙ di bagian atas panel swap. Jika harga bergerak lebih jauh, swap dibatalkan alih-alih dieksekusi pada kurs yang lebih buruk. Naikkan sedikit hanya untuk token yang volatil atau likuiditasnya rendah.',
    hc_q_time: 'Berapa lama sebuah swap?',
    hc_a_time: 'Dalam satu jaringan: biasanya beberapa detik. Antarjaringan: biasanya 1–5 menit, lebih lama saat jaringan sibuk. Rute Bitcoin menunggu konfirmasi blok sehingga lebih lama. Penawaran menampilkan perkiraan waktu.',
    hc_q_approve: 'Mengapa saya mengonfirmasi dua transaksi?',
    hc_a_approve: 'Di jaringan EVM, transaksi pertama untuk sebuah token biasanya adalah persetujuan (approve) agar kontrak swap boleh memakai token itu; yang kedua adalah swap-nya. Persetujuan hanya perlu sekali per token.',
    hc_q_failed: 'Swap saya gagal atau macet. Apa yang harus dilakukan?',
    hc_a_failed: 'Periksa status di Swap terbaru pada panel swap atau di halaman Riwayat. Transfer antarjaringan bisa lebih lama dari perkiraan dan GROM terus memantaunya, jadi tunggu sebelum swap lagi. Jika rute gagal, bridge biasanya mengembalikan dana ke dompet Anda di jaringan asal, kadang dalam bentuk stablecoin. Jika setelah satu jam belum ada yang masuk, kirimkan hash transaksi kepada kami lewat email.',
    hc_q_whyfail: 'Mengapa swap bisa gagal?',
    hc_a_whyfail: 'Penyebab umum: harga bergerak melebihi slippage Anda, koin untuk biaya jaringan tidak cukup, token mengenakan pajak transfer, likuiditas rendah, atau permintaan ditolak di dompet. Perbarui penawaran, periksa saldo untuk biaya jaringan, lalu coba lagi.',
    hc_q_perps: 'Bagaimana futures bekerja?',
    hc_a_perps: 'Futures perpetual memungkinkan Anda long atau short dengan leverage di order book on-chain; batas leverage tergantung pasar. Pasangan spot diperdagangkan di tempat yang sama. Margin Anda berupa USDC di saldo trading yang terhubung ke dompet Anda, dan hanya dompet Anda yang bisa menariknya.',
    hc_q_deposit: 'Bagaimana mengisi saldo trading?',
    hc_a_deposit: 'Setor USDC di Arbitrum mulai $5 di halaman Trade atau Portofolio. Jika Anda memegang token lain, GROM akan menukarnya dulu ke USDC di Arbitrum. Setoran biasanya masuk dalam satu atau dua menit.',
    hc_q_withdraw: 'Bagaimana cara menarik dana?',
    hc_a_withdraw: 'Tarik dari saldo trading ke dompet Anda di Arbitrum, mulai $2. Platform mengenakan biaya $1 dan biasanya butuh sekitar 5 menit. Gunakan Transfer di halaman Portofolio untuk memindahkan dana antara spot dan futures.',
    hc_q_liq: 'Apa itu likuidasi?',
    hc_a_liq: 'Jika harga bergerak melawan posisi ber-leverage dan margin Anda turun di bawah batas yang disyaratkan, posisi ditutup otomatis dan Anda bisa kehilangan margin tersebut. Leverage lebih rendah membuat harga likuidasi lebih jauh; pantau di posisi yang terbuka.',
    hc_q_pred: 'Bagaimana prediksi bekerja?',
    hc_a_pred: 'Anda membeli saham YA atau TIDAK atas hasil sebuah peristiwa. Harga saham, dari $0,01 sampai $0,99, mencerminkan peluang yang diberikan pasar untuk hasil itu. Jika hasil pilihan Anda terjadi, setiap saham membayar $1; jika tidak, tidak membayar apa pun. Order bersifat nyata, di Polygon, ditandatangani di dompet EVM Anda; minimum $1.',
    hc_q_pusd: 'Bagaimana mengisi dana untuk prediksi?',
    hc_a_pusd: 'Prediksi menggunakan pUSD di Polygon. Di jendela order Anda bisa swap token apa pun ke pUSD, atau mengonversi USDC.e di Polygon ke pUSD. Simpan sedikit POL untuk membayar biaya jaringan Polygon.',
    hc_q_predsell: 'Bagaimana menjual posisi atau mengambil kemenangan?',
    hc_a_predsell: 'Posisi Anda tercantum di halaman Prediksi. Menjual sebelum hasil keluar dan mengambil kemenangan belum tersedia di GROM. Saham itu ada di dompet Anda sendiri di Polygon, jadi tidak ada yang hilang: Anda bisa menjual atau menebusnya di aplikasi mana pun yang mendukung pasar ini.',
    hc_q_stocks: 'Apa itu saham tokenisasi?',
    hc_a_stocks: 'Token yang mengikuti harga saham atau ETF sungguhan, seperti Apple, Tesla, Nvidia, atau reksa dana S&P 500. Anda membelinya dengan kripto di Solana, Ethereum, BNB Chain, Arbitrum, Base, dan jaringan lain, lalu menyimpannya di dompet. Token bukan saham: hak seperti hak suara tergantung ketentuan penerbit token.',
    hc_q_stocks247: 'Bisakah trading malam hari dan akhir pekan?',
    hc_a_stocks247: 'Ya, 24/7. Saat bursa saham tutup, harga token bisa berbeda dari harga penutupan terakhir; jendela order menampilkan selisih ini sebelum Anda membeli.',
    hc_q_stocksregion: 'Siapa yang bisa membeli saham tokenisasi?',
    hc_a_stocksregion: 'Tidak tersedia di semua negara. Saham tokenisasi bisa merupakan instrumen keuangan yang diatur di tempat Anda tinggal, jadi periksa aturan setempat sebelum membeli.',
    hc_q_gacha: 'Apa itu Gacha?',
    hc_a_gacha: 'Gacha adalah paket kartu koleksi asli yang sudah dinilai dan disimpan di brankas. Anda membuka paket, mendapat kartu acak, dan kartu itu masuk ke dompet Anda sebagai NFT. Anda bisa mencoba pembukaan demo gratis dulu. Khusus 18+, dan mungkin tidak tersedia di negara Anda.',
    hc_q_packpay: 'Bagaimana cara membayar paket?',
    hc_a_packpay: 'Dengan USDC di Base, Arbitrum, atau Solana, atau USDG di Robinhood Chain; di jaringan ini mitra membayar biaya jaringan. Dari jaringan lain, swap dulu ke USDC di Base.',
    hc_q_buyback: 'Bisakah saya menjual kembali kartu?',
    hc_a_buyback: 'Bisa. Dalam 72 jam setelah dibuka, Anda dapat menjual kembali kartu dengan porsi buyback yang tertera di paket, biasanya 85–93% dari nilai kartu. Setelah 72 jam, kartu tetap di dompet Anda.',
    hc_q_earn: 'Apa itu Earn?',
    hc_a_earn: 'Earn memungkinkan Anda menyetor token ke vault DeFi (lebih dari 300 pilihan) untuk imbal hasil yang berubah-ubah. Setoran langsung dari dompet Anda ke vault; GROM mengenakan 0,2% ditambah biaya jaringan. Imbal hasil tidak dijamin, dan vault memiliki risiko protokol dan aset.',
    hc_q_earnwd: 'Bagaimana menarik dari Earn?',
    hc_a_earnwd: 'Buka vault di Earn dan pilih Tarik. Jika vault tidak mengizinkan penarikan lewat GROM, Anda akan melihat tautan ke aplikasi vault itu sendiri.',
    hc_q_portfolio: 'Di mana melihat saldo dan transaksi saya?',
    hc_a_portfolio: 'Portofolio menampilkan token Anda di semua jaringan, saldo trading, dan dompet yang terhubung. Riwayat mencantumkan swap, spot, futures, prediksi, dan saham, dengan filter dan ekspor CSV.',
    hc_q_ref: 'Bagaimana program referral bekerja?',
    hc_a_ref: 'Buka Referral untuk mendapatkan tautan dan kode undangan Anda. Teman dihitung sebagai undangan Anda ketika dompet barunya terhubung dan masuk lewat tautan Anda dalam 30 hari. Pelacakan undangan sudah berjalan; hadiah dan pembayaran belum diluncurkan.',
    hc_q_lang: 'Bagaimana mengganti bahasa?',
    hc_a_lang: 'Gunakan ikon bola dunia di bilah atas.',
    hc_q_safe: 'Bagaimana menjaga dana tetap aman?',
    hc_a_safe: 'GROM tidak pernah meminta frasa pemulihan atau kunci privat Anda, dan tim dukungan tidak pernah menghubungi Anda lebih dulu. Sebelum menandatangani, pastikan bilah alamat menampilkan grom.exchange dan baca apa yang diminta dompet untuk dikonfirmasi. Tautan resmi: grom.exchange, X @GromExchange, dan kanal Telegram @Grom_DeFi.',
    hc_q_scam: 'Seseorang menawarkan bantuan lewat pesan pribadi. Apakah itu GROM?',
    hc_a_scam: 'Bukan. Dukungan GROM hanya menjawab dari support.grom@gmail.com dan tidak pernah meminta Anda mengirim dana, membagikan frasa pemulihan, atau memasang apa pun. Laporkan pesan seperti itu kepada kami.',
    hc_q_contact: 'Bagaimana menghubungi tim?',
    hc_q_ai: 'Apakah ada asisten?',
    hc_a_ai: 'Ada. Asisten AI menjawab pertanyaan tentang GROM dalam bahasa Anda. Untuk apa pun terkait dana Anda sendiri atau transaksi yang macet, kirim email ke dukungan dengan hash transaksi.'
  };
  (function(){
    var M='<a href="mailto:support.grom@gmail.com?subject=GROM%20Support">support.grom@gmail.com</a>';
    var T='<a href="https://t.me/Grom_DeFi" target="_blank" rel="noopener">@Grom_DeFi</a>';
    var X='<a href="https://x.com/GromExchange" target="_blank" rel="noopener">@GromExchange</a>';
    HC.en.hc_a_contact_html='Email '+M+'. Include the product (Swap, Futures, Predictions, Stocks, Packs, Earn), your public wallet address, the network, the time in UTC, the transaction hash and a screenshot. Never send your seed phrase or private key. News and updates: Telegram '+T+' and X '+X+'.';
    HC.ru.hc_a_contact_html='Напишите на '+M+'. Укажите раздел (Обмен, Фьючерсы, Прогнозы, Акции, Паки, Earn), публичный адрес кошелька, сеть, время по UTC, хэш транзакции и приложите скриншот. Никогда не присылайте сид-фразу или приватный ключ. Новости и обновления: Telegram '+T+' и X '+X+'.';
    HC.es.hc_a_contact_html='Escribe a '+M+'. Indica el producto (Swap, Futuros, Predicciones, Acciones, Packs, Earn), tu dirección pública de wallet, la red, la hora en UTC, el hash de la transacción y una captura. Nunca envíes tu frase semilla ni tu clave privada. Noticias y novedades: Telegram '+T+' y X '+X+'.';
    HC.tr.hc_a_contact_html=M+' adresine e-posta gönderin. Ürünü (Swap, Vadeli, Tahminler, Hisseler, Paketler, Earn), herkese açık cüzdan adresinizi, ağı, UTC saatini, işlem hash\'ini ve bir ekran görüntüsünü ekleyin. Kurtarma ifadenizi veya özel anahtarınızı asla göndermeyin. Haberler ve güncellemeler: Telegram '+T+' ve X '+X+'.';
    HC.zh.hc_a_contact_html='请发邮件至 '+M+'。请注明产品（兑换、合约、预测、股票、卡包、Earn）、公开钱包地址、网络、UTC 时间、交易哈希并附上截图。切勿发送助记词或私钥。新闻与更新：Telegram '+T+' 和 X '+X+'。';
    HC.ar.hc_a_contact_html='راسلنا على '+M+'. اذكر المنتج (المبادلة، العقود الآجلة، التوقعات، الأسهم، الحزم، Earn) وعنوان محفظتك العام والشبكة والوقت بتوقيت UTC ومعرّف المعاملة وأرفق لقطة شاشة. لا ترسل أبدًا عبارة الاسترداد أو المفتاح الخاص. الأخبار والتحديثات: تيليجرام '+T+' وX '+X+'.';
    HC.hi.hc_a_contact_html=M+' पर ईमेल करें। प्रोडक्ट (स्वैप, फ्यूचर्स, प्रेडिक्शन, स्टॉक, पैक, Earn), अपना पब्लिक वॉलेट एड्रेस, नेटवर्क, UTC में समय, ट्रांज़ैक्शन हैश और एक स्क्रीनशॉट शामिल करें। अपना सीड फ़्रेज़ या प्राइवेट की कभी न भेजें। न्यूज़ और अपडेट: Telegram '+T+' और X '+X+'।';
    HC.pt.hc_a_contact_html='Escreva para '+M+'. Informe o produto (Swap, Futuros, Previsões, Ações, Pacotes, Earn), o endereço público da carteira, a rede, o horário em UTC, o hash da transação e uma captura de tela. Nunca envie sua frase-semente ou chave privada. Notícias e novidades: Telegram '+T+' e X '+X+'.';
    HC.vi.hc_a_contact_html='Gửi email tới '+M+'. Ghi rõ sản phẩm (Swap, Futures, Dự đoán, Cổ phiếu, Gói, Earn), địa chỉ ví công khai, mạng, thời gian UTC, mã hash giao dịch và ảnh chụp màn hình. Không bao giờ gửi cụm từ khôi phục hay khóa riêng. Tin tức và cập nhật: Telegram '+T+' và X '+X+'.';
    HC.id.hc_a_contact_html='Kirim email ke '+M+'. Sertakan produk (Swap, Futures, Prediksi, Saham, Paket, Earn), alamat dompet publik, jaringan, waktu UTC, hash transaksi, dan tangkapan layar. Jangan pernah mengirim frasa pemulihan atau kunci privat. Berita dan pembaruan: Telegram '+T+' dan X '+X+'.';
  })();

  // pt, vi and id are created later by grom-i18n-more.js, which merges these packs over its own.
  window.GROM_HELP_HC = HC;
  var S = window.GROM_STR;
  if (!S) return;
  Object.keys(S).forEach(function (l) {
    if (!S[l]) return;
    Object.assign(S[l], HC[l] || HC.en);
  });
  if (typeof window.applyI18n === 'function') window.applyI18n();
})();
