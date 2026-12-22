# Happy 40th, Nati!

A paint-by-numbers photo mosaic. Friends pick one of 40 colors, hunt for it, photograph it,
and crop to the matching spot. The crops tile together into "HAPPY 40TH NATI!".

- `index.html`: home page listing all 40 colors with a running photo count for each
- `upload.html?n=<number>`: the phone upload page for one color
- `mosaic-test.html`: the mosaic filled with placeholder photos
- `mosaic.html`: the finished mosaic (hidden until the reveal; `mosaic.html?demo` shows placeholder photos)
- `admin.html`: password-protected reveal / hide / reset, plus who has sent photos
- `preview.html`: the flat paint-by-numbers design
- `js/config.js`: Supabase project and display settings
- `supabase/setup.sql`: one-time database setup
- `supabase/admin.sql`: admin functions and password (set your password on the last line)
- `supabase/counts.sql`: adds the per-color photo counts to existing databases (run once; new setups already have it)
- `supabase/message.sql`: adds the optional message to existing databases (run once; new setups already have it)

Docs: `docs/` (setup, reveal day). For AI assistants: `CLAUDE.md` and skills in `.claude/skills/`.

Reveal day: open admin.html and tap Reveal (or in Supabase, set `settings.revealed` to true).
Run locally: `python3 -m http.server`, then open http://localhost:8000.
