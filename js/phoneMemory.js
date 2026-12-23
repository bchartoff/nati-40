// What this phone remembers between visits (localStorage). There are no accounts, so this is how
// the site knows which colors you've sent and what name you used last time.

const SENT_SWATCH_KEY_PREFIX = "nati40-done-";
const SAVED_NAME_KEY = "nati40-name";
const SEEN_RESET_STAMP_KEY = "nati40-reset";

export const hasSentSwatch = (swatchNumber) =>
  Boolean(localStorage.getItem(SENT_SWATCH_KEY_PREFIX + swatchNumber));

export const markSwatchSent = (swatchNumber) =>
  localStorage.setItem(SENT_SWATCH_KEY_PREFIX + swatchNumber, "1");

export function forgetAllSentSwatches() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(SENT_SWATCH_KEY_PREFIX))
    .forEach((key) => localStorage.removeItem(key));
}

export const getSavedName = () => localStorage.getItem(SAVED_NAME_KEY) || "";
export const saveName = (name) => localStorage.setItem(SAVED_NAME_KEY, name);

export const getSeenResetStamp = () =>
  localStorage.getItem(SEEN_RESET_STAMP_KEY);
export const saveSeenResetStamp = (stamp) =>
  localStorage.setItem(SEEN_RESET_STAMP_KEY, stamp);
