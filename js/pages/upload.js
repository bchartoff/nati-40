// Upload page: photograph one color, crop to the best-matching square, and send it in.
// Text people see is marked COPY.
import { buildPalette, indexSwatchesByNumber } from "../mosaicDesign.js";
import { submitPhoto, syncSentMarksWithReset } from "../database.js";
import {
  hasSentSwatch,
  markSwatchSent,
  getSavedName,
  saveName,
} from "../phoneMemory.js";
import { hexToRgb, ciede2000, rgbToLab } from "../colorMath.js";
import {
  GREAT_MATCH_DISTANCE,
  CLOSE_MATCH_DISTANCE,
  NEAR_MATCH_DISTANCE,
  PASSING_MATCH_SCORE,
  distanceWithSpreadPenalty,
  matchScoreFromDistance,
  measurePixels,
  buildLabSummedAreaTables,
  findBestSquare,
} from "../colorMatch.js";
import { PanPinchTracker } from "../panPinchTracker.js";
import {
  byId,
  canvasToJpegBlob,
  createCanvas,
  cappedDevicePixelRatio,
  prefersReducedMotion,
} from "../dom.js";

const MAX_ZOOM_STEPS = 10; // max zoom: the square can shrink to 1/10 of the photo's short side
const CROP_WINDOW_FRACTION = 0.5; // the crop square is half the width of the crop area
const SAMPLE_SIZE = 24; // the match meter averages the square shrunk to 24x24 pixels
const BEST_SPOT_SCAN_SIZE = 200; // "find the best spot" scans a copy this many pixels on its long side
const FULL_PHOTO_MAX_SIDE = 1800;
const CROP_UPLOAD_SIZE = 480;
const MESSAGE_MAX_LENGTH = 500;

const swatchesByNumber = indexSwatchesByNumber(buildPalette());
const swatchNumber = parseInt(
  new URLSearchParams(location.search).get("n"),
  10,
);
const swatch = swatchesByNumber[swatchNumber];
if (!swatch) {
  location.replace("./"); // no color picked: back to the list
  throw new Error("No swatch number in the address");
}
const targetLab = rgbToLab(hexToRgb(swatch.color));

// ---------- steps: find → crop → done
const STEP_IDS = ["findStep", "cropStep", "doneStep"];
function showStep(stepId) {
  STEP_IDS.forEach((id) =>
    byId(id).classList.toggle("isHidden", id !== stepId),
  );
}
const isStepShowing = (stepId) => !byId(stepId).classList.contains("isHidden");

function showSwatch() {
  document.documentElement.style.setProperty("--swatchColor", swatch.color);
  byId("swatchCard").style.setProperty("--swatchInkColor", swatch.inkColor);
  byId("swatchNumber").textContent = "#" + swatchNumber; // COPY
  byId("swatchStatus").textContent = hasSentSwatch(swatchNumber)
    ? "Done, thank you!" // COPY
    : `Find this ${swatch.label}`; // COPY
  byId("targetColorChip").style.background = swatch.color;
  showStep("findStep");
}

byId("nameInput").value = getSavedName();
byId("messageInput").addEventListener("input", () => {
  byId("messageCharacterCount").textContent =
    `${byId("messageInput").value.length} / ${MESSAGE_MAX_LENGTH}`; // COPY
});
showSwatch();
syncSentMarksWithReset().then((marksCleared) => {
  if (marksCleared && isStepShowing("findStep")) showSwatch();
});

// ---------- crop: pan / pinch the photo under a fixed square
const cropCanvas = byId("cropCanvas");
const cropContext = cropCanvas.getContext("2d");
let photo = null; // ImageBitmap of the chosen photo
let cropAreaSize = 0; // CSS pixels; the crop area is square
const view = { scale: 1, offsetX: 0, offsetY: 0 }; // photo position in the crop area, CSS pixels
const cropWindow = { left: 0, top: 0, size: 0 }; // the fixed square, CSS pixels
let bestSpotScan = null; // cached summed-area tables for "find the best spot"

