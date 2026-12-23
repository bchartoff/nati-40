// Mosaic page: the finished mosaic (hidden until the reveal), a tiled gold page background made of
// the same photos, pinch/zoom, and a sheet showing one photo. Text people see is marked COPY.
import {
  buildMosaicGrid,
  buildPalette,
  indexSwatchesByNumber,
  goldSwatchForHeight,
} from "../mosaicDesign.js";
import { PHOTO_TINT_STRENGTH, EMPTY_SQUARE_FADE } from "../config.js";
import { buildDemoPhotos } from "../demoPhotos.js";
import { PanPinchTracker } from "../panPinchTracker.js";
import {
  byId,
  cappedDevicePixelRatio,
  prefersReducedMotion,
  snapToDevicePixel,
} from "../dom.js";

const MAX_ZOOM = 12;
const BUTTON_ZOOM_STEP = 1.8;
const DOUBLE_TAP_ZOOM = 2.2;
const DOUBLE_TAP_WINDOW_MS = 280;
const REVEAL_DURATION_MS = 1800;
const BACKGROUND_BAND_COUNT = 32; // exactly one band per gold: the screen is split into 32 equal rows of square tiles
const EMPTY_SQUARE_COLOR = "#100e0b";
const SAMPLE_RING_MINIMUM_SIZE = 16; // keep tiny crops visible

const { columnCount, rowCount, cells } = buildMosaicGrid();
const palette = buildPalette();
const swatchesByNumber = indexSwatchesByNumber(palette);

const mosaicFrame = byId("mosaicFrame");
const mosaicCanvas = byId("mosaicCanvas");
const mosaicContext = mosaicCanvas.getContext("2d");
const backgroundCanvas = byId("backgroundCanvas");
const backgroundContext = backgroundCanvas.getContext("2d");
const isVeiled = () => !byId("surpriseVeil").hidden;

// ---------- photos: real ones after the reveal; ?demo shows placeholders
let photos = [];
let photosBySwatch = {};
let photoForCell = new Array(cells.length);

function setPhotos(photoList) {
  photos = photoList;
  photosBySwatch = {};
  photoList.forEach((photo) =>
    (photosBySwatch[photo.swatchNumber] ||= []).push(photo),
  );
  // spread each color's photos over its cells in turn
  const cellsSeenPerSwatch = {};
  photoForCell = Array.from(cells, (swatchNumber) => {
    const swatchPhotos = photosBySwatch[swatchNumber];
    if (!swatchPhotos) return null;
    cellsSeenPerSwatch[swatchNumber] =
      (cellsSeenPerSwatch[swatchNumber] || 0) + 1;
    return swatchPhotos[cellsSeenPerSwatch[swatchNumber] % swatchPhotos.length];
  });
  byId("photoCount").textContent = photoList.length;
  byId("peopleCount").textContent = new Set(
    photoList.map((photo) => photo.name.trim().toLowerCase()),
  ).size;
}

async function loadRealPhotos() {
  const { isMosaicRevealed, listVisiblePhotos, getPublicPhotoUrl } =
    await import("../database.js");
  if (!(await isMosaicRevealed())) return "hidden";
  const rows = await listVisiblePhotos();
  setPhotos(
    rows.map((row) => {
      const cropImage = new Image();
      cropImage.crossOrigin = "anonymous";
      cropImage.decoding = "async";
      cropImage.onload = () => {
        drawMosaic();
        drawBackground();
      };
      cropImage.src = getPublicPhotoUrl(row.crop_path);
      return {
        swatchNumber: row.num,
        name: row.name,
        message: row.message || "",
        cropImage,
        cropUrl: getPublicPhotoUrl(row.crop_path),
        fullPhotoUrl: getPublicPhotoUrl(row.full_path),
        cropBox: row.crop_box || [0, 0, 0, 0],
      };
    }),
  );
  return "ok";
}

const isImageReady = (image) =>
  image && (image.tagName !== "IMG" || (image.complete && image.naturalWidth));

