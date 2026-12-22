# Happy 40th, Nati!

A paint-by-numbers photo mosaic. Friends get a numbered swatch, hunt for that color in the world,
photograph it, and crop to the matching spot. The crops tile together into "HAPPY 40TH NATI!".

- `index.html?p=<code>` or `index.html?n=<number>`: the phone scavenger-hunt + upload page
- `mosaic.html`: the finished mosaic (hidden until the reveal; `mosaic.html?demo` shows placeholder photos)
- `admin.html`: password-protected reveal / hide / reset, plus who has sent photos
- `preview.html`: the flat paint-by-numbers design
- `js/config.js`: Supabase project, tint strength, and who gets which swatch
- `supabase/setup.sql`: one-time database setup
- `supabase/admin.sql`: admin functions and password (set your password on the last line)
- `supabase/message.sql`: adds the optional message to existing databases (run once; new setups already have it)

Reveal day: open admin.html and tap Reveal (or in Supabase, set `settings.revealed` to true).
Run locally: `python3 -m http.server`, then open http://localhost:8000.
