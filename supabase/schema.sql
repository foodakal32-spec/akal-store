-- AKAL store: products table + image bucket + admin login with a server-side lockout.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create table if not exists public.products (
  slug          text primary key,
  name_fr       text not null,
  name_ar       text not null default '',
  category_fr   text not null default '',
  category_ar   text not null default '',
  badge_fr      text,
  badge_ar      text,
  short_fr      text not null default '',
  short_ar      text not null default '',
  description_fr text not null default '',
  description_ar text not null default '',
  image         text not null default '',
  sizes         jsonb not null default '[]'::jsonb,   -- [{ "label": "250 g", "price": 45 }]
  in_stock      boolean not null default true,
  position      integer not null default 0,
  created_at    timestamptz not null default now()
);

alter table public.products enable row level security;

-- Everyone (the public store) can read products.
drop policy if exists "products are public" on public.products;
create policy "products are public" on public.products for select using (true);

-- Only a signed-in admin can add / edit / delete.
drop policy if exists "admin writes products" on public.products;
-- (the rule is created further down, once the admin list exists)

-- Public bucket for product photos (only signed-in admins can upload).
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product images are public" on storage.objects;
create policy "product images are public" on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "admin uploads product images" on storage.objects;

-- ---------------------------------------------------------------------------
-- Admin login: username + 6-digit code, 5 wrong attempts in total lock the panel
-- until the developer runs:   select public.admin_unlock();
-- The counter lives here (server side) so it cannot be bypassed from the browser.
-- The real Supabase Auth password is a long random secret that is only handed out
-- when the username + code are right, so the Auth endpoint cannot be brute-forced.
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admin_users (
  username    text primary key,
  pin_hash    text not null,      -- bcrypt hash of the 6-digit code
  auth_email  text not null,      -- the Supabase Auth user behind this admin
  auth_secret text not null       -- long random Auth password (never shown to anyone)
);

create table if not exists public.admin_lock (
  id       int primary key default 1 check (id = 1),
  failures int not null default 0,
  locked   boolean not null default false
);
insert into public.admin_lock (id) values (1) on conflict do nothing;

-- No policies on purpose: nobody can read these tables directly.
alter table public.admin_users enable row level security;
alter table public.admin_lock  enable row level security;

