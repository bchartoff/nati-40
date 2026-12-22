// Thin wrapper around Supabase for uploads, the reveal switch and the photo list.
import { SUPABASE_URL, SUPABASE_KEY, BUCKET } from "./config.js";

const client = () => (window.__sb ||= window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }));

export const publicUrl = (path) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;

export async function isRevealed() {
  const { data, error } = await client().from("settings").select("revealed").eq("id", 1).maybeSingle();
  if (error) throw error;
  return !!data?.revealed;
}

// Returns visible photos (empty before the reveal, by design of the database rules).
export async function listPhotos() {
  const { data, error } = await client().from("photos").select("num,name,message,full_path,crop_path,crop_box,created_at").order("created_at");
  if (error) throw error;
  return data || [];
}

export async function submitPhoto({ num, person, name, message, fullBlob, cropBlob, cropBox }) {
  const id = crypto.randomUUID(), sb = client();
  const full_path = `${id}/full.jpg`, crop_path = `${id}/crop.jpg`;
  for (const [path, blob] of [[full_path, fullBlob], [crop_path, cropBlob]]) {
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (error) throw error;
  }
  const { error } = await sb.from("photos").insert({ num, person: person || null, name, message: message || null, full_path, crop_path, crop_box: cropBox });
  if (error) throw error;
}

// How many photos each color has: { 12: 3, 35: 1, ... }. Counts only, so it works before the reveal.
export async function photoCounts() {
  const { data, error } = await client().rpc("photo_counts");
  if (error) throw error;
  return Object.fromEntries((data || []).map(r => [r.num, r.photos]));
}

// ---- admin (password checked inside the database)
async function rpc(fn, args) {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw error;
  return data;
}
export const adminStatus = (pass) => rpc("admin_status", { pass });
export const adminSetRevealed = (pass, value) => rpc("admin_set_revealed", { pass, value });
export const adminSetHidden = (pass, photo_id, value) => rpc("admin_set_hidden", { pass, photo_id, value });
export const adminReset = (pass) => rpc("admin_reset", { pass });