byId("photoInput").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  byId("uploadError").textContent = "";
  byId("bestSpotMessage").textContent = "";
  bestSpotScan = null;
  try {
    photo = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    byId("uploadError").textContent =
      "Couldn't open that photo. Try a JPG or PNG."; // COPY
    showStep("cropStep");
    return;
  }
  showStep("cropStep");
  layoutCropArea();
  // Scroll so the big #number sits at the top of the screen: the crop box below can't trap the scroll.
  requestAnimationFrame(() =>
    scrollTo({
      top: byId("swatchNumber").getBoundingClientRect().top + scrollY - 20,
      behavior: "smooth",
    }),
  );
  view.scale = Math.max(
    cropAreaSize / photo.width,
    cropAreaSize / photo.height,
  ); // cover the area
  view.offsetX = (cropAreaSize - photo.width * view.scale) / 2;
  view.offsetY = (cropAreaSize - photo.height * view.scale) / 2;
  drawCropArea();
});

function layoutCropArea() {
  const width = cropCanvas.getBoundingClientRect().width;
  const pixelRatio = cappedDevicePixelRatio();
  cropAreaSize = width;
  cropCanvas.width = width * pixelRatio;
  cropCanvas.height = width * pixelRatio;
  cropContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  cropWindow.size = Math.round(cropAreaSize * CROP_WINDOW_FRACTION);
  cropWindow.left = (cropAreaSize - cropWindow.size) / 2;
  cropWindow.top = (cropAreaSize - cropWindow.size) / 2;
}

function getScaleLimits() {
  const minimumScale = cropWindow.size / Math.min(photo.width, photo.height);
  return [minimumScale, minimumScale * MAX_ZOOM_STEPS];
}

function keepPhotoInBounds() {
  const [minimumScale, maximumScale] = getScaleLimits();
  view.scale = Math.max(minimumScale, Math.min(view.scale, maximumScale));
  // keep the square fully over the photo
  view.offsetX = Math.min(
    cropWindow.left,
    Math.max(
      cropWindow.left + cropWindow.size - photo.width * view.scale,
      view.offsetX,
    ),
  );
  view.offsetY = Math.min(
    cropWindow.top,
    Math.max(
      cropWindow.top + cropWindow.size - photo.height * view.scale,
      view.offsetY,
    ),
  );
}

// The crop square in photo pixels.
function getCropRectInPhoto() {
  return {
    left: (cropWindow.left - view.offsetX) / view.scale,
    top: (cropWindow.top - view.offsetY) / view.scale,
    size: cropWindow.size / view.scale,
  };
}

function drawCropArea() {
  if (!photo) return;
  keepPhotoInBounds();
  cropContext.fillStyle = "#000";
  cropContext.fillRect(0, 0, cropAreaSize, cropAreaSize);
  cropContext.drawImage(
    photo,
    view.offsetX,
    view.offsetY,
    photo.width * view.scale,
    photo.height * view.scale,
  );
  // dim everything outside the square
  cropContext.fillStyle = "rgba(0,0,0,.55)";
  cropContext.beginPath();
  cropContext.rect(0, 0, cropAreaSize, cropAreaSize);
  cropContext.rect(
    cropWindow.left,
    cropWindow.top,
    cropWindow.size,
    cropWindow.size,
  );
  cropContext.fill("evenodd");
  cropContext.strokeStyle = "#fff";
  cropContext.lineWidth = 3;
  cropContext.strokeRect(
    cropWindow.left,
    cropWindow.top,
    cropWindow.size,
    cropWindow.size,
  );
  scheduleMatchUpdate();
}

// Zoom around a point. The scale is capped here, so at max/min zoom the photo just stops instead
// of sliding toward a corner.
function zoomAroundPoint(pointX, pointY, zoomFactor) {
  const [minimumScale, maximumScale] = getScaleLimits();
  const newScale = Math.max(
    minimumScale,
    Math.min(view.scale * zoomFactor, maximumScale),
  );
  view.offsetX = pointX - (pointX - view.offsetX) * (newScale / view.scale);
  view.offsetY = pointY - (pointY - view.offsetY) * (newScale / view.scale);
  view.scale = newScale;
}

new PanPinchTracker(byId("cropArea"), {
  onGesture({ centerX, centerY, zoomFactor, panX, panY }) {
    if (!photo) return;
    zoomAroundPoint(centerX, centerY, zoomFactor);
    view.offsetX += panX;
    view.offsetY += panY;
    drawCropArea();
  },
});

