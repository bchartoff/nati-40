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
  I: [".###.","..#..","..#..","..#..","..#..","..#..",".###."],
  "!": ["..#..","..#..","..#..","..#..","..#..",".....","..#.."],
};

export const LINES = ["HAPPY", "40TH", "NATI!"];
export const SCALE = 2;      // cells per font pixel
export const MARGIN = 4;     // cells left/right of the text
export const MARGIN_Y = 9;   // cells above/below (taller, phone-shaped picture)
const GLYPH_GAP = 1, LINE_GAP = 4; // in font pixels

export const N_YELLOW = 30, N_DARK = 10;

// Palette: numbers 1-30 yellows (pale lemon -> deep gold), 31-40 darks.
export function palette() {
  const out = [];
  for (let i = 0; i < N_YELLOW; i++) {
    const t = i / (N_YELLOW - 1);
    out.push({ n: i + 1, kind: "yellow", color: hsl(58 - 18 * t, 92 - 12 * t, 86 - 42 * t) });
  }
  const darkHues = [30, 220, 0, 260, 20, 200, 45, 240, 10, 180];
  for (let i = 0; i < N_DARK; i++) {
    const t = i / (N_DARK - 1);
    out.push({ n: N_YELLOW + i + 1, kind: "dark", color: hsl(darkHues[i], 10 + 12 * (i % 3), 5 + 15 * t) });
  }
  return out;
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
  const lineW = (s) => s.length * 5 + (s.length - 1) * GLYPH_GAP;
  const textW = Math.max(...LINES.map(lineW));
  const textH = LINES.length * 7 + (LINES.length - 1) * LINE_GAP;
  const cols = textW * SCALE + MARGIN * 2, rows = textH * SCALE + MARGIN_Y * 2;
  const lit = new Uint8Array(cols * rows), tline = new Float32Array(cols * rows);

  LINES.forEach((line, li) => {
    const x0 = Math.floor((textW - lineW(line)) / 2), y0 = li * (7 + LINE_GAP);
    [...line].forEach((ch, ci) => {
      const g = FONT[ch], gx = x0 + ci * (5 + GLYPH_GAP);
      for (let fy = 0; fy < 7; fy++) for (let fx = 0; fx < 5; fx++) {
        if (g[fy][fx] !== "#") continue;
        for (let sy = 0; sy < SCALE; sy++) for (let sx = 0; sx < SCALE; sx++) {
          const c = MARGIN + (gx + fx) * SCALE + sx, r = MARGIN_Y + (y0 + fy) * SCALE + sy;
          lit[r * cols + c] = 1;
          tline[r * cols + c] = (fy * SCALE + sy) / (7 * SCALE - 1);
        }
      }
    });
  });

  // Score every cell, then split letter cells into 30 equal-size bins and background
  // cells into 10, so each swatch gets a fair share of the picture.
  const cells = new Int8Array(cols * rows);
  const cx = (cols - 1) / 2, cy = (rows - 1) / 2, dmax = Math.hypot(cx, cy);
  const fg = [], bg = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, z = noise(c, r);
    if (lit[i]) fg.push([i, tline[i] * 0.75 + z * 0.25]);          // light top -> deep gold bottom
    else bg.push([i, (1 - Math.hypot(c - cx, r - cy) / dmax) * 0.65 + z * 0.35]); // dark edges
  }
  const bin = (list, base, k) => {
    list.sort((a, b) => a[1] - b[1]);
    list.forEach(([i], j) => { cells[i] = base + Math.floor(j * k / list.length); });
  };
  bin(fg, 1, N_YELLOW);
  bin(bg, N_YELLOW + 1, N_DARK);
  return { cols, rows, cells };
}
