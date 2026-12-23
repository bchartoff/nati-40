// How closely a patch of a photo matches a swatch color, and searching a photo for the best patch.
import { ciede2000, rgbToLab } from "./colorMath.js";

// Match thresholds on the CIEDE2000 scale, used by the meter and by "find the best spot".
export const GREAT_MATCH_DISTANCE = 5;
export const CLOSE_MATCH_DISTANCE = 10;
export const NEAR_MATCH_DISTANCE = 16;
const ZERO_SCORE_DISTANCE = 50; // score = 1 - distance / ZERO_SCORE_DISTANCE, so 90% = a great match

// Photos can only be sent once the match score is at least this.
export const PASSING_MATCH_SCORE = 0.9;

// Even squares win: add a penalty for how much the pixels vary (Lab spread). A little texture
// (spread under FREE_COLOR_SPREAD) is free; past that, each point of spread adds
// COLOR_SPREAD_PENALTY to the distance.
const FREE_COLOR_SPREAD = 4;
const COLOR_SPREAD_PENALTY = 0.3;

// Sizes of square "find the best spot" tries, as a fraction of the photo's short side.
// The smallest matches the crop box's max zoom.
export const BEST_SPOT_SQUARE_SIZES = [0.1, 0.14, 0.2, 0.28, 0.36];

export const distanceWithSpreadPenalty = (colorDistance, colorSpread) =>
  colorDistance +
  COLOR_SPREAD_PENALTY * Math.max(0, colorSpread - FREE_COLOR_SPREAD);

export const matchScoreFromDistance = (distance) =>
  Math.max(0, Math.min(1, 1 - distance / ZERO_SCORE_DISTANCE));

// Average color of RGBA pixel data, and how much the pixels spread around it (in Lab units).
export function measurePixels(rgbaPixels) {
  const pixelCount = rgbaPixels.length / 4;
  let redTotal = 0;
  let greenTotal = 0;
  let blueTotal = 0;
  for (let offset = 0; offset < rgbaPixels.length; offset += 4) {
    redTotal += rgbaPixels[offset];
    greenTotal += rgbaPixels[offset + 1];
    blueTotal += rgbaPixels[offset + 2];
  }
  const averageRgb = [
    redTotal / pixelCount,
    greenTotal / pixelCount,
    blueTotal / pixelCount,
  ];
  const averageLab = rgbToLab(averageRgb);
  let squaredSpreadTotal = 0;
  for (let offset = 0; offset < rgbaPixels.length; offset += 4) {
    const pixelLab = rgbToLab([
      rgbaPixels[offset],
      rgbaPixels[offset + 1],
      rgbaPixels[offset + 2],
    ]);
    squaredSpreadTotal +=
      (pixelLab[0] - averageLab[0]) ** 2 +
      (pixelLab[1] - averageLab[1]) ** 2 +
      (pixelLab[2] - averageLab[2]) ** 2;
  }
  return {
    averageRgb,
    averageLab,
    colorSpread: Math.sqrt(squaredSpreadTotal / pixelCount),
  };
}

// Summed-area tables of a small Lab copy of a photo (L, a, b and their squares), so the average
// and spread of any square can be read in constant time.
export function buildLabSummedAreaTables(rgbaPixels, width, height) {
  const tableWidth = width + 1;
  const tables = [0, 1, 2, 3, 4, 5].map(
    () => new Float64Array(tableWidth * (height + 1)),
  );
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      const lab = rgbToLab([
        rgbaPixels[offset],
        rgbaPixels[offset + 1],
        rgbaPixels[offset + 2],
      ]);
      const values = [...lab, lab[0] ** 2, lab[1] ** 2, lab[2] ** 2];
      for (let channel = 0; channel < 6; channel++) {
        const table = tables[channel];
        table[(y + 1) * tableWidth + x + 1] =
          values[channel] +
          table[y * tableWidth + x + 1] +
          table[(y + 1) * tableWidth + x] -
          table[y * tableWidth + x];
      }
    }
  }
  return { width, height, tableWidth, tables };
}

// Best square (in the small copy's pixels) for a target Lab color, with its penalized distance.
export function findBestSquare(
  { width, height, tableWidth, tables },
  targetLab,
) {
  const shortSide = Math.min(width, height);
  let best = null;
  for (const sizeFraction of BEST_SPOT_SQUARE_SIZES) {
    const side = Math.max(3, Math.round(shortSide * sizeFraction));
    const step = Math.max(1, Math.round(side / 4));
    const area = side * side;
    for (let top = 0; top + side <= height; top += step) {
      for (let left = 0; left + side <= width; left += step) {
        const means = tables.map(
          (table) =>
            (table[(top + side) * tableWidth + left + side] -
              table[top * tableWidth + left + side] -
              table[(top + side) * tableWidth + left] +
              table[top * tableWidth + left]) /
            area,
        );
        const meanLab = means.slice(0, 3);
        const colorSpread = Math.sqrt(
          Math.max(
            0,
            means[3] -
              meanLab[0] ** 2 +
              means[4] -
              meanLab[1] ** 2 +
              means[5] -
              meanLab[2] ** 2,
          ),
        );
        const distance = distanceWithSpreadPenalty(
          ciede2000(meanLab, targetLab),
          colorSpread,
        );
        const rank = distance + (0.36 - sizeFraction) * 3; // nudge toward bigger squares when matches are close
        if (!best || rank < best.rank)
          best = { rank, distance, left, top, side };
      }
    }
  }
  return best;
}
