-- Happy 40th Nati: admin page support. Paste into SQL Editor and Run (after setup.sql).
-- The admin page sends your password to these functions; the database checks it
-- against a scrambled copy that the website itself can never read.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;  -- not exposed to the website

create table if not exists private.admin (
  id int primary key default 1 check (id = 1),
  pass_hash text not null
);
alter table private.admin enable row level security;  -- extra lock; only the functions below read it

create or replace function private.is_admin(pass text) returns boolean
language sql security definer set search_path = '' as $$
  select exists (select 1 from private.admin a where a.pass_hash = extensions.crypt(pass, a.pass_hash));
$$;

-- Everything the admin page shows: reveal state plus every submission
create or replace function public.admin_status(pass text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(pass) then raise exception 'wrong password'; end if;
  return json_build_object(
    'revealed', (select revealed from public.settings where id = 1),
    'photos', (select coalesce(json_agg(json_build_object(
        'id', id, 'num', num, 'name', name, 'person', person, 'message', message, 'crop_path', crop_path,
        'full_path', full_path, 'hidden', hidden, 'created_at', created_at) order by created_at), '[]'::json)
      from public.photos));
end $$;

create or replace function public.admin_set_revealed(pass text, value boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(pass) then raise exception 'wrong password'; end if;
  update public.settings set revealed = value where id = 1;
end $$;

create or replace function public.admin_set_hidden(pass text, photo_id uuid, value boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(pass) then raise exception 'wrong password'; end if;
  update public.photos set hidden = value where id = photo_id;
end $$;

-- Deletes every submission and hides the mosaic again. (Image files stay in Storage.)
create or replace function public.admin_reset(pass text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not private.is_admin(pass) then raise exception 'wrong password'; end if;
  delete from public.photos where true;
  get diagnostics n = row_count;
  update public.settings set revealed = false, reset_at = now() where id = 1; -- phones see the new stamp and forget their ✓ marks
  return n;
end $$;

revoke all on function private.is_admin(text) from public, anon;
grant execute on function public.admin_status(text), public.admin_set_revealed(text, boolean),
  public.admin_set_hidden(text, uuid, boolean), public.admin_reset(text) to anon;

-- LAST STEP: pick your admin password. Replace the text in quotes, then Run.
-- (Run it again any time to change the password.)
insert into private.admin (id, pass_hash)
values (1, extensions.crypt('CHANGE-ME-TO-YOUR-PASSWORD', extensions.gen_salt('bf')))
on conflict (id) do update set pass_hash = excluded.pass_hash;
