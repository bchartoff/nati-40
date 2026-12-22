---
name: database-change
description: Add or change anything in the Supabase database (columns, functions, rules) for the Nati 40th site.
---

# Database change

1. Write a new file `supabase/<short-name>.sql` that is safe to run twice
   (`if not exists`, `create or replace`, `drop constraint if exists`).
2. Fold the same change into `supabase/setup.sql` (and `admin.sql` for admin functions) so fresh
   setups get it.
3. Keep the surprise: guests (`anon`) may insert photos and read counts, but may only select photos
   when `settings.revealed` is true. New read access goes through a `security definer` function that
   returns only what's needed.
4. Admin functions check `private.is_admin(pass)` first.
5. Tell the owner to run the file in the SQL Editor **before** publishing the site change, and
   say what breaks if they don't.
6. Never ask for the service_role key, database password, or admin password.