addEventListener("resize", () => {
  if (!photo || !isStepShowing("cropStep")) return;
  const cropRect = getCropRectInPhoto();
  layoutCropArea();
  view.scale = cropWindow.size / cropRect.size;
  view.offsetX = cropWindow.left - cropRect.left * view.scale;
  view.offsetY = cropWindow.top - cropRect.top * view.scale;
  drawCropArea();
});

// ---------- match meter
let matchIsGoodEnough = false;
let isSending = false;
let matchUpdateFrame = 0;
const sampleCanvas = createCanvas(SAMPLE_SIZE, SAMPLE_SIZE);
const sampleContext = sampleCanvas.getContext("2d", {
  willReadFrequently: true,
});

function scheduleMatchUpdate() {
  cancelAnimationFrame(matchUpdateFrame);
  matchUpdateFrame = requestAnimationFrame(updateMatchMeter);
}

const describeMatch = (distance) =>
  distance < GREAT_MATCH_DISTANCE
    ? "Great match!" // COPY
    : distance < CLOSE_MATCH_DISTANCE
      ? "Close, nice." // COPY
      : distance < NEAR_MATCH_DISTANCE
        ? "Getting there" // COPY
        : "Try a different spot"; // COPY

function updateMatchMeter() {
  const cropRect = getCropRectInPhoto();
  sampleContext.drawImage(
    photo,
    cropRect.left,
    cropRect.top,
    cropRect.size,
    cropRect.size,
    0,
    0,
    SAMPLE_SIZE,
    SAMPLE_SIZE,
  );
  const pixels = sampleContext.getImageData(
    0,
    0,
    SAMPLE_SIZE,
    SAMPLE_SIZE,
  ).data;
  // A busy patch that only averages to the color scores lower than an even one.
  const { averageRgb, averageLab, colorSpread } = measurePixels(pixels);
  const [red, green, blue] = averageRgb.map((value) => value | 0);
  byId("yourColorChip").style.background = `rgb(${red},${green},${blue})`;
  const distance = distanceWithSpreadPenalty(
    ciede2000(averageLab, targetLab),
    colorSpread,
  );
  const score = matchScoreFromDistance(distance);
  const percent = Math.round(score * 100);
  byId("matchBar").style.width = percent + "%";
  // bar color: red → amber as it climbs, green once it's good enough to send
  byId("matchBar").style.background =
    score >= PASSING_MATCH_SCORE
      ? "#2fb35a"
      : `hsl(${Math.round((score / PASSING_MATCH_SCORE) * 45)}, 85%, 55%)`;
  matchIsGoodEnough = score >= PASSING_MATCH_SCORE;
  updateSubmitButton();
  byId("matchPercent").textContent = percent + "%"; // same number the bar shows
  byId("matchLabel").textContent = describeMatch(distance);
}

// Photos can only be sent once the match is at least PASSING_MATCH_SCORE.
function updateSubmitButton() {
  if (isSending) return;
  byId("submitButton").disabled = !matchIsGoodEnough;
  byId("matchGateNote").hidden = matchIsGoodEnough;
}

// ---------- "find the best spot": scan the photo for the square closest to the swatch color
function scanPhotoForBestSpot() {
  const shrink = BEST_SPOT_SCAN_SIZE / Math.max(photo.width, photo.height);
  const width = Math.max(8, Math.round(photo.width * shrink));
  const height = Math.max(8, Math.round(photo.height * shrink));
  const scanCanvas = createCanvas(width, height);
  const scanContext = scanCanvas.getContext("2d", { willReadFrequently: true });
  scanContext.drawImage(photo, 0, 0, width, height);
  const tables = buildLabSummedAreaTables(
    scanContext.getImageData(0, 0, width, height).data,
    width,
    height,
  );
  return { tables, scanToPhoto: photo.width / width };
}

function findBestSpotInPhoto() {
  bestSpotScan ||= scanPhotoForBestSpot();
  const best = findBestSquare(bestSpotScan.tables, targetLab);
  const toPhoto = bestSpotScan.scanToPhoto;
  return {
    distance: best.distance,
    left: best.left * toPhoto,
    top: best.top * toPhoto,
    size: best.side * toPhoto,
  };
}

