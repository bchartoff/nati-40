---
name: edit-copy
description: Change wording that appears on any page of the Nati 40th site (titles, instructions, buttons, messages, color names, the mosaic message).
---

# Edit copy

1. Find the text: `grep -n "COPY" *.html js/*.js`. Every visible string is on a line marked
   `<!-- COPY -->` (markup) or `// COPY` (script).
2. Change only the words inside quotes or between tags. Keep `${...}` placeholders as they are.
3. Inside double-quoted script strings, straight apostrophes are fine; don't add unescaped `"`.
4. Inside backtick templates, keep the marker as `<!-- COPY -->`, never `// COPY` (it would show).
5. The big mosaic message is `LINES` in `js/mosaic.js`. Only letters defined in `FONT` work; add a
   5×7 glyph for any new letter, and check the grid still fits (it auto-sizes to a multiple of 7).
   Changing it changes cell assignments: only do it before real uploads, or reset after.
6. New text you add gets a COPY marker too.
7. Check: load each changed page, confirm no "COPY" or "//" text shows on screen.

The owner edits copy by hand. Before changing a file, check `git status`/`git diff` and keep any
uncommitted wording of theirs.
