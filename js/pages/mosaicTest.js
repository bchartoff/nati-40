// Test view: the full mosaic filled with placeholder photos, no Supabase needed.
// mosaic-test.html fills all 40 swatches; mosaic-test.html?n=12 fills only 12.
// Runs as a plain (non-module) script so it redirects right away.
(function redirectToDemoMosaic() {
  const swatchCount = new URLSearchParams(location.search).get("n") || "40";
  // SHOW_FLAT_COLORS: true shows each square as its exact swatch color (for design);
  // false shows textured placeholder photos.
  const SHOW_FLAT_COLORS = true;
  location.replace(
    "mosaic.html?demo=" +
      encodeURIComponent(swatchCount) +
      (SHOW_FLAT_COLORS ? "&flat" : ""),
  );
})();
