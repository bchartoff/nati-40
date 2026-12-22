-- Happy 40th Nati: adds an optional message to each photo.
-- Paste into SQL Editor and Run once (safe to run again). Run it BEFORE publishing the
-- site update that asks for messages.

alter table public.photos add column if not exists message text;
alter table public.photos drop constraint if exists photos_message_len;
alter table public.photos add constraint photos_message_len check (message is null or char_length(message) <= 500);

-- Admin page: include the message in the submissions list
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
