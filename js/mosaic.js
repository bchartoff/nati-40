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

// 40 swatches: 24 golds for the letters, 2 near-blacks outlining them,
// and the 7 wiphala colors x 2 shades for the background.
export const N_GOLD = 24, N_OUTLINE = 2, FLAG_SHADES = 2;
export const WIPHALA = [ // order along each row; the white diagonal runs top-left to bottom-right
  { name: "white",  shades: ["#ffffff", "#e9e6df"] },
  { name: "yellow", shades: ["#fdda05", "#e9c400"] },
  { name: "orange", shades: ["#ee7b13", "#d46a0c"] },
  { name: "red",    shades: ["#dc151b", "#b80f14"] },
  { name: "purple", shades: ["#762d66", "#5e2251"] },
  { name: "blue",   shades: ["#1147ae", "#0c3889"] },
  { name: "green",  shades: ["#078731", "#056c27"] },
];

// Each swatch: n, kind ("gold" | "outline" | "flag"), color, label (what to look for), ink (text color on it)
export function palette() {
  const out = [];
  for (let i = 0; i < N_GOLD; i++) {
    const t = i / (N_GOLD - 1);
    out.push({ n: i + 1, kind: "gold", label: "yellow", color: hsl(56 - 16 * t, 95 - 10 * t, 84 - 38 * t) });
  }
  ["#16130f", "#2a241c"].forEach((c, i) => out.push({ n: N_GOLD + i + 1, kind: "outline", label: "black", color: c }));
  WIPHALA.forEach((w, wi) => w.shades.forEach((c, si) =>
    out.push({ n: N_GOLD + N_OUTLINE + wi * FLAG_SHADES + si + 1, kind: "flag", label: w.name, color: c })));
  out.forEach(p => { p.ink = lum(p.color) > 0.45 ? "#1b1608" : "#f6efe0"; });
  return out;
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

  // Letters: golds, light at the top of each line to deep at the bottom, split into equal bins.
  // Outline: every background cell touching a letter. Background: the wiphala, 7x7 square
  // blocks centered on the picture (the pattern continues past the top and bottom).
  const cells = new Int8Array(cols * rows);
  const fg = [], ring = [];
  const flag = Array.from({ length: WIPHALA.length }, () => []);
  const B = cols / 7, offY = (rows - 7 * B) / 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, z = noise(c, r);
    if (lit[i]) { fg.push([i, tline[i] * 0.75 + z * 0.25]); continue; }
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
      const rr = r + dy, cc = c + dx;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && lit[rr * cols + cc]) { near = true; break; }
    }
    if (near) { ring.push([i, z]); continue; }
    const bx = Math.min(6, Math.floor(c / B)), by = Math.floor((r - offY) / B);
    flag[(((bx - by) % 7) + 7) % 7].push([i, z]);
  }
  const bin = (list, base, k) => {
    list.sort((a, b) => a[1] - b[1]);
    list.forEach(([i], j) => { cells[i] = base + Math.floor(j * k / list.length); });
  };
  bin(fg, 1, N_GOLD);
  bin(ring, N_GOLD + 1, N_OUTLINE);
  flag.forEach((list, wi) => bin(list, N_GOLD + N_OUTLINE + wi * FLAG_SHADES + 1, FLAG_SHADES));
  return { cols, rows, cells };
}
