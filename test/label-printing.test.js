import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("label printing rasterizes SVG barcodes for thermal printer compatibility", async () => {
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");
  assert.match(script, /async function rasterizeSerialBarcodes/);
  assert.match(script, /canvas\.toDataURL\("image\/png"\)/);
  assert.match(script, /await rasterizeSerialBarcodes\(labels\)/);
});

test("each selected serial label is embedded into one exact-size PDF page", async () => {
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");
  assert.match(script, /async function rasterizeFullSerialLabel\(label, \{ showName, showSn \}\)/);
  assert.match(script, /async function buildSerialLabelPdf\(labels, \{ width, height, gap, columns, showName, showSn \}\)/);
  assert.match(script, /window\.PDFLib\.PDFDocument\.create\(\)/);
  assert.match(script, /pdfDocument\.addPage\(\[pageWidthPoints, pageHeightPoints\]\)/);
  assert.match(script, /page\.drawImage\(embeddedImage,/);
  assert.match(script, /context\.font = "700 68px Arial, sans-serif"/);
  assert.match(script, /context\.font = "700 76px Consolas, monospace"/);
  assert.match(script, /context\.imageSmoothingEnabled = false/);
  assert.match(script, /const horizontalCalibration = 72/);
  assert.match(script, /const contentCenterX = canvas\.width \/ 2 \+ horizontalCalibration/);
  assert.match(script, /const contentWidth = 1080/);
  assert.match(script, /const barcodeWidth = 1000/);
  assert.match(script, /context\.drawImage\(barcode, contentCenterX - barcodeWidth \/ 2, nameOffset, barcodeWidth, 390\)/);
  assert.match(script, /const tone = luminance < 205 \? 0 : 255/);
  assert.match(script, /context\.putImageData\(imageData, 0, 0\)/);
  assert.match(script, /const printWindow = window\.open\("", "_blank", "popup=yes,width=900,height=700"\)/);
  assert.match(script, /new Blob\(\[pdfBytes\], \{ type: "application\/pdf" \}\)/);
  assert.doesNotMatch(script, /data-serial-label-print-frame/);
});

test("label settings default to product name and use a fresh storage version", async () => {
  const [script, page] = await Promise.all([
    readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8"),
    readFile(new URL("../app/pages/products.js", import.meta.url), "utf8"),
  ]);
  assert.match(page, /type="checkbox" checked data-label-show-name/);
  assert.match(page, /ใช้ Code 128 แบบกระชับ/);
  assert.match(script, /phoneShopLabelSettingsV3/);
  assert.doesNotMatch(script, /phoneShopLabelSettingsV2/);
});
