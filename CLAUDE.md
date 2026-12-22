# Nati's 40th: photo mosaic scavenger hunt

Guide for AI assistants (and humans) working in this repo. Read this first, then the docs in `docs/`
and the skills in `.claude/skills/`.

## What it is
A static site on GitHub Pages. Guests at a museum pick one of 40 colors, photograph something that
color, and crop to the matching spot. The crops tile into a mosaic reading "HAPPY / 40TH / NATI!"
over a wiphala flag, with a gold tiled page background. The mosaic stays hidden until the reveal.

## Pages
| File | Purpose |
|---|---|
| `index.html` | Home: all 40 colors with live photo counts, sort by fewest, badges (✓ this phone, camera = anyone) |
| `upload.html?n=<1-40>` | Phone upload for one color: pick/take photo, pan/pinch crop, "find the best spot", name + optional message |
| `mosaic.html` | Final mosaic, hidden behind a veil until revealed; pinch/zoom; tap a square for photo, name, message |
| `mosaic-test.html` | Redirects to `mosaic.html?demo=40` (placeholder photos, no database). `?n=12` fills 12 colors |
| `admin.html` | Password-protected: reveal/hide, progress, submissions (hide/show), reset |
| `preview.html` | Flat paint-by-numbers view of the design (owner tool) |

## Code
- `js/mosaic.js`: builds the grid and 40-swatch palette. Deterministic: same output every load.
  70×70 cells, square, side a multiple of 7 so the wiphala has 49 identical blocks.
  Swatches: 1–33 golds (letters, flag's yellow block, page background), 34 black (letter outline),
  35–40 white, orange, red, purple, blue, green.
- `js/config.js`: Supabase URL + publishable key (public by design), `TINT`, `EMPTY_FADE`.
- `js/db.js`: Supabase wrapper (uploads, list, counts, admin RPCs).
- `js/vendor/supabase.js`: vendored supabase-js UMD bundle (no CDN dependency).
- `supabase/*.sql`: database setup and migrations, run by hand in the Supabase SQL Editor.

## Rules that matter
- **Never renumber swatches once real uploads exist.** Photos are stored by swatch number; changing
  the palette or grid moves them to the wrong place. If a redesign is needed, reset via admin first.
- **The surprise is enforced by the database**, not the page: photos are only selectable when
  `settings.revealed` is true. Keep it that way; counts come from `photo_counts()`, numbers only.
- **All visible text is marked `COPY`** (`<!-- COPY -->` in markup, `// COPY` in scripts) and is
  owner-controlled. **Never change existing copy without showing current → proposed text and getting
  an explicit "yes, I'm sure" first**, even for typos. See `.claude/skills/edit-copy/SKILL.md`.
  Keep the owner's wording word for word in refactors, and mark any new text COPY.
- **Database changes ship as a new `supabase/<name>.sql` file** that is safe to re-run, and must be
  run before the site update that needs it. Also fold the change into `setup.sql` for fresh setups.
- **Secrets:** never ask for or commit the service_role key, database password, or admin password.
  The publishable key and project URL are fine.
- Empty mosaic squares are blank (`EMPTY_FADE = 0`) so the message only appears as photos arrive.

## Testing
Serve locally with `python3 -m http.server` and open `mosaic-test.html` for the mosaic. Pages that
talk to Supabase need the real project, or mocked responses in a headless browser.
