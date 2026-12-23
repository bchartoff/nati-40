// Site settings. The publishable key is meant to be public: database rules decide what it can do.
export const SUPABASE_URL = "https://xkxdjbyxrwpbxcleetvv.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_kk4wA9YIh5u96_MwYZvd6Q_kVjT_rgx";
export const PHOTO_BUCKET = "photos";

// How strongly each photo is tinted toward its swatch color in the mosaic (0 = none, 1 = solid color).
export const PHOTO_TINT_STRENGTH = 0;

// Squares still waiting for a photo: 0 = blank outline with its number (hides the message),
// up to 1 = full swatch color.
export const EMPTY_SQUARE_FADE = 0;
