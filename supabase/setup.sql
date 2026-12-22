-- Happy 40th Nati: one-time Supabase setup. Paste into SQL Editor and Run.

-- 1. Photo storage: public bucket (images readable by URL), jpg/png/webp up to 10 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "anyone can upload photos"
  on storage.objects for insert to anon
  with check (bucket_id = 'photos');

-- 2. Reveal switch: flip revealed to true on the big day
create table public.settings (
  id int primary key default 1 check (id = 1),
  revealed boolean not null default false,
  reset_at timestamptz not null default now()  -- bumped by admin reset; phones clear their ✓ marks when it changes
);
insert into public.settings default values;
alter table public.settings enable row level security;
create policy "anyone can read settings" on public.settings for select to anon using (true);

-- 3. One row per submission
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  num int not null check (num between 1 and 40),   -- swatch number
  person text,                                      -- personal link code, e.g. 'sue'
  name text not null check (char_length(name) between 1 and 60),
  message text check (message is null or char_length(message) <= 500),  -- optional note for Nati
  full_path text not null,                          -- storage path of the big photo
  crop_path text not null,                          -- storage path of the zoomed square
  crop_box jsonb,                                   -- where the crop sits in the big photo
  hidden boolean not null default false             -- set true to pull a photo
);
alter table public.photos enable row level security;

create policy "anyone can submit a photo"
  on public.photos for insert to anon with check (hidden = false);

-- Nobody (except you, in the dashboard) can list photos until the reveal
create policy "photos visible after reveal"
  on public.photos for select to anon
  using (not hidden and (select revealed from public.settings where id = 1));

-- 4. Let the website reach these tables through the Data API
--    (needed when "Grant API access to new tables automatically" is off; harmless if on)
grant usage on schema public to anon;
grant select on public.settings to anon;
grant select, insert on public.photos to anon;

-- Photo counts per color for the home page (numbers only, never photos)
create or replace function public.photo_counts()
returns table (num int, photos int)
language sql stable security definer set search_path = '' as $$
  select p.num, count(*)::int from public.photos p where not p.hidden group by p.num;
$$;

grant execute on function public.photo_counts() to anon;
