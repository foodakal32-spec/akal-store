-- The home-page sections hidden from the dashboard (safe to run again). Part of schema.sql, kept apart so it can be run on its own.
-- An empty list = every section shows.
alter table public.store_settings
  add column if not exists hidden_sections jsonb not null default '[]'::jsonb
  check (jsonb_typeof(hidden_sections) = 'array' and pg_column_size(hidden_sections) <= 4000);
