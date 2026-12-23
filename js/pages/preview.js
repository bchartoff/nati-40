// Preview page: the mosaic design as flat paint-by-numbers, with a legend. Owner tool.
import {
  buildMosaicGrid,
  buildPalette,
  indexSwatchesByNumber,
} from "../mosaicDesign.js";
import { byId } from "../dom.js";

const PREVIEW_CELL_SIZE = 24;
const { columnCount, rowCount, cells } = buildMosaicGrid();
const palette = buildPalette();
const swatchesByNumber = indexSwatchesByNumber(palette);
const cellCountsBySwatch = {};
cells.forEach((swatchNumber) => {
  cellCountsBySwatch[swatchNumber] =
    (cellCountsBySwatch[swatchNumber] || 0) + 1;
});

byId("gridInfo").textContent =
  ` — ${columnCount} × ${rowCount} = ${columnCount * rowCount} cells, ${palette.length} swatches`; // COPY

const previewCanvas = byId("previewCanvas");
previewCanvas.width = columnCount * PREVIEW_CELL_SIZE;
previewCanvas.height = rowCount * PREVIEW_CELL_SIZE;
const context = previewCanvas.getContext("2d");

function drawPreview(showNumbers) {
  for (let row = 0; row < rowCount; row++) {
    for (let column = 0; column < columnCount; column++) {
      const swatchNumber = cells[row * columnCount + column];
      const swatch = swatchesByNumber[swatchNumber];
      const x = column * PREVIEW_CELL_SIZE;
      const y = row * PREVIEW_CELL_SIZE;
      context.fillStyle = swatch.color;
      context.fillRect(x, y, PREVIEW_CELL_SIZE, PREVIEW_CELL_SIZE);
      if (showNumbers) {
        context.fillStyle =
          swatch.inkColor === "#1b1608"
            ? "rgba(0,0,0,.55)"
            : "rgba(255,255,255,.45)";
        context.font = "9px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(
          swatchNumber,
          x + PREVIEW_CELL_SIZE / 2,
          y + PREVIEW_CELL_SIZE / 2,
        );
      }
    }
  }
}
drawPreview(false);
byId("showNumbersCheckbox").onchange = (event) =>
  drawPreview(event.target.checked);

byId("swatchLegend").innerHTML = palette
  .map(
    (swatch) =>
      `<div class="legendItem"><div class="swatchChip" style="background:${swatch.color}"></div><div>#${swatch.number}<br><small>${swatch.color} · ${cellCountsBySwatch[swatch.number] || 0} cells</small></div></div>`, // COPY
  )
  .join("");