const describeBestSpot = (distance) =>
  distance < GREAT_MATCH_DISTANCE
    ? "Found a great spot!" // COPY
    : distance < CLOSE_MATCH_DISTANCE
      ? "Found a close spot." // COPY
      : distance < NEAR_MATCH_DISTANCE
        ? "This is the closest spot. Moving it by hand might do better." // COPY
        : "Nothing in this photo is very close. Try another photo."; // COPY

byId("findBestSpotButton").onclick = () => {
  if (!photo) return;
  const bestSpot = findBestSpotInPhoto();
  const startView = { ...view };
  const endScale = cropWindow.size / bestSpot.size;
  const endView = {
    scale: endScale,
    offsetX: cropWindow.left - bestSpot.left * endScale,
    offsetY: cropWindow.top - bestSpot.top * endScale,
  };
  byId("bestSpotMessage").textContent = describeBestSpot(bestSpot.distance);
  if (prefersReducedMotion()) {
    Object.assign(view, endView);
    drawCropArea();
    return;
  }
  const startTime = performance.now();
  (function animate(now) {
    const progress = Math.min(1, (now - startTime) / 450);
    const eased = 1 - (1 - progress) ** 3;
    view.scale =
      startView.scale * Math.pow(endView.scale / startView.scale, eased);
    view.offsetX =
      startView.offsetX + (endView.offsetX - startView.offsetX) * eased;
    view.offsetY =
      startView.offsetY + (endView.offsetY - startView.offsetY) * eased;
    drawCropArea();
    if (progress < 1) requestAnimationFrame(animate);
  })(startTime);
};

// ---------- submit
function renderScaledPhoto() {
  const shrink = Math.min(
    1,
    FULL_PHOTO_MAX_SIDE / Math.max(photo.width, photo.height),
  );
  const canvas = createCanvas(
    Math.round(photo.width * shrink),
    Math.round(photo.height * shrink),
  );
  canvas.getContext("2d").drawImage(photo, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function renderCrop(cropRect) {
  const canvas = createCanvas(CROP_UPLOAD_SIZE, CROP_UPLOAD_SIZE);
  canvas
    .getContext("2d")
    .drawImage(
      photo,
      cropRect.left,
      cropRect.top,
      cropRect.size,
      cropRect.size,
      0,
      0,
      CROP_UPLOAD_SIZE,
      CROP_UPLOAD_SIZE,
    );
  return canvas;
}

byId("submitButton").onclick = async () => {
  if (!matchIsGoodEnough || isSending) return;
  const name = byId("nameInput").value.trim();
  if (!name) {
    byId("uploadError").textContent =
      "Add your name so Nati knows who found it."; // COPY
    byId("nameInput").focus();
    return;
  }
  isSending = true;
  byId("submitButton").disabled = true;
  byId("submitButton").textContent = "Sending…"; // COPY
  byId("uploadError").textContent = "";
  try {
    const cropRect = getCropRectInPhoto();
    await submitPhoto({
      swatchNumber,
      name,
      message: byId("messageInput").value.trim(),
      fullPhotoBlob: await canvasToJpegBlob(renderScaledPhoto(), 0.85),
      cropBlob: await canvasToJpegBlob(renderCrop(cropRect), 0.9),
      // crop box as fractions of the photo: [left, top, width, height]
      cropBox: [
        cropRect.left / photo.width,
        cropRect.top / photo.height,
        cropRect.size / photo.width,
        cropRect.size / photo.height,
      ].map((fraction) => +fraction.toFixed(4)),
    });
    markSwatchSent(swatchNumber);
    saveName(name);
    byId("swatchStatus").textContent = "Done, thank you!"; // COPY
    showStep("doneStep");
  } catch (error) {
    console.error(error);
    byId("uploadError").textContent =
      "Upload didn't go through. Check your connection and try again."; // COPY
  } finally {
    isSending = false;
    byId("submitButton").textContent = "Send it in"; // COPY
    updateSubmitButton();
  }
};

byId("sendAnotherButton").onclick = showSwatch;
