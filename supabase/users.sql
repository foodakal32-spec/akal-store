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
