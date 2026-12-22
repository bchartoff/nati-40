# Setup

## Supabase (free tier)
1. Create a project. Copy the **Project URL** and **publishable key** into `js/config.js`.
2. SQL Editor → run, in order:
   1. `supabase/setup.sql` (bucket, tables, rules, photo counts)
   2. `supabase/admin.sql` after changing the password on its last line
   3. On a database created before these existed: `supabase/message.sql`, `supabase/counts.sql`
3. If Supabase warns about a table without row-level security, choose "Run and enable RLS".

## GitHub Pages
1. Push the repo to GitHub.
2. Settings → Pages → deploy from the `main` branch, root folder.
3. Site URL: `https://<user>.github.io/<repo>/`

## Before sending links
- Upload a test photo from your own phone, check it on the admin page.
- Reset on the admin page to clear tests.
