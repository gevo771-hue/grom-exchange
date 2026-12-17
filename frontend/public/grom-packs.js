/* GROM · Gacha — collectible card packs (house machines of Collector Crypt).
 * Product module (loaded by gromEnsureProductModule('packs')). Renders inside #page-packs only.
 * Buying: the backend asks the partner for a pack, checks the payment against pinned addresses and
 * the catalog price, then the user signs in their own wallet:
 *   Base / Arbitrum / Robinhood Chain — one EIP-712 signature (USDC / USDG), gas paid by the partner;
 *   Solana — one USDC transfer, network fee paid by the partner.
 * GROM never signs or sends anything for the user and never holds funds.
 * Look: GROM's own foil packs (no partner art on the wrapper), holo cards, a tear-to-open reveal. */
(function () {
  'use strict';
  if (window.gromPacks) return;

  var API = '/api/gacha';
  var W3_SRC = 'https://unpkg.com/@solana/web3.js@1.98.4/lib/index.iife.min.js';
  var W3_SRI = 'sha384-I45YF+S0YGWIolUyTksLk9TNtTqaDgZg8e6T1OoBoJvvFmphqYNIPZw3Kl0TkZNN';
  /* Same pins as the backend: a payment to anything else is refused before the wallet opens. */
  var TOKEN = {
    8453: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    42161: '0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    4663: '0x5fc5360d0400a0fd4f2af552add042d716f1d168',
    84532: '0x036cbd53842c5426634e7929541ec2318f3dcf7e',
  };
  var VAULT = {
    8453: '0xcaf560ff1df73ab51fdb5eedb834581cbc82611f',
    42161: '0xcaf560ff1df73ab51fdb5eedb834581cbc82611f',
    4663: '0xcaf560ff1df73ab51fdb5eedb834581cbc82611f',
    84532: '0x157f7610fa96d3b6b8d3e70538132e35b8e34fcb',
  };
  var CHAIN_ICON = 'https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/';
  var ICON_KEY = { solana: 'solana', base: 'base', arbitrum: 'arbitrum', robinhood: 'robinhood', 'base-sepolia': 'base' };
  var OTHER_CHAINS = ['ethereum', 'bsc', 'polygon', 'optimism', 'avalanche', 'tron'];
  var RAR = ['common', 'uncommon', 'rare', 'epic'];
  var CATS = ['all', 'pokemon', 'onepiece', 'sports', 'watch', 'other'];
  var SHARE_URL = 'https://grom.exchange/swap#packs';

  /* Original category glyphs (no brand marks). */
  var ICONS = {
    all: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.6"/><rect x="11" y="3" width="6" height="6" rx="1.6"/><rect x="3" y="11" width="6" height="6" rx="1.6"/><rect x="11" y="11" width="6" height="6" rx="1.6"/></svg>',
    pokemon: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11.6 1.8 4.2 11.2h4.9l-1.3 7 7.9-10.1H10.6z"/></svg>',
    onepiece: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="4.6"/><circle cx="10" cy="10" r="1.4" fill="currentColor"/><path d="M10 1.5v4M10 14.5v4M1.5 10h4M14.5 10h4M4 4l2.8 2.8M13.2 13.2 16 16M16 4l-2.8 2.8M6.8 13.2 4 16" stroke-linecap="round"/></svg>',
    sports: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="7.6"/><path d="M2.6 8.2c3.2.9 5.4 3.4 6.2 9.3M17.4 11.8c-3.2-.9-5.4-3.4-6.2-9.3M5 4.4c3.6 2 6.6 6 10 11.2"/></svg>',
    other: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.2 5.1 5.5.5-4.2 3.6 1.3 5.4L10 13.6l-4.8 2.8 1.3-5.4L2.3 7.4l5.5-.5z"/></svg>',
    watch: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 4.2 7.6 1.5h4.8l.6 2.7M7 15.8l.6 2.7h4.8l.6-2.7"/><circle cx="10" cy="10" r="5.6"/><path d="M10 7.2V10l1.8 1.3"/></svg>',
  };
  var BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 1.5 4.8 13.1h6l-1.6 9.4 9.6-12.6h-6.1z"/></svg>';

  var I18N = {
    en: {
      st1_p: 'The card lands in your wallet as an NFT. Keep it, or sell it back for {bb} within 3 days.', st2_eb: 'Top prize', st2_h: 'Up to {v} in one pack', st3_h: 'Pulled right now', st3_p: 'Latest card: {name} — {v}.', ib_short: 'Buyback {v}%', ib_h: 'Instant buyback', ib_p: 'Sell any pull back for {tok} within 3 days', cat_watch: 'Watches',
      hero_t1: 'Gacha: real cards in every pack', hero_t2: 'A {v} top prize is waiting in a machine', hero_s2: 'It sits in {pack}. Anyone can open that pack — for {p}.', hero_t3: 'Pay from any network', hero_s3: 'USDC on Base, Arbitrum and Solana, USDG on Robinhood Chain — or any coin through a GROM swap.', hb_open: 'Open a pack', hb_demo: 'Try for free', hb_pick: 'Choose a pack',
      sub_short: 'Real graded cards in every pack. Don’t like your pull? Sell it back for {bb} within 72 hours.',
      sub: 'Open packs with real collectible cards kept in a vault. The card lands in your wallet as an NFT — keep it, or sell it back within 72 hours for {bb} of its value.',
      pay_with: 'Pay with', other_net: 'Any network', test_net: 'Test network',
      pulls: 'Just pulled', ago_now: 'now', ago_m: '{n} min', ago_h: '{n} h',
      cat_all: 'All', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: 'Sports', cat_other: 'Anime & more',
      up_to: 'Worth up to {v}', mine: 'My cards', top_hit: 'Top hit', low: 'Few left', paused: 'Paused',
      loading: 'Loading packs…', load_err: 'Packs are temporarily unavailable.', retry: 'Retry',
      r_common: 'Common', r_uncommon: 'Uncommon', r_rare: 'Rare', r_epic: 'Epic', r_from: '{v}+',
      inside: 'What can drop', chance: 'Chance', value: 'Card value', per_card: '1 graded card',
      f_ev: 'average card value', f_bb: 'sell back within 72\u00a0h', f_stock: 'cards in the machine',
      ev_hint: 'EV — the average card value against the pack price, by the partner’s estimate.',
      pay_net: 'Pay on', open_for: 'Open for {p}', demo: 'Try for free', demo_tag: 'Demo',
      demo_note: 'Demo opening: no payment, no card is issued.', demo_real: 'Open for real — {p}', demo_again: 'Another demo',
      sub_evm: 'One signature. The partner pays the gas.', sub_sol: 'USDC on Solana. The partner pays the network fee.',
      need_tok: 'No {tok} on {net}? Swap to it',
      other_p: 'Pay with a coin on Ethereum, BNB Chain, Polygon, Optimism, Avalanche or Tron: GROM swaps it to USDC on Base, then you open the pack with one signature.',
      other_btn: 'Swap to {p} USDC on Base',
      chase_h: 'Top cards in this machine', chase_p: 'The most valuable cards sitting in this machine right now.',
      recent: 'Latest pulls', back: 'All packs',
      connect: 'Connect wallet', connect_sol: 'Connect Phantom', net_off: 'Paying on {net} is paused. Choose another network.',
      need_evm: 'Connect an EVM wallet (MetaMask, Trust, Rabby…) to pay on {net}.', need_sol: 'Connect a Solana wallet (Phantom, Solflare, Backpack) to pay on Solana.',
      s_prepare: 'Preparing the pack', s_check: 'GROM checks the amount and recipient', s_sign: 'Sign in your wallet', s_pay: 'Payment', s_open: 'Opening the pack',
      sign_evm: 'Your wallet will ask you to allow {p} {tok} to the pack vault — valid for 1 hour and for this pack only.',
      sign_sol: 'Your wallet will show a {p} USDC transfer. The partner pays the network fee.',
      e_rejected: 'Signature cancelled — no money was taken.',
      e_busy: 'Too many unpaid packs. Wait 10 minutes or open the ones you already paid for in My cards.',
      e_sold_out: 'This pack is sold out.', e_paused: 'This pack is paused for now.',
      e_check: 'The payment did not pass the GROM check, so the purchase was stopped. No money was taken.',
      e_funds: 'Not enough {tok} on {net}: the pack costs {p}.', e_generic: 'The pack service did not answer. Try again in a minute.',
      e_pay: 'The payment did not go through. Check your wallet and try again.',
      e_slow: 'The payment is taking longer than usual. The pack will wait in My cards — open it there.',
      e_blocked: 'This wallet cannot buy packs.', e_expired: 'The time to pay ran out. Start again.',
      e_net: 'Paying on this network is paused. Choose another network.',
      close: 'Close', tear: 'Tap the pack or swipe across its top to tear it open',
      your_card: 'Your pull', valued: 'Valued at', mult: 'of the pack price', sell_for: 'Sell back for {v}', keep: 'Keep in wallet', again: 'Open another',
      share: 'Share on X', share_text: 'Pulled {name} ({v}) on GROM Gacha', sound: 'Sound',
      in_wallet: 'The card is an NFT in your wallet on {net}.', minting: 'Sending the card to your wallet…', sell_left: 'You can sell it back for {h} more hours.',
      sell_h: 'Sell the card back', s_quote: 'Getting the buyback price', s_sell_sign: 'Confirm the sale in your wallet', s_sell: 'Sale',
      sell_gas: 'The sale is one transaction; the network fee is a few cents in ETH.', sell_sol: 'Your wallet will show the card leaving and {v} USDC arriving.',
      sold: 'Sold — {v} is on its way to your wallet.', sell_off: 'This card can no longer be sold back.',
      m_empty: 'Cards from your packs will appear here.', m_connect: 'Connect a wallet to see your cards.', m_shop: 'Choose a pack',
      m_kept: 'In wallet', m_sold: 'Sold back', m_unopened: 'Paid, not opened', m_open: 'Open the pack', m_left: '{h} h left to sell',
      how_h: 'How it works',
      how1: 'Choose a pack', how1p: 'Prices in dollars. Pay with USDC on Base, Arbitrum or Solana, or USDG on Robinhood Chain.',
      how2: 'Sign once', how2p: 'Before your wallet opens, GROM checks that the payment goes only to the pack vault and only for the pack price.',
      how3: 'Tear it open', how3p: 'The card arrives as an NFT. Keep it, or sell it back within 72 hours.',
      fine1: '18+. Opening packs is a game of chance: the card can be worth less than the pack.',
      fine2: 'Packs, card storage and buyback are run by Collector Crypt. GROM is an independent interface and never holds your funds. Card values and EV are the partner’s estimates, not a guaranteed sale price. Packs may be unavailable in your country.',
    },
    ru: {
      st1_p: 'Карта приходит в кошелёк как NFT. Оставьте её или продайте обратно за {bb} в течение 3 дней.', st2_eb: 'Главный приз', st2_h: 'До {v} в одном паке', st3_h: 'Вытягивают прямо сейчас', st3_p: 'Последняя карта: {name} — {v}.', ib_short: 'Выкуп {v}%', ib_h: 'Мгновенный выкуп', ib_p: 'Продайте любую карту обратно за {tok} в течение 3 дней', cat_watch: 'Часы',
      hero_t1: 'Gacha: настоящие карты в каждом паке', hero_t2: 'В автомате ждёт главный приз за {v}', hero_s2: 'Он лежит в {pack}. Открыть этот пак может любой — за {p}.', hero_t3: 'Платите из любой сети', hero_s3: 'USDC в Base, Arbitrum и Solana, USDG в Robinhood Chain — или любая монета через обмен GROM.', hb_open: 'Открыть пак', hb_demo: 'Попробовать бесплатно', hb_pick: 'Выбрать пак',
      sub_short: 'Настоящие карты в каждом паке. Не понравилась — продайте обратно за {bb} в течение 72 часов.',
      sub: 'Открывайте паки с настоящими коллекционными картами из хранилища. Карта сразу приходит в ваш кошелёк как NFT: оставьте её или продайте обратно за {bb} оценки в течение 72 часов.',
      pay_with: 'Оплата', other_net: 'Любая сеть', test_net: 'Тестовая сеть',
      pulls: 'Только что вытянули', ago_now: 'сейчас', ago_m: '{n} мин', ago_h: '{n} ч',
      cat_all: 'Все', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: 'Спорт', cat_other: 'Аниме и другое',
      up_to: 'Стоимость до {v}', mine: 'Мои карты', top_hit: 'Топ-хит', low: 'Осталось мало', paused: 'На паузе',
      loading: 'Загружаем паки…', load_err: 'Паки временно недоступны.', retry: 'Повторить',
      r_common: 'Обычная', r_uncommon: 'Необычная', r_rare: 'Редкая', r_epic: 'Эпическая', r_from: 'от {v}',
      inside: 'Что может выпасть', chance: 'Шанс', value: 'Оценка карты', per_card: '1 карта в слабе',
      f_ev: 'средняя ценность карты', f_bb: 'выкуп в течение 72\u00a0ч', f_stock: 'карт в автомате',
      ev_hint: 'EV — средняя ценность карты к цене пака, по оценке партнёра.',
      pay_net: 'Сеть оплаты', open_for: 'Открыть за {p}', demo: 'Попробовать бесплатно', demo_tag: 'Демо',
      demo_note: 'Демо-открытие: без оплаты, карта не выдаётся.', demo_real: 'Открыть по-настоящему — {p}', demo_again: 'Ещё демо',
      sub_evm: 'Одна подпись. Газ платит партнёр.', sub_sol: 'USDC в Solana. Комиссию сети платит партнёр.',
      need_tok: 'Нет {tok} в {net}? Обменять',
      other_p: 'Платите монетой из Ethereum, BNB Chain, Polygon, Optimism, Avalanche или Tron: GROM обменяет её на USDC в Base, а пак вы откроете одной подписью.',
      other_btn: 'Обменять на {p} USDC в Base',
      chase_h: 'Главные карты в автомате', chase_p: 'Самые дорогие карты, которые сейчас лежат в этом автомате.',
      recent: 'Последние вытягивания', back: 'Все паки',
      connect: 'Подключить кошелёк', connect_sol: 'Подключить Phantom', net_off: 'Оплата в {net} на паузе. Выберите другую сеть.',
      need_evm: 'Подключите EVM-кошелёк (MetaMask, Trust, Rabby…), чтобы платить в {net}.', need_sol: 'Подключите кошелёк Solana (Phantom, Solflare, Backpack), чтобы платить в Solana.',
      s_prepare: 'Готовим пак', s_check: 'GROM проверяет сумму и получателя', s_sign: 'Подпишите в кошельке', s_pay: 'Оплата', s_open: 'Открываем пак',
      sign_evm: 'Кошелёк попросит разрешить {p} {tok} для хранилища пака — на 1 час и только для этого пака.',
      sign_sol: 'Кошелёк покажет перевод {p} USDC. Комиссию сети платит партнёр.',
      e_rejected: 'Подпись отменена — деньги не списаны.',
      e_busy: 'Слишком много неоплаченных паков. Подождите 10 минут или откройте уже оплаченные в «Мои карты».',
      e_sold_out: 'Этот пак закончился.', e_paused: 'Этот пак сейчас на паузе.',
      e_check: 'Платёж не прошёл проверку GROM, покупка остановлена. Деньги не списаны.',
      e_funds: 'Не хватает {tok} в {net}: пак стоит {p}.', e_generic: 'Сервис паков не ответил. Попробуйте через минуту.',
      e_pay: 'Оплата не прошла. Проверьте кошелёк и попробуйте снова.',
      e_slow: 'Оплата идёт дольше обычного. Пак подождёт в «Мои карты» — откройте его там.',
      e_blocked: 'Этот кошелёк не может покупать паки.', e_expired: 'Время на оплату истекло. Начните заново.',
      e_net: 'Оплата в этой сети на паузе. Выберите другую сеть.',
      close: 'Закрыть', tear: 'Нажмите на пак или проведите по верхнему краю, чтобы вскрыть',
      your_card: 'Ваша карта', valued: 'Оценка', mult: 'от цены пака', sell_for: 'Продать за {v}', keep: 'Оставить в кошельке', again: 'Открыть ещё',
      share: 'Поделиться в X', share_text: 'Вытянул {name} ({v}) в GROM Gacha', sound: 'Звук',
      in_wallet: 'Карта лежит NFT в вашем кошельке в сети {net}.', minting: 'Отправляем карту в ваш кошелёк…', sell_left: 'Продать обратно можно ещё {h} ч.',
      sell_h: 'Продать карту обратно', s_quote: 'Получаем цену выкупа', s_sell_sign: 'Подтвердите продажу в кошельке', s_sell: 'Продажа',
      sell_gas: 'Продажа — одна транзакция, комиссия сети — несколько центов в ETH.', sell_sol: 'Кошелёк покажет, что карта уходит, а {v} USDC приходят.',
      sold: 'Продано — {v} придут в ваш кошелёк.', sell_off: 'Эту карту уже нельзя продать обратно.',
      m_empty: 'Здесь появятся карты из ваших паков.', m_connect: 'Подключите кошелёк, чтобы увидеть свои карты.', m_shop: 'Выбрать пак',
      m_kept: 'В кошельке', m_sold: 'Продана', m_unopened: 'Оплачен, не открыт', m_open: 'Открыть пак', m_left: 'Продать можно ещё {h} ч',
      how_h: 'Как это работает',
      how1: 'Выберите пак', how1p: 'Цены в долларах. Оплата в USDC в Base, Arbitrum или Solana либо в USDG в Robinhood Chain.',
      how2: 'Подпишите один раз', how2p: 'До того как откроется кошелёк, GROM проверяет, что деньги уйдут только в хранилище пака и только в размере его цены.',
      how3: 'Вскройте пак', how3p: 'Карта приходит как NFT. Оставьте её или продайте обратно в течение 72 часов.',
      fine1: '18+. Открытие паков — игра на удачу: карта может стоить меньше пака.',
      fine2: 'Паки, хранение карт и выкуп обеспечивает Collector Crypt. GROM — независимый интерфейс и не хранит ваши средства. Оценки карт и EV — оценки партнёра, а не гарантированная цена продажи. Паки могут быть недоступны в вашей стране.',
    },
    es: {
      st1_p: 'La carta llega a tu wallet como NFT. Quédatela o véndela de vuelta por el {bb} en 3 días.', st2_eb: 'Premio mayor', st2_h: 'Hasta {v} en un sobre', st3_h: 'Saliendo ahora mismo', st3_p: 'Última carta: {name} — {v}.', ib_short: 'Recompra {v}%', ib_h: 'Recompra instantánea', ib_p: 'Vende cualquier carta de vuelta por {tok} en 3 días', cat_watch: 'Relojes',
      hero_t1: 'Gacha: cartas reales en cada sobre', hero_t2: 'Un premio mayor de {v} espera en una máquina', hero_s2: 'Está en {pack}. Cualquiera puede abrir ese sobre por {p}.', hero_t3: 'Paga desde cualquier red', hero_s3: 'USDC en Base, Arbitrum y Solana, USDG en Robinhood Chain, o cualquier moneda con un swap de GROM.', hb_open: 'Abrir un sobre', hb_demo: 'Probar gratis', hb_pick: 'Elegir sobre',
      sub_short: 'Cartas reales en cada sobre. ¿No te gusta? Véndela de vuelta por el {bb} en 72 horas.',
      sub: 'Abre sobres con cartas coleccionables reales guardadas en una bóveda. La carta llega a tu wallet como NFT: quédatela o véndela de vuelta por el {bb} de su valor en 72 horas.',
      pay_with: 'Pago', other_net: 'Cualquier red', test_net: 'Red de prueba',
      pulls: 'Recién abiertas', ago_now: 'ahora', ago_m: '{n} min', ago_h: '{n} h',
      cat_all: 'Todos', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: 'Deportes', cat_other: 'Anime y más',
      up_to: 'Valor hasta {v}', mine: 'Mis cartas', top_hit: 'Mejor carta', low: 'Quedan pocos', paused: 'En pausa',
      loading: 'Cargando sobres…', load_err: 'Los sobres no están disponibles por ahora.', retry: 'Reintentar',
      r_common: 'Común', r_uncommon: 'Poco común', r_rare: 'Rara', r_epic: 'Épica', r_from: 'desde {v}',
      inside: 'Qué puede salir', chance: 'Probabilidad', value: 'Valor', per_card: '1 carta graduada',
      f_ev: 'valor medio de la carta', f_bb: 'recompra en 72\u00a0h', f_stock: 'cartas en la máquina',
      ev_hint: 'EV: valor medio de la carta frente al precio del sobre, según el socio.',
      pay_net: 'Pagar en', open_for: 'Abrir por {p}', demo: 'Probar gratis', demo_tag: 'Demo',
      demo_note: 'Apertura demo: sin pago, no se entrega ninguna carta.', demo_real: 'Abrir de verdad — {p}', demo_again: 'Otra demo',
      sub_evm: 'Una sola firma. El socio paga el gas.', sub_sol: 'USDC en Solana. El socio paga la comisión de red.',
      need_tok: '¿No tienes {tok} en {net}? Cámbialo',
      other_p: 'Paga con una moneda de Ethereum, BNB Chain, Polygon, Optimism, Avalanche o Tron: GROM la cambia a USDC en Base y abres el sobre con una firma.',
      other_btn: 'Cambiar a {p} USDC en Base',
      chase_h: 'Mejores cartas de la máquina', chase_p: 'Las cartas más valiosas que hay ahora en esta máquina.',
      recent: 'Últimas aperturas', back: 'Todos los sobres',
      connect: 'Conectar wallet', connect_sol: 'Conectar Phantom', net_off: 'El pago en {net} está en pausa. Elige otra red.',
      need_evm: 'Conecta una wallet EVM (MetaMask, Trust, Rabby…) para pagar en {net}.', need_sol: 'Conecta una wallet de Solana (Phantom, Solflare, Backpack) para pagar en Solana.',
      s_prepare: 'Preparando el sobre', s_check: 'GROM comprueba el importe y el destinatario', s_sign: 'Firma en tu wallet', s_pay: 'Pago', s_open: 'Abriendo el sobre',
      sign_evm: 'Tu wallet pedirá autorizar {p} {tok} para la bóveda del sobre: válido 1 hora y solo para este sobre.',
      sign_sol: 'Tu wallet mostrará una transferencia de {p} USDC. El socio paga la comisión de red.',
      e_rejected: 'Firma cancelada: no se cobró nada.',
      e_busy: 'Demasiados sobres sin pagar. Espera 10 minutos o abre los ya pagados en Mis cartas.',
      e_sold_out: 'Este sobre se agotó.', e_paused: 'Este sobre está en pausa.',
      e_check: 'El pago no pasó la comprobación de GROM y la compra se detuvo. No se cobró nada.',
      e_funds: 'No tienes suficiente {tok} en {net}: el sobre cuesta {p}.', e_generic: 'El servicio de sobres no respondió. Inténtalo en un minuto.',
      e_pay: 'El pago no se completó. Revisa tu wallet y vuelve a intentarlo.',
      e_slow: 'El pago tarda más de lo normal. El sobre te esperará en Mis cartas: ábrelo allí.',
      e_blocked: 'Esta wallet no puede comprar sobres.', e_expired: 'Se acabó el tiempo para pagar. Empieza de nuevo.',
      e_net: 'El pago en esta red está en pausa. Elige otra red.',
      close: 'Cerrar', tear: 'Toca el sobre o desliza por su borde superior para abrirlo',
      your_card: 'Tu carta', valued: 'Valorada en', mult: 'del precio del sobre', sell_for: 'Vender por {v}', keep: 'Quedármela', again: 'Abrir otro',
      share: 'Compartir en X', share_text: 'Saqué {name} ({v}) en GROM Gacha', sound: 'Sonido',
      in_wallet: 'La carta es un NFT en tu wallet en {net}.', minting: 'Enviando la carta a tu wallet…', sell_left: 'Puedes venderla de vuelta durante {h} h más.',
      sell_h: 'Vender la carta de vuelta', s_quote: 'Obteniendo el precio de recompra', s_sell_sign: 'Confirma la venta en tu wallet', s_sell: 'Venta',
      sell_gas: 'La venta es una transacción; la comisión de red son unos céntimos en ETH.', sell_sol: 'Tu wallet mostrará que sale la carta y llegan {v} USDC.',
      sold: 'Vendida: {v} van camino de tu wallet.', sell_off: 'Esta carta ya no se puede vender de vuelta.',
      m_empty: 'Aquí aparecerán las cartas de tus sobres.', m_connect: 'Conecta una wallet para ver tus cartas.', m_shop: 'Elegir sobre',
      m_kept: 'En la wallet', m_sold: 'Vendida', m_unopened: 'Pagado, sin abrir', m_open: 'Abrir el sobre', m_left: 'Quedan {h} h para vender',
      how_h: 'Cómo funciona',
      how1: 'Elige un sobre', how1p: 'Precios en dólares. Paga con USDC en Base, Arbitrum o Solana, o con USDG en Robinhood Chain.',
      how2: 'Firma una vez', how2p: 'Antes de abrir tu wallet, GROM comprueba que el pago va solo a la bóveda del sobre y solo por su precio.',
      how3: 'Ábrelo', how3p: 'La carta llega como NFT. Quédatela o véndela de vuelta en 72 horas.',
      fine1: '+18. Abrir sobres es un juego de azar: la carta puede valer menos que el sobre.',
      fine2: 'Los sobres, la custodia y la recompra los gestiona Collector Crypt. GROM es una interfaz independiente y nunca custodia tus fondos. Los valores y el EV son estimaciones del socio, no un precio de venta garantizado. Puede no estar disponible en tu país.',
    },
    tr: {
      st1_p: 'Kart cüzdanına NFT olarak gelir. Sakla ya da 3 gün içinde {bb} karşılığında geri sat.', st2_eb: 'Büyük ödül', st2_h: 'Tek pakette {v}’a kadar', st3_h: 'Şu anda çıkanlar', st3_p: 'Son kart: {name} — {v}.', ib_short: 'Geri alım %{v}', ib_h: 'Anında geri alım', ib_p: 'Çıkan her kartı 3 gün içinde {tok} karşılığında geri sat', cat_watch: 'Saatler',
      hero_t1: 'Gacha: her pakette gerçek kartlar', hero_t2: 'Bir makinede {v} değerinde büyük ödül bekliyor', hero_s2: '{pack} içinde. O paketi herkes {p} karşılığında açabilir.', hero_t3: 'Her ağdan öde', hero_s3: 'Base, Arbitrum ve Solana’da USDC, Robinhood Chain’de USDG — ya da GROM takasıyla herhangi bir coin.', hb_open: 'Paket aç', hb_demo: 'Ücretsiz dene', hb_pick: 'Paket seç',
      sub_short: 'Her pakette gerçek kartlar. Beğenmedin mi? 72 saat içinde {bb} karşılığında geri sat.',
      sub: 'Kasada saklanan gerçek koleksiyon kartlarıyla paket aç. Kart cüzdanına NFT olarak gelir — sakla ya da 72 saat içinde değerinin {bb} karşılığında geri sat.',
      pay_with: 'Ödeme', other_net: 'Her ağ', test_net: 'Test ağı',
      pulls: 'Az önce çıkanlar', ago_now: 'şimdi', ago_m: '{n} dk', ago_h: '{n} sa',
      cat_all: 'Tümü', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: 'Spor', cat_other: 'Anime ve diğer',
      up_to: 'Değeri {v}’a kadar', mine: 'Kartlarım', top_hit: 'En iyi kart', low: 'Az kaldı', paused: 'Durduruldu',
      loading: 'Paketler yükleniyor…', load_err: 'Paketler şu an kullanılamıyor.', retry: 'Tekrar dene',
      r_common: 'Yaygın', r_uncommon: 'Sıra dışı', r_rare: 'Nadir', r_epic: 'Epik', r_from: '{v}+',
      inside: 'Neler çıkabilir', chance: 'Şans', value: 'Kart değeri', per_card: '1 dereceli kart',
      f_ev: 'ortalama kart değeri', f_bb: '72\u00a0saat içinde geri alım', f_stock: 'makinedeki kart',
      ev_hint: 'EV — ortağın tahminine göre ortalama kart değerinin paket fiyatına oranı.',
      pay_net: 'Ödeme ağı', open_for: '{p} ile aç', demo: 'Ücretsiz dene', demo_tag: 'Demo',
      demo_note: 'Demo açılış: ödeme yok, kart verilmez.', demo_real: 'Gerçekten aç — {p}', demo_again: 'Bir demo daha',
      sub_evm: 'Tek imza. Gas ücretini ortak öder.', sub_sol: 'Solana’da USDC. Ağ ücretini ortak öder.',
      need_tok: '{net} ağında {tok} yok mu? Takas et',
      other_p: 'Ethereum, BNB Chain, Polygon, Optimism, Avalanche veya Tron’daki bir coinle öde: GROM onu Base’de USDC’ye çevirir, paketi tek imzayla açarsın.',
      other_btn: 'Base’de {p} USDC’ye takas et',
      chase_h: 'Makinedeki en iyi kartlar', chase_p: 'Şu anda bu makinedeki en değerli kartlar.',
      recent: 'Son açılanlar', back: 'Tüm paketler',
      connect: 'Cüzdan bağla', connect_sol: 'Phantom bağla', net_off: '{net} ağında ödeme durduruldu. Başka bir ağ seç.',
      need_evm: '{net} ağında ödemek için bir EVM cüzdanı (MetaMask, Trust, Rabby…) bağla.', need_sol: 'Solana’da ödemek için bir Solana cüzdanı (Phantom, Solflare, Backpack) bağla.',
      s_prepare: 'Paket hazırlanıyor', s_check: 'GROM tutarı ve alıcıyı kontrol ediyor', s_sign: 'Cüzdanında imzala', s_pay: 'Ödeme', s_open: 'Paket açılıyor',
      sign_evm: 'Cüzdanın paket kasası için {p} {tok} izni isteyecek — 1 saat ve yalnızca bu paket için geçerli.',
      sign_sol: 'Cüzdanın {p} USDC transferi gösterecek. Ağ ücretini ortak öder.',
      e_rejected: 'İmza iptal edildi — para çekilmedi.',
      e_busy: 'Çok fazla ödenmemiş paket var. 10 dakika bekle ya da ödediklerini Kartlarım’da aç.',
      e_sold_out: 'Bu paket tükendi.', e_paused: 'Bu paket şu an durduruldu.',
      e_check: 'Ödeme GROM kontrolünden geçmedi, satın alma durduruldu. Para çekilmedi.',
      e_funds: '{net} ağında yeterli {tok} yok: paket {p}.', e_generic: 'Paket servisi yanıt vermedi. Bir dakika sonra tekrar dene.',
      e_pay: 'Ödeme gerçekleşmedi. Cüzdanını kontrol edip tekrar dene.',
      e_slow: 'Ödeme normalden uzun sürüyor. Paket Kartlarım’da seni bekleyecek — orada aç.',
      e_blocked: 'Bu cüzdan paket alamaz.', e_expired: 'Ödeme süresi doldu. Yeniden başla.',
      e_net: 'Bu ağda ödeme durduruldu. Başka bir ağ seç.',
      close: 'Kapat', tear: 'Açmak için pakete dokun ya da üst kenarından kaydır',
      your_card: 'Kartın', valued: 'Değeri', mult: 'paket fiyatına göre', sell_for: '{v} karşılığında sat', keep: 'Cüzdanda tut', again: 'Bir tane daha aç',
      share: 'X’te paylaş', share_text: 'GROM Gacha’da {name} ({v}) çıkardım', sound: 'Ses',
      in_wallet: 'Kart, {net} ağındaki cüzdanında bir NFT.', minting: 'Kart cüzdanına gönderiliyor…', sell_left: '{h} saat daha geri satabilirsin.',
      sell_h: 'Kartı geri sat', s_quote: 'Geri alım fiyatı alınıyor', s_sell_sign: 'Satışı cüzdanında onayla', s_sell: 'Satış',
      sell_gas: 'Satış tek işlemdir; ağ ücreti birkaç sent değerinde ETH.', sell_sol: 'Cüzdanın kartın çıktığını ve {v} USDC geldiğini gösterecek.',
      sold: 'Satıldı — {v} cüzdanına geliyor.', sell_off: 'Bu kart artık geri satılamaz.',
      m_empty: 'Paketlerinden çıkan kartlar burada görünecek.', m_connect: 'Kartlarını görmek için cüzdan bağla.', m_shop: 'Paket seç',
      m_kept: 'Cüzdanda', m_sold: 'Geri satıldı', m_unopened: 'Ödendi, açılmadı', m_open: 'Paketi aç', m_left: 'Satmak için {h} sa kaldı',
      how_h: 'Nasıl çalışır',
      how1: 'Paket seç', how1p: 'Fiyatlar dolar cinsinden. Base, Arbitrum veya Solana’da USDC ya da Robinhood Chain’de USDG ile öde.',
      how2: 'Bir kez imzala', how2p: 'Cüzdanın açılmadan önce GROM, ödemenin yalnızca paket kasasına ve yalnızca paket fiyatı kadar gittiğini kontrol eder.',
      how3: 'Paketi yırt', how3p: 'Kart NFT olarak gelir. Sakla ya da 72 saat içinde geri sat.',
      fine1: '18+. Paket açmak bir şans oyunudur: kartın değeri paketten düşük olabilir.',
      fine2: 'Paketler, kart saklama ve geri alım Collector Crypt tarafından yürütülür. GROM bağımsız bir arayüzdür ve fonlarını asla tutmaz. Kart değerleri ve EV ortağın tahminidir, garanti satış fiyatı değildir. Ülkende kullanılamayabilir.',
    },
    pt: {
      st1_p: "A carta chega à sua carteira como NFT. Fique com ela ou venda de volta por {bb} em até 3 dias.",
      st2_eb: "Prêmio máximo",
      st2_h: "Até {v} em um pacote",
      st3_h: "Saindo agora",
      st3_p: "Última carta: {name} — {v}.",
      ib_short: "Recompra {v}%",
      ib_h: "Recompra instantânea",
      ib_p: "Venda qualquer carta de volta por {tok} em até 3 dias",
      cat_watch: "Relógios",
      hero_t1: "Gacha: cartas reais em cada pacote",
      hero_t2: "Um prêmio máximo de {v} espera em uma máquina",
      hero_s2: "Ele está em {pack}. Qualquer pessoa pode abrir esse pacote — por {p}.",
      hero_t3: "Pague de qualquer rede",
      hero_s3: "USDC na Base, Arbitrum e Solana, USDG na Robinhood Chain — ou qualquer moeda via swap da GROM.",
      hb_open: "Abrir um pacote",
      hb_demo: "Testar grátis",
      hb_pick: "Escolher pacote",
      sub_short: "Cartas reais graduadas em cada pacote. Não gostou? Venda de volta por {bb} em até 72 horas.",
      sub: "Abra pacotes com cartas colecionáveis reais guardadas em um cofre. A carta chega à sua carteira como NFT — fique com ela ou venda de volta em até 72 horas por {bb} do valor.",
      pay_with: "Pagar com",
      other_net: "Qualquer rede",
      test_net: "Rede de teste",
      pulls: "Acabaram de sair",
      ago_now: "agora",
      ago_m: "{n} min",
      ago_h: "{n} h",
      cat_all: "Todos",
      cat_pokemon: "Pokémon",
      cat_onepiece: "One Piece",
      cat_sports: "Esportes",
      cat_other: "Anime e mais",
      up_to: "Valor de até {v}",
      mine: "Minhas cartas",
      top_hit: "Melhor carta",
      low: "Poucos restantes",
      paused: "Pausado",
      loading: "Carregando pacotes…",
      load_err: "Os pacotes estão temporariamente indisponíveis.",
      retry: "Tentar novamente",
      r_common: "Comum",
      r_uncommon: "Incomum",
      r_rare: "Rara",
      r_epic: "Épica",
      r_from: "{v}+",
      inside: "O que pode sair",
      chance: "Chance",
      value: "Valor da carta",
      per_card: "1 carta graduada",
      f_ev: "valor médio da carta",
      f_bb: "recompra em até 72 h",
      f_stock: "cartas na máquina",
      ev_hint: "EV — o valor médio da carta em relação ao preço do pacote, segundo a estimativa do parceiro.",
      pay_net: "Pagar na",
      open_for: "Abrir por {p}",
      demo: "Testar grátis",
      demo_tag: "Demo",
      demo_note: "Abertura demo: sem pagamento, nenhuma carta é emitida.",
      demo_real: "Abrir de verdade — {p}",
      demo_again: "Outra demo",
      sub_evm: "Uma assinatura. O parceiro paga o gas.",
      sub_sol: "USDC na Solana. O parceiro paga a taxa de rede.",
      need_tok: "Sem {tok} na {net}? Faça swap",
      other_p: "Pague com uma moeda na Ethereum, BNB Chain, Polygon, Optimism, Avalanche ou Tron: a GROM faz o swap para USDC na Base e você abre o pacote com uma assinatura.",
      other_btn: "Swap para {p} USDC na Base",
      chase_h: "Melhores cartas desta máquina",
      chase_p: "As cartas mais valiosas nesta máquina agora.",
      recent: "Últimas aberturas",
      back: "Todos os pacotes",
      connect: "Conectar carteira",
      connect_sol: "Conectar Phantom",
      net_off: "O pagamento na {net} está pausado. Escolha outra rede.",
      need_evm: "Conecte uma carteira EVM (MetaMask, Trust, Rabby…) para pagar na {net}.",
      need_sol: "Conecte uma carteira Solana (Phantom, Solflare, Backpack) para pagar na Solana.",
      s_prepare: "Preparando o pacote",
      s_check: "A GROM verifica o valor e o destinatário",
      s_sign: "Assine na sua carteira",
      s_pay: "Pagamento",
      s_open: "Abrindo o pacote",
      sign_evm: "Sua carteira vai pedir para permitir {p} {tok} para o cofre do pacote — válido por 1 hora e só para este pacote.",
      sign_sol: "Sua carteira vai mostrar uma transferência de {p} USDC. O parceiro paga a taxa de rede.",
      e_rejected: "Assinatura cancelada — nenhum valor foi cobrado.",
      e_busy: "Pacotes não pagos demais. Aguarde 10 minutos ou abra os que você já pagou em Minhas cartas.",
      e_sold_out: "Este pacote esgotou.",
      e_paused: "Este pacote está pausado no momento.",
      e_check: "O pagamento não passou na verificação da GROM, então a compra foi interrompida. Nenhum valor foi cobrado.",
      e_funds: "{tok} insuficiente na {net}: o pacote custa {p}.",
      e_generic: "O serviço de pacotes não respondeu. Tente novamente em um minuto.",
      e_pay: "O pagamento não foi concluído. Verifique sua carteira e tente novamente.",
      e_slow: "O pagamento está demorando mais que o normal. O pacote vai esperar em Minhas cartas — abra-o lá.",
      e_blocked: "Esta carteira não pode comprar pacotes.",
      e_expired: "O tempo para pagar acabou. Comece de novo.",
      e_net: "O pagamento nesta rede está pausado. Escolha outra rede.",
      close: "Fechar",
      tear: "Toque no pacote ou deslize pela parte de cima para abri-lo",
      your_card: "Sua carta",
      valued: "Avaliada em",
      mult: "do preço do pacote",
      sell_for: "Vender de volta por {v}",
      keep: "Manter na carteira",
      again: "Abrir outro",
      share: "Compartilhar no X",
      share_text: "Tirei {name} ({v}) no GROM Gacha",
      sound: "Som",
      in_wallet: "A carta é um NFT na sua carteira na {net}.",
      minting: "Enviando a carta para sua carteira…",
      sell_left: "Você pode vendê-la de volta por mais {h} horas.",
      sell_h: "Vender a carta de volta",
      s_quote: "Obtendo o preço de recompra",
      s_sell_sign: "Confirme a venda na sua carteira",
      s_sell: "Venda",
      sell_gas: "A venda é uma transação; a taxa de rede é de alguns centavos em ETH.",
      sell_sol: "Sua carteira vai mostrar a carta saindo e {v} USDC chegando.",
      sold: "Vendida — {v} está a caminho da sua carteira.",
      sell_off: "Esta carta não pode mais ser vendida de volta.",
      m_empty: "As cartas dos seus pacotes vão aparecer aqui.",
      m_connect: "Conecte uma carteira para ver suas cartas.",
      m_shop: "Escolher pacote",
      m_kept: "Na carteira",
      m_sold: "Vendida de volta",
      m_unopened: "Pago, não aberto",
      m_open: "Abrir o pacote",
      m_left: "Restam {h} h para vender",
      how_h: "Como funciona",
      how1: "Escolha um pacote",
      how1p: "Preços em dólares. Pague com USDC na Base, Arbitrum ou Solana, ou USDG na Robinhood Chain.",
      how2: "Assine uma vez",
      how2p: "Antes de a sua carteira abrir, a GROM verifica se o pagamento vai apenas para o cofre do pacote e apenas pelo preço do pacote.",
      how3: "Abra o pacote",
      how3p: "A carta chega como NFT. Fique com ela ou venda de volta em até 72 horas.",
      fine1: "18+. Abrir pacotes é um jogo de azar: a carta pode valer menos que o pacote.",
      fine2: "Os pacotes, a guarda das cartas e a recompra são operados pela Collector Crypt. A GROM é uma interface independente e nunca detém seus fundos. Os valores das cartas e o EV são estimativas do parceiro, não um preço de venda garantido. Os pacotes podem não estar disponíveis no seu país."
    },
    vi: {
      st1_p: "Thẻ sẽ vào ví của bạn dưới dạng NFT. Giữ lại, hoặc bán lại với giá {bb} trong vòng 3 ngày.",
      st2_eb: "Giải thưởng lớn nhất",
      st2_h: "Lên đến {v} trong một gói",
      st3_h: "Vừa được mở",
      st3_p: "Thẻ mới nhất: {name} — {v}.",
      ib_short: "Mua lại {v}%",
      ib_h: "Mua lại tức thì",
      ib_p: "Bán lại bất kỳ thẻ nào để nhận {tok} trong vòng 3 ngày",
      cat_watch: "Đồng hồ",
      hero_t1: "Gacha: thẻ thật trong mỗi gói",
      hero_t2: "Giải thưởng lớn {v} đang chờ trong một máy",
      hero_s2: "Nó nằm trong {pack}. Ai cũng có thể mở gói đó — với giá {p}.",
      hero_t3: "Thanh toán từ mọi mạng",
      hero_s3: "USDC trên Base, Arbitrum và Solana, USDG trên Robinhood Chain — hoặc bất kỳ coin nào qua GROM Swap.",
      hb_open: "Mở một gói",
      hb_demo: "Dùng thử miễn phí",
      hb_pick: "Chọn gói",
      sub_short: "Thẻ thật đã được chấm điểm trong mỗi gói. Không thích thẻ bạn nhận? Bán lại với giá {bb} trong vòng 72 giờ.",
      sub: "Mở gói với thẻ sưu tầm thật được lưu trong kho. Thẻ sẽ vào ví của bạn dưới dạng NFT — giữ lại, hoặc bán lại trong vòng 72 giờ với {bb} giá trị của nó.",
      pay_with: "Thanh toán bằng",
      other_net: "Mọi mạng",
      test_net: "Mạng thử nghiệm",
      pulls: "Vừa mở được",
      ago_now: "vừa xong",
      ago_m: "{n} phút",
      ago_h: "{n} giờ",
      cat_all: "Tất cả",
      cat_pokemon: "Pokémon",
      cat_onepiece: "One Piece",
      cat_sports: "Thể thao",
      cat_other: "Anime & khác",
      up_to: "Trị giá đến {v}",
      mine: "Thẻ của tôi",
      top_hit: "Thẻ giá trị nhất",
      low: "Sắp hết",
      paused: "Tạm dừng",
      loading: "Đang tải gói…",
      load_err: "Các gói tạm thời không khả dụng.",
      retry: "Thử lại",
      r_common: "Phổ thông",
      r_uncommon: "Không phổ biến",
      r_rare: "Hiếm",
      r_epic: "Sử thi",
      r_from: "{v}+",
      inside: "Có thể nhận được",
      chance: "Tỷ lệ",
      value: "Giá trị thẻ",
      per_card: "1 thẻ đã chấm điểm",
      f_ev: "giá trị thẻ trung bình",
      f_bb: "bán lại trong 72 giờ",
      f_stock: "thẻ trong máy",
      ev_hint: "EV — giá trị thẻ trung bình so với giá gói, theo ước tính của đối tác.",
      pay_net: "Thanh toán trên",
      open_for: "Mở với giá {p}",
      demo: "Dùng thử miễn phí",
      demo_tag: "Demo",
      demo_note: "Mở thử: không thanh toán, không phát hành thẻ.",
      demo_real: "Mở thật — {p}",
      demo_again: "Thử lần nữa",
      sub_evm: "Một chữ ký. Đối tác trả gas.",
      sub_sol: "USDC trên Solana. Đối tác trả phí mạng.",
      need_tok: "Không có {tok} trên {net}? Swap sang nó",
      other_p: "Thanh toán bằng coin trên Ethereum, BNB Chain, Polygon, Optimism, Avalanche hoặc Tron: GROM sẽ Swap sang USDC trên Base, sau đó bạn mở gói với một chữ ký.",
      other_btn: "Swap sang {p} USDC trên Base",
      chase_h: "Thẻ giá trị nhất trong máy này",
      chase_p: "Những thẻ giá trị nhất đang có trong máy này.",
      recent: "Thẻ vừa mở",
      back: "Tất cả gói",
      connect: "Kết nối ví",
      connect_sol: "Kết nối Phantom",
      net_off: "Thanh toán trên {net} đang tạm dừng. Hãy chọn mạng khác.",
      need_evm: "Kết nối ví EVM (MetaMask, Trust, Rabby…) để thanh toán trên {net}.",
      need_sol: "Kết nối ví Solana (Phantom, Solflare, Backpack) để thanh toán trên Solana.",
      s_prepare: "Đang chuẩn bị gói",
      s_check: "GROM kiểm tra số tiền và người nhận",
      s_sign: "Ký trong ví của bạn",
      s_pay: "Thanh toán",
      s_open: "Đang mở gói",
      sign_evm: "Ví sẽ yêu cầu bạn cho phép {p} {tok} vào kho gói — hiệu lực trong 1 giờ và chỉ cho gói này.",
      sign_sol: "Ví sẽ hiển thị giao dịch chuyển {p} USDC. Đối tác trả phí mạng.",
      e_rejected: "Đã hủy ký — không bị trừ tiền.",
      e_busy: "Quá nhiều gói chưa thanh toán. Hãy chờ 10 phút hoặc mở các gói đã thanh toán trong Thẻ của tôi.",
      e_sold_out: "Gói này đã bán hết.",
      e_paused: "Gói này đang tạm dừng.",
      e_check: "Thanh toán không vượt qua kiểm tra của GROM nên giao dịch mua đã dừng. Không bị trừ tiền.",
      e_funds: "Không đủ {tok} trên {net}: gói có giá {p}.",
      e_generic: "Dịch vụ gói không phản hồi. Hãy thử lại sau một phút.",
      e_pay: "Thanh toán không thành công. Kiểm tra ví và thử lại.",
      e_slow: "Thanh toán mất nhiều thời gian hơn bình thường. Gói sẽ chờ trong Thẻ của tôi — hãy mở ở đó.",
      e_blocked: "Ví này không thể mua gói.",
      e_expired: "Đã hết thời gian thanh toán. Hãy bắt đầu lại.",
      e_net: "Thanh toán trên mạng này đang tạm dừng. Hãy chọn mạng khác.",
      close: "Đóng",
      tear: "Chạm vào gói hoặc vuốt ngang phần trên để xé mở",
      your_card: "Thẻ của bạn",
      valued: "Định giá",
      mult: "so với giá gói",
      sell_for: "Bán lại với giá {v}",
      keep: "Giữ trong ví",
      again: "Mở gói khác",
      share: "Chia sẻ lên X",
      share_text: "Vừa mở được {name} ({v}) trên GROM Gacha",
      sound: "Âm thanh",
      in_wallet: "Thẻ là NFT trong ví của bạn trên {net}.",
      minting: "Đang gửi thẻ đến ví của bạn…",
      sell_left: "Bạn có thể bán lại trong {h} giờ nữa.",
      sell_h: "Bán lại thẻ",
      s_quote: "Đang lấy giá mua lại",
      s_sell_sign: "Xác nhận bán trong ví của bạn",
      s_sell: "Bán",
      sell_gas: "Giao dịch bán là một giao dịch; phí mạng chỉ vài cent bằng ETH.",
      sell_sol: "Ví sẽ hiển thị thẻ được chuyển đi và {v} USDC được nhận về.",
      sold: "Đã bán — {v} đang được chuyển đến ví của bạn.",
      sell_off: "Thẻ này không thể bán lại nữa.",
      m_empty: "Thẻ từ các gói của bạn sẽ hiển thị ở đây.",
      m_connect: "Kết nối ví để xem thẻ của bạn.",
      m_shop: "Chọn gói",
      m_kept: "Trong ví",
      m_sold: "Đã bán lại",
      m_unopened: "Đã thanh toán, chưa mở",
      m_open: "Mở gói",
      m_left: "Còn {h} giờ để bán",
      how_h: "Cách hoạt động",
      how1: "Chọn gói",
      how1p: "Giá tính bằng đô la. Thanh toán bằng USDC trên Base, Arbitrum hoặc Solana, hoặc USDG trên Robinhood Chain.",
      how2: "Ký một lần",
      how2p: "Trước khi ví mở, GROM kiểm tra rằng khoản thanh toán chỉ đến kho gói và chỉ đúng bằng giá gói.",
      how3: "Xé mở",
      how3p: "Thẻ đến dưới dạng NFT. Giữ lại, hoặc bán lại trong vòng 72 giờ.",
      fine1: "18+. Mở gói là trò chơi may rủi: thẻ có thể có giá trị thấp hơn gói.",
      fine2: "Gói, lưu trữ thẻ và mua lại do Collector Crypt vận hành. GROM là giao diện độc lập và không bao giờ giữ tiền của bạn. Giá trị thẻ và EV là ước tính của đối tác, không phải giá bán được đảm bảo. Gói có thể không khả dụng tại quốc gia của bạn."
    },
    id: {
      st1_p: "Kartu masuk ke dompet Anda sebagai NFT. Simpan, atau jual kembali seharga {bb} dalam 3 hari.",
      st2_eb: "Hadiah utama",
      st2_h: "Hingga {v} dalam satu pack",
      st3_h: "Baru saja didapat",
      st3_p: "Kartu terbaru: {name} — {v}.",
      ib_short: "Buyback {v}%",
      ib_h: "Buyback instan",
      ib_p: "Jual kembali kartu apa pun untuk {tok} dalam 3 hari",
      cat_watch: "Jam tangan",
      hero_t1: "Gacha: kartu asli di setiap pack",
      hero_t2: "Hadiah utama {v} menunggu di mesin",
      hero_s2: "Ada di {pack}. Siapa pun bisa membuka pack itu — seharga {p}.",
      hero_t3: "Bayar dari jaringan mana pun",
      hero_s3: "USDC di Base, Arbitrum, dan Solana, USDG di Robinhood Chain — atau koin apa pun lewat swap GROM.",
      hb_open: "Buka pack",
      hb_demo: "Coba gratis",
      hb_pick: "Pilih pack",
      sub_short: "Kartu bergradasi asli di setiap pack. Tidak suka hasilnya? Jual kembali seharga {bb} dalam 72 jam.",
      sub: "Buka pack berisi kartu koleksi asli yang disimpan di vault. Kartu masuk ke dompet Anda sebagai NFT — simpan, atau jual kembali dalam 72 jam seharga {bb} dari nilainya.",
      pay_with: "Bayar dengan",
      other_net: "Jaringan apa pun",
      test_net: "Jaringan uji",
      pulls: "Baru didapat",
      ago_now: "sekarang",
      ago_m: "{n} mnt",
      ago_h: "{n} j",
      cat_all: "Semua",
      cat_pokemon: "Pokémon",
      cat_onepiece: "One Piece",
      cat_sports: "Olahraga",
      cat_other: "Anime & lainnya",
      up_to: "Bernilai hingga {v}",
      mine: "Kartu saya",
      top_hit: "Hasil teratas",
      low: "Tersisa sedikit",
      paused: "Dijeda",
      loading: "Memuat pack…",
      load_err: "Pack sementara tidak tersedia.",
      retry: "Coba lagi",
      r_common: "Biasa",
      r_uncommon: "Tidak biasa",
      r_rare: "Langka",
      r_epic: "Epik",
      r_from: "{v}+",
      inside: "Yang bisa didapat",
      chance: "Peluang",
      value: "Nilai kartu",
      per_card: "1 kartu bergradasi",
      f_ev: "nilai kartu rata-rata",
      f_bb: "jual kembali dalam 72 j",
      f_stock: "kartu di mesin",
      ev_hint: "EV — nilai kartu rata-rata dibandingkan harga pack, menurut estimasi mitra.",
      pay_net: "Bayar di",
      open_for: "Buka seharga {p}",
      demo: "Coba gratis",
      demo_tag: "Demo",
      demo_note: "Pembukaan demo: tanpa pembayaran, tidak ada kartu yang diterbitkan.",
      demo_real: "Buka sungguhan — {p}",
      demo_again: "Demo lagi",
      sub_evm: "Satu tanda tangan. Mitra yang membayar gas.",
      sub_sol: "USDC di Solana. Mitra yang membayar biaya jaringan.",
      need_tok: "Tidak punya {tok} di {net}? Swap ke sana",
      other_p: "Bayar dengan koin di Ethereum, BNB Chain, Polygon, Optimism, Avalanche, atau Tron: GROM menukarnya ke USDC di Base, lalu Anda membuka pack dengan satu tanda tangan.",
      other_btn: "Swap ke {p} USDC di Base",
      chase_h: "Kartu teratas di mesin ini",
      chase_p: "Kartu paling berharga yang ada di mesin ini saat ini.",
      recent: "Hasil terbaru",
      back: "Semua pack",
      connect: "Hubungkan dompet",
      connect_sol: "Hubungkan Phantom",
      net_off: "Pembayaran di {net} dijeda. Pilih jaringan lain.",
      need_evm: "Hubungkan dompet EVM (MetaMask, Trust, Rabby…) untuk membayar di {net}.",
      need_sol: "Hubungkan dompet Solana (Phantom, Solflare, Backpack) untuk membayar di Solana.",
      s_prepare: "Menyiapkan pack",
      s_check: "GROM memeriksa jumlah dan penerima",
      s_sign: "Tanda tangani di dompet Anda",
      s_pay: "Pembayaran",
      s_open: "Membuka pack",
      sign_evm: "Dompet Anda akan meminta izin {p} {tok} ke vault pack — berlaku 1 jam dan hanya untuk pack ini.",
      sign_sol: "Dompet Anda akan menampilkan transfer {p} USDC. Mitra yang membayar biaya jaringan.",
      e_rejected: "Tanda tangan dibatalkan — tidak ada dana yang diambil.",
      e_busy: "Terlalu banyak pack yang belum dibayar. Tunggu 10 menit atau buka yang sudah Anda bayar di Kartu saya.",
      e_sold_out: "Pack ini sudah habis terjual.",
      e_paused: "Pack ini sedang dijeda.",
      e_check: "Pembayaran tidak lolos pemeriksaan GROM, jadi pembelian dihentikan. Tidak ada dana yang diambil.",
      e_funds: "{tok} di {net} tidak cukup: harga pack {p}.",
      e_generic: "Layanan pack tidak merespons. Coba lagi dalam semenit.",
      e_pay: "Pembayaran tidak berhasil. Periksa dompet Anda dan coba lagi.",
      e_slow: "Pembayaran memakan waktu lebih lama dari biasanya. Pack akan menunggu di Kartu saya — buka di sana.",
      e_blocked: "Dompet ini tidak dapat membeli pack.",
      e_expired: "Waktu pembayaran habis. Mulai lagi.",
      e_net: "Pembayaran di jaringan ini dijeda. Pilih jaringan lain.",
      close: "Tutup",
      tear: "Ketuk pack atau geser di bagian atasnya untuk merobeknya",
      your_card: "Hasil Anda",
      valued: "Bernilai",
      mult: "dari harga pack",
      sell_for: "Jual kembali seharga {v}",
      keep: "Simpan di dompet",
      again: "Buka lagi",
      share: "Bagikan di X",
      share_text: "Dapat {name} ({v}) di GROM Gacha",
      sound: "Suara",
      in_wallet: "Kartu ini adalah NFT di dompet Anda di {net}.",
      minting: "Mengirim kartu ke dompet Anda…",
      sell_left: "Anda bisa menjualnya kembali selama {h} jam lagi.",
      sell_h: "Jual kembali kartu",
      s_quote: "Mengambil harga buyback",
      s_sell_sign: "Konfirmasi penjualan di dompet Anda",
      s_sell: "Penjualan",
      sell_gas: "Penjualan adalah satu transaksi; biaya jaringannya beberapa sen dalam ETH.",
      sell_sol: "Dompet Anda akan menampilkan kartu keluar dan {v} USDC masuk.",
      sold: "Terjual — {v} sedang dikirim ke dompet Anda.",
      sell_off: "Kartu ini tidak bisa dijual kembali lagi.",
      m_empty: "Kartu dari pack Anda akan muncul di sini.",
      m_connect: "Hubungkan dompet untuk melihat kartu Anda.",
      m_shop: "Pilih pack",
      m_kept: "Di dompet",
      m_sold: "Dijual kembali",
      m_unopened: "Dibayar, belum dibuka",
      m_open: "Buka pack",
      m_left: "{h} j tersisa untuk menjual",
      how_h: "Cara kerjanya",
      how1: "Pilih pack",
      how1p: "Harga dalam dolar. Bayar dengan USDC di Base, Arbitrum, atau Solana, atau USDG di Robinhood Chain.",
      how2: "Tanda tangani sekali",
      how2p: "Sebelum dompet Anda terbuka, GROM memeriksa bahwa pembayaran hanya menuju vault pack dan hanya sebesar harga pack.",
      how3: "Robek pack-nya",
      how3p: "Kartu tiba sebagai NFT. Simpan, atau jual kembali dalam 72 jam.",
      fine1: "18+. Membuka pack adalah permainan untung-untungan: nilai kartu bisa lebih rendah dari harga pack.",
      fine2: "Pack, penyimpanan kartu, dan buyback dikelola oleh Collector Crypt. GROM adalah antarmuka independen dan tidak pernah menyimpan dana Anda. Nilai kartu dan EV adalah estimasi mitra, bukan harga jual yang dijamin. Pack mungkin tidak tersedia di negara Anda."
    },
    zh: {
      st1_p: '卡片以 NFT 形式发到你的钱包。可以保留，也可以在 3 天内按 {bb} 卖回。', st2_eb: '头奖', st2_h: '一包最高 {v}', st3_h: '正在开出', st3_p: '最新一张：{name} — {v}。', ib_short: '回购 {v}%', ib_h: '即时回购', ib_p: '3 天内可将任意卡片卖回换成 {tok}', cat_watch: '名表',
      hero_t1: 'Gacha：每包都是真实卡片', hero_t2: '机器里有价值 {v} 的头奖在等你', hero_s2: '它在 {pack} 中。任何人都能以 {p} 开这个包。', hero_t3: '任意网络支付', hero_s3: 'Base、Arbitrum 和 Solana 上的 USDC，Robinhood Chain 上的 USDG——或通过 GROM 兑换任意币。', hb_open: '开一包', hb_demo: '免费试开', hb_pick: '选择卡包',
      sub_short: '每包都是真实评级卡。不喜欢？72 小时内按 {bb} 卖回。',
      sub: '开启装有真实收藏卡的卡包，卡片保存在保管库中。卡片以 NFT 形式直接发到你的钱包——可以保留，也可以在 72 小时内按估值的 {bb} 卖回。',
      pay_with: '支付', other_net: '任意网络', test_net: '测试网',
      pulls: '刚刚开出', ago_now: '刚刚', ago_m: '{n} 分钟', ago_h: '{n} 小时',
      cat_all: '全部', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: '体育', cat_other: '动漫及其他',
      up_to: '价值最高 {v}', mine: '我的卡片', top_hit: '最高价值', low: '所剩不多', paused: '已暂停',
      loading: '正在加载卡包…', load_err: '卡包暂时不可用。', retry: '重试',
      r_common: '普通', r_uncommon: '稀有', r_rare: '珍稀', r_epic: '史诗', r_from: '{v} 以上',
      inside: '可能开出', chance: '概率', value: '卡片估值', per_card: '1 张评级卡',
      f_ev: '卡片平均价值', f_bb: '72\u00a0小时内回购', f_stock: '机内卡片',
      ev_hint: 'EV——按合作方估计，卡片平均价值与卡包价格之比。',
      pay_net: '支付网络', open_for: '{p} 开包', demo: '免费试开', demo_tag: '演示',
      demo_note: '演示开包：无需付款，不发放卡片。', demo_real: '正式开包——{p}', demo_again: '再试一次',
      sub_evm: '只需一次签名，Gas 由合作方支付。', sub_sol: 'Solana 上的 USDC，网络费由合作方支付。',
      need_tok: '{net} 上没有 {tok}？去兑换',
      other_p: '用 Ethereum、BNB Chain、Polygon、Optimism、Avalanche 或 Tron 上的币支付：GROM 会把它兑换成 Base 上的 USDC，然后一次签名即可开包。',
      other_btn: '兑换为 Base 上的 {p} USDC',
      chase_h: '机内顶级卡片', chase_p: '此机器中当前最有价值的卡片。',
      recent: '最近开出', back: '全部卡包',
      connect: '连接钱包', connect_sol: '连接 Phantom', net_off: '{net} 支付已暂停，请选择其他网络。',
      need_evm: '请连接 EVM 钱包（MetaMask、Trust、Rabby 等）以在 {net} 支付。', need_sol: '请连接 Solana 钱包（Phantom、Solflare、Backpack）以在 Solana 支付。',
      s_prepare: '正在准备卡包', s_check: 'GROM 正在核对金额和收款方', s_sign: '请在钱包中签名', s_pay: '支付', s_open: '正在开包',
      sign_evm: '钱包会请求授权 {p} {tok} 给卡包保管库——有效期 1 小时，仅限此卡包。',
      sign_sol: '钱包会显示一笔 {p} USDC 转账，网络费由合作方支付。',
      e_rejected: '已取消签名——未扣款。',
      e_busy: '未支付的卡包过多。请等待 10 分钟，或在“我的卡片”中打开已支付的卡包。',
      e_sold_out: '此卡包已售罄。', e_paused: '此卡包暂时暂停。',
      e_check: '支付未通过 GROM 校验，购买已停止。未扣款。',
      e_funds: '{net} 上的 {tok} 不足：卡包价格为 {p}。', e_generic: '卡包服务没有响应，请一分钟后再试。',
      e_pay: '支付未完成。请检查钱包后重试。',
      e_slow: '支付时间比平时长。卡包会留在“我的卡片”中，请在那里打开。',
      e_blocked: '此钱包无法购买卡包。', e_expired: '支付时间已过，请重新开始。',
      e_net: '此网络的支付已暂停，请选择其他网络。',
      close: '关闭', tear: '点击卡包或沿顶部边缘滑动即可撕开',
      your_card: '你开出的卡', valued: '估值', mult: '相对卡包价格', sell_for: '以 {v} 卖回', keep: '保留在钱包', again: '再开一包',
      share: '分享到 X', share_text: '我在 GROM Gacha 开出了 {name}（{v}）', sound: '声音',
      in_wallet: '卡片是你在 {net} 钱包中的 NFT。', minting: '正在把卡片发送到你的钱包…', sell_left: '还可在 {h} 小时内卖回。',
      sell_h: '卖回卡片', s_quote: '正在获取回购价格', s_sell_sign: '请在钱包中确认出售', s_sell: '出售',
      sell_gas: '出售只需一笔交易，网络费约几美分的 ETH。', sell_sol: '钱包会显示卡片转出、{v} USDC 转入。',
      sold: '已售出——{v} 正在转入你的钱包。', sell_off: '此卡片已不能卖回。',
      m_empty: '你的卡包开出的卡片会显示在这里。', m_connect: '连接钱包以查看你的卡片。', m_shop: '选择卡包',
      m_kept: '在钱包中', m_sold: '已卖回', m_unopened: '已支付，未开包', m_open: '打开卡包', m_left: '还剩 {h} 小时可卖回',
      how_h: '如何运作',
      how1: '选择卡包', how1p: '价格以美元计。在 Base、Arbitrum 或 Solana 上用 USDC 支付，或在 Robinhood Chain 上用 USDG 支付。',
      how2: '只签一次', how2p: '在打开钱包之前，GROM 会核对款项只付给卡包保管库，且金额等于卡包价格。',
      how3: '撕开卡包', how3p: '卡片以 NFT 形式到账。可以保留，也可以在 72 小时内卖回。',
      fine1: '18+。开卡包是概率游戏：卡片价值可能低于卡包价格。',
      fine2: '卡包、卡片保管和回购由 Collector Crypt 运营。GROM 是独立界面，从不托管你的资金。卡片估值和 EV 为合作方的估计，并非保证售价。你所在的国家可能无法使用。',
    },
    ar: {
      st1_p: 'تصل البطاقة إلى محفظتك كـ NFT. احتفظ بها أو بِعها مجددًا مقابل {bb} خلال 3 أيام.', st2_eb: 'الجائزة الكبرى', st2_h: 'حتى {v} في حزمة واحدة', st3_h: 'تُسحب الآن', st3_p: 'آخر بطاقة: {name} — {v}.', ib_short: 'إعادة شراء {v}%', ib_h: 'إعادة شراء فورية', ib_p: 'بِع أي بطاقة مجددًا مقابل {tok} خلال 3 أيام', cat_watch: 'ساعات',
      hero_t1: 'Gacha: بطاقات حقيقية في كل حزمة', hero_t2: 'جائزة كبرى بقيمة {v} تنتظر في آلة', hero_s2: 'إنها في {pack}. يمكن لأي شخص فتح هذه الحزمة مقابل {p}.', hero_t3: 'ادفع من أي شبكة', hero_s3: 'USDC على Base وArbitrum وSolana، وUSDG على Robinhood Chain — أو أي عملة عبر مبادلة GROM.', hb_open: 'افتح حزمة', hb_demo: 'جرّب مجانًا', hb_pick: 'اختر حزمة',
      sub_short: 'بطاقات حقيقية في كل حزمة. لم تعجبك؟ بِعها مجددًا مقابل {bb} خلال 72 ساعة.',
      sub: 'افتح حزمًا تحتوي على بطاقات مقتنيات حقيقية محفوظة في خزنة. تصل البطاقة إلى محفظتك كـ NFT — احتفظ بها أو بِعها مجددًا مقابل {bb} من قيمتها خلال 72 ساعة.',
      pay_with: 'الدفع', other_net: 'أي شبكة', test_net: 'شبكة تجريبية',
      pulls: 'سُحبت للتو', ago_now: 'الآن', ago_m: '{n} د', ago_h: '{n} س',
      cat_all: 'الكل', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: 'رياضة', cat_other: 'أنمي والمزيد',
      up_to: 'قيمة حتى {v}', mine: 'بطاقاتي', top_hit: 'أعلى بطاقة', low: 'الكمية قليلة', paused: 'متوقفة',
      loading: 'جارٍ تحميل الحزم…', load_err: 'الحزم غير متاحة مؤقتًا.', retry: 'إعادة المحاولة',
      r_common: 'عادية', r_uncommon: 'غير شائعة', r_rare: 'نادرة', r_epic: 'أسطورية', r_from: '{v}+',
      inside: 'ما الذي قد تحصل عليه', chance: 'الاحتمال', value: 'قيمة البطاقة', per_card: 'بطاقة مصنّفة واحدة',
      f_ev: 'متوسط قيمة البطاقة', f_bb: 'إعادة الشراء خلال 72\u00a0ساعة', f_stock: 'بطاقة في الآلة',
      ev_hint: 'EV — متوسط قيمة البطاقة مقارنة بسعر الحزمة، حسب تقدير الشريك.',
      pay_net: 'شبكة الدفع', open_for: 'افتح مقابل {p}', demo: 'جرّب مجانًا', demo_tag: 'تجربة',
      demo_note: 'فتح تجريبي: بلا دفع، ولا تُمنح أي بطاقة.', demo_real: 'افتح فعليًا — {p}', demo_again: 'تجربة أخرى',
      sub_evm: 'توقيع واحد. يدفع الشريك رسوم الغاز.', sub_sol: 'USDC على Solana. يدفع الشريك رسوم الشبكة.',
      need_tok: 'لا تملك {tok} على {net}؟ بدّل إليه',
      other_p: 'ادفع بعملة على Ethereum أو BNB Chain أو Polygon أو Optimism أو Avalanche أو Tron: يبدّلها GROM إلى USDC على Base، ثم تفتح الحزمة بتوقيع واحد.',
      other_btn: 'بدّل إلى {p} USDC على Base',
      chase_h: 'أفضل البطاقات في الآلة', chase_p: 'أغلى البطاقات الموجودة الآن في هذه الآلة.',
      recent: 'آخر السحوبات', back: 'كل الحزم',
      connect: 'ربط المحفظة', connect_sol: 'ربط Phantom', net_off: 'الدفع على {net} متوقف. اختر شبكة أخرى.',
      need_evm: 'اربط محفظة EVM ‏(MetaMask أو Trust أو Rabby…) للدفع على {net}.', need_sol: 'اربط محفظة Solana ‏(Phantom أو Solflare أو Backpack) للدفع على Solana.',
      s_prepare: 'تجهيز الحزمة', s_check: 'GROM يتحقق من المبلغ والمستلم', s_sign: 'وقّع في محفظتك', s_pay: 'الدفع', s_open: 'فتح الحزمة',
      sign_evm: 'ستطلب محفظتك السماح بـ {p} {tok} لخزنة الحزمة — صالح لمدة ساعة ولهذه الحزمة فقط.',
      sign_sol: 'ستعرض محفظتك تحويل {p} USDC. يدفع الشريك رسوم الشبكة.',
      e_rejected: 'أُلغي التوقيع — لم يُخصم أي مبلغ.',
      e_busy: 'هناك حزم كثيرة غير مدفوعة. انتظر 10 دقائق أو افتح الحزم المدفوعة من «بطاقاتي».',
      e_sold_out: 'نفدت هذه الحزمة.', e_paused: 'هذه الحزمة متوقفة حاليًا.',
      e_check: 'لم يجتز الدفع فحص GROM، فأُوقفت عملية الشراء. لم يُخصم أي مبلغ.',
      e_funds: 'رصيد {tok} على {net} غير كافٍ: سعر الحزمة {p}.', e_generic: 'لم تستجب خدمة الحزم. حاول بعد دقيقة.',
      e_pay: 'لم يكتمل الدفع. تحقق من محفظتك وحاول مجددًا.',
      e_slow: 'يستغرق الدفع وقتًا أطول من المعتاد. ستنتظرك الحزمة في «بطاقاتي» — افتحها من هناك.',
      e_blocked: 'لا يمكن لهذه المحفظة شراء الحزم.', e_expired: 'انتهت مهلة الدفع. ابدأ من جديد.',
      e_net: 'الدفع على هذه الشبكة متوقف. اختر شبكة أخرى.',
      close: 'إغلاق', tear: 'انقر على الحزمة أو اسحب على حافتها العليا لفتحها',
      your_card: 'بطاقتك', valued: 'القيمة', mult: 'من سعر الحزمة', sell_for: 'بِعها مقابل {v}', keep: 'احتفظ بها في المحفظة', again: 'افتح حزمة أخرى',
      share: 'شارك على X', share_text: 'سحبت {name} ({v}) على GROM Gacha', sound: 'الصوت',
      in_wallet: 'البطاقة NFT في محفظتك على {net}.', minting: 'جارٍ إرسال البطاقة إلى محفظتك…', sell_left: 'يمكنك بيعها مجددًا خلال {h} ساعة أخرى.',
      sell_h: 'بيع البطاقة مجددًا', s_quote: 'الحصول على سعر إعادة الشراء', s_sell_sign: 'أكّد البيع في محفظتك', s_sell: 'البيع',
      sell_gas: 'البيع معاملة واحدة؛ رسوم الشبكة بضعة سنتات من ETH.', sell_sol: 'ستعرض محفظتك خروج البطاقة ووصول {v} USDC.',
      sold: 'تم البيع — {v} في الطريق إلى محفظتك.', sell_off: 'لم يعد ممكنًا بيع هذه البطاقة مجددًا.',
      m_empty: 'ستظهر هنا البطاقات من حزمك.', m_connect: 'اربط محفظة لعرض بطاقاتك.', m_shop: 'اختر حزمة',
      m_kept: 'في المحفظة', m_sold: 'بيعت', m_unopened: 'مدفوعة، لم تُفتح', m_open: 'افتح الحزمة', m_left: 'متبقٍ {h} س للبيع',
      how_h: 'كيف يعمل',
      how1: 'اختر حزمة', how1p: 'الأسعار بالدولار. ادفع بـ USDC على Base أو Arbitrum أو Solana، أو بـ USDG على Robinhood Chain.',
      how2: 'وقّع مرة واحدة', how2p: 'قبل فتح محفظتك يتحقق GROM من أن الدفع يذهب إلى خزنة الحزمة فقط وبسعر الحزمة فقط.',
      how3: 'افتح الحزمة', how3p: 'تصل البطاقة كـ NFT. احتفظ بها أو بِعها مجددًا خلال 72 ساعة.',
      fine1: '+18. فتح الحزم لعبة حظ: قد تكون قيمة البطاقة أقل من سعر الحزمة.',
      fine2: 'تدير Collector Crypt الحزم وحفظ البطاقات وإعادة الشراء. GROM واجهة مستقلة ولا تحتفظ بأموالك أبدًا. قيم البطاقات وEV تقديرات من الشريك وليست سعر بيع مضمونًا. قد لا تتوفر الخدمة في بلدك.',
    },
    hi: {
      st1_p: 'कार्ड आपके वॉलेट में NFT के रूप में आता है। इसे रखें, या 3 दिनों में {bb} पर वापस बेचें।', st2_eb: 'सबसे बड़ा इनाम', st2_h: 'एक पैक में {v} तक', st3_h: 'अभी निकल रहे हैं', st3_p: 'आख़िरी कार्ड: {name} — {v}।', ib_short: 'बायबैक {v}%', ib_h: 'तुरंत बायबैक', ib_p: 'कोई भी कार्ड 3 दिनों में {tok} में वापस बेचें', cat_watch: 'घड़ियाँ',
      hero_t1: 'Gacha: हर पैक में असली कार्ड', hero_t2: 'एक मशीन में {v} का सबसे बड़ा इनाम इंतज़ार कर रहा है', hero_s2: 'यह {pack} में है। कोई भी इस पैक को {p} में खोल सकता है।', hero_t3: 'किसी भी नेटवर्क से भुगतान करें', hero_s3: 'Base, Arbitrum और Solana पर USDC, Robinhood Chain पर USDG — या GROM स्वैप से कोई भी कॉइन।', hb_open: 'पैक खोलें', hb_demo: 'मुफ़्त में आज़माएँ', hb_pick: 'पैक चुनें',
      sub_short: 'हर पैक में असली कार्ड। पसंद नहीं आया? 72 घंटे में {bb} पर वापस बेचें।',
      sub: 'तिजोरी में रखे असली कलेक्टिबल कार्ड वाले पैक खोलें। कार्ड सीधे आपके वॉलेट में NFT के रूप में आता है — इसे रखें, या 72 घंटे में इसकी क़ीमत के {bb} पर वापस बेचें।',
      pay_with: 'भुगतान', other_net: 'कोई भी नेटवर्क', test_net: 'टेस्ट नेटवर्क',
      pulls: 'अभी-अभी निकले', ago_now: 'अभी', ago_m: '{n} मिनट', ago_h: '{n} घंटे',
      cat_all: 'सभी', cat_pokemon: 'Pokémon', cat_onepiece: 'One Piece', cat_sports: 'खेल', cat_other: 'एनीमे और अन्य',
      up_to: 'क़ीमत {v} तक', mine: 'मेरे कार्ड', top_hit: 'सबसे बड़ा कार्ड', low: 'कुछ ही बचे', paused: 'रुका हुआ',
      loading: 'पैक लोड हो रहे हैं…', load_err: 'पैक अभी उपलब्ध नहीं हैं।', retry: 'फिर से कोशिश करें',
      r_common: 'सामान्य', r_uncommon: 'असामान्य', r_rare: 'दुर्लभ', r_epic: 'एपिक', r_from: '{v}+',
      inside: 'क्या निकल सकता है', chance: 'संभावना', value: 'कार्ड की क़ीमत', per_card: '1 ग्रेडेड कार्ड',
      f_ev: 'कार्ड की औसत क़ीमत', f_bb: '72\u00a0घंटे में बायबैक', f_stock: 'मशीन में कार्ड',
      ev_hint: 'EV — पार्टनर के अनुमान से कार्ड की औसत क़ीमत और पैक की क़ीमत का अनुपात।',
      pay_net: 'भुगतान नेटवर्क', open_for: '{p} में खोलें', demo: 'मुफ़्त में आज़माएँ', demo_tag: 'डेमो',
      demo_note: 'डेमो ओपनिंग: कोई भुगतान नहीं, कोई कार्ड नहीं मिलता।', demo_real: 'असली में खोलें — {p}', demo_again: 'एक और डेमो',
      sub_evm: 'एक ही सिग्नेचर। गैस पार्टनर देता है।', sub_sol: 'Solana पर USDC। नेटवर्क शुल्क पार्टनर देता है।',
      need_tok: '{net} पर {tok} नहीं है? स्वैप करें',
      other_p: 'Ethereum, BNB Chain, Polygon, Optimism, Avalanche या Tron के किसी कॉइन से भुगतान करें: GROM उसे Base पर USDC में बदल देगा, फिर एक सिग्नेचर से पैक खोलें।',
      other_btn: 'Base पर {p} USDC में स्वैप करें',
      chase_h: 'मशीन के टॉप कार्ड', chase_p: 'इस मशीन में अभी मौजूद सबसे क़ीमती कार्ड।',
      recent: 'हाल में निकले', back: 'सभी पैक',
      connect: 'वॉलेट जोड़ें', connect_sol: 'Phantom जोड़ें', net_off: '{net} पर भुगतान रुका है। दूसरा नेटवर्क चुनें।',
      need_evm: '{net} पर भुगतान के लिए EVM वॉलेट (MetaMask, Trust, Rabby…) जोड़ें।', need_sol: 'Solana पर भुगतान के लिए Solana वॉलेट (Phantom, Solflare, Backpack) जोड़ें।',
      s_prepare: 'पैक तैयार हो रहा है', s_check: 'GROM राशि और प्राप्तकर्ता जाँच रहा है', s_sign: 'वॉलेट में साइन करें', s_pay: 'भुगतान', s_open: 'पैक खुल रहा है',
      sign_evm: 'आपका वॉलेट पैक तिजोरी के लिए {p} {tok} की अनुमति माँगेगा — 1 घंटे के लिए और सिर्फ़ इसी पैक के लिए।',
      sign_sol: 'आपका वॉलेट {p} USDC का ट्रांसफ़र दिखाएगा। नेटवर्क शुल्क पार्टनर देता है।',
      e_rejected: 'सिग्नेचर रद्द — कोई पैसा नहीं कटा।',
      e_busy: 'बहुत सारे बिना भुगतान वाले पैक हैं। 10 मिनट रुकें या मेरे कार्ड में भुगतान किए हुए पैक खोलें।',
      e_sold_out: 'यह पैक ख़त्म हो गया।', e_paused: 'यह पैक अभी रुका हुआ है।',
      e_check: 'भुगतान GROM की जाँच में पास नहीं हुआ, इसलिए ख़रीद रोक दी गई। कोई पैसा नहीं कटा।',
      e_funds: '{net} पर पर्याप्त {tok} नहीं है: पैक की क़ीमत {p} है।', e_generic: 'पैक सेवा ने जवाब नहीं दिया। एक मिनट बाद कोशिश करें।',
      e_pay: 'भुगतान पूरा नहीं हुआ। वॉलेट जाँचें और फिर कोशिश करें।',
      e_slow: 'भुगतान में सामान्य से ज़्यादा समय लग रहा है। पैक मेरे कार्ड में इंतज़ार करेगा — वहीं खोलें।',
      e_blocked: 'यह वॉलेट पैक नहीं ख़रीद सकता।', e_expired: 'भुगतान का समय ख़त्म हो गया। फिर से शुरू करें।',
      e_net: 'इस नेटवर्क पर भुगतान रुका है। दूसरा नेटवर्क चुनें।',
      close: 'बंद करें', tear: 'पैक पर टैप करें या ऊपरी किनारे पर स्वाइप करके खोलें',
      your_card: 'आपका कार्ड', valued: 'क़ीमत', mult: 'पैक की क़ीमत के मुक़ाबले', sell_for: '{v} में वापस बेचें', keep: 'वॉलेट में रखें', again: 'एक और खोलें',
      share: 'X पर शेयर करें', share_text: 'GROM Gacha में {name} ({v}) निकाला', sound: 'आवाज़',
      in_wallet: 'कार्ड {net} पर आपके वॉलेट में NFT है।', minting: 'कार्ड आपके वॉलेट में भेजा जा रहा है…', sell_left: 'आप इसे {h} घंटे और वापस बेच सकते हैं।',
      sell_h: 'कार्ड वापस बेचें', s_quote: 'बायबैक क़ीमत ली जा रही है', s_sell_sign: 'वॉलेट में बिक्री की पुष्टि करें', s_sell: 'बिक्री',
      sell_gas: 'बिक्री एक ट्रांज़ैक्शन है; नेटवर्क शुल्क कुछ सेंट के बराबर ETH है।', sell_sol: 'आपका वॉलेट दिखाएगा कि कार्ड जा रहा है और {v} USDC आ रहे हैं।',
      sold: 'बिक गया — {v} आपके वॉलेट में आ रहे हैं।', sell_off: 'यह कार्ड अब वापस नहीं बेचा जा सकता।',
      m_empty: 'आपके पैक के कार्ड यहाँ दिखेंगे।', m_connect: 'अपने कार्ड देखने के लिए वॉलेट जोड़ें।', m_shop: 'पैक चुनें',
      m_kept: 'वॉलेट में', m_sold: 'वापस बिका', m_unopened: 'भुगतान हुआ, खुला नहीं', m_open: 'पैक खोलें', m_left: 'बेचने के लिए {h} घंटे बचे',
      how_h: 'यह कैसे काम करता है',
      how1: 'पैक चुनें', how1p: 'क़ीमतें डॉलर में हैं। Base, Arbitrum या Solana पर USDC से, या Robinhood Chain पर USDG से भुगतान करें।',
      how2: 'एक बार साइन करें', how2p: 'वॉलेट खुलने से पहले GROM जाँचता है कि भुगतान सिर्फ़ पैक तिजोरी को और सिर्फ़ पैक की क़ीमत जितना जाए।',
      how3: 'पैक फाड़ें', how3p: 'कार्ड NFT के रूप में आता है। इसे रखें या 72 घंटे में वापस बेचें।',
      fine1: '18+। पैक खोलना क़िस्मत का खेल है: कार्ड की क़ीमत पैक से कम हो सकती है।',
      fine2: 'पैक, कार्ड का भंडारण और बायबैक Collector Crypt चलाता है। GROM एक स्वतंत्र इंटरफ़ेस है और आपके फ़ंड कभी नहीं रखता। कार्ड की क़ीमतें और EV पार्टनर के अनुमान हैं, गारंटीशुदा बिक्री मूल्य नहीं। आपके देश में उपलब्ध न भी हो।',
    },
  };

  /* Empty «Just pulled» row (17.12). */
  var PULLS_EMPTY = {
    en: 'New pulls will show up here.', ru: 'Здесь появятся новые карты.', es: 'Aquí aparecerán las nuevas cartas.',
    tr: 'Yeni kartlar burada görünecek.', pt: 'As novas cartas aparecerão aqui.', vi: 'Thẻ mới sẽ xuất hiện ở đây.',
    id: 'Kartu baru akan muncul di sini.', zh: '新抽到的卡牌会显示在这里。', ar: 'ستظهر البطاقات الجديدة هنا.', hi: 'नए कार्ड यहाँ दिखेंगे।',
  };
  Object.keys(PULLS_EMPTY).forEach(function (l) { if (I18N[l]) I18N[l].pulls_empty = PULLS_EMPTY[l]; });

  function lang() {
    var l = '';
    try { l = typeof window.getGromLang === 'function' ? window.getGromLang() : (localStorage.getItem('grom_lang') || ''); } catch (_) {}
    return I18N[l] ? l : 'en';
  }
  function t(key, vars) {
    var d = I18N[lang()] || I18N.en;
    var s = d[key] != null ? d[key] : (I18N.en[key] != null ? I18N.en[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function locale() { var l = lang(); return l === 'en' ? 'en-US' : l; }
  function usd(v, compact) {
    var n = Number(v) || 0;
    var cents = !compact && Math.abs(n - Math.round(n)) > 0.004;
    var opt = { style: 'currency', currency: 'USD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 };
    if (compact && n >= 10000) { opt.notation = 'compact'; opt.maximumFractionDigits = 1; }
    try { return new Intl.NumberFormat(locale(), opt).format(n); } catch (_) { return '$' + n.toFixed(cents ? 2 : 0); }
  }
  function pct(f) {
    var p = Number(f) * 100;
    var s = p >= 10 || p === Math.round(p) ? String(Math.round(p)) : p.toFixed(1).replace(/\.0$/, '');
    return s + '%';
  }
  function mult(value, price) {
    var m = Number(value) / Number(price);
    if (!(m > 0)) return '';
    return '×' + (m >= 100 ? Math.round(m).toLocaleString(locale()) : m >= 10 ? m.toFixed(0) : m.toFixed(1).replace(/\.0$/, ''));
  }
  function rangeTxt(r) {
    if (!r) return '—';
    if (r.to > 5000 || !(r.to > r.from)) return t('r_from', { v: usd(r.from) });
    var after = /^\d/.test(usd(1));
    var num = function (v) { return usd(v).replace(/[^\d.,\s  ]/g, '').trim(); };
    return after ? num(r.from) + '–' + usd(r.to) : usd(r.from) + '–' + num(r.to);
  }
  function ago(iso) {
    var ms = Date.now() - Date.parse(iso || '');
    if (!(ms >= 0)) return '';
    var m = Math.floor(ms / 60000);
    if (m < 1) return t('ago_now');
    if (m < 60) return t('ago_m', { n: m });
    return t('ago_h', { n: Math.floor(m / 60) });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function lc(a) { return String(a || '').toLowerCase(); }
  var REDUCED = false;
  try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}

  /* ---------- API ---------- */
  function apiGet(path) {
    return fetch(API + path, { credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'http_' + r.status); e.status = r.status; e.body = j; throw e; } return j; });
    });
  }
  function apiPost(path, body) {
    return fetch(API + path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok, body: j || {} }; });
    });
  }

  /* ---------- wallet bridge (grom-wallet.js) ---------- */
  function W() { return window.gromPacksWallet || null; }
  function evmAddr() { try { var w = W(); var a = w && w.evm ? w.evm() : ''; return /^0x[0-9a-fA-F]{40}$/.test(a || '') ? a : ''; } catch (_) { return ''; } }
  function solAddr() { try { var w = W(); var a = w && w.sol ? w.sol() : ''; return a && !/^0x/i.test(a) && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a) ? a : ''; } catch (_) { return ''; } }
  function isReject(e) {
    try { var w = W(); if (w && w.isReject && w.isReject(e)) return true; } catch (_) {}
    var code = e && (e.code != null ? e.code : (e.error && e.error.code));
    if (code === 4001 || code === '4001' || code === 'ACTION_REJECTED') return true;
    return /user rejected|user denied|rejected the request|denied|cancel/i.test(String((e && (e.message || e)) || ''));
  }

  /* ---------- state ---------- */
  var S = {
    cat: (function () { /* /gacha/pokemon (SEO page, 02.12) opens that tab once. */
      try { var c = sessionStorage.getItem('gp_cat') || ''; sessionStorage.removeItem('gp_cat'); return CATS.indexOf(c) > 0 ? c : 'all'; } catch (_) { return 'all'; }
    })(), view: 'shop', packs: null, nets: [], network: 'mainnet', err: false, feed: [], feedReady: false,
    spot: null, detail: null, data: {}, net: null, flow: null, mine: null, sound: true,
  };
  try { S.net = localStorage.getItem('grom_packs_net') || null; if (/^\d+$/.test(S.net || '')) S.net = Number(S.net); } catch (_) {}
  try { S.sound = localStorage.getItem('grom_packs_sound') !== '0'; } catch (_) {}
  var root = null;
  var modalEl = null;

  function packBy(code) { return (S.packs || []).filter(function (p) { return p.code === code; })[0] || null; }
  function netBy(id) { return S.nets.filter(function (n) { return String(n.id) === String(id); })[0] || null; }
  function netName(id) { var n = netBy(id); return n ? n.name : (id === 'other' ? t('other_net') : String(id || '')); }
  function netTok(id) { var n = netBy(id); return n ? n.token : 'USDC'; }
  function isEvmNet(id) { return /^\d+$/.test(String(id)); }
  function pickNet() {
    var ready = S.nets.filter(function (n) { return n.ready; });
    var cur = S.net && netBy(S.net);
    if (cur && cur.ready) return cur.id;
    if (solAddr() && !evmAddr()) { var s = netBy('solana'); if (s && s.ready) return 'solana'; }
    var evm = ready.filter(function (n) { return isEvmNet(n.id); })[0];
    return (evm || ready[0] || S.nets[0] || { id: 'solana' }).id;
  }
  function chainIcon(key) { var k = ICON_KEY[key] || key; return k ? CHAIN_ICON + k + '.svg' : ''; }
  function catOf(p) { return CATS.indexOf(p.category) > 0 ? p.category : 'other'; }
  function bbRange() {
    var v = (S.packs || []).map(function (p) { return p.buyback; }).filter(function (x) { return x > 0; });
    if (!v.length) return '85–93%';
    var lo = Math.min.apply(null, v); var hi = Math.max.apply(null, v);
    return lo === hi ? lo + '%' : lo + '–' + hi + '%';
  }
  function evPct(p) { return p.price > 0 ? Math.round((p.ev / p.price) * 100) : 0; }

  /* ---------- GROM foil pack (our own wrapper art) ---------- */
  function tierOf(price) {
    if (price <= 25) return 'copper';
    if (price <= 50) return 'frost';
    if (price <= 100) return 'emerald';
    if (price <= 250) return 'gold';
    if (price <= 500) return 'ruby';
    if (price <= 1000) return 'platinum';
    if (price <= 2500) return 'mythic';
    return 'prism';
  }
  /* Each machine gets its own metal: by name first (so same-price packs differ), then by price. */
  var TIER_WORDS = [
    ['starter', 'copper'], ['elite', 'frost'], ['bronze', 'bronze'], ['legendary', 'gold'], ['hyper', 'ruby'], ['grail', 'platinum'],
    ['mythic', 'mythic'], ['celestial', 'prism'], ['ocean', 'sapphire'], ['crew', 'ruby'], ['emperor', 'onyx'], ['anime', 'sakura'],
    ['basketball', 'ember'], ['baseball', 'sapphire'], ['football', 'bronze'], ['soccer', 'emerald'], ['all-star', 'ruby'], ['sports', 'onyx'],
  ];
  function tierFor(p) {
    if (seriesOf(p)) return tierOf(p.price);
    var n = lc(p.name);
    for (var i = 0; i < TIER_WORDS.length; i++) if (n.indexOf(TIER_WORDS[i][0]) >= 0) return TIER_WORDS[i][1];
    return tierOf(p.price);
  }
  function shortName(p) {
    var n = String(p.name || '').replace(/gacha|pack|machine|pokémon|pokemon|one piece|\d+/gi, ' ').replace(/\s+/g, ' ').trim();
    if (n.length > 12 && n.indexOf(' ') > 0) n = n.slice(n.indexOf(' ') + 1);
    return n || String(p.price);
  }
  var EMBLEM = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(0,0,0,.30)" stroke-width="5"/>'
    + '<circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2" transform="translate(-1 -1)"/>'
    + '<path d="M50 9a41 41 0 0 1 0 82a26 41 0 0 0 0-82z" fill="rgba(0,0,0,.22)"/><path d="M50 9a41 41 0 0 0 0 82a26 41 0 0 1 0-82z" fill="rgba(255,255,255,.10)"/>'
    + '<path d="M56 18 33 54h14l-5 28 25-38H52z" fill="rgba(10,14,22,.86)"/><path d="M56 18 33 54h14l-5 28" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1"/></svg>';
  var CAT_LABEL = { pokemon: 'Pokémon', onepiece: 'One Piece', sports: 'Sports', watch: 'Watches', other: 'Anime' };
  /* Series with several machines at different prices: the series name goes on the foil, the metal follows the price. */
  var SERIES = [['lorcana', 'Lorcana'], ['riftbound', 'Riftbound'], ['dragon ball', 'Dragon Ball'], ['watch', 'Watch'], ['psa 10', 'PSA 10'],
    ['basketball', 'Basketball'], ['baseball', 'Baseball'], ['football', 'Football'], ['soccer', 'Soccer']];
  function seriesOf(p) {
    var n = lc(p.name);
    for (var i = 0; i < SERIES.length; i++) if (n.indexOf(SERIES[i][0]) >= 0) return SERIES[i][1];
    return '';
  }
  function foilHtml(p, extra) {
    var tier = tierFor(p);
    var ser = seriesOf(p);
    var nm = ser ? (ser === 'PSA 10' ? 'PSA 10' : ser) : shortName(p);
    var sz = nm.length <= 7 ? '' : nm.length <= 10 ? ' n-md' : ' n-sm';
    return '<div class="gp-foil t-' + tier + sz + ' gp-tilt' + (extra || '') + '" aria-hidden="true"><div class="gp-foil-in">'
      + '<i class="gp-crimp top"></i><i class="gp-crimp bot"></i>'
      + '<div class="gp-emb">' + EMBLEM + '</div>'
      + '<div class="gp-foil-brand">' + BOLT + 'GROM</div>'
      + '<div class="gp-foil-cat">' + esc(ser ? (ser === 'PSA 10' ? 'Pokémon' : CAT_LABEL[catOf(p)] === 'Anime' ? 'TCG' : CAT_LABEL[catOf(p)] || '') + ' · ' + p.price + '$' : (CAT_LABEL[catOf(p)] || '')) + '</div>'
      + '<div class="gp-foil-name">' + esc(nm) + '</div>'
      + '<i class="gp-sheen"></i><i class="gp-holo"></i></div></div>';
  }

  /* ---------- loading ---------- */
  function loadCatalog() {
    return apiGet('/catalog').then(function (j) {
      S.packs = (j.packs || []).slice().sort(function (a, b) { return a.price - b.price || a.order - b.order; });
      S.nets = j.networks || []; S.network = j.network || 'mainnet'; S.err = false;
      if (!S.spot || !packBy(S.spot)) S.spot = defaultSpot();
    }).catch(function () { if (!S.packs) S.err = true; });
  }
  function defaultSpot() {
    var open = (S.packs || []).filter(function (p) { return p.open; });
    var pick = open.filter(function (p) { return p.price === 50 && p.category === 'pokemon'; })[0] || open.filter(function (p) { return p.price >= 50; })[0] || open[0];
    return pick ? pick.code : null;
  }
  function loadFeed() { return apiGet('/feed').then(function (j) { S.feed = j.items || []; }).catch(function () {}).then(function () { S.feedReady = true; }); }
  function loadPack(code) {
    if (S.data[code] && Date.now() - S.data[code].at < 60000) return Promise.resolve(S.data[code]);
    return apiGet('/pack/' + encodeURIComponent(code)).then(function (j) {
      S.data[code] = { winners: j.winners || [], top: j.top || [], at: Date.now() };
      return S.data[code];
    }).catch(function () { return S.data[code] || { winners: [], top: [], at: 0 }; });
  }
  function loadMine() {
    var addrs = [evmAddr(), solAddr()].filter(Boolean);
    if (!addrs.length) { S.mine = null; return Promise.resolve(); }
    return Promise.all(addrs.map(function (a) { return apiGet('/mine?wallet=' + encodeURIComponent(a)).then(function (j) { return j.items || []; }).catch(function () { return []; }); }))
      .then(function (lists) {
        var all = [].concat.apply([], lists);
        all.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
        S.mine = all;
      });
  }

  /* ---------- page ---------- */
  function spotlight() {
    var open = (S.packs || []).filter(function (p) { return p.open; });
    if (!open.length) return [];
    /* Five packs across the price range, the selected one in the middle. */
    var picks = [];
    var bands = [25, 50, 250, 1000, 5000];
    bands.forEach(function (b) {
      var p = open.filter(function (x) { return x.price <= b && picks.indexOf(x) < 0 && x.category === 'pokemon'; }).pop()
        || open.filter(function (x) { return x.price <= b && picks.indexOf(x) < 0; }).pop();
      if (p) picks.push(p);
    });
    var sel = packBy(S.spot);
    if (sel && picks.indexOf(sel) < 0) picks[2] = sel;
    return picks.sort(function (a, b) { return a.price - b.price; });
  }
  function oddsHtml(p) {
    return '<div class="gp-odds" role="img" aria-label="' + esc(RAR.map(function (r) { return t('r_' + r) + ' ' + pct(p.odds[r]); }).join(', ')) + '">'
      + RAR.map(function (r) { return p.odds[r] > 0 ? '<i class="r-' + r + '" style="flex:' + p.odds[r] + '"></i>' : ''; }).join('') + '</div>';
  }
  var ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M6 14 14 6M7 6h7v7"/></svg>';
  function big(url) { return String(url || '').replace('w=256', 'w=640'); }
  /* ---------- banner: four "live stories", same size and style as the Main page banner ---------- */
  var STORY_MS = 6500;
  var ARR = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h11M11 5.5 15.5 10 11 14.5"/></svg>';
  function storyBtns(primary, ghost) {
    return '<div class="gp-sto-btns">' + primary + (ghost || '') + '</div>';
  }
  /* The card source writes «#NA» when a card has no set number («1997 #NA Rocket's…»); show the name without it. */
  function cardName(name) {
    return String(name || '').replace(/(^|\s)#\s*(?:N\/?A|n\/?a|\?|-|—)(?=\s|$)/g, '$1').replace(/\s{2,}/g, ' ').trim();
  }
  function cleanCard(name) {
    return String(name || '').replace(/^\d{4}\s+#?\S+\s+/, '').replace(/\s+(PSA|CGC|BGS|Beckett)\b.*$/i, '').trim() || String(name || '');
  }
  function storyList() {
    var packs = (S.packs || []).filter(function (p) { return p.open; });
    if (!packs.length) return [];
    var sel = packBy(S.spot) || packs[0];
    var picks = spotlight();
    var stories = [];
    /* 1 — the pack card (price pills switch packs right in the banner) */
    var pills = picks.length > 1 ? '<div class="gp-sto-pills" role="group" aria-label="' + esc(t('hb_pick')) + '">' + picks.map(function (p) {
      return '<button type="button" class="num" data-act="pick" data-code="' + esc(p.code) + '" aria-pressed="' + (p === sel) + '">' + esc(usd(p.price)) + '</button>';
    }).join('') + '</div>' : '';
    stories.push({
      eb: '<span class="gp-sto-dot"></span>Gacha',
      h: t('hero_t1'), p: t('st1_p', { bb: bbRange() }),
      btns: storyBtns('<button type="button" class="gp-sto-cta" data-act="pack" data-code="' + esc(sel.code) + '">' + esc(t('open_for', { p: usd(sel.price) })) + ARR + '</button>',
        '<button type="button" class="gp-sto-ghost" data-act="demo" data-code="' + esc(sel.code) + '">' + esc(t('hb_demo')) + '</button>'),
      art: '<div class="gp-sto-card"><button type="button" class="gp-sto-card-foil" data-act="pack" data-code="' + esc(sel.code) + '" aria-label="' + esc(sel.name) + '">' + foilHtml(sel) + '</button>'
        + '<div class="gp-sto-card-b"><div class="gp-sto-card-cat">' + (ICONS[catOf(sel)] || '') + esc(t('cat_' + catOf(sel))) + '</div>'
        + '<div class="gp-sto-card-n">' + esc(sel.name) + '</div>'
        + '<div class="gp-sto-card-p num">' + esc(usd(sel.price)) + '</div>'
        + '<div class="gp-sto-chips"><span class="num gp-ev">EV ' + evPct(sel) + '%</span>' + (sel.topHit ? '<span class="num gp-gold">' + esc(t('top_hit')) + ' ' + esc(usd(sel.topHit, true)) + '</span>' : '') + '<span class="num">' + esc(t('ib_short', { v: sel.buyback })) + '</span></div>'
        + pills + '</div></div>',
    });
    /* 2 — the most valuable item sitting in a machine right now */
    var byTop = packs.filter(function (p) { return p.topHit && p.topHitImage; }).sort(function (a, b) { return b.topHit - a.topHit; });
    if (byTop.length) {
      var hit = byTop[0];
      var fan = byTop.slice(0, 3);
      var slabs = [fan[1], fan[0], fan[2]].filter(Boolean).map(function (p, k) {
        var pos = fan.length === 1 ? 'mid' : ['l', 'mid', 'r'][k];
        return '<div class="gp-sto-slab s-' + pos + '"><img src="' + esc(big(p.topHitImage)) + '" data-raw="' + esc(p.topHitImageRaw || '') + '" alt="" decoding="async"><span class="num">' + esc(usd(p.topHit, true)) + '</span></div>';
      }).join('');
      stories.push({
        eb: esc(t('st2_eb')),
        h: t('st2_h', { v: usd(hit.topHit) }), p: t('hero_s2', { pack: hit.name, p: usd(hit.price) }),
        btns: storyBtns('<button type="button" class="gp-sto-cta" data-act="pack" data-code="' + esc(hit.code) + '">' + esc(t('open_for', { p: usd(hit.price) })) + ARR + '</button>',
          '<button type="button" class="gp-sto-ghost" data-act="to-grid">' + esc(t('back')) + '</button>'),
        art: '<div class="gp-sto-fan">' + slabs + '</div>',
      });
    }
    /* 3 — what people are pulling right now */
    var feed = (S.feed || []).filter(function (w) { return w.image; }).slice(0, 4);
    if (feed.length) {
      var last = feed[0];
      var rows = feed.map(function (w) {
        var pk = packBy(w.pack); var m = pk ? mult(w.value, pk.price) : '';
        return '<div class="gp-sto-row r-' + esc(w.rarity) + '"><img src="' + esc(w.image) + '" data-raw="' + esc(w.imageRaw || '') + '" alt="" loading="lazy"><div class="gp-sto-row-t"><b>' + esc(cleanCard(w.name)) + '</b><span>' + esc(ago(w.at)) + '</span></div><div class="gp-sto-row-v"><b class="num">' + esc(usd(w.value)) + '</b>' + (m ? '<span class="gp-x' + (pk && w.value >= pk.price ? ' up' : '') + '">' + esc(m) + '</span>' : '') + '</div></div>';
      }).join('');
      var lp = packBy(last.pack) || sel;
      stories.push({
        eb: '<span class="gp-sto-dot"></span>' + esc(t('pulls')),
        h: t('st3_h'), p: t('st3_p', { name: cleanCard(last.name), v: usd(last.value) }),
        btns: storyBtns('<button type="button" class="gp-sto-cta" data-act="pack" data-code="' + esc(lp.code) + '">' + esc(t('open_for', { p: usd(lp.price) })) + ARR + '</button>',
          '<button type="button" class="gp-sto-ghost" data-act="demo" data-code="' + esc(lp.code) + '">' + esc(t('hb_demo')) + '</button>'),
        art: '<div class="gp-sto-list">' + rows + '</div>',
      });
    }
    /* 4 — pay from any network */
    var icons = S.nets.map(function (n) { return chainIcon(n.key); }).concat(OTHER_CHAINS.map(chainIcon));
    var ring = icons.map(function (src, i) { return '<img style="--i:' + i + ';--n:' + icons.length + '" src="' + esc(src) + '" alt="">'; }).join('');
    stories.push({
      eb: esc(t('other_net')),
      h: t('hero_t3'), p: t('hero_s3'),
      btns: storyBtns('<button type="button" class="gp-sto-cta" data-act="to-grid">' + esc(t('hb_pick')) + ARR + '</button>'),
      art: '<div class="gp-sto-orb"><div class="gp-sto-ring">' + ring + '</div><div class="gp-sto-core">' + foilHtml(sel) + '</div></div>',
    });
    return stories;
  }
  /* Grey placeholders in the size of the real blocks while the data loads (17.12), so the page does not jump. */
  function sk(cls, w) { return '<i class="gp-sk' + (cls ? ' ' + cls : '') + '"' + (w ? ' style="width:' + w + '"' : '') + '></i>'; }
  function heroSkel() {
    return '<div class="gp-sto-pane on gp-sto-skel" aria-hidden="true"><div class="gp-sto-l">' + sk('gp-sk-eb') + sk('gp-sk-h', '82%') + sk('gp-sk-h', '58%')
      + sk('gp-sk-p', '74%') + sk('gp-sk-p', '52%') + '<div class="gp-sto-btns">' + sk('gp-sk-cta') + sk('gp-sk-ghost') + '</div></div>'
      + '<div class="gp-sto-r">' + sk('gp-sk-art') + '</div></div>';
  }
  function heroHtml() {
    var list = storyList();
    if (!list.length) return '<section class="gp-sto gp-sto-empty paused" aria-busy="true"><div class="gp-sto-bg"></div>' + (S.err ? '' : heroSkel()) + '</section>';
    if (S.slide == null || S.slide >= list.length) S.slide = 0;
    var nextI = (S.slide + 1) % list.length;
    var panes = list.map(function (st, i) {
      var on = i === S.slide;
      /* Pictures of stories that are not on screen yet wait in data-gp-src (owner 01.12: speed). */
      var art = on || i === nextI ? st.art : String(st.art).replace(/<img src="/g, '<img data-gp-src="');
      return '<div class="gp-sto-pane' + (on ? ' on' : '') + '"' + (on ? '' : ' aria-hidden="true"') + '>'
        + '<div class="gp-sto-l"><span class="gp-sto-eb">' + st.eb + '</span><' + (i === 0 ? 'h1' : 'h2') + ' class="gp-sto-h">' + esc(st.h) + '</' + (i === 0 ? 'h1' : 'h2') + '><p class="gp-sto-p">' + esc(st.p) + '</p>' + st.btns + '</div>'
        + '<div class="gp-sto-r">' + art + '</div></div>';
    }).join('');
    var bars = '<div class="gp-sto-bars">' + list.map(function (_, i) {
      return '<button type="button" data-act="slide" data-i="' + i + '" aria-label="' + (i + 1) + '" class="' + (i < S.slide ? 'done' : i === S.slide ? 'run' : '') + '"><i></i></button>';
    }).join('') + '</div>';
    return '<section class="gp-sto' + (Date.now() < heroPause || REDUCED ? ' paused' : '') + '" data-swipe="slide" style="--gp-sto-ms:' + STORY_MS + 'ms"><div class="gp-sto-bg"></div><div class="gp-sto-grid"></div>' + panes + bars + '</section>';
  }
  function goSlide(i) {
    var hero = root && root.querySelector('.gp-sto');
    if (!hero) return;
    var panes = hero.querySelectorAll('.gp-sto-pane');
    if (!panes.length) return;
    S.slide = (i + panes.length) % panes.length;
    panes.forEach(function (el, k) { el.classList.toggle('on', k === S.slide); if (k === S.slide) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true'); });
    [S.slide, (S.slide + 1) % panes.length].forEach(function (k) {
      panes[k].querySelectorAll('img[data-gp-src]').forEach(function (im) { im.src = im.getAttribute('data-gp-src'); im.removeAttribute('data-gp-src'); });
    });
    hero.querySelectorAll('.gp-sto-bars button').forEach(function (b, k) {
      b.classList.remove('run', 'done');
      if (k < S.slide) b.classList.add('done');
      else if (k === S.slide) { void b.offsetWidth; b.classList.add('run'); }
    });
  }
  function pauseStories(ms) {
    heroPause = Date.now() + ms;
    var hero = root && root.querySelector('.gp-sto');
    if (hero) hero.classList.add('paused');
    clearTimeout(pauseStories.t);
    pauseStories.t = setTimeout(function () { var h = root && root.querySelector('.gp-sto'); if (h && !REDUCED) h.classList.remove('paused'); }, ms);
  }
  function payRowHtml() {
    if (!S.packs && !S.err) return '<section class="gp-payline" aria-hidden="true"><div class="gp-pay-row"><span class="gp-pay-l">' + esc(t('pay_with')) + '</span>'
      /* Same widths as the real chips (Base, Arbitrum, Robinhood Chain, Solana, any network), so they wrap the same way. */
      + ['113px', '135px', '186px', '124px', '165px'].map(function (w) { return '<span class="gp-chip gp-chip-sk" style="width:' + w + '">' + sk('', '58%') + '</span>'; }).join('') + '</div></section>';
    if (!S.nets.length) return '';
    var chips = S.nets.map(function (n) {
      return '<span class="gp-chip' + (n.ready ? '' : ' off') + '"><img src="' + esc(chainIcon(n.key)) + '" alt="" loading="lazy">' + esc(n.name) + ' <em>' + esc(n.token) + '</em></span>';
    }).join('') + '<span class="gp-chip gp-chip-any">' + OTHER_CHAINS.slice(0, 4).map(function (k) { return '<img src="' + esc(chainIcon(k)) + '" alt="" loading="lazy">'; }).join('') + esc(t('other_net')) + '</span>';
    return '<section class="gp-payline"><div class="gp-pay-row"><span class="gp-pay-l">' + esc(t('pay_with')) + '</span>' + chips + (S.network === 'devnet' ? '<span class="gp-test">' + esc(t('test_net')) + '</span>' : '') + '</div></section>';
  }
  function pullsHtml() {
    var head = '<div class="gp-pulls-h"><span class="gp-live" aria-hidden="true"></span>' + esc(t('pulls')) + '</div>';
    if (!S.feedReady) {
      var ph = new Array(9).join('<div class="gp-pull gp-pull-sk">' + sk('gp-sk-img') + '<div class="gp-pull-t">' + sk('gp-sk-t', '132px') + sk('gp-sk-t', '88px') + '</div></div>');
      return '<section class="gp-pulls" aria-label="' + esc(t('pulls')) + '" aria-busy="true">' + head + '<div class="gp-pulls-row">' + ph + '</div></section>';
    }
    if (!S.feed.length) return '<section class="gp-pulls" aria-label="' + esc(t('pulls')) + '">' + head + '<div class="gp-pulls-empty">' + esc(t('pulls_empty')) + '</div></section>';
    var row = S.feed.map(function (w) {
      var p = packBy(w.pack);
      var m = p ? mult(w.value, p.price) : '';
      var up = p && w.value >= p.price;
      return '<div class="gp-pull r-' + esc(w.rarity) + '"><img class="gp-pull-img" src="' + esc(w.image) + '" data-raw="' + esc(w.imageRaw || '') + '" alt="" loading="lazy">'
        + '<div class="gp-pull-t"><div class="gp-pull-n" title="' + esc(cardName(w.name)) + '">' + esc(cardName(w.name)) + '</div>'
        + '<div class="gp-pull-m"><b class="num">' + esc(usd(w.value)) + '</b>' + (m ? '<span class="gp-x ' + (up ? 'up' : '') + '">' + esc(m) + '</span>' : '') + '<span>' + esc(ago(w.at)) + '</span></div></div></div>';
    }).join('');
    return '<section class="gp-pulls" aria-label="' + esc(t('pulls')) + '">' + head + '<div class="gp-pulls-row">' + row + '</div></section>';
  }
  function mineBtnHtml() {
    var n = (S.mine || []).filter(function (x) { return x.status !== 'sold'; }).length;
    return '<button type="button" class="gp-mine-btn" data-act="mine" aria-pressed="' + (S.view === 'mine') + '">' + esc(t('mine')) + (n ? '<span class="gp-count num">' + n + '</span>' : '') + '</button>';
  }
  function tabsHtml() {
    var count = {};
    (S.packs || []).forEach(function (p) { var c = catOf(p); count[c] = (count[c] || 0) + 1; });
    count.all = (S.packs || []).length;
    if (!S.packs && !S.err) return '<nav class="gp-tabs" aria-label="Categories" aria-busy="true">'
      + ['76px', '123px', '128px', '104px', '118px', '152px'].map(function (w) { return '<span class="gp-tab gp-tab-sk" aria-hidden="true" style="width:' + w + '">' + sk('', '62%') + '</span>'; }).join('') + mineBtnHtml() + '</nav>';
    return '<nav class="gp-tabs" aria-label="Categories">' + CATS.filter(function (c) { return count[c]; }).map(function (c) {
      var on = S.view === 'shop' && S.cat === c;
      return '<button type="button" class="gp-tab" data-act="cat" data-cat="' + c + '" aria-pressed="' + on + '"><span class="gp-tab-ic c-' + c + '">' + ICONS[c] + '</span>' + esc(t('cat_' + c)) + '</button>';
    }).join('') + mineBtnHtml() + '</nav>';
  }
  var COIN = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#2775ca"/><path d="M10.9 5.4v1.1c1.2.2 2 .9 2.2 2h-1.5c-.2-.5-.6-.8-1.5-.8-.9 0-1.4.4-1.4.9 0 .6.5.8 1.8 1.1 1.7.4 2.9 1 2.9 2.5 0 1.2-.9 2-2.5 2.2v1.1H9.2v-1.1c-1.4-.2-2.3-1-2.4-2.2h1.5c.1.6.6 1 1.7 1 1 0 1.5-.4 1.5-1 0-.6-.4-.9-1.8-1.2-1.6-.3-2.8-.9-2.8-2.4 0-1.1.8-1.9 2.2-2.1V5.4z" fill="#fff"/></svg>';
  var BACK_ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3.5 7.5 7 11"/><path d="M3.5 7.5H11a5 5 0 0 1 0 10H8"/></svg>';
  function packCard(p) {
    var tag = !p.open ? '<span class="gp-tag off">' + esc(t('paused')) + '</span>' : (p.low ? '<span class="gp-tag">' + esc(t('low')) + '</span>' : '');
    return '<button type="button" class="gp-pack t-' + tierFor(p) + (p.open ? '' : ' is-off') + '" data-act="pack" data-code="' + esc(p.code) + '">'
      + '<div class="gp-art">' + foilHtml(p) + '</div>' + tag + '<span class="gp-ev-chip num">EV ' + evPct(p) + '%</span>'
      + '<div class="gp-pb"><div class="gp-pn">' + esc(p.name) + '</div>'
      + (p.topHit ? '<div class="gp-upto">' + esc(t('up_to', { v: usd(p.topHit) })) + '</div>' : '<div class="gp-upto">&nbsp;</div>')
      + '<div class="gp-pr-row"><span class="gp-pr num">' + COIN + esc(String(p.price.toLocaleString(locale()))) + '</span><span class="gp-bb num">' + BACK_ARROW + p.buyback + '%</span></div></div></button>';
  }
  function gridHtml() {
    if (S.err && !S.packs) return '<div class="gp-empty">' + esc(t('load_err')) + '<div><button type="button" class="gp-btn" data-act="retry">' + esc(t('retry')) + '</button></div></div>';
    if (!S.packs) return '<div class="gp-grid" aria-busy="true">' + new Array(9).join('<div class="gp-skel"></div>') + '</div><p class="gp-sr">' + esc(t('loading')) + '</p>';
    var list = S.packs.filter(function (p) { return S.cat === 'all' || catOf(p) === S.cat; });
    return '<div class="gp-grid">' + list.map(packCard).join('') + '</div>';
  }
  function hoursLeft(iso) { var ms = Date.parse(iso || '') - Date.now(); return ms > 0 ? Math.max(1, Math.floor(ms / 3600000)) : 0; }
  function mineHtml() {
    var head = '<div class="gp-sec-h"><button type="button" class="gp-back" data-act="shop">← ' + esc(t('back')) + '</button><h2>' + esc(t('mine')) + '</h2></div>';
    if (!evmAddr() && !solAddr()) return head + '<div class="gp-empty">' + esc(t('m_connect')) + '<div><button type="button" class="gp-btn pri" data-act="connect">' + esc(t('connect')) + '</button></div></div>';
    if (!S.mine) return head + '<div class="gp-mine" aria-busy="true">' + new Array(5).join('<div class="gp-skel"></div>') + '</div>';
    if (!S.mine.length) return head + '<div class="gp-empty">' + esc(t('m_empty')) + '<div><button type="button" class="gp-btn" data-act="shop">' + esc(t('m_shop')) + '</button></div></div>';
    return head + '<div class="gp-mine">' + S.mine.map(function (x) {
      var pack = packBy(x.pack);
      var visual = x.image
        ? '<div class="gp-slab gp-tilt r-' + esc(x.rarity || 'common') + '"><img src="' + esc(x.image) + '" data-raw="' + esc(x.imageRaw || '') + '" alt="" loading="lazy"><i class="gp-sheen"></i><i class="gp-holo"></i></div>'
        : (pack ? foilHtml(pack) : '');
      var status = x.status === 'sold' ? t('m_sold') : (x.status === 'paid' ? t('m_unopened') : t('m_kept'));
      var act = '';
      if (x.status === 'paid') act = '<button type="button" class="gp-btn pri" data-act="reopen" data-memo="' + esc(x.memo) + '">' + esc(t('m_open')) + '</button>';
      else if (x.status === 'opened' && x.buybackUntil && x.buyback > 0) act = '<button type="button" class="gp-btn" data-act="sell" data-memo="' + esc(x.memo) + '">' + esc(t('sell_for', { v: usd(x.buyback) })) + '</button>';
      return '<article class="gp-mc r-' + esc(x.rarity || 'common') + (x.status === 'sold' ? ' is-sold' : '') + '"><div class="gp-mc-img">' + visual + '</div><div class="gp-mc-b">'
        + '<div class="gp-mc-n">' + esc(x.name || x.packName || '') + '</div>'
        + '<div class="gp-mc-m"><span>' + (x.rarity ? '<span class="gp-dot r-' + esc(x.rarity) + '"></span>' + esc(t('r_' + x.rarity)) : '') + '</span>'
        + '<b class="num">' + esc(usd(x.value != null ? x.value : x.price)) + '</b></div>'
        + '<div class="gp-mc-m"><span>' + esc(x.status === 'opened' && x.buybackUntil ? t('m_left', { h: hoursLeft(x.buybackUntil) }) : status) + '</span><span>' + esc(netName(x.chainId || x.chain)) + '</span></div>'
        + act + '</div></article>';
    }).join('') + '</div>';
  }
  function howHtml() {
    var steps = [1, 2, 3].map(function (i) {
      return '<div class="gp-step"><div class="gp-step-n num">' + i + '</div><h3>' + esc(t('how' + i)) + '</h3><p>' + esc(t('how' + i + 'p')) + '</p></div>';
    }).join('');
    return '<section class="gp-how"><h2 class="gp-how-h">' + esc(t('how_h')) + '</h2>' + steps + '</section>'
      + '<p class="gp-fine"><b>' + esc(t('fine1')) + '</b> ' + esc(t('fine2')) + ' ' + esc(t('ev_hint')) + '</p>';
  }
  function render() {
    if (!root) return;
    var body = S.view === 'mine' ? mineHtml() : (heroHtml() + pullsHtml() + payRowHtml() + tabsHtml() + gridHtml());
    root.innerHTML = body + howHtml();
    if (S.detail || S.flow) renderModal();
  }

  /* ---------- pointer tilt + holo (one delegated handler) ---------- */
  var tiltRaf = 0;
  function onTiltMove(e) {
    if (REDUCED || e.pointerType === 'touch') return;
    var el = e.target.closest && e.target.closest('.gp-tilt');
    if (!el) return;
    var r = el.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    var y = (e.clientY - r.top) / r.height;
    if (tiltRaf) cancelAnimationFrame(tiltRaf);
    tiltRaf = requestAnimationFrame(function () {
      el.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(2) + 'deg');
      el.style.setProperty('--ry', ((x - 0.5) * 20).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      el.classList.add('is-tilt');
    });
  }
  function onTiltOut(e) {
    var el = e.target.closest && e.target.closest('.gp-tilt');
    if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    el.classList.remove('is-tilt');
    el.style.removeProperty('--rx'); el.style.removeProperty('--ry');
  }

  /* ---------- sound (WebAudio, synthesized; off with one tap) ---------- */
  var actx = null;
  function audio() {
    if (!S.sound) return null;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; } catch (_) { return null; }
  }
  function tone(freq, at, dur, type, gain) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(); var g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, a.currentTime + at);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, a.currentTime + at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
    o.connect(g); g.connect(a.destination); o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + 0.05);
  }
  function sfxTear() {
    var a = audio(); if (!a) return;
    var n = a.createBuffer(1, a.sampleRate * 0.35, a.sampleRate); var d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    var s = a.createBufferSource(); s.buffer = n;
    var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    var g = a.createGain(); g.gain.value = 0.35;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  }
  function sfxReveal(rarity) {
    var notes = { common: [523], uncommon: [523, 659], rare: [523, 659, 784], epic: [523, 659, 784, 1047, 1319] }[rarity] || [523];
    notes.forEach(function (f, i) { tone(f, i * 0.09, 0.6 + i * 0.05, 'triangle', 0.1); });
    if (rarity === 'epic') tone(2093, 0.5, 1.2, 'sine', 0.05);
  }
  function buzz(rarity) {
    try { if (navigator.vibrate) navigator.vibrate({ common: [20], uncommon: [20, 40, 30], rare: [30, 40, 60], epic: [40, 50, 80, 50, 120] }[rarity] || [20]); } catch (_) {}
  }

  /* ---------- overlay ---------- */
  /* The pack page and the opening live in a layer on <body>: <main> is transformed (and is the scroller on
     phones), so a fixed layer inside it would be clipped under the site header and would not scroll. */
  var portal = null;
  function ensurePortal() {
    if (portal && document.body.contains(portal)) return portal;
    portal = document.getElementById('gp-portal');
    if (!portal) {
      portal = document.createElement('div');
      portal.id = 'gp-portal';
      portal.innerHTML = '<div class="gp-root"></div>';
      document.body.appendChild(portal);
    }
    if (!portal.__gp) {
      portal.__gp = true;
      portal.addEventListener('click', onClick);
      portal.addEventListener('error', onImgError, true);
      portal.addEventListener('pointermove', onTiltMove);
      portal.addEventListener('pointerout', onTiltOut);
      portal.addEventListener('pointerdown', onDown);
      portal.addEventListener('pointerup', onUp);
    }
    return portal;
  }
  function lockScroll(on) {
    try {
      document.documentElement.classList.toggle('gp-locked', !!on);
      var main = document.querySelector('.shell > main') || document.querySelector('main');
      if (main) main.style.overflow = on ? 'hidden' : '';
    } catch (_) {}
  }
  function ensureModal() {
    var host = ensurePortal().firstChild;
    if (modalEl && host.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 'gp-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    host.appendChild(modalEl);
    lockScroll(true);
    return modalEl;
  }
  /* Leaving the Gacha page hides the layer; the state stays, so a running payment can finish and show up again. */
  function hideModal() {
    stopFx();
    if (modalEl) { modalEl.remove(); modalEl = null; }
    lockScroll(false);
  }
  function closeModal() {
    if (S.flow && S.flow.busy) return;
    S.detail = null; S.flow = null;
    hideModal();
  }
  function ladderHtml(p) {
    var rows = RAR.slice().reverse().map(function (r) {
      return '<div class="gp-rung r-' + r + '"><span class="gp-rung-n"><span class="gp-dot"></span>' + esc(t('r_' + r)) + '</span><span class="num">' + esc(pct(p.odds[r])) + '</span><span class="num">' + esc(rangeTxt(p.ranges[r])) + '</span></div>';
    }).join('');
    return '<section class="gp-ladder" aria-label="' + esc(t('inside')) + '"><div class="gp-ladder-h"><span>' + esc(t('inside')) + '</span><span>' + esc(t('chance')) + '</span><span>' + esc(t('value')) + '</span></div>' + rows + '</section>';
  }
  function segHtml() {
    var opts = S.nets.map(function (n) {
      return '<button type="button" data-act="net" data-net="' + esc(n.id) + '" aria-pressed="' + (String(n.id) === String(S.net)) + '"' + (n.ready ? '' : ' disabled') + '>'
        + '<img src="' + esc(chainIcon(n.key)) + '" alt=""><span>' + esc(n.name) + '<em>' + esc(n.token) + '</em></span></button>';
    }).join('');
    opts += '<button type="button" data-act="net" data-net="other" aria-pressed="' + (S.net === 'other') + '"><span class="gp-seg-any">' + OTHER_CHAINS.slice(0, 3).map(function (k) { return '<img src="' + esc(chainIcon(k)) + '" alt="">'; }).join('') + '</span><span>' + esc(t('other_net')) + '<em>Swap</em></span></button>';
    return '<div class="gp-seg" role="group" aria-label="' + esc(t('pay_net')) + '">' + opts + '</div>';
  }
  function payHtml(p) {
    if (S.net === 'other') {
      return '<div class="gp-pay"><div class="gp-pay-l">' + esc(t('pay_net')) + '</div>' + segHtml()
        + '<div class="gp-any"><div class="gp-any-ic">' + OTHER_CHAINS.map(function (k) { return '<img src="' + esc(chainIcon(k)) + '" alt="' + esc(k) + '">'; }).join('') + '</div><p>' + esc(t('other_p')) + '</p></div>'
        + '<button type="button" class="gp-btn pri wide glow" data-act="swap-any">' + esc(t('other_btn', { p: String(p.price) })) + '</button></div>';
    }
    var net = netBy(S.net) || {};
    var evm = isEvmNet(S.net);
    var addr = evm ? evmAddr() : solAddr();
    var f = S.flow;
    var note = '';
    if (f && f.error) note = '<div class="gp-note' + (f.errorKind === 'warn' ? '' : ' err') + '" role="alert">' + esc(f.error) + '</div>';
    else if (!net.ready) note = '<div class="gp-note">' + esc(t('net_off', { net: net.name || '' })) + '</div>';
    else if (!addr) note = '<div class="gp-note">' + esc(evm ? t('need_evm', { net: net.name || '' }) : t('need_sol')) + '</div>';
    var cta;
    if (!addr) cta = '<button type="button" class="gp-btn pri wide glow" data-act="' + (evm ? 'connect' : 'connect-sol') + '">' + esc(evm ? t('connect') : t('connect_sol')) + '</button>';
    else cta = '<button type="button" class="gp-btn pri wide glow" data-act="buy"' + (p.open && net.ready ? '' : ' disabled') + '>' + esc(t('open_for', { p: usd(p.price) })) + '</button>';
    return '<div class="gp-pay"><div class="gp-pay-l">' + esc(t('pay_net')) + '</div>' + segHtml() + note + cta
      + '<div class="gp-cta-sub">' + esc(evm ? t('sub_evm') : t('sub_sol')) + '</div>'
      + '<div class="gp-pay-links"><button type="button" class="gp-link" data-act="demo" data-code="' + esc(p.code) + '">' + esc(t('demo')) + '</button><button type="button" class="gp-link" data-act="swap">' + esc(t('need_tok', { tok: net.token || 'USDC', net: net.name || '' })) + '</button></div></div>';
  }
  function stepsHtml(f) {
    var list = f.kind === 'sell' ? ['s_quote', 's_check', 's_sell_sign', 's_sell'] : ['s_prepare', 's_check', 's_sign', 's_pay', 's_open'];
    return '<ol class="gp-steps">' + list.map(function (k, i) {
      var cls = i < f.step ? 'done' : (i === f.step ? (f.error ? 'bad' : 'on') : '');
      var mark = i < f.step ? '✓' : (i === f.step && f.error ? '!' : '');
      return '<li class="' + cls + '"><span class="gp-st" aria-hidden="true">' + mark + '</span>' + esc(t(k)) + '</li>';
    }).join('') + '</ol>';
  }
  function cardTile(c, price) {
    return '<div class="gp-cc r-' + esc(c.rarity) + '" title="' + esc(cardName(c.name)) + '"><div class="gp-slab gp-tilt r-' + esc(c.rarity) + '"><img src="' + esc(c.image) + '" data-raw="' + esc(c.imageRaw || '') + '" alt="" loading="lazy"><i class="gp-sheen"></i><i class="gp-holo"></i></div>'
      + '<div class="gp-cc-n">' + esc(cardName(c.name)) + '</div><div class="gp-cc-m"><b class="num">' + esc(usd(c.value)) + '</b>' + (price ? '<span class="gp-x up">' + esc(mult(c.value, price)) + '</span>' : '') + (c.grade ? '<span>' + esc(c.grade) + '</span>' : (c.at ? '<span>' + esc(ago(c.at)) + '</span>' : '')) + '</div></div>';
  }
  function detailHtml(p) {
    var d = S.data[p.code] || {};
    var f = S.flow;
    var right = '<div class="gp-d-main"><div class="gp-spot-cat">' + (ICONS[catOf(p)] || '') + esc(t('cat_' + catOf(p))) + '</div><h2 class="gp-d-h" id="gpTitle">' + esc(p.name) + '</h2>'
      + '<div class="gp-spot-price num">' + esc(usd(p.price)) + '<span>' + esc(t('per_card')) + '</span></div>'
      + '<div class="gp-spot-stats"><div><b class="num gp-ev">EV ' + evPct(p) + '%</b><span>' + esc(t('f_ev')) + ' ' + esc(usd(Math.round(p.ev))) + '</span></div>'
      + (p.topHit ? '<div><b class="num gp-gold">' + esc(usd(p.topHit, true)) + '</b><span>' + esc(t('top_hit')) + ' · ' + esc(mult(p.topHit, p.price)) + '</span></div>' : '')
      + '<div><b class="num">' + p.buyback + '%</b><span>' + esc(t('f_bb')) + '</span></div></div>';
    if (f && f.kind === 'buy') {
      right += stepsHtml(f);
      if (f.step === 2 && !f.error) right += '<div class="gp-note">' + esc(isEvmNet(f.netId) ? t('sign_evm', { p: String(p.price), tok: netTok(f.netId) }) : t('sign_sol', { p: String(p.price) })) + '</div>';
      if (f.error) right += '<div class="gp-note err" role="alert">' + esc(f.error) + '</div>';
      if (!f.busy) right += '<button type="button" class="gp-btn wide" data-act="back">' + esc(t('close')) + '</button>';
    } else {
      right += payHtml(p);
    }
    right += ibHtml(p) + ladderHtml(p) + '</div>';
    var left = '<div class="gp-d-stage' + (f && f.busy ? ' is-busy' : '') + '">' + foilHtml(p, ' gp-foil-xl') + (p.stock != null ? '<div class="gp-d-stock num">' + esc(Number(p.stock).toLocaleString(locale())) + ' ' + esc(t('f_stock')) + '</div>' : '') + '</div>';
    var chase = (d.top || []).length ? '<section class="gp-d-sec"><h3>' + esc(t('chase_h')) + '</h3><p>' + esc(t('chase_p')) + '</p><div class="gp-cc-row">' + d.top.slice(0, 10).map(function (c) { return cardTile(c, p.price); }).join('') + '</div></section>' : '';
    var recent = (d.winners || []).length ? '<section class="gp-d-sec"><h3>' + esc(t('recent')) + '</h3><div class="gp-cc-row">' + d.winners.map(function (c) { return cardTile(c, 0); }).join('') + '</div></section>' : '';
    /* Phones: the main action stays under the thumb while the page scrolls. */
    var sticky = '';
    if (!f) {
      var evm = isEvmNet(S.net);
      var addr = evm ? evmAddr() : solAddr();
      var net = netBy(S.net) || {};
      var act = S.net === 'other' ? 'swap-any' : !addr ? (evm ? 'connect' : 'connect-sol') : 'buy';
      var label = S.net === 'other' ? t('other_btn', { p: String(p.price) }) : !addr ? (evm ? t('connect') : t('connect_sol')) : t('open_for', { p: usd(p.price) });
      var off = act === 'buy' && !(p.open && net.ready);
      sticky = '<div class="gp-sticky"><div class="gp-sticky-p"><b class="num">' + esc(usd(p.price)) + '</b><span>' + esc(S.net === 'other' ? t('other_net') : (net.name || '')) + '</span></div>'
        + '<button type="button" class="gp-btn pri" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + esc(label) + '</button></div>';
    }
    return '<div class="gp-sheet gp-sheet-detail"><div class="gp-bar"><button type="button" class="gp-back" data-act="close">← ' + esc(t('back')) + '</button>' + soundBtn() + '</div>'
      + '<div class="gp-d-grid">' + left + right + '</div>' + chase + recent + '<p class="gp-d-fine">' + esc(t('fine1')) + ' ' + esc(t('ev_hint')) + '</p>' + sticky + '</div>';
  }
  var IB_IC = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12.5h3.5l3 2.5h4.2a1.6 1.6 0 0 0 0-3.2H11"/><path d="M6.5 12.5 9.6 9.4a2.4 2.4 0 0 1 1.7-.7h3.9L21 13"/><path d="M3 18.5h4l2.4 1.5h5.4L21 16.6"/><circle cx="16.5" cy="4.8" r="2.3"/></svg>';
  /* "Instant buyback" row, as on other gacha sites: the machine's buyback rate for any pull, within 72 h. */
  function ibHtml(p) {
    if (!(p.buyback > 0)) return '';
    var tok = S.net === 'other' ? 'USDC' : netTok(S.net) || 'USDC';
    return '<div class="gp-ib"><span class="gp-ib-ic">' + IB_IC + '</span><div class="gp-ib-t"><b>' + esc(t('ib_h')) + '</b><span>' + esc(t('ib_p', { tok: tok })) + '</span></div><span class="gp-ib-v num">' + p.buyback + '%</span></div>';
  }
  function soundBtn() {
    return '<button type="button" class="gp-sound" data-act="sound" aria-pressed="' + S.sound + '" aria-label="' + esc(t('sound')) + '">'
      + (S.sound ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>') + '</button>';
  }
  function sellHtml(f) {
    var body = '<div class="gp-sheet gp-sheet-sm"><div class="gp-bar"><span></span>' + (f.busy ? '' : '<button type="button" class="gp-back" data-act="close">✕</button>') + '</div><div class="gp-d-main"><h2 class="gp-d-h">' + esc(t('sell_h')) + '</h2>'
      + (f.cardName ? '<div class="gp-spot-cat">' + esc(f.cardName) + '</div>' : '') + stepsHtml(f);
    if (f.error) body += '<div class="gp-note err" role="alert">' + esc(f.error) + '</div>';
    else if (f.done) body += '<div class="gp-note ok" role="status">' + esc(t('sold', { v: usd(f.refund) + ' ' + netTok(f.netId) })) + '</div>';
    else if (f.step >= 2 && f.refund) body += '<div class="gp-note">' + esc(f.chain === 'solana' ? t('sell_sol', { v: usd(f.refund) }) : t('sell_gas')) + '</div>';
    if (!f.busy) body += '<button type="button" class="gp-btn wide" data-act="close">' + esc(t('close')) + '</button>';
    return body + '</div></div>';
  }
  function renderModal() {
    if (!isActive()) { hideModal(); return; }
    var m = ensureModal();
    var f = S.flow;
    if (f && f.card) { if (!m.querySelector('.gp-op')) { stopFx(); m.innerHTML = openStageHtml(f); } else updateOpenResult(); return; }
    if (f && f.kind === 'sell') { m.innerHTML = sellHtml(f); return; }
    var p = packBy(S.detail);
    if (!p) { closeModal(); return; }
    var keep = m.querySelector('.gp-sheet-detail');
    var scroll = keep ? keep.scrollTop : 0;
    m.innerHTML = detailHtml(p);
    m.setAttribute('aria-labelledby', 'gpTitle');
    var sh = m.querySelector('.gp-sheet-detail');
    if (sh && scroll) sh.scrollTop = scroll;
  }

  /* ---------- the opening (owner 29.11: «круче, феерично»)
     pack hums → tap/swipe → the glow climbs through the rarity tiers (common → … → the real one) with a shake that grows
     → burst: flash, shock rings, particle explosion → the card flies out spinning and lands face up → rarity slam,
     value counts up; rare and epic get fireworks, epic gets confetti and a gold rain. Canvas particles, CSS for the rest. ---------- */
  var RC = { common: '#d3dceb', uncommon: '#8fe38a', rare: '#5fd0ff', epic: '#c58cff' };
  var RC2 = { common: '#ffffff', uncommon: '#d8ffcf', rare: '#d9f6ff', epic: '#ffd36e' };
  var TIER_STEP = 430;
  function resultHtml(f) {
    var c = f.card;
    var p = packBy(f.code) || { price: 0, code: f.code };
    var m = p.price ? mult(c.value, p.price) : '';
    var up = p.price && c.value >= p.price;
    var acts = '';
    if (f.demo) {
      acts = '<button type="button" class="gp-btn pri glow" data-act="pack" data-code="' + esc(p.code) + '">' + esc(t('demo_real', { p: usd(p.price) })) + '</button>'
        + '<button type="button" class="gp-btn" data-act="demo" data-code="' + esc(p.code) + '">' + esc(t('demo_again')) + '</button>';
    } else {
      if (c.buyback > 0 && f.sellable) acts += '<button type="button" class="gp-btn pri" data-act="sell" data-memo="' + esc(f.memo) + '">' + esc(t('sell_for', { v: usd(c.buyback) })) + '</button>';
      acts += '<button type="button" class="gp-btn" data-act="keep">' + esc(t('keep')) + '</button>'
        + '<button type="button" class="gp-btn" data-act="again">' + esc(t('again')) + '</button>';
    }
    acts += '<button type="button" class="gp-btn ghost" data-act="share">' + esc(t('share')) + '</button>';
    return '<div class="gp-rv-rar">' + esc(t('r_' + c.rarity)) + '</div>'
      + '<h2>' + esc(cardName(c.name)) + '</h2>'
      + '<div class="gp-rv-val"><span>' + esc(t('valued')) + '</span><b class="num" data-count="' + Number(c.value || 0) + '">' + esc(usd(c.value)) + '</b>' + (m ? '<span class="gp-x ' + (up ? 'up' : '') + '">' + esc(m) + ' ' + esc(t('mult')) + '</span>' : '') + '</div>'
      + (f.minting ? '<div class="gp-note ok">' + esc(t('minting')) + '</div>' : '')
      + '<div class="gp-rv-acts">' + acts + '</div>'
      + '<p>' + (f.demo ? esc(t('demo_note')) : esc(t('in_wallet', { net: netName(f.netId) })) + (c.buyback > 0 ? ' ' + esc(t('sell_left', { h: 72 })) : '')) + '</p>';
  }
  function openStageHtml(f) {
    var c = f.card;
    var p = packBy(f.code) || { price: 0, name: '', category: 'other', odds: {}, ranges: {} };
    var img = c.image ? '<img src="' + esc(c.image) + '" data-raw="' + esc(c.imageRaw || '') + '" alt="' + esc(cardName(c.name)) + '">' : '';
    return '<div class="gp-op r-' + esc(c.rarity) + '" data-stage="pack" style="--rc:' + RC.common + '">'
      + '<canvas class="gp-op-fx" aria-hidden="true"></canvas>'
      + '<div class="gp-op-bg"></div><div class="gp-op-rays"></div><div class="gp-op-flash"></div>'
      + '<div class="gp-bar">' + (f.demo ? '<span class="gp-demo">' + esc(t('demo_tag')) + '</span>' : '<span></span>') + '<span class="gp-bar-r">' + soundBtn() + '<button type="button" class="gp-back" data-act="close" aria-label="' + esc(t('close')) + '">✕</button></span></div>'
      + '<div class="gp-op-stage" data-act="tear">'
      + '<div class="gp-op-rings"><i></i><i></i><i></i></div>'
      + '<div class="gp-open-pack gp-op-pack" data-act="tear" role="button" tabindex="0" aria-label="' + esc(t('tear')) + '">' + foilHtml(p, ' gp-foil-xl') + '<div class="gp-tear-line"></div><div class="gp-op-aura"></div><div class="gp-op-leak"></div></div>'
      + '<div class="gp-op-card"><div class="gp-op-flip"><div class="gp-face gp-back-face"><span>' + BOLT + 'GROM</span></div><div class="gp-face gp-front gp-tilt">' + img + '<i class="gp-sheen"></i><i class="gp-holo"></i></div></div><div class="gp-op-shadow"></div></div>'
      + '<div class="gp-op-slam" aria-hidden="true">' + esc(t('r_' + c.rarity)) + '</div>'
      + '</div>'
      + '<p class="gp-tear-hint">' + esc(t('tear')) + '</p>'
      + '<div class="gp-open-res" aria-live="polite">' + resultHtml(f) + '</div></div>';
  }
  function updateOpenResult() {
    var box = modalEl && modalEl.querySelector('.gp-open-res');
    if (box && S.flow && S.flow.card) box.innerHTML = resultHtml(S.flow);
  }
  /* ---- particle engine ---- */
  var FX = null;
  function stopFx() {
    if (!FX) return;
    cancelAnimationFrame(FX.raf); FX.timers.forEach(clearTimeout);
    window.removeEventListener('resize', FX.onResize);
    FX = null;
  }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function startFx(op) {
    stopFx();
    var cv = op.querySelector('.gp-op-fx');
    if (!cv || !cv.getContext) return null;
    var ctx = cv.getContext('2d');
    var fx = { cv: cv, ctx: ctx, p: [], rockets: [], raf: 0, timers: [], w: 0, h: 0, dpr: 1, ambient: true, suck: 0, cx: 0, cy: 0, op: op };
    fx.onResize = function () {
      fx.dpr = Math.min(2, window.devicePixelRatio || 1);
      fx.w = op.clientWidth; fx.h = op.clientHeight;
      fx.k = Math.max(0.5, Math.min(1, fx.w / 1100));
      cv.width = Math.round(fx.w * fx.dpr); cv.height = Math.round(fx.h * fx.dpr);
      ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
      fxCenter(fx);
    };
    window.addEventListener('resize', fx.onResize);
    fx.onResize();
    var lt = performance.now();
    function frame(now) {
      var dt = Math.min(2.2, (now - lt) / 16.67); lt = now;
      fxStep(fx, dt);
      fx.raf = requestAnimationFrame(frame);
    }
    fx.raf = requestAnimationFrame(frame);
    FX = fx;
    return fx;
  }
  function fxCenter(fx) {
    var el = fx.op.querySelector('.gp-op-pack') || fx.op.querySelector('.gp-op-stage');
    var r = el.getBoundingClientRect(); var o = fx.op.getBoundingClientRect();
    fx.cx = r.left - o.left + r.width / 2; fx.cy = r.top - o.top + r.height / 2;
    fx.top = r.top - o.top + r.height * 0.08;
  }
  function fxAdd(fx, q) { if (fx.p.length < 1400) fx.p.push(q); }
  function fxStep(fx, dt) {
    var ctx = fx.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, fx.w, fx.h);
    ctx.globalCompositeOperation = 'lighter';
    /* ambient motes drifting up around the pack, and the "charge" pulling sparks in */
    if (fx.ambient && Math.random() < 0.35 * dt) {
      fxAdd(fx, { x: fx.cx + (Math.random() - 0.5) * 340, y: fx.cy + 120 + Math.random() * 120, vx: (Math.random() - 0.5) * 0.3, vy: -0.4 - Math.random() * 0.7, g: 0, d: 1, life: 0, max: 140 + Math.random() * 80, s: 1 + Math.random() * 1.6, c: fx.color || '#9fd3e6', k: 'mote' });
    }
    if (fx.suck > 0) {
      var n = fx.suck * dt;
      while (n > 0) { if (Math.random() < n) { var a = Math.random() * Math.PI * 2; var rr = 170 + Math.random() * 190; fxAdd(fx, { x: fx.cx + Math.cos(a) * rr, y: fx.cy + Math.sin(a) * rr, tx: fx.cx, ty: fx.cy, life: 0, max: 40 + Math.random() * 20, s: 1.2 + Math.random() * 1.8, c: fx.color, k: 'suck' }); } n -= 1; }
    }
    for (var i = fx.p.length - 1; i >= 0; i--) {
      var q = fx.p[i];
      q.life += dt;
      var t01 = q.life / q.max;
      if (t01 >= 1) { fx.p.splice(i, 1); continue; }
      if (q.k === 'suck') {
        var e = t01 * t01;
        var x = q.x + (q.tx - q.x) * e; var y = q.y + (q.ty - q.y) * e;
        ctx.globalAlpha = Math.min(1, t01 * 3);
        ctx.strokeStyle = q.c; ctx.lineWidth = q.s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (q.tx - x) * 0.12, y + (q.ty - y) * 0.12); ctx.stroke();
        continue;
      }
      q.vx *= Math.pow(q.d, dt); q.vy = q.vy * Math.pow(q.d, dt) + q.g * dt;
      var px = q.x; var py = q.y;
      q.x += q.vx * dt; q.y += q.vy * dt;
      var fade = q.k === 'conf' ? 1 - Math.max(0, t01 - 0.7) / 0.3 : 1 - t01;
      ctx.globalAlpha = Math.max(0, fade);
      if (q.k === 'conf') {
        ctx.globalCompositeOperation = 'source-over';
        q.r += q.vr * dt;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.scale(1, Math.cos(q.r * 2.3));
        ctx.fillStyle = q.c; ctx.fillRect(-q.s, -q.s * 0.5, q.s * 2, q.s);
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      } else if (q.k === 'spark' || q.k === 'fw') {
        ctx.strokeStyle = q.c; ctx.lineWidth = q.s * (1 - t01 * 0.6) * (fx.k < 0.7 ? 0.75 : 1); ctx.lineCap = 'round';
        var tl = fx.k < 0.7 ? 0.9 : 1.6;
        ctx.beginPath(); ctx.moveTo(px - q.vx * tl, py - q.vy * tl); ctx.lineTo(q.x, q.y); ctx.stroke();
        if (q.tw && Math.random() < 0.3) { ctx.fillStyle = '#fff'; ctx.fillRect(q.x - 1, q.y - 1, 2, 2); }
      } else {
        var rad = q.s * (q.k === 'mote' ? 1 : 1 - t01 * 0.5);
        var gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * 3);
        gr.addColorStop(0, q.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, q.y, rad * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (var j = fx.rockets.length - 1; j >= 0; j--) {
      var rk = fx.rockets[j];
      rk.life += dt;
      var k01 = Math.min(1, rk.life / rk.max);
      var ry = rk.y0 + (rk.y1 - rk.y0) * (1 - Math.pow(1 - k01, 2));
      var rx = rk.x0 + (rk.x1 - rk.x0) * k01;
      ctx.globalAlpha = 1; ctx.fillStyle = rk.c;
      ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, Math.PI * 2); ctx.fill();
      fxAdd(fx, { x: rx, y: ry, vx: (Math.random() - 0.5) * 0.4, vy: 0.6, g: 0.02, d: 0.96, life: 0, max: 22, s: 1.4, c: rk.c, k: 'glow' });
      if (k01 >= 1) { fx.rockets.splice(j, 1); fxBurst(fx, rx, ry, rk.n, [rk.c, '#ffffff', rk.c2], 3.2, 'fw'); sfxPop(); }
    }
    ctx.globalAlpha = 1;
  }
  function fxBurst(fx, x, y, n, colors, speed, kind) {
    n = Math.round(n * (fx.k || 1)); speed = speed * (0.35 + 0.65 * (fx.k || 1));
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
      var sp = speed * (0.45 + Math.random() * 0.9);
      fxAdd(fx, { x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: kind === 'fw' ? 0.035 : 0.06, d: kind === 'fw' ? 0.975 : 0.955, life: 0, max: (kind === 'fw' ? 70 : 55) + Math.random() * 40, s: 1.4 + Math.random() * 2.2, c: colors[i % colors.length], k: 'spark', tw: Math.random() < 0.4 });
    }
  }
  function fxEmbers(fx, x, y, n, color) {
    n = Math.round(n * (fx.k || 1));
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2; var sp = 0.6 + Math.random() * 3.2;
      fxAdd(fx, { x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, g: -0.01, d: 0.975, life: 0, max: 80 + Math.random() * 70, s: 1.6 + Math.random() * 2.6, c: color, k: 'glow' });
    }
  }
  function fxConfetti(fx, n, colors) {
    for (var i = 0; i < n; i++) {
      fxAdd(fx, { x: Math.random() * fx.w, y: -20 - Math.random() * fx.h * 0.5, vx: (Math.random() - 0.5) * 1.6, vy: 1.5 + Math.random() * 2.5, g: 0.03, d: 0.99, life: 0, max: 240 + Math.random() * 80, s: 3 + Math.random() * 3, c: colors[i % colors.length], k: 'conf', r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
    }
  }
  function fxFirework(fx, delay, color, color2) {
    fx.timers.push(setTimeout(function () {
      if (FX !== fx) return;
      var x1 = fx.w * (0.18 + Math.random() * 0.64); var y1 = fx.h * (0.14 + Math.random() * 0.3);
      fx.rockets.push({ x0: x1 + (Math.random() - 0.5) * 80, y0: fx.h + 10, x1: x1, y1: y1, life: 0, max: 46 + Math.random() * 16, c: color, c2: color2, n: 70 + Math.round(Math.random() * 30) });
      sfxWhistle();
    }, delay));
  }

  /* ---- sounds for the opening ---- */
  function sfxRiser(dur) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(); var g = a.createGain(); var f = a.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(110, a.currentTime); o.frequency.exponentialRampToValueAtTime(880, a.currentTime + dur);
    f.type = 'lowpass'; f.frequency.setValueAtTime(400, a.currentTime); f.frequency.exponentialRampToValueAtTime(4000, a.currentTime + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.05, a.currentTime + dur * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur + 0.08);
    o.connect(f); f.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur + 0.1);
  }
  function sfxBoom(big) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(); var g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, a.currentTime); o.frequency.exponentialRampToValueAtTime(38, a.currentTime + 0.5);
    g.gain.setValueAtTime(big ? 0.45 : 0.3, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.7);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.75);
    sfxTear();
  }
  function sfxPop() {
    var a = audio(); if (!a) return;
    var n = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); var d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    var s = a.createBufferSource(); s.buffer = n; var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    var g = a.createGain(); g.gain.value = 0.22; s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  }
  function sfxWhistle() {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(); var g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(900, a.currentTime); o.frequency.exponentialRampToValueAtTime(2200, a.currentTime + 0.7);
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.025, a.currentTime + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.75);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.8);
  }

  var tearTimer = 0;
  function startOpening() {
    renderModal();
    var op = modalEl && modalEl.querySelector('.gp-op');
    if (!op) return;
    clearTimeout(tearTimer);
    if (REDUCED) { tear(); return; }
    var fx = startFx(op);
    if (fx) fx.color = '#9fd3e6';
    tearTimer = setTimeout(tear, 8000);
  }
  function countUp(el, to, ms) {
    if (!el) return;
    var t0 = performance.now();
    (function step(now) {
      var k = Math.min(1, (now - t0) / ms); var e = 1 - Math.pow(1 - k, 3);
      el.textContent = usd(Math.round(to * e));
      if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); else el.textContent = usd(to);
    })(t0);
  }
  function tear() {
    clearTimeout(tearTimer);
    var op = modalEl && modalEl.querySelector('.gp-op');
    if (!op || op.getAttribute('data-stage') !== 'pack' || !S.flow || !S.flow.card) return;
    var rarity = S.flow.card.rarity;
    var tiers = RAR.slice(0, Math.max(1, RAR.indexOf(rarity) + 1));
    var big = rarity === 'rare' || rarity === 'epic';
    if (REDUCED) {
      op.style.setProperty('--rc', RC[rarity]);
      op.setAttribute('data-stage', 'result');
      sfxReveal(rarity);
      return;
    }
    var fx = FX && FX.op === op ? FX : startFx(op);
    var later = function (ms, fn) { var id = setTimeout(function () { if (modalEl && modalEl.contains(op)) fn(); }, ms); if (fx) fx.timers.push(id); else setTimeout(fn, ms); };
    /* 1. charge: the glow climbs through the tiers */
    op.setAttribute('data-stage', 'charge');
    var chargeMs = tiers.length * TIER_STEP + 260;
    sfxRiser(chargeMs / 1000);
    tiers.forEach(function (r, i) {
      later(i * TIER_STEP, function () {
        op.style.setProperty('--rc', RC[r]);
        op.setAttribute('data-lvl', String(i + 1));
        if (fx) { fx.color = RC[r]; fx.suck = 1.2 + i * 1.4; fxCenter(fx); fxEmbers(fx, fx.cx, fx.cy, 10 + i * 6, RC[r]); }
        tone([392, 523, 659, 880][i] || 880, 0, 0.18, 'square', 0.04);
        try { if (navigator.vibrate) navigator.vibrate(12 + i * 8); } catch (_) {}
      });
    });
    /* 2. burst */
    later(chargeMs, function () {
      op.setAttribute('data-stage', 'burst');
      if (big) op.classList.add('gp-op-quake');
      sfxBoom(big); buzz(rarity);
      if (fx) {
        fx.suck = 0; fx.ambient = false; fxCenter(fx);
        var cols = [RC[rarity], RC2[rarity], '#ffffff'];
        fxBurst(fx, fx.cx, fx.top || fx.cy, { common: 90, uncommon: 140, rare: 200, epic: 280 }[rarity], cols, big ? 13 : 10, 'spark');
        fxEmbers(fx, fx.cx, fx.cy, big ? 60 : 30, RC[rarity]);
      }
    });
    /* 3. the card flies out and spins */
    later(chargeMs + 220, function () { op.setAttribute('data-stage', 'card'); });
    /* 4. it lands face up: slam, count-up, fireworks */
    var land = chargeMs + 220 + (rarity === 'epic' ? 1500 : 1250);
    later(land, function () {
      op.setAttribute('data-stage', 'reveal');
      op.classList.remove('gp-op-quake');
      sfxReveal(rarity);
      if (fx) {
        fx.ambient = true; fx.color = RC[rarity];
        var card = op.querySelector('.gp-op-card'); var o = op.getBoundingClientRect(); var r = card.getBoundingClientRect();
        var cx = r.left - o.left + r.width / 2; var cy = r.top - o.top + r.height / 2;
        fxBurst(fx, cx, cy, big ? 120 : 60, [RC[rarity], '#ffffff'], big ? 9 : 6, 'spark');
        if (big) {
          var n = rarity === 'epic' ? 7 : 3;
          for (var i = 0; i < n; i++) fxFirework(fx, 150 + i * (rarity === 'epic' ? 380 : 520), i % 2 ? RC2[rarity] : RC[rarity], '#ffffff');
        }
        if (rarity === 'epic') { fxConfetti(fx, 160, ['#c58cff', '#ffd36e', '#7fe3ff', '#ff8fb3', '#ffffff']); later(900, function () { fxConfetti(fx, 90, ['#ffd36e', '#ffcf5c', '#fff1c2']); }); }
      }
      countUp(op.querySelector('.gp-rv-val b[data-count]'), Number(op.querySelector('.gp-rv-val b[data-count]') && op.querySelector('.gp-rv-val b[data-count]').getAttribute('data-count')) || 0, 1100);
    });
    later(land + 700, function () { op.setAttribute('data-stage', 'result'); });
  }
  /* Swipe across the top of the pack tears it too. */
  var swipe = null;
  function onDown(e) {
    var pk = e.target.closest && e.target.closest('.gp-open-pack');
    if (pk) { swipe = { x: e.clientX, y: e.clientY, kind: 'tear' }; return; }
    var hs = e.target.closest && e.target.closest('[data-swipe="slide"]');
    if (hs && !e.target.closest('button')) { swipe = { x: e.clientX, y: e.clientY, kind: 'slide' }; return; }
  }
  function onUp(e) {
    if (!swipe) return;
    var dx = e.clientX - swipe.x; var dy = e.clientY - swipe.y;
    var kind = swipe.kind; swipe = null;
    if (kind === 'tear' && Math.abs(dx) > 40 && Math.abs(dy) < 80) { tear(); return; }
    if (kind === 'slide' && Math.abs(dx) > 50 && Math.abs(dy) < 60) { goSlide((S.slide || 0) + (dx < 0 ? 1 : -1)); pauseStories(15000); return; }
  }
  var suppressClick = false;
  var heroPause = 0;

  function openPack(code) {
    var p = packBy(code);
    if (!p) return;
    S.detail = code; S.flow = null;
    funnel('amount');
    if (!S.net || (S.net !== 'other' && !(netBy(S.net) || {}).ready)) S.net = pickNet();
    renderModal();
    stopFx();
    var x = modalEl && modalEl.querySelector('.gp-back');
    if (x) try { x.focus({ preventScroll: true }); } catch (_) {}
    loadPack(code).then(function () { if (S.detail === code && !(S.flow && S.flow.card)) renderModal(); });
  }

  /* ---------- demo: the real opening with a card drawn by the machine's odds, nothing is bought ---------- */
  function drawRarity(odds) {
    var r = Math.random(); var acc = 0;
    for (var i = 0; i < RAR.length; i++) { acc += Number(odds[RAR[i]]) || 0; if (r < acc) return RAR[i]; }
    return 'common';
  }
  async function startDemo(code) {
    var p = packBy(code);
    if (!p) return;
    audio();
    var d = await loadPack(code);
    var pool = (d.winners || []).concat(d.top || []).filter(function (c) { return c.image; });
    if (!pool.length) return;
    var rarity = drawRarity(p.odds);
    var same = pool.filter(function (c) { return c.rarity === rarity && (rarity !== 'epic' || c.value < p.price * 40); });
    var pick = (same.length ? same : pool.filter(function (c) { return c.rarity !== 'epic'; }).concat(pool))[Math.floor(Math.random() * (same.length || 1))];
    var card = { rarity: pick.rarity || rarity, name: pick.name, image: (pick.image || '').replace('w=256', 'w=640'), imageRaw: pick.imageRaw, value: pick.value, buyback: 0 };
    S.detail = code;
    S.flow = { kind: 'buy', demo: true, card: card, code: code, netId: S.net };
    if (modalEl) modalEl.innerHTML = '';
    startOpening();
  }

  /* ---------- purchase ---------- */
  function errText(body, netId) {
    var e = body && (body.error || '');
    var map = { busy: 'e_busy', rate_limited: 'e_busy', sold_out: 'e_sold_out', paused: 'e_paused', check_failed: 'e_check', blocked: 'e_blocked', expired: 'e_expired', network_paused: 'e_net', unsupported_network: 'e_net' };
    return t(map[e] || 'e_generic', { net: netName(netId) });
  }
  function setFlow(patch) { S.flow = Object.assign(S.flow || {}, patch); renderModal(); }
  /* Product funnel step (admin «Сделки», 16.12): anonymous, once per browser session; demo openings are not counted. */
  function funnel(step) {
    try { if (typeof window.gromFunnel === 'function') window.gromFunnel('gacha', step); } catch (_) {}
  }
  function fail(msg, kind) {
    if (S.flow && S.flow.busy && !S.flow.demo) {
      funnel(msg === t('e_rejected') ? 'cancel' : (kind === 'warn' && msg !== t('e_slow')) ? 'nofunds' : 'fail');
    }
    setFlow({ busy: false, error: msg, errorKind: kind || 'err' });
  }

  async function tokenBalance(provider, chainId, account) {
    var data = '0x70a08231' + account.replace(/^0x/i, '').toLowerCase().padStart(64, '0');
    var res = await Promise.race([
      provider.request({ method: 'eth_call', params: [{ to: TOKEN[chainId], data: data }, 'latest'] }),
      sleep(5000).then(function () { throw new Error('timeout'); }),
    ]);
    return BigInt(res);
  }
  function unitsOf(usdValue) { return BigInt(Math.round(Number(usdValue) * 100)) * 10000n; }

  async function buyEvm(p, chainId) {
    var w = W();
    var account = evmAddr();
    var tok = netTok(chainId);
    if (!w || !account) { fail(t('need_evm', { net: netName(chainId) })); return; }
    var provider = w.provider && w.provider();
    if (!provider) { fail(t('need_evm', { net: netName(chainId) })); return; }
    setFlow({ step: 0, busy: true, error: null, netId: chainId, kind: 'buy', code: p.code });
    try { await w.switchChain(provider, chainId); } catch (e) {
      if (isReject(e)) { fail(t('e_rejected'), 'warn'); return; }
    }
    try {
      var bal = await tokenBalance(provider, chainId, account);
      if (bal < unitsOf(p.price)) { fail(t('e_funds', { tok: tok, net: netName(chainId), p: usd(p.price) }), 'warn'); return; }
    } catch (_) { /* balance unknown — the vault still checks the payment */ }
    var gen = await apiPost('/evm/generate', { wallet: account, packType: p.code, chainId: Number(chainId) });
    if (!gen.ok) { fail(errText(gen.body, chainId)); return; }
    setFlow({ step: 1, memo: gen.body.memo });
    var td = gen.body.typedData || {};
    var msg = td.message || {};
    var dom = td.domain || {};
    /* Second line of defence (the backend already checked): pinned token + vault, exact price, own address. */
    if (lc(dom.verifyingContract) !== TOKEN[chainId] || Number(dom.chainId) !== Number(chainId) || lc(msg.to) !== VAULT[chainId]
      || lc(gen.body.payTo) !== VAULT[chainId] || String(msg.value) !== unitsOf(p.price).toString() || lc(msg.from) !== lc(account)
      || td.primaryType !== 'ReceiveWithAuthorization') {
      fail(t('e_check')); return;
    }
    setFlow({ step: 2 });
    var payload = {
      types: {
        EIP712Domain: [{ name: 'name', type: 'string' }, { name: 'version', type: 'string' }, { name: 'chainId', type: 'uint256' }, { name: 'verifyingContract', type: 'address' }],
        ReceiveWithAuthorization: td.types.ReceiveWithAuthorization,
      },
      domain: dom, primaryType: td.primaryType, message: msg,
    };
    var sig;
    try {
      var args = { method: 'eth_signTypedData_v4', params: [account, JSON.stringify(payload)] };
      sig = typeof window.gwProviderRequestWithWake === 'function'
        ? await window.gwProviderRequestWithWake(provider, args, { action: 'sign' })
        : await provider.request(args);
    } catch (e) {
      fail(isReject(e) ? t('e_rejected') : t('e_pay'), isReject(e) ? 'warn' : 'err'); return;
    }
    if (!/^0x[0-9a-fA-F]{130}$/.test(String(sig || ''))) { fail(t('e_pay')); return; }
    setFlow({ step: 3 });
    var paid = false;
    for (var i = 0; i < 30 && !paid; i++) {
      var r = await apiPost('/evm/pay', { memo: gen.body.memo, signature: sig });
      if (r.ok) { paid = true; break; }
      if (r.status !== 202) { fail(r.body && r.body.error === 'expired' ? t('e_expired') : t('e_pay')); return; }
      await sleep(2000);
    }
    if (!paid) { fail(t('e_slow'), 'warn'); return; }
    await openUntilCard(gen.body.memo, chainId, p);
  }

  var web3Promise = null;
  function loadWeb3() {
    if (web3Promise) return web3Promise;
    web3Promise = new Promise(function (resolve, reject) {
      var prev = window.solanaWeb3;
      var s = document.createElement('script');
      s.src = W3_SRC; s.integrity = W3_SRI; s.crossOrigin = 'anonymous'; s.async = true;
      s.onload = function () {
        var lib = window.solanaWeb3;
        /* Keep the global as it was: other wallet paths must not change behaviour because Gacha ran. */
        try { window.solanaWeb3 = prev; } catch (_) {}
        if (lib && lib.Transaction) resolve(lib); else reject(new Error('web3'));
      };
      s.onerror = function () { web3Promise = null; reject(new Error('web3')); };
      document.head.appendChild(s);
    });
    return web3Promise;
  }
  function b64ToBytes(b64) { var bin = atob(b64); var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function bytesToB64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  async function solSign(b64) {
    var w = W();
    var provider = w && w.solProvider ? w.solProvider() : null;
    if (!provider || typeof provider.signTransaction !== 'function') throw Object.assign(new Error('no_sol_wallet'), { code: 'NO_WALLET' });
    var lib = await loadWeb3();
    var bytes = b64ToBytes(b64);
    var versioned = (bytes[1 + 64 * bytes[0]] & 0x80) !== 0;
    var tx = versioned ? lib.VersionedTransaction.deserialize(bytes) : lib.Transaction.from(bytes);
    var signed = await provider.signTransaction(tx);
    var out = versioned ? signed.serialize() : signed.serialize({ requireAllSignatures: true, verifySignatures: false });
    return bytesToB64(out);
  }

  async function buySol(p) {
    var account = solAddr();
    if (!account) { fail(t('need_sol')); return; }
    setFlow({ step: 0, busy: true, error: null, netId: 'solana', kind: 'buy', code: p.code });
    var gen = await apiPost('/sol/generate', { wallet: account, packType: p.code });
    if (!gen.ok) { fail(errText(gen.body, 'solana')); return; }
    setFlow({ step: 1, memo: gen.body.memo });
    if (Number(gen.body.price) !== Number(p.price)) { fail(t('e_check')); return; }
    setFlow({ step: 2 });
    var signed;
    try { signed = await solSign(gen.body.transaction); } catch (e) {
      if (e && e.code === 'NO_WALLET') { fail(t('need_sol')); return; }
      fail(isReject(e) ? t('e_rejected') : t('e_pay'), isReject(e) ? 'warn' : 'err'); return;
    }
    setFlow({ step: 3 });
    var sub = await apiPost('/sol/submit', { memo: gen.body.memo, signedTransaction: signed });
    if (!sub.ok) { fail(sub.body && sub.body.code === 'BLOCKHASH_EXPIRED' ? t('e_expired') : t('e_pay')); return; }
    await openUntilCard(gen.body.memo, 'solana', p);
  }

  async function openUntilCard(memo, netId, p) {
    setFlow({ step: 4, memo: memo, netId: netId, code: p.code });
    var path = netId === 'solana' ? '/sol/open' : '/evm/open';
    var deadline = Date.now() + 120000;
    while (Date.now() < deadline) {
      var r = await apiPost(path, { memo: memo });
      if (r.ok && r.body.card) {
        funnel('done');
        var minting = !!r.body.minting;
        S.flow = Object.assign(S.flow || {}, { busy: false, card: r.body.card, minting: minting, sellable: !minting, memo: memo, code: p.code });
        if (modalEl) modalEl.innerHTML = '';
        startOpening();
        loadMine();
        if (minting) finishMint(memo, path, Number(r.body.retryAfterMs) || 800);
        return;
      }
      if (r.status !== 202) break;
      await sleep(1500);
    }
    fail(t('e_slow'), 'warn');
  }
  async function finishMint(memo, path, wait) {
    var until = Date.now() + 90000;
    while (Date.now() < until) {
      await sleep(Math.min(Math.max(wait, 500), 3000));
      var r = await apiPost(path, { memo: memo });
      if (r.ok && r.body.card && !r.body.minting) {
        if (S.flow && S.flow.memo === memo) { S.flow.card = r.body.card; S.flow.minting = false; S.flow.sellable = true; updateOpenResult(); }
        loadMine();
        return;
      }
    }
  }

  async function startBuy() {
    var p = packBy(S.detail);
    if (!p || (S.flow && S.flow.busy)) return;
    audio();
    funnel('click');
    var netId = S.net;
    try {
      if (isEvmNet(netId)) await buyEvm(p, Number(netId));
      else await buySol(p);
    } catch (e) {
      try { console.warn('[GROM gacha] buy', e && (e.message || e)); } catch (_) {}
      fail(t('e_generic'));
    }
  }

  /* ---------- sell back ---------- */
  async function startSell(memo) {
    var item = (S.mine || []).filter(function (x) { return x.memo === memo; })[0];
    var fromReveal = S.flow && S.flow.memo === memo && S.flow.card ? S.flow : null;
    var chainId = item ? (item.chain === 'solana' ? 'solana' : item.chainId) : (fromReveal ? fromReveal.netId : null);
    var name = item ? item.name : (fromReveal ? fromReveal.card.name : '');
    if (!chainId) return;
    S.detail = null;
    S.flow = { kind: 'sell', step: 0, busy: true, memo: memo, chain: chainId === 'solana' ? 'solana' : 'evm', netId: chainId, cardName: name };
    if (modalEl) modalEl.innerHTML = '';
    renderModal();
    try {
      if (chainId === 'solana') {
        var q = await apiPost('/sol/buyback', { memo: memo });
        if (!q.ok) { fail(q.status === 409 ? t('sell_off') : errText(q.body, chainId)); return; }
        setFlow({ step: 2, refund: q.body.refundUsd });
        var signed;
        try { signed = await solSign(q.body.transaction); } catch (e) { fail(isReject(e) ? t('e_rejected') : t('e_pay'), isReject(e) ? 'warn' : 'err'); return; }
        setFlow({ step: 3 });
        var sub = await apiPost('/sol/buyback/submit', { memo: memo, signedTransaction: signed });
        if (!sub.ok) { fail(t('e_pay')); return; }
      } else {
        var w = W();
        var account = evmAddr();
        var provider = w && w.provider && w.provider();
        if (!account || !provider) { fail(t('need_evm', { net: netName(chainId) })); return; }
        var qe = await apiPost('/evm/buyback', { memo: memo });
        if (!qe.ok) { fail(qe.status === 409 ? t('sell_off') : errText(qe.body, chainId)); return; }
        var tx = qe.body.tx || {};
        setFlow({ step: 1, refund: qe.body.refundUsd });
        if (lc(tx.from) !== lc(account) || Number(tx.chainId) !== Number(chainId) || tx.value !== '0x0' || !/^0xb88d4fde/.test(String(tx.data || ''))) { fail(t('e_check')); return; }
        setFlow({ step: 2 });
        try { await w.switchChain(provider, Number(chainId)); } catch (e) { if (isReject(e)) { fail(t('e_rejected'), 'warn'); return; } }
        var hash;
        try { hash = await w.send(provider, { from: tx.from, to: tx.to, data: tx.data, value: '0x0', gas: tx.gas }, 180000, Number(chainId), { action: 'tx' }); } catch (e) {
          fail(isReject(e) ? t('e_rejected') : t('e_pay'), isReject(e) ? 'warn' : 'err'); return;
        }
        hash = typeof hash === 'string' ? hash : (hash && (hash.hash || hash.txHash)) || '';
        setFlow({ step: 3 });
        for (var i = 0; i < 20; i++) {
          var st = await apiPost('/evm/buyback/settle', { memo: memo, txHash: hash });
          if (st.ok) break;
          await sleep(3000);
        }
      }
      setFlow({ step: 4, busy: false, done: true });
      loadMine().then(function () { if (S.view === 'mine') render(); });
    } catch (e) {
      try { console.warn('[GROM gacha] sell', e && (e.message || e)); } catch (_) {}
      fail(t('e_generic'));
    }
  }

  async function reopen(memo) {
    var item = (S.mine || []).filter(function (x) { return x.memo === memo; })[0];
    if (!item) return;
    var p = packBy(item.pack) || { code: item.pack, name: item.packName, price: item.price, odds: {}, ranges: {}, buyback: 0, category: 'other' };
    if (!packBy(item.pack)) S.packs = (S.packs || []).concat([Object.assign({ img: '', imgRaw: '', imgSmall: '', open: false, ev: 0, stock: null }, p)]);
    S.detail = item.pack;
    var netId = item.chain === 'solana' ? 'solana' : item.chainId;
    S.flow = { kind: 'buy', step: 4, busy: true, netId: netId, memo: memo, code: item.pack };
    renderModal();
    await openUntilCard(memo, netId, p);
  }

  function share() {
    var f = S.flow; if (!f || !f.card) return;
    var text = t('share_text', { name: f.card.name, v: usd(f.card.value) });
    var url = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SHARE_URL);
    try { window.open(url, '_blank', 'noopener'); } catch (_) {}
  }
  function openSwap(any) {
    var p = packBy(S.detail);
    var net = any ? 8453 : S.net;
    closeModal();
    if (isEvmNet(net) && typeof window.gwOpenTargetSwap === 'function' && TOKEN[net]) {
      window.gwOpenTargetSwap({ toSym: netTok(net), toChainId: Number(net), toAddress: TOKEN[net], toDecimals: 6, amountUsd: p ? p.price : 50, source: 'packs' });
      return;
    }
    if (typeof window.show === 'function') window.show('dashboard');
  }
  function connectEvm() { if (typeof window.openConnectModal === 'function') window.openConnectModal(); }
  function connectSol() {
    var w = W();
    var go = w && w.solConnect ? w.solConnect : (typeof window.connectPhantomWallet === 'function' ? window.connectPhantomWallet : null);
    if (!go) return;
    Promise.resolve().then(go).then(function () { if (S.detail) renderModal(); loadMine(); }).catch(function () {});
  }

  /* ---------- events ---------- */
  function onClick(e) {
    if (suppressClick) { e.preventDefault(); return; }
    var el = e.target.closest('[data-act]');
    if (!el || !((root && root.contains(el)) || (portal && portal.contains(el)))) return;
    var act = el.getAttribute('data-act');
    if (act === 'cat') { S.cat = el.getAttribute('data-cat'); S.view = 'shop'; render(); return; }
    if (act === 'mine') { S.view = 'mine'; render(); loadMine().then(render); try { root.scrollIntoView({ block: 'start' }); } catch (_) {} return; }
    if (act === 'shop') { S.view = 'shop'; render(); return; }
    if (act === 'spot') {
      var code = el.getAttribute('data-code');
      if (code === S.spot) openPack(code); else { S.spot = code; render(); }
      return;
    }
    if (act === 'pick') { S.spot = el.getAttribute('data-code'); heroPause = Date.now() + 20000; render(); return; }
    if (act === 'slide') { goSlide(Number(el.getAttribute('data-i')) || 0); pauseStories(15000); return; }
    if (act === 'to-grid') { var g = root.querySelector('.gp-tabs'); if (g) try { g.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); } catch (_) {} return; }
    if (act === 'retry') { S.err = false; render(); loadCatalog().then(render); return; }
    if (act === 'pack') { var pc = el.getAttribute('data-code'); if (modalEl) modalEl.innerHTML = ''; openPack(pc); return; }
    if (act === 'demo') { startDemo(el.getAttribute('data-code')); return; }
    if (act === 'tear') { audio(); tear(); return; }
    if (act === 'close' || act === 'keep') { if (S.flow && !S.flow.busy) S.flow = null; closeModal(); if (act === 'keep' && S.view === 'mine') render(); return; }
    if (act === 'back') { S.flow = null; renderModal(); return; }
    if (act === 'net') {
      var n = el.getAttribute('data-net'); S.net = /^\d+$/.test(n) ? Number(n) : n;
      try { localStorage.setItem('grom_packs_net', String(S.net)); } catch (_) {}
      if (S.flow && !S.flow.busy) S.flow = null; renderModal(); return;
    }
    if (act === 'buy') { startBuy(); return; }
    if (act === 'again') { var c2 = S.flow && S.flow.code; S.flow = null; if (modalEl) modalEl.innerHTML = ''; if (c2 && packBy(c2)) openPack(c2); else closeModal(); return; }
    if (act === 'sell') { startSell(el.getAttribute('data-memo')); return; }
    if (act === 'reopen') { reopen(el.getAttribute('data-memo')); return; }
    if (act === 'swap') { openSwap(false); return; }
    if (act === 'swap-any') { openSwap(true); return; }
    if (act === 'share') { share(); return; }
    if (act === 'sound') {
      S.sound = !S.sound; try { localStorage.setItem('grom_packs_sound', S.sound ? '1' : '0'); } catch (_) {}
      el.outerHTML = soundBtn(); return;
    }
    if (act === 'connect') { connectEvm(); return; }
    if (act === 'connect-sol') { connectSol(); return; }
  }
  function onKey(e) {
    if (e.key === 'Escape' && modalEl) { closeModal(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('gp-open-pack')) { e.preventDefault(); tear(); }
  }
  function onImgError(e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    var raw = img.getAttribute('data-raw');
    if (raw && img.src !== raw) { img.removeAttribute('data-raw'); img.src = raw; return; }
    var tile = img.closest('.gp-cc, .gp-pull');
    if (tile) tile.style.display = 'none'; else img.style.visibility = 'hidden';
  }
  function isActive() {
    var sec = document.getElementById('page-packs');
    return !!(sec && root && sec.contains(root) && sec.classList.contains('active'));
  }
  /* New feed: swap «Just pulled» in place; the banner is redrawn only when its set of stories changes. */
  function refreshFeed() {
    if (!root || S.view === 'mine') return;
    var s = root.querySelector('.gp-pulls');
    if (s) s.outerHTML = pullsHtml();
    var hero = root.querySelector('.gp-sto');
    if (hero && hero.querySelectorAll('.gp-sto-pane:not(.gp-sto-skel)').length !== storyList().length) hero.outerHTML = heroHtml();
  }
  var bound = false;
  function bindGlobal() {
    if (bound) return; bound = true;
    ['grom:wallet-connected', 'grom:wallet-disconnected', 'grom:solana-connected'].forEach(function (ev) {
      (ev === 'grom:solana-connected' ? document : window).addEventListener(ev, function () {
        if (!root) return;
        loadMine().then(function () { if (isActive() && !modalEl) render(); else if (modalEl && S.detail && !S.flow) renderModal(); });
      });
    });
    window.addEventListener('grom:lang-change', function () { if (isActive()) render(); });
    var onRoute = function () { setTimeout(function () { if (!isActive() && modalEl) hideModal(); }, 0); };
    window.addEventListener('hashchange', onRoute);
    window.addEventListener('popstate', onRoute);
    document.addEventListener('keydown', onKey);
    setInterval(function () {
      if (!isActive() || document.visibilityState === 'hidden' || modalEl) return;
      loadFeed().then(refreshFeed);
    }, 30000);
    setInterval(function () { if (isActive() && !modalEl) loadCatalog().then(function () { if (!modalEl) render(); }); }, 180000);
    /* Stories advance when their progress bar fills (CSS animation); hover, a tap or a swipe pauses them. */
    document.addEventListener('animationend', function (e) {
      if (e.animationName !== 'gp-sto-tick' || !root || !root.contains(e.target)) return;
      if (!isActive() || modalEl || REDUCED) return;
      goSlide((S.slide || 0) + 1);
    });
  }

  function mount(sec) {
    if (!sec) return;
    bindGlobal();
    if (!root || !sec.contains(root)) {
      sec.innerHTML = '<div class="gp-root" id="gpRoot"></div>';
      root = sec.querySelector('#gpRoot');
      root.addEventListener('click', onClick);
      root.addEventListener('error', onImgError, true);
      root.addEventListener('pointermove', onTiltMove);
      root.addEventListener('pointerout', onTiltOut);
      root.addEventListener('pointerdown', onDown);
      root.addEventListener('pointerup', onUp);
    }
    render();
    if (window.gromWalletReady && !mount.waited) {
      mount.waited = true;
      window.gromWalletReady.then(function () { loadMine().then(function () { if (isActive() && !modalEl) render(); }); });
    }
    /* Each block shows as soon as its own data comes (17.12): the catalog draws the page, the feed fills «Just pulled». */
    var cat = S.packs ? Promise.resolve() : loadCatalog().then(function () { if (!S.net) S.net = pickNet(); if (isActive() && !modalEl) render(); });
    var feed = loadFeed().then(function () { if (isActive() && !modalEl) refreshFeed(); });
    var mine = loadMine().then(function () {
      if (!isActive() || modalEl) return;
      if (S.view === 'mine') { render(); return; }
      var b = root && root.querySelector('.gp-mine-btn');
      if (b) b.outerHTML = mineBtnHtml();
    });
    Promise.all([cat, feed, mine]).then(function () {
      if (!S.net) S.net = pickNet();
      var q = '';
      try { q = new URLSearchParams(location.search).get('pack') || ''; } catch (_) {}
      /* A pack picked on the Main page banner or the landing strip (grom-packs-strip.js). */
      try { if (!q) { q = sessionStorage.getItem('gp_open') || ''; sessionStorage.removeItem('gp_open'); } } catch (_) {}
      if (q && packBy(q) && !S.detail) openPack(q);
    });
  }

  /* Auto-update waits while a pack is being bought, paid or sold. */
  try { if (window.gwRegisterReloadGuard) window.gwRegisterReloadGuard(function () { return !!(S.flow && S.flow.busy); }); } catch (_) {}
  window.gromPacks = { mount: mount, open: function (code) { if (packBy(code)) openPack(code); } };
})();
