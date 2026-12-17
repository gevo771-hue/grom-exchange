-- Activity feed (owner, 17.12: «проверь это и исправь»): after the 17.12 release two test reports were sent to
-- /api/activity/issue to check that the visitor's country is stored («Проверка страны после выкладки 17.12
-- (тест владельца)», action admin_country_check). One of them showed in «AI монитор» as a red «Ошибка». They
-- are not real errors. Remove those test rows only: that action, that day, 17:00–17:30 UTC.
DELETE FROM user_activity
 WHERE action = 'admin_country_check'
   AND created_at >= '2026-12-17T17:00:00Z'
   AND created_at <  '2026-12-17T17:30:00Z';
