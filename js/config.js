// Site settings. The publishable key is meant to be public: database rules decide what it can do.
export const SUPABASE_URL = "https://xkxdjbyxrwpbxcleetvv.supabase.co";
export const SUPABASE_KEY = "sb_publishable_kk4wA9YIh5u96_MwYZvd6Q_kVjT_rgx";
export const BUCKET = "photos";

// How strongly each photo is tinted toward its swatch color in the mosaic (0 = none, 1 = solid color).
export const TINT = 0;

// COPY: each person's name below appears on their upload page ("Hi Sue! Your mission").
// Who hunts which swatch. Each person's link is  …/?p=<code>
// One person can have several numbers, and several people can share one.
// Anyone can also use  …/?n=<number>  for a single swatch.
export const PEOPLE = {
  // sue:   { name: "Sue",   nums: [1] },
  // ben:   { name: "Ben",   nums: [12, 31] },
  // janet: { name: "Janet", nums: [12] },
};

// Squares still waiting for a photo: 0 = blank outline with its number (hides the message), up to 1 = full swatch color.
export const EMPTY_FADE = 0;
