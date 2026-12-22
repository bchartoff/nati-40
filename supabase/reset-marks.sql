-- Lets the admin reset also clear each phone's "sent from this phone" ✓ marks.
-- Run once in the Supabase SQL editor (safe to run again). No password needed here.

alter table public.settings add column if not exists reset_at timestamptz not null default now();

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

grant execute on function public.admin_reset(text) to anon;
