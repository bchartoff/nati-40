---
name: change-mosaic-design
description: Change the mosaic's colors, layout, flag, letters, or page background in js/mosaicDesign.js and js/pages/mosaic.js.
---

# Change the mosaic design

- Grid and palette live in `js/mosaicDesign.js` (`buildMosaicGrid`, `buildPalette`, `goldSwatchForHeight`). Keep it deterministic.
- There must be exactly 40 swatches, numbered 1–40 (the database checks `num between 1 and 40`).
- Keep the grid square with a side that is a multiple of 7 so the wiphala blocks stay identical.
- Each swatch needs `number`, `kind`, `color`, `label` (used in "Find this <label>"), `inkColor` (text color).
- **Swatch numbers are permanent once real photos exist.** Warn the owner and suggest admin Reset
  before any change that reassigns cells or colors.
- Preview: `preview.html` (flat), `mosaic-test.html` (placeholder photos, `?n=12` partial).
- `js/pages/mosaic.js` draws the mosaic on `#mosaicCanvas` and the gold background on
  `#backgroundCanvas`; empty squares follow `EMPTY_SQUARE_FADE` in `js/config.js`.
