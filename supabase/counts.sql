-- Happy 40th Nati: photo counts per color for the home page.
-- Paste into SQL Editor and Run once (safe to run again). Run it BEFORE publishing the
-- site update with the color list. It only returns numbers, never photos, so the
-- surprise stays safe before the reveal.

create or replace function public.photo_counts()
returns table (num int, photos int)
language sql stable security definer set search_path = '' as $$
  select p.num, count(*)::int from public.photos p where not p.hidden group by p.num;
$$;

grant execute on function public.photo_counts() to anon;
