// Thin wrapper around Supabase for uploads, the reveal switch, the photo list and admin actions.
import {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  PHOTO_BUCKET,
} from "./config.js";
import {
  forgetAllSentSwatches,
  getSeenResetStamp,
  saveSeenResetStamp,
} from "./phoneMemory.js";

let supabaseClient = null;
function getSupabaseClient() {
  supabaseClient ||= window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      auth: { persistSession: false },
    },
  );
  return supabaseClient;
}

// Throws the Supabase error if there is one, otherwise returns the data.
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

async function readSetting(columnName) {
  const settings = unwrap(
    await getSupabaseClient()
      .from("settings")
      .select(columnName)
      .eq("id", 1)
      .maybeSingle(),
  );
  return settings?.[columnName];
}

export const getPublicPhotoUrl = (storagePath) =>
  `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${storagePath}`;

export async function isMosaicRevealed() {
  return Boolean(await readSetting("revealed"));
}

// Visible photos, oldest first. Empty before the reveal, by design of the database rules.
export async function listVisiblePhotos() {
  const photos = unwrap(
    await getSupabaseClient()
      .from("photos")
      .select("num,name,message,full_path,crop_path,crop_box,created_at")
      .order("created_at"),
  );
  return photos || [];
}

export async function submitPhoto({
  swatchNumber,
  name,
  message,
  fullPhotoBlob,
  cropBlob,
  cropBox,
}) {
  const client = getSupabaseClient();
  const photoId = crypto.randomUUID();
  const fullPhotoPath = `${photoId}/full.jpg`;
  const cropPath = `${photoId}/crop.jpg`;
  for (const [storagePath, blob] of [
    [fullPhotoPath, fullPhotoBlob],
    [cropPath, cropBlob],
  ]) {
    unwrap(
      await client.storage.from(PHOTO_BUCKET).upload(storagePath, blob, {
        contentType: "image/jpeg",
        upsert: false,
      }),
    );
  }
  unwrap(
    await client.from("photos").insert({
      num: swatchNumber,
      person: null,
      name,
      message: message || null,
      full_path: fullPhotoPath,
      crop_path: cropPath,
      crop_box: cropBox,
    }),
  );
}

// How many photos each color has: { 12: 3, 35: 1, ... }. Counts only, so it works before the reveal.
export async function fetchPhotoCounts() {
  const rows = unwrap(await getSupabaseClient().rpc("photo_counts"));
  return Object.fromEntries((rows || []).map((row) => [row.num, row.photos]));
}

// The admin reset stamps settings.reset_at. When this phone sees a new stamp, it forgets which
// colors it sent. Returns true if marks were cleared. Quietly does nothing if the column is missing.
export async function syncSentMarksWithReset() {
  try {
    const resetStamp = await readSetting("reset_at");
    if (!resetStamp) return false;
    const stamp = String(resetStamp);
    const seenStamp = getSeenResetStamp();
    if (seenStamp === stamp) return false;
    saveSeenResetStamp(stamp);
    if (seenStamp === null) return false; // first visit: nothing of ours to clear
    forgetAllSentSwatches();
    return true;
  } catch {
    return false;
  }
}

// ---------- admin (the password is checked inside the database)
async function callAdminFunction(functionName, parameters) {
  return unwrap(await getSupabaseClient().rpc(functionName, parameters));
}
export const fetchAdminStatus = (password) =>
  callAdminFunction("admin_status", { pass: password });
export const setMosaicRevealed = (password, revealed) =>
  callAdminFunction("admin_set_revealed", { pass: password, value: revealed });
export const setPhotoHidden = (password, photoId, hidden) =>
  callAdminFunction("admin_set_hidden", {
    pass: password,
    photo_id: photoId,
    value: hidden,
  });
export const resetAllSubmissions = (password) =>
  callAdminFunction("admin_reset", { pass: password });
