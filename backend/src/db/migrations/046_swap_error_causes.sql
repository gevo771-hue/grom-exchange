-- Swap errors by their real cause (owner 16.12: «Поправить»). Until now five kinds of swap failure were
-- stored as «Не получили котировку» (quote_fail) or as an unrecognised failure, although a quote had come:
-- the pre-sign check said the swap would revert, the route's receiving address was not the visitor's
-- wallet, the quote expired before signing, the coin was on another network, or the site's ETH amount guard
-- stopped it; before 11.12 a Solana swap with no Solana wallet in the browser was counted there too.
-- New reports are sorted by backend/src/activity/classify.js (SWAP_RULES); this re-sorts the stored ones
-- with the same patterns. Only swap error records with one of those three old causes change;
-- the old cause stays in detail.cause_was. Nothing else in the record is touched.
WITH m AS (
  SELECT id,
         detail->>'cause' AS old_cause,
         CASE
           WHEN txt ~* 'DEST_MISMATCH|receiving address is not your connected|receiving address changed|direcci[oó]n (de recepci[oó]n|receptora) no es tu|Адрес получения не совпадает|endere[cç]o de recebimento n[aã]o [eé]|Alamat penerima bukan|Địa chỉ nhận không phải|عنوان الاستلام ليس|收款地址不是|Alıcı adres bağlı'
             THEN 'dest_mismatch'
           WHEN txt ~* 'TX_VALUE_CAP|safety cap' THEN 'safety_cap'
           WHEN txt ~* 'QUOTE_STALE|stale calldata|Quote TTL expired' THEN 'quote_stale'
           WHEN txt ~* 'TOKEN_NOT_ON_CHAIN|may be on [^.]{2,40}\. Switch network|\mNo [A-Za-z0-9.$]{2,16} on this network'
             THEN 'token_not_on_chain'
           WHEN txt ~* 'SIM_REVERT|would revert on-chain' THEN 'sim_revert'
           WHEN txt ~* 'Open GROM inside Phantom|Phantom not installed' THEN 'sol_wallet_missing'
         END AS new_cause
    FROM (
      SELECT id, detail, COALESCE(detail->>'message', '') || ' ' || COALESCE(detail->>'code', '') AS txt
        FROM user_activity
       WHERE product = 'swap' AND status = 'error'
         AND detail->>'cause' IN ('quote_fail', 'swap_other', 'tx_reverted')
    ) x
)
UPDATE user_activity u
   SET detail = u.detail || jsonb_build_object(
         'cause', m.new_cause,
         'cause_was', COALESCE(u.detail->>'cause_was', m.old_cause),
         'severity', CASE WHEN m.new_cause IN ('safety_cap', 'sol_wallet_missing') THEN 'error' ELSE 'warn' END,
         'ai_summary', replace(replace(replace(COALESCE(u.detail->>'ai_summary', ''),
           'Не удалось получить котировку свопа (нет маршрута или ошибка агрегатора)', s.summary),
           'Сбой свопа (причина не распознана по тексту)', s.summary),
           'Транзакция упала on-chain (revert)', s.summary))
  FROM m
  JOIN (VALUES
    ('dest_mismatch', 'Адрес получения в маршруте не совпал с подключённым кошельком — сайт остановил своп до подписи'),
    ('safety_cap', 'Защита сайта остановила своп: кошелёк отправил бы больше ETH, чем разрешено'),
    ('quote_stale', 'Котировка устарела перед подписью, а новую получить не удалось — сайт не стал подписывать старый маршрут'),
    ('token_not_on_chain', 'Монеты для обмена нет в выбранной сети — нужно переключить сеть'),
    ('sim_revert', 'Проверка перед подписью: своп не пройдёт в сети (мало ликвидности или слишком большая сумма)'),
    ('sol_wallet_missing', 'Для свопа в Solana нет Solana-кошелька в этом браузере (сайт отправил в Phantom)')
  ) AS s(cause, summary) ON s.cause = m.new_cause
 WHERE u.id = m.id AND m.new_cause IS NOT NULL;
