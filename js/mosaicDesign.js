// Text people see is marked COPY. Search this file for "COPY" to edit wording.
// Mosaic definition: builds the "HAPPY / 40TH / NATI!" cell grid and the 40-swatch palette.
// Deterministic: same output every time, so a cell's swatch number never changes.
import { hslToHex, perceivedBrightness } from "./colorMath.js";

// 5x7 pixel font, '#' = filled.
export const PIXEL_FONT = {
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  0: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"], // trimmed to 3 wide so T-I and I-! spacing matches the other letters
  "!": ["#", "#", "#", "#", ".", ".", "#"], // one column wide, so it sits close to the letter before it
};
const FONT_HEIGHT = 7;

export const MESSAGE_LINES = ["HAPPY", "40TH", "NATI!"]; // COPY: the big mosaic message. Only letters in PIXEL_FONT above can be used; add a 5x7 shape there for any new letter.
export const CELLS_PER_FONT_PIXEL = 2;
const MINIMUM_MARGIN_CELLS = 4; // at least this many cells around the text
const LETTER_GAP_FONT_PIXELS = 1;
const LINE_GAP_FONT_PIXELS = 4;
const EXTRA_LETTER_GAP_CELLS = 1; // extra cells of space between letters, on top of LETTER_GAP_FONT_PIXELS
const LINE_SHIFT_DOWN_CELLS = [2, 3, 1]; // nudge each line down this many cells (HAPPY, 40TH, NATI!)
const LINE_SHIFT_RIGHT_CELLS = [0, 0, 1]; // nudge each line right this many cells
const LETTER_SHIFT_RIGHT_CELLS = {}; // nudge a character right (+) or left (-) this many cells

// 40 swatches: golds (letters and the page background), an optional black letter outline,
// and one flat swatch for each of the 7 wiphala colors.
// SHOW_LETTER_OUTLINE: a black edge around the letters (true) or none (false). Without it the 40th
// swatch becomes one more gold.
export const SHOW_LETTER_OUTLINE = true;
// LETTER_COLORS: one flat yellow per letter (H A P P Y / 4 0 T H / N A T I !), each picked for the
// most contrast against the flag squares that letter sits on. Letters that share a color share a
// swatch. Set to null for a gradient of golds instead.
export const LETTER_COLORS = null;
const DISTINCT_LETTER_COLORS = LETTER_COLORS ? [...new Set(LETTER_COLORS)] : [];
export const LETTER_SWATCH_COUNT = DISTINCT_LETTER_COLORS.length;
export const OUTLINE_SWATCH_COUNT = SHOW_LETTER_OUTLINE ? 1 : 0;
export const GOLD_SWATCH_COUNT =
  33 - OUTLINE_SWATCH_COUNT - LETTER_SWATCH_COUNT;
// Letters use the deeper golds (from this number up), so they stay readable on the flag's yellow
// and white squares without an outline. The paler golds show only in the page background.
export const FIRST_LETTER_GOLD = SHOW_LETTER_OUTLINE ? 1 : 21;
const OUTLINE_COLOR = "#16130f";
const DARK_INK_COLOR = "#1b1608";
const LIGHT_INK_COLOR = "#f6efe0";

// Order along each row; the white diagonal runs top-left to bottom-right.
// Hex codes from Wikipedia's Wiphala color table.
export const WIPHALA_COLORS = [
  // COPY: each name shows on the upload page as "Find this <name>"
  { name: "white", color: "#ffffff" },
  { name: "yellow", color: "#fcde02" }, // one flat canary yellow, no gradient
  { name: "orange", color: "#ec7808" },
  { name: "red", color: "#db0a13" },
  { name: "purple", color: "#752864" },
  { name: "blue", color: "#0645b1" },
  { name: "green", color: "#018a2c" },
];

