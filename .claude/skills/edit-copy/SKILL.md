---
name: edit-copy
description: Any change to wording that appears on a page of the Nati 40th site (titles, instructions, buttons, messages, color names, the mosaic message). Copy is owner-controlled; read this before touching any line marked COPY.
---

# Edit copy

**The owner writes the copy. Do not change any existing text on a line marked `COPY` on your own.**
That includes rewording, fixing typos or grammar, changing tone or punctuation, shortening,
translating, or "tidying" while doing other work.

## Before changing existing copy
1. Only consider a change when the owner has asked for that specific wording change.
2. Even then, **stop and confirm first**. Show each change as:
   - file and line
   - current text, exactly
   - proposed text, exactly

   Then ask: "Are you sure you want me to change this?" and wait for a clear yes.
3. If the request is vague ("make it friendlier", "clean up the text"), propose wording and confirm;
   don't apply it.
4. If you notice a typo or problem, mention it and ask. Don't fix it.
5. Apply only what was confirmed, nothing more.

## Code changes near copy
- When refactoring or moving a page, carry the owner's text over **word for word**, including
  punctuation and capitalization.
- Check `git status` / `git diff` first: the owner often has uncommitted copy edits. Keep them.
- If a change would make existing copy wrong (say, a feature is removed), point out the lines and
  ask how they want them worded.

## New text for new features
- Allowed, but mark every new line `COPY` and list the new strings in your reply so the owner can
  rewrite them.

## How to edit once confirmed
- Find text: `grep -rn "COPY\|HUMAN" *.html js/`. Visible text lives in the page's `.html` file and its
  script in `js/pages/`. Markers are `<!-- COPY -->` (markup) or `// COPY` (script).
- Change only the words inside quotes or between tags. Keep `${...}` placeholders.
- Inside double-quoted script strings, don't add unescaped `"`. Inside backtick templates, the
  marker must be `<!-- COPY -->`, never `// COPY` (it would show on screen).
- The big mosaic message is `MESSAGE_LINES` in `js/mosaicDesign.js`. Only letters in `PIXEL_FONT` work; changing it
  reassigns mosaic cells, so only before real uploads, or reset after.
- Check: load each changed page and confirm no "COPY" or "//" shows on screen.