// Photos fill in during the reveal along the flag's diagonal: each diagonal gets a scattered start.
let revealProgress = 0; // 0 .. 1
const isRevealedYet = (column, row, scatter) =>
  (((((column - row) * scatter) % 100) + 100) % 100) / 100 < revealProgress;

function playReveal() {
  if (prefersReducedMotion()) {
    revealProgress = 1;
    drawMosaic();
    drawBackground();
    return;
  }
  const startTime = performance.now();
  (function animate(now) {
    revealProgress = Math.min(1, (now - startTime) / REVEAL_DURATION_MS);
    drawMosaic();
    drawBackground();
    if (revealProgress < 1) requestAnimationFrame(animate);
  })(startTime);
}

// ---------- the mosaic canvas, with pan / pinch zoom
let frameWidth = 0;
let frameHeight = 0;
let pixelRatio = 1;
const view = { scale: 1, offsetX: 0, offsetY: 0 }; // offsets in CSS pixels

// Largest box with the mosaic's shape that fits between the top of the screen and the controls.
function fitFrame() {
  const stagePadding =
    parseFloat(getComputedStyle(byId("mosaicStage")).paddingTop) || 0;
  const reservedHeight =
    stagePadding + document.querySelector(".footnoteBar").offsetHeight;
  const controls = byId("mosaicControls");
  const sideMargin = Math.max(28, innerWidth * 0.07); // leave a strip of the gold background showing on each side
  const availableWidth = Math.min(innerWidth - sideMargin * 2, 900);
  const availableHeight =
    innerHeight - reservedHeight - controls.offsetHeight - 8;
  const width = Math.min(
    availableWidth,
    (availableHeight * columnCount) / rowCount,
  );
  mosaicFrame.style.width = Math.floor(width) + "px";
  mosaicFrame.style.height =
    Math.floor((width * rowCount) / columnCount) + "px";
  controls.style.maxWidth = Math.floor(width) + 40 + "px"; // controls line up with the mosaic's edges
}

function handleResize() {
  fitFrame();
  const bounds = mosaicFrame.getBoundingClientRect();
  pixelRatio = cappedDevicePixelRatio();
  frameWidth = bounds.width;
  frameHeight = bounds.height;
  mosaicCanvas.width = frameWidth * pixelRatio;
  mosaicCanvas.height = frameHeight * pixelRatio;
  keepViewInBounds();
  drawMosaic();
  sizeBackground();
  drawBackground();
}

const cellSize = () => (frameWidth / columnCount) * view.scale;

function keepViewInBounds() {
  view.scale = Math.min(MAX_ZOOM, Math.max(1, view.scale));
  view.offsetX = Math.min(
    0,
    Math.max(frameWidth - frameWidth * view.scale, view.offsetX),
  );
  view.offsetY = Math.min(
    0,
    Math.max(frameHeight - frameHeight * view.scale, view.offsetY),
  );
}

