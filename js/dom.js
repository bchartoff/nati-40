// Small browser helpers shared by the pages.

export const byId = (elementId) => document.getElementById(elementId);

export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function escapeHtml(text) {
  const replacements = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  };
  return text.replace(/[&<>"]/g, (character) => replacements[character]);
}

export function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
}

export function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Device pixel ratio, capped so huge screens don't make giant canvases.
export const cappedDevicePixelRatio = () => Math.min(3, devicePixelRatio || 1);

// Round a CSS-pixel position to whole device pixels, so neighbouring squares meet with no seams.
export const snapToDevicePixel = (value, pixelRatio) =>
  Math.round(value * pixelRatio) / pixelRatio;
