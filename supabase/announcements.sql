-- The announcement bar's messages (safe to run again). Part of schema.sql, kept apart so it can be run on its own.
-- null = never edited from the dashboard, so the shop shows its built-in messages.
alter table public.store_settings
  add column if not exists announcements jsonb
  check (announcements is null or (jsonb_typeof(announcements) = 'array' and pg_column_size(announcements) <= 16000));
