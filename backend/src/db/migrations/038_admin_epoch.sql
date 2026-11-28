-- Admin «с чистого листа» (owner, 28.11): the admin panel shows only what happened after this moment.
-- Nothing is deleted — older rows stay in their tables and are just not shown in the admin.
-- Set once, when this migration runs on deploy (ON CONFLICT DO NOTHING keeps it on later deploys).
BEGIN;
INSERT INTO admin_settings (key, value, updated_at)
VALUES ('admin_epoch', jsonb_build_object('at', NOW()), NOW())
ON CONFLICT (key) DO NOTHING;
COMMIT;
