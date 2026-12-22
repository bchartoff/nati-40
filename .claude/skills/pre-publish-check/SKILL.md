---
name: pre-publish-check
description: Checklist before pushing a change to the live Nati 40th site on GitHub Pages.
---

# Pre-publish check

- [ ] Any new `supabase/*.sql` file has been run in the SQL Editor.
- [ ] `python3 -m http.server`, then load `index.html`, `upload.html?n=1`, `mosaic-test.html`,
      `admin.html`: no console errors, no stray "COPY" or "//" on screen.
- [ ] Phone-sized check (390×844): tap targets work, text readable over the gold background.
- [ ] Swatch numbering unchanged, or the owner knows to reset.
- [ ] Commit with a clear message; the owner pushes.