// A square still waiting for a photo: dark, with its outline and number once it's big enough.
function drawEmptySquare(
  context,
  swatchNumber,
  x,
  y,
  side,
  { outlineColor, numberFontSize },
) {
  context.fillStyle = EMPTY_SQUARE_COLOR;
  context.fillRect(x, y, side, side);
  if (EMPTY_SQUARE_FADE > 0) {
    context.globalAlpha = EMPTY_SQUARE_FADE;
    context.fillStyle = swatchesByNumber[swatchNumber].color;
    context.fillRect(x, y, side, side);
    context.globalAlpha = 1;
  }
  if (outlineColor) {
    context.strokeStyle = outlineColor;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, side - 1, side - 1);
  }
  if (numberFontSize) {
    context.fillStyle = "rgba(255,255,255,.45)";
    context.font = `${numberFontSize}px Inter, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(swatchNumber, x + side / 2, y + side / 2);
  }
}

function drawMosaic() {
  const context = mosaicContext;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.fillStyle = "#000";
  context.fillRect(0, 0, frameWidth, frameHeight);
  const size = cellSize();
  const snap = (value) => snapToDevicePixel(value, pixelRatio);
  // only the cells on screen
  const firstColumn = Math.max(0, Math.floor(-view.offsetX / size));
  const firstRow = Math.max(0, Math.floor(-view.offsetY / size));
  const lastColumn = Math.min(
    columnCount,
    Math.ceil((frameWidth - view.offsetX) / size),
  );
  const lastRow = Math.min(
    rowCount,
    Math.ceil((frameHeight - view.offsetY) / size),
  );
  for (let row = firstRow; row < lastRow; row++) {
    for (let column = firstColumn; column < lastColumn; column++) {
      const cellIndex = row * columnCount + column;
      const swatchNumber = cells[cellIndex];
      const photo = photoForCell[cellIndex];
      const x = snap(view.offsetX + column * size);
      const y = snap(view.offsetY + row * size);
      const width = snap(view.offsetX + (column + 1) * size) - x;
      const height = snap(view.offsetY + (row + 1) * size) - y;
      if (
        photo &&
        isImageReady(photo.cropImage) &&
        isRevealedYet(column, row, 37)
      ) {
        context.drawImage(photo.cropImage, x, y, width, height);
        if (PHOTO_TINT_STRENGTH) {
          context.globalAlpha = PHOTO_TINT_STRENGTH;
          context.fillStyle = swatchesByNumber[swatchNumber].color;
          context.fillRect(x, y, width, height);
          context.globalAlpha = 1;
        }
      } else {
        drawEmptySquare(context, swatchNumber, x, y, Math.min(width, height), {
          outlineColor: size > 5 ? "#2b261c" : null,
          numberFontSize: size > 16 ? Math.round(size * 0.32) : 0,
        });
      }
    }
  }
}

// Zoom around a point, keeping the zoom between 1x and MAX_ZOOM.
function zoomAroundPoint(pointX, pointY, zoomFactor) {
  const newScale = Math.min(MAX_ZOOM, Math.max(1, view.scale * zoomFactor));
  const appliedFactor = newScale / view.scale;
  view.offsetX = pointX - (pointX - view.offsetX) * appliedFactor;
  view.offsetY = pointY - (pointY - view.offsetY) * appliedFactor;
  view.scale = newScale;
}

function zoomAndRedraw(
  zoomFactor,
  pointX = frameWidth / 2,
  pointY = frameHeight / 2,
) {
  zoomAroundPoint(pointX, pointY, zoomFactor);
  keepViewInBounds();
  drawMosaic();
}

// One tap opens the photo in that square; a quick second tap zooms in instead.
let lastTapTime = 0;
function handleMosaicTap(event) {
  const bounds = mosaicFrame.getBoundingClientRect();
  const tapX = event.clientX - bounds.left;
  const tapY = event.clientY - bounds.top;
  const tapTime = Date.now();
  if (tapTime - lastTapTime < DOUBLE_TAP_WINDOW_MS) {
    zoomAndRedraw(DOUBLE_TAP_ZOOM, tapX, tapY);
    lastTapTime = 0;
    return;
  }
  lastTapTime = tapTime;
  setTimeout(() => {
    if (lastTapTime !== tapTime) return; // it became a double tap
    const size = cellSize();
    const column = Math.floor((tapX - view.offsetX) / size);
    const row = Math.floor((tapY - view.offsetY) / size);
    const photo = photoForCell[row * columnCount + column];
    if (photo && !isVeiled()) openPhotoSheet(photo);
  }, DOUBLE_TAP_WINDOW_MS + 10);
}

new PanPinchTracker(mosaicFrame, {
  onGesture({ centerX, centerY, zoomFactor, panX, panY }) {
    zoomAroundPoint(centerX, centerY, zoomFactor);
    view.offsetX += panX;
    view.offsetY += panY;
    keepViewInBounds();
    drawMosaic();
  },
  onTap: handleMosaicTap,
});
byId("zoomInButton").onclick = () => zoomAndRedraw(BUTTON_ZOOM_STEP);
byId("zoomOutButton").onclick = () => zoomAndRedraw(1 / BUTTON_ZOOM_STEP);

// ---------- page background: tiles of the golds, light at the top to deep at the bottom
let backgroundTileSize = 22;
let backgroundColumnCount = 0;
let backgroundRowCount = BACKGROUND_BAND_COUNT;

// The 32 bands fill the screen above the footer bar; the last one ends right at its top edge.
function sizeBackground() {
  backgroundCanvas.width = innerWidth * pixelRatio;
  backgroundCanvas.height = innerHeight * pixelRatio;
  const heightAboveFooter =
    innerHeight - (document.querySelector(".footnoteBar")?.offsetHeight || 0);
  backgroundTileSize = heightAboveFooter / BACKGROUND_BAND_COUNT;
  backgroundRowCount = Math.ceil(innerHeight / backgroundTileSize);
  backgroundColumnCount = Math.ceil(innerWidth / backgroundTileSize);
}

function getBackgroundTile(column, row) {
  const swatchNumber = goldSwatchForHeight((row + 0.5) / BACKGROUND_BAND_COUNT);
  const swatchPhotos = photosBySwatch[swatchNumber];
  const photo = swatchPhotos
    ? swatchPhotos[(column * 7 + row * 3) % swatchPhotos.length]
    : null;
  return { swatchNumber, photo };
}

function drawBackground() {
  const context = backgroundContext;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.fillStyle = "#0b0a08";
  context.fillRect(0, 0, innerWidth, innerHeight);
  const snap = (value) => snapToDevicePixel(value, pixelRatio);
  const veiled = isVeiled();
  for (let row = 0; row < backgroundRowCount; row++) {
    for (let column = 0; column < backgroundColumnCount; column++) {
      const { swatchNumber, photo } = getBackgroundTile(column, row);
      const x = snap(column * backgroundTileSize);
      const y = snap(row * backgroundTileSize);
      const width = snap((column + 1) * backgroundTileSize) - x;
      const height = snap((row + 1) * backgroundTileSize) - y;
      if (
        !veiled &&
        photo &&
        isImageReady(photo.cropImage) &&
        isRevealedYet(column, row, 41)
      ) {
        context.fillStyle = swatchesByNumber[swatchNumber].color; // swatch color underneath hides any edge blending
        context.fillRect(x, y, width, height);
        context.drawImage(photo.cropImage, x, y, width, height);
      } else {
        drawEmptySquare(context, swatchNumber, x, y, backgroundTileSize - 1, {
          outlineColor: "#221e16",
          numberFontSize: 0,
        });
      }
    }
  }
}

// tap a background tile to see its photo
backgroundCanvas.addEventListener("click", (event) => {
  if (isVeiled()) return;
  const { photo } = getBackgroundTile(
    Math.floor(event.clientX / backgroundTileSize),
    Math.floor(event.clientY / backgroundTileSize),
  );
  if (photo) openPhotoSheet(photo);
});

// ---------- the photo sheet
let openPhotoIndex = -1;
let sampleRingPhoto = null;

// The photo is letterboxed inside a 4:3 box, so place the ring over where the image actually sits
// (cropBox is a fraction of the image's width and height). Hidden until the image size is known.
function placeSampleRing(photo) {
  const ring = byId("sampleRing");
  const photoBox = byId("sheetPhoto");
  sampleRingPhoto = photo;
  ring.style.display = "none";
  const image = new Image();
  image.onload = () => {
    if (sampleRingPhoto !== photo) return;
    const boxWidth = photoBox.clientWidth;
    const boxHeight = photoBox.clientHeight;
    const fit = Math.min(
      boxWidth / image.naturalWidth,
      boxHeight / image.naturalHeight,
    );
    const shownWidth = image.naturalWidth * fit;
    const shownHeight = image.naturalHeight * fit;
    const shownLeft = (boxWidth - shownWidth) / 2;
    const shownTop = (boxHeight - shownHeight) / 2;
    const [cropLeft, cropTop, cropWidth, cropHeight] = photo.cropBox;
    let ringWidth = cropWidth * shownWidth;
    let ringHeight = cropHeight * shownHeight;
    let ringLeft = shownLeft + cropLeft * shownWidth;
    let ringTop = shownTop + cropTop * shownHeight;
    if (ringWidth < SAMPLE_RING_MINIMUM_SIZE) {
      ringLeft -= (SAMPLE_RING_MINIMUM_SIZE - ringWidth) / 2;
      ringWidth = SAMPLE_RING_MINIMUM_SIZE;
    }
    if (ringHeight < SAMPLE_RING_MINIMUM_SIZE) {
      ringTop -= (SAMPLE_RING_MINIMUM_SIZE - ringHeight) / 2;
      ringHeight = SAMPLE_RING_MINIMUM_SIZE;
    }
    Object.assign(ring.style, {
      display: "",
      left: ringLeft + "px",
      top: ringTop + "px",
      width: ringWidth + "px",
      height: ringHeight + "px",
    });
  };
  image.src = photo.fullPhotoUrl;
}

const isSheetOpen = () => document.body.classList.contains("isSheetOpen");

function openPhotoSheet(photo) {
  openPhotoIndex = photos.indexOf(photo);
  const swatch = swatchesByNumber[photo.swatchNumber];
  byId("sheetPhoto").style.backgroundImage = `url("${photo.fullPhotoUrl}")`;
  placeSampleRing(photo);
  const sheetCrop = byId("sheetCrop");
  sheetCrop.style.backgroundImage = `url("${photo.cropUrl}")`;
  sheetCrop.style.setProperty("--swatchColor", swatch.color);
  byId("sheetName").textContent = photo.name;
  const sheetMessage = byId("sheetMessage");
  sheetMessage.textContent = photo.message || "";
  sheetMessage.hidden = !photo.message;
  byId("sheetSwatchLabel").innerHTML =
    `<span class="swatchChip" style="background:${swatch.color}"></span>Swatch #${photo.swatchNumber}`; // COPY
  document.body.classList.add("isSheetOpen");
  byId("closeSheetButton").focus();
}

