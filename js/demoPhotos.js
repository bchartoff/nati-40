// Placeholder photos for the test mosaic (mosaic.html?demo=40), so it can be tried without the database.
import { createCanvas } from "./dom.js";

const DEMO_MESSAGES = [
  // COPY (test page only: placeholder messages)
  "Happy birthday! Remember the road trip where we got lost for six hours? Best day.",
  "",
  "40 looks amazing on you.",
  "",
  "Spotted this at the farmers market and thought of you instantly.",
  "Love you, Nati!",
];
// prettier-ignore
const DEMO_NAMES = [
  // COPY (test page only: placeholder names)
  "Sue", "Ben", "Hailey", "Natalie", "Jim", "Janet", "Paul", "Caleb", "Jonah", "Ollie",
  "Maya", "Dev", "Priya", "Sam", "Leo", "Ana", "Rosa", "Tom", "Iris", "Kai",
];

// A canvas filled with the color plus soft light/dark blobs.
// textureStrength: how busy the texture is (0 = a flat swatch).
function makePlaceholderPhoto(
  hexColor,
  seed,
  width,
  height,
  textureStrength = 1,
) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  let randomState = seed + 7;
  const random = () =>
    (randomState = (randomState * 16807) % 2147483647) / 2147483647;
  context.fillStyle = hexColor;
  context.fillRect(0, 0, width, height);
  for (let blob = 0; blob < 60; blob++) {
    context.globalAlpha = (0.08 + random() * 0.18) * textureStrength;
    context.fillStyle = random() > 0.5 ? "#fff" : "#000";
    context.beginPath();
    context.ellipse(
      random() * width,
      random() * height,
      random() * width * 0.35,
      random() * height * 0.25,
      random() * 3,
      0,
      7,
    );
    context.fill();
  }
  context.globalAlpha = 1;
  return canvas;
}

// Photos for `swatchCount` colors (all 40 if not given). flat: exact swatch colors, for design checks.
export function buildDemoPhotos(palette, swatchCount, flat) {
  const scrambledOrder = palette
    .map((swatch) => swatch.number)
    .sort((a, b) => ((a * 37) % 41) - ((b * 37) % 41));
  const includedNumbers = new Set(
    scrambledOrder.slice(0, swatchCount || palette.length),
  );
  return palette
    .filter((swatch) => includedNumbers.has(swatch.number))
    .flatMap((swatch, swatchIndex) =>
      Array.from({ length: swatchIndex % 5 === 0 ? 2 : 1 }, (_, copyIndex) => {
        const cropImage = makePlaceholderPhoto(
          swatch.color,
          swatch.number * 11 + copyIndex,
          160,
          160,
          flat ? 0 : 0.2,
        );
        return {
          swatchNumber: swatch.number,
          name: DEMO_NAMES[(swatchIndex + copyIndex * 7) % DEMO_NAMES.length],
          message:
            DEMO_MESSAGES[(swatchIndex + copyIndex) % DEMO_MESSAGES.length],
          cropImage,
          cropUrl: cropImage.toDataURL(),
          fullPhotoUrl: makePlaceholderPhoto(
            swatch.color,
            swatchIndex * 3 + copyIndex,
            800,
            600,
          ).toDataURL("image/jpeg", 0.8),
          cropBox: [0.35, 0.3, 0.3, 0.4],
        };
      }),
    );
}