create or replace function public.admin_login(p_username text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u public.admin_users;
  l public.admin_lock;
begin
  select * into l from public.admin_lock where id = 1 for update;
  if l.locked then return jsonb_build_object('status', 'locked'); end if;

  select * into u from public.admin_users where username = lower(trim(p_username));
  if u.username is not null and u.pin_hash = crypt(p_pin, u.pin_hash) then
    update public.admin_lock set failures = 0 where id = 1;
    return jsonb_build_object('status', 'ok', 'email', u.auth_email, 'secret', u.auth_secret);
  end if;

  update public.admin_lock
     set failures = failures + 1, locked = (failures + 1 >= 5)
   where id = 1 returning * into l;
  if l.locked then return jsonb_build_object('status', 'locked'); end if;
  return jsonb_build_object('status', 'invalid', 'remaining', 5 - l.failures);
end $$;

create or replace function public.admin_is_locked()
returns boolean
language sql security definer set search_path = public
as $$ select locked from public.admin_lock where id = 1 $$;

-- Developer-only helpers (run them from the SQL Editor; the browser cannot call them).
create or replace function public.admin_create(p_username text, p_pin text, p_email text, p_secret text)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
begin
  if p_pin !~ '^[0-9]{6}$' then raise exception 'The code must be exactly 6 digits'; end if;
  if length(p_secret) < 24 then raise exception 'Use a long random Auth password (24+ characters)'; end if;
  insert into public.admin_users (username, pin_hash, auth_email, auth_secret)
  values (lower(trim(p_username)), crypt(p_pin, gen_salt('bf')), p_email, p_secret)
  on conflict (username) do update
    set pin_hash = excluded.pin_hash, auth_email = excluded.auth_email, auth_secret = excluded.auth_secret;
end $$;

create or replace function public.admin_unlock()
returns void
language sql security definer set search_path = public
as $$ update public.admin_lock set failures = 0, locked = false where id = 1 $$;

revoke all on function public.admin_login(text, text) from public;
revoke all on function public.admin_is_locked() from public;
revoke all on function public.admin_create(text, text, text, text) from public, anon, authenticated;
revoke all on function public.admin_unlock() from public, anon, authenticated;
grant execute on function public.admin_login(text, text) to anon, authenticated;
grant execute on function public.admin_is_locked() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Orders and store settings (dashboard pages: orders, statistics, delivery, settings).
-- Safe to run again on a database that already has the tables above.
-- Orders hold customers' names, phones and addresses: the public can only ADD an
-- order, and only an account listed in admin_users can read or change them.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
     where lower(auth_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.orders (
  uid        bigint generated always as identity primary key,
  id         text not null check (char_length(id) between 5 and 30),   -- order number shown to the customer
  created_at timestamptz not null default now(),
  status     text not null default 'new' check (status in ('new','confirmed','shipped','delivered','cancelled')),
  name       text not null check (char_length(name) between 3 and 120),
  phone      text not null check (phone ~ '^\+212[0-9]{9}$'),
  city       text not null check (char_length(city) between 1 and 80),
  address    text not null check (char_length(address) between 8 and 400),
  note       text not null default '' check (char_length(note) <= 800),
  items      jsonb not null check (
    jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50 and pg_column_size(items) <= 20000
  ),
  subtotal   numeric not null check (subtotal between 0 and 1000000),
  shipping   numeric not null check (shipping between 0 and 10000),
  total      numeric not null check (total between 0 and 1010000)
);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

alter table public.orders enable row level security;

drop policy if exists "anyone can place an order" on public.orders;
create policy "anyone can place an order" on public.orders for insert
  to anon, authenticated with check (status = 'new');

drop policy if exists "admin reads orders" on public.orders;
create policy "admin reads orders" on public.orders for select
  to authenticated using (public.is_admin());

drop policy if exists "admin updates orders" on public.orders;
create policy "admin updates orders" on public.orders for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- The browser cannot choose the date or the status of a new order, and can only ever change the status.
revoke insert, update, delete on public.orders from anon, authenticated;
grant insert (id, name, phone, city, address, note, items, subtotal, shipping, total) on public.orders to anon, authenticated;
grant update (status) on public.orders to authenticated;

-- Delivery tracking (safe to run again): the carrier's number, and when the status last changed.
alter table public.orders
  add column if not exists tracking          text not null default '' check (char_length(tracking) <= 60),
  add column if not exists status_updated_at timestamptz;

create or replace function public.touch_order_status() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then new.status_updated_at := now(); end if;
  return new;
end $$;
drop trigger if exists order_status_time on public.orders;
create trigger order_status_time before update on public.orders
  for each row execute function public.touch_order_status();

grant update (tracking) on public.orders to authenticated;

create table if not exists public.store_settings (
  id                 int primary key default 1 check (id = 1),
  shipping_fee       integer not null default 30 check (shipping_fee between 0 and 1000),
  free_shipping_from integer not null default 300 check (free_shipping_from between 0 and 100000),
  announcement       boolean not null default true
);
insert into public.store_settings (id) values (1) on conflict do nothing;

-- Store properties added later (safe to run again).
alter table public.store_settings
  add column if not exists default_lang    text    not null default 'fr' check (default_lang in ('fr', 'ar')),
  add column if not exists announcement_fr text    not null default ''   check (char_length(announcement_fr) <= 120),
  add column if not exists announcement_ar text    not null default ''   check (char_length(announcement_ar) <= 120),
  add column if not exists whatsapp_float  boolean not null default true;

-- The announcement bar's messages (safe to run again). Part of schema.sql, kept apart so it can be run on its own.
-- null = never edited from the dashboard, so the shop shows its built-in messages.
alter table public.store_settings
  add column if not exists announcements jsonb
  check (announcements is null or (jsonb_typeof(announcements) = 'array' and pg_column_size(announcements) <= 16000));

alter table public.store_settings enable row level security;

drop policy if exists "settings are public" on public.store_settings;
create policy "settings are public" on public.store_settings for select using (true);

drop policy if exists "admin updates settings" on public.store_settings;
create policy "admin updates settings" on public.store_settings for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Dashboard users (safe to run again). Part of schema.sql, kept apart so it can be run on its own.
-- Owners (the accounts made with admin_create) can add and remove staff from the dashboard.
-- Staff can use every dashboard page, but cannot see or change the list of users.
-- ---------------------------------------------------------------------------
alter table public.admin_users add column if not exists full_name text not null default '';
-- accounts that already exist become owners; later ones are staff unless said otherwise
alter table public.admin_users add column if not exists role text not null default 'owner' check (role in ('owner', 'staff'));
alter table public.admin_users alter column role set default 'staff';
-- true when the dashboard created the Supabase Auth account, so removing the user removes it too
alter table public.admin_users add column if not exists managed boolean not null default false;

create or replace function public.admin_create(p_username text, p_pin text, p_email text, p_secret text)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
begin
  if p_pin !~ '^[0-9]{6}$' then raise exception 'The code must be exactly 6 digits'; end if;
  if length(p_secret) < 24 then raise exception 'Use a long random Auth password (24+ characters)'; end if;
  insert into public.admin_users (username, pin_hash, auth_email, auth_secret, role)
  values (lower(trim(p_username)), crypt(p_pin, gen_salt('bf')), p_email, p_secret, 'owner')
  on conflict (username) do update
    set pin_hash = excluded.pin_hash, auth_email = excluded.auth_email, auth_secret = excluded.auth_secret;
end $$;

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
     where lower(auth_email) = lower(coalesce(auth.jwt() ->> 'email', '')) and role = 'owner'
  )
$$;

-- Who is signed in. p_username only chooses between rows of the same account.
create or replace function public.admin_me(p_username text default '')
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object('username', username, 'full_name', full_name, 'role', role)
    from public.admin_users
   where lower(auth_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
   order by (username = lower(trim(p_username))) desc, username
   limit 1
$$;

create or replace function public.admin_list_users()
returns table (username text, full_name text, role text)
language plpgsql stable security definer set search_path = public
as $$
#variable_conflict use_column
begin
  if not public.is_owner() then raise exception 'not_owner'; end if;
  return query select username, full_name, role from public.admin_users order by role, username;
end $$;

create or replace function public.admin_add_user(p_username text, p_pin text, p_full_name text)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_username text := lower(trim(p_username));
  v_name     text := trim(p_full_name);
  v_id       uuid := gen_random_uuid();
  v_email    text;
  v_secret   text := encode(gen_random_bytes(24), 'hex');
begin
  if not public.is_owner() then raise exception 'not_owner'; end if;
  if v_username !~ '^[a-z0-9._-]{3,30}$' then raise exception 'bad_username'; end if;
  if char_length(v_name) not between 2 and 60 then raise exception 'bad_name'; end if;
  -- six digits, not all the same and not a plain run
  if p_pin !~ '^[0-9]{6}$' or p_pin ~ '^([0-9])\1{5}$' or p_pin in ('123456', '654321') then raise exception 'weak_pin'; end if;
  if exists (select 1 from public.admin_users u where u.username = v_username) then raise exception 'username_taken'; end if;

  -- an address that receives no mail: the person signs in with the username and code only
  v_email := 'staff-' || replace(v_id::text, '-', '') || '@users.akal.invalid';

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(v_secret, gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb, '{}'::jsonb, now(), now(),
    '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now());

  insert into public.admin_users (username, pin_hash, auth_email, auth_secret, full_name, role, managed)
  values (v_username, crypt(p_pin, gen_salt('bf')), v_email, v_secret, v_name, 'staff', true);
end $$;

-- Only staff can be removed here, so the shop can never lose its owner.
create or replace function public.admin_remove_user(p_username text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  u public.admin_users;
begin
  if not public.is_owner() then raise exception 'not_owner'; end if;
  delete from public.admin_users a where a.username = lower(trim(p_username)) and a.role = 'staff' returning * into u;
  if u.username is null then raise exception 'not_found'; end if;
  if u.managed then delete from auth.users where email = u.auth_email; end if;
end $$;

revoke all on function public.admin_create(text, text, text, text) from public, anon, authenticated;
revoke all on function public.is_owner() from public, anon;
revoke all on function public.admin_me(text) from public, anon;
revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_add_user(text, text, text) from public, anon;
revoke all on function public.admin_remove_user(text) from public, anon;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.admin_me(text) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_add_user(text, text, text) to authenticated;
grant execute on function public.admin_remove_user(text) to authenticated;

-- Products and photos: only accounts still listed in admin_users may change them,
-- so a removed user loses access at once, even while still signed in.
drop policy if exists "admin writes products" on public.products;
create policy "admin writes products" on public.products for all
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin uploads product images" on storage.objects;
create policy "admin uploads product images" on storage.objects for all
  to authenticated using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

-- The home-page sections hidden from the dashboard (safe to run again). Part of schema.sql, kept apart so it can be run on its own.
-- An empty list = every section shows.
alter table public.store_settings
  add column if not exists hidden_sections jsonb not null default '[]'::jsonb
  check (jsonb_typeof(hidden_sections) = 'array' and pg_column_size(hidden_sections) <= 4000);
