// Admin page: reveal or hide the mosaic, watch progress, hide submissions, reset.
// The password is checked inside the database. Text people see is marked COPY.
import { buildPalette, indexSwatchesByNumber } from "../mosaicDesign.js";
import {
  getPublicPhotoUrl,
  fetchAdminStatus,
  setMosaicRevealed,
  setPhotoHidden,
  resetAllSubmissions,
} from "../database.js";
import { byId, escapeHtml } from "../dom.js";

const PASSWORD_SESSION_KEY = "nati40-admin";
const palette = buildPalette();
const swatchesByNumber = indexSwatchesByNumber(palette);
let password = sessionStorage.getItem(PASSWORD_SESSION_KEY) || "";
let adminStatus = null; // { revealed, photos: [...] }

async function loadStatus() {
  adminStatus = await fetchAdminStatus(password);
  render();
}

async function unlock() {
  password = byId("passwordInput").value || password;
  byId("loginMessage").textContent = "";
  byId("unlockButton").disabled = true;
  try {
    await loadStatus();
    sessionStorage.setItem(PASSWORD_SESSION_KEY, password);
    byId("loginCard").classList.add("isHidden");
    byId("adminPanel").classList.remove("isHidden");
  } catch (error) {
    byId("loginMessage").textContent = /wrong password/.test(error.message)
      ? "That password didn't work." // COPY
      : "Couldn't reach the database. Check your connection."; // COPY
    byId("loginMessage").classList.add("isError");
    sessionStorage.removeItem(PASSWORD_SESSION_KEY);
  } finally {
    byId("unlockButton").disabled = false;
  }
}
byId("unlockButton").onclick = unlock;
byId("passwordInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") unlock();
});
if (password) unlock();

const formatSubmittedAt = (timestamp) =>
  new Date(timestamp).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function renderSwatchTile(swatch, photoCountsBySwatch) {
  const photoCount = photoCountsBySwatch[swatch.number];
  return `<div class="swatchTile ${photoCount ? "" : "isMissing"}" style="background:${swatch.color};color:${swatch.inkColor}" title="#${swatch.number}: ${photoCount || 0} photos">${swatch.number}${photoCount > 1 ? `<span class="photoCountBadge">${photoCount}</span>` : ""}</div>`; // COPY
}

function renderSubmission(photo) {
  const swatchColor = swatchesByNumber[photo.num]?.color || "#555";
  return `
    <li class="${photo.hidden ? "isHiddenSubmission" : ""}" style="--swatchColor:${swatchColor}">
      <a href="${getPublicPhotoUrl(photo.full_path)}" target="_blank" rel="noopener"><img src="${getPublicPhotoUrl(photo.crop_path)}" alt="Crop for swatch ${photo.num}" loading="lazy"></a> <!-- COPY -->
      <div class="submitter"><b>${escapeHtml(photo.name)}</b><small>#${photo.num} · ${formatSubmittedAt(photo.created_at)}${photo.hidden ? " · hidden" : ""}</small>${photo.message ? `<q>${escapeHtml(photo.message)}</q>` : ""}</div> <!-- COPY -->
      <button type="button" data-photo-id="${photo.id}" data-hide="${!photo.hidden}">${photo.hidden ? "Show" : "Hide"}</button> <!-- COPY -->
    </li>`;
}

function render() {
  const revealed = adminStatus.revealed;
  byId("revealDot").classList.toggle("isOn", revealed);
  byId("revealStateText").textContent = revealed ? "Revealed" : "Hidden"; // COPY
  byId("revealStateHelp").textContent = revealed
    ? "Everyone with the link can see the mosaic." // COPY
    : "Guests can upload but can't see the mosaic."; // COPY
  byId("toggleRevealButton").textContent = revealed
    ? "Hide it again"
    : "Reveal the mosaic"; // COPY
  byId("toggleRevealButton").className = revealed
    ? "button ghostButton"
    : "button";

  const visiblePhotos = adminStatus.photos.filter((photo) => !photo.hidden);
  const photoCountsBySwatch = {};
  visiblePhotos.forEach((photo) => {
    photoCountsBySwatch[photo.num] = (photoCountsBySwatch[photo.num] || 0) + 1;
  });
  byId("photoCount").textContent = visiblePhotos.length;
  byId("peopleCount").textContent = new Set(
    visiblePhotos.map((photo) => photo.name.trim().toLowerCase()),
  ).size;
  byId("coveredSwatchCount").textContent =
    `${Object.keys(photoCountsBySwatch).length}/${palette.length}`;
  byId("swatchGrid").innerHTML = palette
    .map((swatch) => renderSwatchTile(swatch, photoCountsBySwatch))
    .join("");

  byId("noSubmissionsMessage").classList.toggle(
    "isHidden",
    adminStatus.photos.length > 0,
  );
  byId("submissionList").innerHTML = [...adminStatus.photos]
    .reverse()
    .map(renderSubmission)
    .join("");
  byId("submissionList")
    .querySelectorAll("button")
    .forEach((button) => {
      button.onclick = () =>
        runAction(() =>
          setPhotoHidden(
            password,
            button.dataset.photoId,
            button.dataset.hide === "true",
          ),
        );
    });
}

// Run an admin action, reload, and show a message (or an error).
async function runAction(action, successMessage) {
  const panelMessage = byId("panelMessage");
  panelMessage.textContent = "";
  panelMessage.classList.remove("isError");
  try {
    await action();
    await loadStatus();
    if (successMessage) panelMessage.textContent = successMessage;
  } catch (error) {
    console.error(error);
    panelMessage.textContent = "That didn't work. Try again."; // COPY
    panelMessage.classList.add("isError");
  }
}

byId("toggleRevealButton").onclick = () => {
  const willReveal = !adminStatus.revealed;
  if (willReveal && !confirm("Reveal the mosaic to everyone with the link?"))
    return; // COPY
  runAction(
    () => setMosaicRevealed(password, willReveal),
    willReveal ? "The mosaic is live!" : "The mosaic is hidden again.", // COPY
  );
};
byId("refreshButton").onclick = () => runAction(async () => {}, "Up to date."); // COPY
byId("resetConfirmInput").addEventListener("input", (event) => {
  byId("resetButton").disabled =
    event.target.value.trim().toUpperCase() !== "RESET";
});
byId("resetButton").onclick = () =>
  runAction(async () => {
    await resetAllSubmissions(password);
    byId("resetConfirmInput").value = "";
    byId("resetButton").disabled = true;
  }, "All submissions deleted and the mosaic is hidden."); // COPY