// The 32 golds, dark at the top to light at the bottom: dark rich gold (4), rich gold (9), canary (19),
// pure yellow (21), neon (23), then a fade to pale lemon (32). Neighbors are evenly spaced (CIEDE2000
// about 1.9 to 2.5) so no two look alike. Used when there are 32 golds (gradient letters + outline).
// (kept 8 per row on purpose)
// prettier-ignore
export const GOLD_COLORS = [
  "#a07600", "#a77b00", "#ae8000", "#b58500", "#bc8a00", "#c39000", "#ca9600", "#d19c00",
  "#d9a300", "#e2ab00", "#ebb300", "#f5bc00", "#f8c400", "#fccc00", "#ffd400", "#ffda00",
  "#ffe100", "#ffe800", "#ffef00", "#fff700", "#ffff00", "#f3ff00", "#e6ff00", "#edff41",
  "#f3ff5e", "#f8ff74", "#fafe86", "#fcfe95", "#fdfda3", "#fefdaf", "#fffcba", "#fffcc4",
];

// Each swatch: { number, kind ("gold" | "letter" | "outline" | "flag"), color,
//   label (what to look for, shown as "Find this <label>"), inkColor (text color on it) }
export function buildPalette() {
  const swatches = [];
  for (let goldIndex = 0; goldIndex < GOLD_SWATCH_COUNT; goldIndex++) {
    const depth = goldIndex / (GOLD_SWATCH_COUNT - 1);
    const color =
      GOLD_COLORS.length === GOLD_SWATCH_COUNT
        ? GOLD_COLORS[goldIndex]
        : hslToHex(56 - 16 * depth, 95 - 10 * depth, 86 - 42 * depth);
    swatches.push({
      number: goldIndex + 1,
      kind: "gold",
      label: "yellow",
      color,
    }); // COPY: "Find this yellow"
  }
  DISTINCT_LETTER_COLORS.forEach((color, letterIndex) =>
    swatches.push({
      number: GOLD_SWATCH_COUNT + 1 + letterIndex,
      kind: "letter",
      label: "yellow", // COPY: "Find this yellow"
      color,
    }),
  );
  if (OUTLINE_SWATCH_COUNT) {
    swatches.push({
      number: outlineSwatchNumber(),
      kind: "outline",
      label: "black",
      color: OUTLINE_COLOR,
    }); // COPY: "Find this black"
  }
  WIPHALA_COLORS.forEach((wiphalaColor, wiphalaIndex) =>
    swatches.push({
      number: wiphalaSwatchNumber(wiphalaIndex),
      kind: "flag",
      label: wiphalaColor.name,
      color: wiphalaColor.color,
    }),
  );
  swatches.forEach((swatch) => {
    swatch.inkColor =
      perceivedBrightness(swatch.color) > 0.45
        ? DARK_INK_COLOR
        : LIGHT_INK_COLOR;
  });
  return swatches;
}

// { swatchNumber: swatch } lookup for a palette.
export const indexSwatchesByNumber = (palette) =>
  Object.fromEntries(palette.map((swatch) => [swatch.number, swatch]));

const outlineSwatchNumber = () => GOLD_SWATCH_COUNT + LETTER_SWATCH_COUNT + 1;
const wiphalaSwatchNumber = (wiphalaIndex) =>
  GOLD_SWATCH_COUNT +
  LETTER_SWATCH_COUNT +
  OUTLINE_SWATCH_COUNT +
  wiphalaIndex +
  1;

// Gold swatch number for a background tile at height (0 = top, deep .. 1 = bottom, light).
// Clean gradient: every tile in a row is the same gold.
export function goldSwatchForHeight(height) {
  return (
    1 +
    Math.max(
      0,
      Math.min(GOLD_SWATCH_COUNT - 1, Math.floor(height * GOLD_SWATCH_COUNT)),
    )
  );
}

// Deterministic pseudo-random 0..1 for a cell.
function cellNoise(column, row) {
  let hash = (column * 374761393 + row * 668265263) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295;
}