const closePhotoSheet = () => document.body.classList.remove("isSheetOpen");
const showPhotoAtOffset = (step) =>
  openPhotoSheet(
    photos[(openPhotoIndex + step + photos.length) % photos.length],
  );

byId("closeSheetButton").onclick = closePhotoSheet;
byId("sheetScrim").onclick = closePhotoSheet;
byId("nextPhotoButton").onclick = () => showPhotoAtOffset(1);
byId("previousPhotoButton").onclick = () => showPhotoAtOffset(-1);
addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePhotoSheet();
});
addEventListener("resize", () => {
  if (sampleRingPhoto && isSheetOpen()) placeSampleRing(sampleRingPhoto);
});

// ---------- start
addEventListener("resize", handleResize);
handleResize();

function showVeil(message) {
  if (message) byId("surpriseVeilMessage").textContent = message;
  byId("surpriseVeil").hidden = false;
}

(async () => {
  const query = new URLSearchParams(location.search);
  if (query.has("demo")) {
    byId("footnoteText").textContent =
      "Test mode · placeholder photos · tap any square"; // COPY
    setPhotos(
      buildDemoPhotos(
        palette,
        parseInt(query.get("demo"), 10),
        query.has("flat"),
      ),
    );
    playReveal();
    return;
  }
  try {
    const loadResult = await loadRealPhotos();
    if (loadResult === "hidden") {
      showVeil();
      drawMosaic();
      return;
    }
    if (!photos.length) showVeil("No photos yet."); // COPY
    playReveal();
  } catch (error) {
    console.error(error);
    showVeil("Couldn’t load the mosaic. Try refreshing."); // COPY
  }
})();
