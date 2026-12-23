// Text people see is marked COPY. Search this file for "COPY" to edit wording.
// Mosaic definition: builds the "HAPPY / 40TH / NATI!" cell grid and the 40-swatch palette.
// Deterministic: same output every time, so a cell's number never changes.

export const FONT = { // 5x7 pixel font, '#' = filled
  H: ["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
  A: [".###.","#...#","#...#","#####","#...#","#...#","#...#"],
  P: ["####.","#...#","#...#","####.","#....","#....","#...."],
  Y: ["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],
  "4": ["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],
  "0": [".###.","#...#","#...#","#...#","#...#","#...#",".###."],
  T: ["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
  N: ["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],
  I: ["###",".#.",".#.",".#.",".#.",".#.","###"],   // trimmed to 3 wide so T-I and I-! spacing matches the other letters
  "!": ["#","#","#","#",".",".","#"],   // one column wide, so it sits close to the letter before it
};

export const LINES = ["HAPPY", "40TH", "NATI!"]; // COPY: the big mosaic message. Only letters in FONT above can be used; add a 5x7 shape there for any new letter.
export const SCALE = 2;      // cells per font pixel
const MIN_MARGIN = 4;        // at least this many cells around the text
const GLYPH_GAP = 1, LINE_GAP = 4; // in font pixels
const EXTRA_GAP = 1;               // extra cells of space between letters, on top of GLYPH_GAP
const LINE_SHIFT = [2, 3, 1];      // nudge each line down this many cells (HAPPY, 40TH, NATI!)
const LINE_SHIFT_X = [0, 0, 1];    // nudge each line right this many cells
const GLYPH_NUDGE_X = {};           // nudge a character right (+) or left (-) this many cells

// 40 swatches: golds (letters and the page background), an optional black letter outline,
// and one flat swatch for each of the 7 wiphala colors.
// OUTLINE: a black edge around the letters (true) or none (false). Without it the 40th swatch becomes one more gold.
export const OUTLINE = true;
// LETTER_COLORS: one flat yellow per letter (H A P P Y / 4 0 T H / N A T I !), each picked for the most
// contrast against the flag squares that letter sits on. Letters that share a color share a swatch.
// Set to null for a gradient of golds instead.
export const LETTER_COLORS = null;
const LETTER_SET = LETTER_COLORS ? [...new Set(LETTER_COLORS)] : [];
export const N_LETTER = LETTER_SET.length;
export const N_OUTLINE = OUTLINE ? 1 : 0, N_GOLD = 33 - N_OUTLINE - N_LETTER;
// Letters use the deeper golds (from this number up), so they stay readable on the flag's
// yellow and white squares without an outline. The paler golds show only in the page background.
export const LETTER_GOLD_FROM = OUTLINE ? 1 : 21;
export const WIPHALA = [ // COPY: each name shows on the upload page as "Find this <name>" // order along each row; the white diagonal runs top-left to bottom-right
  { name: "white",  color: "#ffffff" },
  { name: "yellow", color: "#fcde02" },  // one flat canary yellow, no gradient (hex codes from Wikipedia's Wiphala color table)
  { name: "orange", color: "#ec7808" },
  { name: "red",    color: "#db0a13" },
  { name: "purple", color: "#752864" },
  { name: "blue",   color: "#0645b1" },
  { name: "green",  color: "#018a2c" },
];

// The 32 golds, pale at the top to deep at the bottom. Used when there are 32 golds (gradient letters + outline).
export const GOLDS = [ // all read as yellow on their own; the ramp winds through pastel, neon/highlighter,
  // lemon, banana, canary, golden and old-gold yellows so neighbours stay easy to tell apart
  "#fff6a8", "#fdf89a", "#fbfa8a", "#fafb79", "#f8fd65", "#f6fe4c", "#f9f199", "#fbf086",
  "#fcf173", "#fdf15c", "#fef23c", "#fbea4b", "#f9e65d", "#f7e16c", "#f9da5f", "#fcd642",
  "#ffd300", "#fce27d", "#fbe690", "#fecf40", "#ffc914", "#f8c207", "#f2bc05", "#ebb702",
  "#e4b100", "#ebc03c", "#eec74b", "#e2bb41", "#dcb53a", "#d7af33", "#d1a82b", "#cca222",
];

// Each swatch: n, kind ("gold" | "letter" | "outline" | "flag"), color, label (what to look for), ink (text color on it)
export function palette() {
  const out = [];
  for (let i = 0; i < N_GOLD; i++) {
    const t = i / (N_GOLD - 1);
    out.push({ n: i + 1, kind: "gold", label: "yellow", /* COPY: "Find this yellow" */ color: GOLDS.length === N_GOLD ? GOLDS[i] : hsl(56 - 16 * t, 95 - 10 * t, 86 - 42 * t) });
  }
  LETTER_SET.forEach((color, i) => out.push({ n: N_GOLD + 1 + i, kind: "letter", label: "yellow", /* COPY: "Find this yellow" */ color }));
  if (N_OUTLINE) out.push({ n: N_GOLD + N_LETTER + 1, kind: "outline", label: "black", /* COPY: "Find this black" */ color: "#16130f" });
  WIPHALA.filter(w => w.color).forEach((w, i) =>
    out.push({ n: N_GOLD + N_LETTER + N_OUTLINE + i + 1, kind: "flag", label: w.name, color: w.color }));
  out.forEach(p => { p.ink = lum(p.color) > 0.45 ? "#1b1608" : "#f6efe0"; });
  return out;
}
// Swatch number for the wiphala color at index wi (not the yellow block).
const flagNum = (wi) => N_GOLD + N_LETTER + N_OUTLINE + WIPHALA.slice(0, wi).filter(w => w.color).length + 1;

// Gold for a background tile at height t (0 = top, light .. 1 = bottom, deep).
// Clean gradient: every tile in a row is the same gold.
export function goldAt(t) {
  return 1 + Math.max(0, Math.min(N_GOLD - 1, Math.floor(t * N_GOLD)));
}

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function hsl(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const hex = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return "#" + hex(f(0)) + hex(f(8)) + hex(f(4));
}

function noise(x, y) { // deterministic 0..1
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Returns { cols, rows, cells: Int8Array of swatch numbers (row-major) }
export function buildGrid() {
  const gw = (ch) => FONT[ch][0].length;
  const lineW = (s) => [...s].reduce((w, ch) => w + gw(ch), 0) + (s.length - 1) * GLYPH_GAP;
  const lineWc = (s) => lineW(s) * SCALE + (s.length - 1) * EXTRA_GAP;   // line width in cells
  const textW = Math.max(...LINES.map(lineW)), textWc = Math.max(...LINES.map(lineWc));
  const textH = LINES.length * 7 + (LINES.length - 1) * LINE_GAP;
  // Square picture whose side is a multiple of 7, so the 7x7 wiphala gets 49 identical square blocks.
  const need = Math.max(textWc, textH * SCALE) + MIN_MARGIN * 2;
  const B = Math.ceil(need / 7), cols = B * 7, rows = B * 7;
  const MARGIN = Math.floor((cols - textWc) / 2), MARGIN_Y = Math.floor((rows - textH * SCALE) / 2);
  const lit = new Uint8Array(cols * rows), tline = new Float32Array(cols * rows), glyph = new Int8Array(cols * rows).fill(-1);
  let gi = -1;

  LINES.forEach((line, li) => {
    const x0c = Math.floor((textWc - lineWc(line)) / 2), y0 = li * (7 + LINE_GAP);
    [...line].forEach((ch, ci) => {
      gi++;
      const g = FONT[ch], gx = [...line].slice(0, ci).reduce((w, c2) => w + gw(c2) + GLYPH_GAP, 0), gxc = x0c + ci * EXTRA_GAP;
      for (let fy = 0; fy < 7; fy++) for (let fx = 0; fx < gw(ch); fx++) {
        if (g[fy][fx] !== "#") continue;
        for (let sy = 0; sy < SCALE; sy++) for (let sx = 0; sx < SCALE; sx++) {
          const c = MARGIN + (LINE_SHIFT_X[li] || 0) + (GLYPH_NUDGE_X[ch] || 0) + gxc + (gx + fx) * SCALE + sx, r = MARGIN_Y + (LINE_SHIFT[li] || 0) + (y0 + fy) * SCALE + sy;
          lit[r * cols + c] = 1; glyph[r * cols + c] = gi;
          tline[r * cols + c] = (fy * SCALE + sy) / (7 * SCALE - 1);
        }
      }
    });
  });

  // Letters: golds, light at the top of each line to deep at the bottom, split into equal bins.
  // Outline: every background cell touching a letter. Background: one 7x7 wiphala
  // of identical square blocks; its yellow block uses the golds, light to deep top to bottom.
  const cells = new Int8Array(cols * rows);
  const fg = [], gold = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, z = noise(c, r);
    if (lit[i]) { fg.push([i, tline[i] * 0.75 + z * 0.25]); continue; }
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
      const rr = r + dy, cc = c + dx;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && lit[rr * cols + cc]) { near = true; break; }
    }
    if (near && N_OUTLINE) { cells[i] = N_GOLD + N_LETTER + 1; continue; }
    const bx = Math.floor(c / B), by = Math.floor(r / B), wi = (((bx - by) % 7) + 7) % 7;
    if (WIPHALA[wi].color) cells[i] = flagNum(wi);
    else gold.push([i, (r / rows) * 0.8 + z * 0.2]);
  }
  const bin = (list, base, k) => {
    list.sort((a, b) => a[1] - b[1]);
    list.forEach(([i], j) => { cells[i] = base + Math.floor(j * k / list.length); });
  };
  if (N_LETTER) fg.forEach(([i]) => { cells[i] = N_GOLD + 1 + LETTER_SET.indexOf(LETTER_COLORS[glyph[i]]); });
  else {
    // Clean gradient: every row of letter squares is one gold, light at the top of HAPPY to deep at
    // the bottom of NATI! (42 rows over the golds, so a few golds cover two rows).
    const k = N_GOLD - LETTER_GOLD_FROM + 1;
    const rowsUsed = [...new Set(fg.map(([i]) => Math.floor(i / cols)))].sort((a, b) => a - b);
    const rank = new Map(rowsUsed.map((r, j) => [r, j]));
    fg.forEach(([i]) => { cells[i] = LETTER_GOLD_FROM + Math.floor(rank.get(Math.floor(i / cols)) * k / rowsUsed.length); });
  }
  bin(gold, 1, OUTLINE ? N_GOLD : LETTER_GOLD_FROM - 1);
  return { cols, rows, cells, glyph };
}
