// Color conversions and distances shared by the mosaic design and the upload page.

export function hexToRgb(hexColor) {
  return [1, 3, 5].map((start) =>
    parseInt(hexColor.slice(start, start + 2), 16),
  );
}

export function hslToHex(hue, saturationPercent, lightnessPercent) {
  const saturation = saturationPercent / 100;
  const lightness = lightnessPercent / 100;
  const hueSector = (offset) => (offset + hue / 30) % 12;
  const chroma = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset) =>
    lightness -
    chroma *
      Math.max(-1, Math.min(hueSector(offset) - 3, 9 - hueSector(offset), 1));
  const toHexByte = (value) =>
    Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  return (
    "#" + toHexByte(channel(0)) + toHexByte(channel(8)) + toHexByte(channel(4))
  );
}

// Rough brightness (0 dark .. 1 light), used to pick dark or light text on a swatch.
export function perceivedBrightness(hexColor) {
  const [red, green, blue] = hexToRgb(hexColor).map((value) => value / 255);
  return 0.299 * red + 0.587 * green + 0.114 * blue;
}

// sRGB (0-255 each) to CIE Lab.
export function rgbToLab([red, green, blue]) {
  const [linearRed, linearGreen, linearBlue] = [red, green, blue].map(
    (value) => {
      const unit = value / 255;
      return unit > 0.04045 ? ((unit + 0.055) / 1.055) ** 2.4 : unit / 12.92;
    },
  );
  const [x, y, z] = [
    (linearRed * 0.4124 + linearGreen * 0.3576 + linearBlue * 0.1805) / 0.95047,
    linearRed * 0.2126 + linearGreen * 0.7152 + linearBlue * 0.0722,
    (linearRed * 0.0193 + linearGreen * 0.1192 + linearBlue * 0.9505) / 1.08883,
  ].map((value) =>
    value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116,
  );
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// CIEDE2000: a perceptual color distance between two Lab colors. Plain Lab distance overstates
// differences in saturation (a slightly duller gold scores far off); this weighs them the way eyes
// do. About 2 is barely visible, 5 close, 10 clearly different.
export function ciede2000([lightness1, a1, b1], [lightness2, a2, b2]) {
  const radians = Math.PI / 180;
  const chroma1 = Math.hypot(a1, b1);
  const chroma2 = Math.hypot(a2, b2);
  const meanChroma = (chroma1 + chroma2) / 2;
  const chromaCorrection =
    0.5 * (1 - Math.sqrt(meanChroma ** 7 / (meanChroma ** 7 + 25 ** 7)));
  const adjustedA1 = a1 * (1 + chromaCorrection);
  const adjustedA2 = a2 * (1 + chromaCorrection);
  const adjustedChroma1 = Math.hypot(adjustedA1, b1);
  const adjustedChroma2 = Math.hypot(adjustedA2, b2);
  const hueAngle = (b, a) => {
    if (!b && !a) return 0;
    const degrees = Math.atan2(b, a) / radians;
    return degrees < 0 ? degrees + 360 : degrees;
  };
  const hue1 = hueAngle(b1, adjustedA1);
  const hue2 = hueAngle(b2, adjustedA2);
  const lightnessDifference = lightness2 - lightness1;
  const chromaDifference = adjustedChroma2 - adjustedChroma1;
  const bothChromatic = adjustedChroma1 * adjustedChroma2 !== 0;

  let hueDifference = 0;
  if (bothChromatic) {
    hueDifference = hue2 - hue1;
    if (hueDifference > 180) hueDifference -= 360;
    else if (hueDifference < -180) hueDifference += 360;
  }
  const hueDistance =
    2 *
    Math.sqrt(adjustedChroma1 * adjustedChroma2) *
    Math.sin((hueDifference / 2) * radians);
  const meanLightness = (lightness1 + lightness2) / 2;
  const meanAdjustedChroma = (adjustedChroma1 + adjustedChroma2) / 2;

  let meanHue = hue1 + hue2;
  if (bothChromatic) {
    if (Math.abs(hue1 - hue2) > 180) meanHue += meanHue < 360 ? 360 : -360;
    meanHue /= 2;
  }
  const hueWeighting =
    1 -
    0.17 * Math.cos((meanHue - 30) * radians) +
    0.24 * Math.cos(2 * meanHue * radians) +
    0.32 * Math.cos((3 * meanHue + 6) * radians) -
    0.2 * Math.cos((4 * meanHue - 63) * radians);
  const rotationAngle = 30 * Math.exp(-(((meanHue - 275) / 25) ** 2));
  const rotationChroma =
    2 *
    Math.sqrt(meanAdjustedChroma ** 7 / (meanAdjustedChroma ** 7 + 25 ** 7));
  const lightnessScale =
    1 +
    (0.015 * (meanLightness - 50) ** 2) /
      Math.sqrt(20 + (meanLightness - 50) ** 2);
  const chromaScale = 1 + 0.045 * meanAdjustedChroma;
  const hueScale = 1 + 0.015 * meanAdjustedChroma * hueWeighting;
  const rotation = -Math.sin(2 * rotationAngle * radians) * rotationChroma;

  return Math.sqrt(
    (lightnessDifference / lightnessScale) ** 2 +
      (chromaDifference / chromaScale) ** 2 +
      (hueDistance / hueScale) ** 2 +
      rotation * (chromaDifference / chromaScale) * (hueDistance / hueScale),
  );
}

// CIEDE2000 distance between two sRGB colors.
export function rgbDistance(rgbA, rgbB) {
  return ciede2000(rgbToLab(rgbA), rgbToLab(rgbB));
}