// Returns { columnCount, rowCount, cells: Int8Array of swatch numbers (row-major), letterIndexByCell }
export function buildMosaicGrid() {
  const letterWidth = (character) => PIXEL_FONT[character][0].length;
  const lineWidthInFontPixels = (line) =>
    [...line].reduce((width, character) => width + letterWidth(character), 0) +
    (line.length - 1) * LETTER_GAP_FONT_PIXELS;
  const lineWidthInCells = (line) =>
    lineWidthInFontPixels(line) * CELLS_PER_FONT_PIXEL +
    (line.length - 1) * EXTRA_LETTER_GAP_CELLS;
  const textWidthInCells = Math.max(...MESSAGE_LINES.map(lineWidthInCells));
  const textHeightInFontPixels =
    MESSAGE_LINES.length * FONT_HEIGHT +
    (MESSAGE_LINES.length - 1) * LINE_GAP_FONT_PIXELS;

  // Square picture whose side is a multiple of 7, so the 7x7 wiphala gets 49 identical square blocks.
  const neededSide =
    Math.max(textWidthInCells, textHeightInFontPixels * CELLS_PER_FONT_PIXEL) +
    MINIMUM_MARGIN_CELLS * 2;
  const flagBlockSize = Math.ceil(neededSide / 7);
  const columnCount = flagBlockSize * 7;
  const rowCount = flagBlockSize * 7;
  const leftMargin = Math.floor((columnCount - textWidthInCells) / 2);
  const topMargin = Math.floor(
    (rowCount - textHeightInFontPixels * CELLS_PER_FONT_PIXEL) / 2,
  );

  const cellCount = columnCount * rowCount;
  const isLetterCell = new Uint8Array(cellCount);
  const heightWithinLine = new Float32Array(cellCount);
  const letterIndexByCell = new Int8Array(cellCount).fill(-1);
  let letterIndex = -1;

  MESSAGE_LINES.forEach((line, lineIndex) => {
    const lineStartCell = Math.floor(
      (textWidthInCells - lineWidthInCells(line)) / 2,
    );
    const lineTopFontPixel = lineIndex * (FONT_HEIGHT + LINE_GAP_FONT_PIXELS);
    [...line].forEach((character, characterIndex) => {
      letterIndex++;
      const shape = PIXEL_FONT[character];
      const letterLeftFontPixel = [...line]
        .slice(0, characterIndex)
        .reduce(
          (width, earlier) =>
            width + letterWidth(earlier) + LETTER_GAP_FONT_PIXELS,
          0,
        );
      const letterLeftCell =
        lineStartCell + characterIndex * EXTRA_LETTER_GAP_CELLS;
      for (let fontY = 0; fontY < FONT_HEIGHT; fontY++) {
        for (let fontX = 0; fontX < letterWidth(character); fontX++) {
          if (shape[fontY][fontX] !== "#") continue;
          for (let subY = 0; subY < CELLS_PER_FONT_PIXEL; subY++) {
            for (let subX = 0; subX < CELLS_PER_FONT_PIXEL; subX++) {
              const column =
                leftMargin +
                (LINE_SHIFT_RIGHT_CELLS[lineIndex] || 0) +
                (LETTER_SHIFT_RIGHT_CELLS[character] || 0) +
                letterLeftCell +
                (letterLeftFontPixel + fontX) * CELLS_PER_FONT_PIXEL +
                subX;
              const row =
                topMargin +
                (LINE_SHIFT_DOWN_CELLS[lineIndex] || 0) +
                (lineTopFontPixel + fontY) * CELLS_PER_FONT_PIXEL +
                subY;
              const cellIndex = row * columnCount + column;
              isLetterCell[cellIndex] = 1;
              letterIndexByCell[cellIndex] = letterIndex;
              heightWithinLine[cellIndex] =
                (fontY * CELLS_PER_FONT_PIXEL + subY) /
                (FONT_HEIGHT * CELLS_PER_FONT_PIXEL - 1);
            }
          }
        }
      }
    });
  });

  // Letters: golds, deep at the top to light at the bottom.
  // Outline: every background cell touching a letter. Background: one 7x7 wiphala of identical
  // square blocks; its yellow block uses the golds, deep to light top to bottom.
  const cells = new Int8Array(cellCount);
  const letterCells = [];
  const yellowBlockCells = [];
  const touchesLetter = (row, column) => {
    for (let offsetY = -1; offsetY <= 1; offsetY++) {
      for (let offsetX = -1; offsetX <= 1; offsetX++) {
        const neighbourRow = row + offsetY;
        const neighbourColumn = column + offsetX;
        const insideGrid =
          neighbourRow >= 0 &&
          neighbourRow < rowCount &&
          neighbourColumn >= 0 &&
          neighbourColumn < columnCount;
        if (
          insideGrid &&
          isLetterCell[neighbourRow * columnCount + neighbourColumn]
        )
          return true;
      }
    }
    return false;
  };
  for (let row = 0; row < rowCount; row++) {
    for (let column = 0; column < columnCount; column++) {
      const cellIndex = row * columnCount + column;
      const noise = cellNoise(column, row);
      if (isLetterCell[cellIndex]) {
        letterCells.push([
          cellIndex,
          heightWithinLine[cellIndex] * 0.75 + noise * 0.25,
        ]);
        continue;
      }
      if (OUTLINE_SWATCH_COUNT && touchesLetter(row, column)) {
        cells[cellIndex] = outlineSwatchNumber();
        continue;
      }
      const blockColumn = Math.floor(column / flagBlockSize);
      const blockRow = Math.floor(row / flagBlockSize);
      const wiphalaIndex = (((blockColumn - blockRow) % 7) + 7) % 7;
      if (WIPHALA_COLORS[wiphalaIndex].color)
        cells[cellIndex] = wiphalaSwatchNumber(wiphalaIndex);
      else
        yellowBlockCells.push([
          cellIndex,
          (row / rowCount) * 0.8 + noise * 0.2,
        ]);
    }
  }

  // Sort cells by their key and split them into equal runs of consecutive swatch numbers.
  const assignInEqualRuns = (cellsWithKeys, firstSwatch, swatchCount) => {
    cellsWithKeys.sort((a, b) => a[1] - b[1]);
    cellsWithKeys.forEach(([cellIndex], position) => {
      cells[cellIndex] =
        firstSwatch +
        Math.floor((position * swatchCount) / cellsWithKeys.length);
    });
  };

  if (LETTER_SWATCH_COUNT) {
    letterCells.forEach(([cellIndex]) => {
      const letterColor = LETTER_COLORS[letterIndexByCell[cellIndex]];
      cells[cellIndex] =
        GOLD_SWATCH_COUNT + 1 + DISTINCT_LETTER_COLORS.indexOf(letterColor);
    });
  } else {
    // Clean gradient: every row of letter squares is one gold, deep at the top of HAPPY to light at
    // the bottom of NATI! (42 rows over the golds, so a few golds cover two rows).
    const letterGoldCount = GOLD_SWATCH_COUNT - FIRST_LETTER_GOLD + 1;
    const rowOf = (cellIndex) => Math.floor(cellIndex / columnCount);
    const rowsWithLetters = [
      ...new Set(letterCells.map(([cellIndex]) => rowOf(cellIndex))),
    ].sort((a, b) => a - b);
    const rankOfRow = new Map(rowsWithLetters.map((row, rank) => [row, rank]));
    letterCells.forEach(([cellIndex]) => {
      cells[cellIndex] =
        FIRST_LETTER_GOLD +
        Math.floor(
          (rankOfRow.get(rowOf(cellIndex)) * letterGoldCount) /
            rowsWithLetters.length,
        );
    });
  }
  assignInEqualRuns(
    yellowBlockCells,
    1,
    SHOW_LETTER_OUTLINE ? GOLD_SWATCH_COUNT : FIRST_LETTER_GOLD - 1,
  );
  return { columnCount, rowCount, cells, letterIndexByCell };
}
