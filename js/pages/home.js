// Home page: all 40 colors with live photo counts. Text people see is marked COPY / HUMAN.
import { buildPalette } from "../mosaicDesign.js";
import { fetchPhotoCounts, syncSentMarksWithReset } from "../database.js";
import { hasSentSwatch } from "../phoneMemory.js";
import { byId } from "../dom.js";

const REFRESH_INTERVAL_MS = 30000;
const palette = buildPalette();
let photoCountsBySwatch = null;
let sortOrder = "byNumber"; // "byNumber" | "byFewestPhotos"

const CAMERA_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z"/></svg>';
byId("badgeLegend").innerHTML =
  `<span><i class="sentFromThisPhoneBadge">✓</i>You uploaded a photo</span><span><i class="hasPhotosBadge">${CAMERA_ICON}</i>Someone has uploaded a photo</span>`; // HUMAN
const describePhotoCount = (count) =>
  count == null
    ? ""
    : count === 0
      ? "No photos"
      : count === 1
        ? "1 photo"
        : `${count} photos`; // HUMAN

function renderSwatchTile(swatch) {
  const photoCount = photoCountsBySwatch
    ? photoCountsBySwatch[swatch.number] || 0
    : null;
  const sentFromThisPhone = hasSentSwatch(swatch.number);
  const badge = sentFromThisPhone
    ? `<span class="sentFromThisPhoneBadge${swatch.label === "green" ? " onGreenSwatch" : ""}" aria-hidden="true">✓</span>`
    : photoCount
      ? `<span class="hasPhotosBadge" aria-hidden="true">${CAMERA_ICON}</span>`
      : "";
  return `<a class="swatchTile" href="upload.html?n=${swatch.number}" style="background:${swatch.color};color:${swatch.inkColor}" aria-label="Color ${swatch.number}, ${swatch.label}. ${describePhotoCount(photoCount)}${sentFromThisPhone ? " You sent one." : ""}">${badge}<b>${swatch.number}</b><small>${describePhotoCount(photoCount)}</small></a>`; // HUMAN: "Color 12, yellow." is read aloud by screen readers
}

function render() {
  const swatches = [...palette];
  if (sortOrder === "byFewestPhotos" && photoCountsBySwatch) {
    const countOf = (swatch) => photoCountsBySwatch[swatch.number] || 0;
    swatches.sort((a, b) => countOf(a) - countOf(b) || a.number - b.number);
  }
  byId("swatchGrid").innerHTML = swatches.map(renderSwatchTile).join("");
  if (photoCountsBySwatch) {
    byId("totalPhotosCount").textContent = Object.values(
      photoCountsBySwatch,
    ).reduce((total, count) => total + count, 0);
    const matchedCount = palette.filter(
      (swatch) => photoCountsBySwatch[swatch.number],
    ).length;
    byId("matchedColorsCount").textContent =
      `${matchedCount}/${palette.length}`;
  }
}

async function refreshCounts() {
  await syncSentMarksWithReset(); // an admin reset clears this phone's ✓ marks
  try {
    photoCountsBySwatch = await fetchPhotoCounts();
    byId("countsError").textContent = "";
  } catch (error) {
    console.error(error);
    if (!photoCountsBySwatch) {
      byId("countsError").textContent =
        "Couldn't load the photo counts, but you can still pick a color."; // COPY
    }
  }
  render();
}

function setSortOrder(newSortOrder) {
  sortOrder = newSortOrder;
  byId("sortByNumberButton").setAttribute(
    "aria-pressed",
    newSortOrder === "byNumber",
  );
  byId("sortByFewestButton").setAttribute(
    "aria-pressed",
    newSortOrder === "byFewestPhotos",
  );
  render();
}
byId("sortByNumberButton").onclick = () => setSortOrder("byNumber");
byId("sortByFewestButton").onclick = () => setSortOrder("byFewestPhotos");

render();
refreshCounts();
setInterval(() => {
  if (!document.hidden) refreshCounts(); // keep the totals running
}, REFRESH_INTERVAL_MS);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshCounts();
});
