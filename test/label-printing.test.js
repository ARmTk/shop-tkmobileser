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
  assert.match(script, /const page = pdfDocument\.addPage\(\[pageWidthPoints, pageHeightPoints\]\)/);
  assert.doesNotMatch(script, /page\.setRotation/);
  assert.doesNotMatch(script, /rotateForImac|PDFLib\.degrees\(90\)/);
  assert.match(script, /x: 0,\s+y: 0,\s+width: pageWidthPoints,\s+height: pageHeightPoints/);
  assert.match(script, /page\.drawImage\(embeddedImage,/);
  assert.match(script, /const nameFontSize = isImac \? 80 : 68/);
  assert.match(script, /const serialFontSize = isImac \? 88 : 76/);
  assert.match(script, /context\.font = `700 \$\{nameFontSize\}px Arial, sans-serif`/);
  assert.match(script, /context\.font = `700 \$\{serialFontSize\}px Consolas, monospace`/);
  assert.match(script, /context\.imageSmoothingEnabled = false/);
  assert.match(script, /const horizontalCalibration = printerProfile === "4barcode" \? 72 : 0/);
  assert.match(script, /const contentCenterX = canvas\.width \/ 2 \+ horizontalCalibration/);
  assert.match(script, /const contentWidth = isImac \? 1180 : 1080/);
  assert.match(script, /const barcodeWidth = isImac \? 1080 : 1000/);
  assert.match(script, /const barcodeHeight = isImac \? \(showName \? 270 : 330\) : 390/);
  assert.match(script, /const nameOffset = isImac \? \(showName \? 177 : 127\)/);
  assert.match(script, /const nameCenterY = isImac \? 92 : 64/);
  assert.match(script, /const serialCenterY = isImac \? 542 : 682/);
  assert.match(script, /const imacVerticalOffset = isImac \? 53 : 0/);
  assert.match(script, /context\.fillText\(productName, contentCenterX, nameCenterY \+ imacVerticalOffset, contentWidth\)/);
  assert.match(script, /context\.drawImage\(barcode, contentCenterX - barcodeWidth \/ 2, nameOffset \+ imacVerticalOffset, barcodeWidth, barcodeHeight\)/);
  assert.match(script, /context\.fillText\(serialCode, contentCenterX, serialCenterY \+ imacVerticalOffset, contentWidth\)/);
  assert.match(script, /const tone = luminance < 205 \? 0 : 255/);
  assert.match(script, /context\.putImageData\(imageData, 0, 0\)/);
  assert.match(script, /const printWindow = window\.open\("", "_blank", "popup=yes,width=900,height=700"\)/);
  assert.match(script, /new Blob\(\[pdfBytes\], \{ type: "application\/pdf" \}\)/);
  assert.doesNotMatch(script, /data-serial-label-print-frame/);
});

test("iMac printing downloads one validated Raw TSPL batch", async () => {
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");
  assert.match(script, /async function packImacTsplBitmap\(imageData\)/);
  assert.match(script, /canvas\.width = 240/);
  assert.match(script, /canvas\.height = 160/);
  assert.match(script, /new Uint8Array\(30 \* 160\)/);
  assert.match(script, /luminance >= 128/);
  assert.match(script, /SIZE 30 mm,20 mm/);
  assert.match(script, /GAP 2 mm,0 mm/);
  assert.match(script, /DENSITY 9/);
  const sizeLine = script.split("\n").find((line) => line.includes('"SIZE 30 mm'));
  const slash = String.fromCharCode(92);
  assert.equal(sizeLine, '    "SIZE 30 mm,20 mm' + slash + 'r' + slash + 'n"');
  assert.equal(sizeLine.includes(slash + slash + 'r'), false);
  assert.match(script, /BITMAP 0,0,30,160,0,/);
  assert.match(script, /PRINT 1,1/);
  assert.doesNotMatch(script, /ส่งงานพิมพ์ Raw/);
  assert.match(script, /TK-Labels-\$\{timestamp\}-\$\{count\}\.tspl/);
  assert.match(script, /if \(printerProfile === "imac"\) \{/);
  assert.match(script, /await printImacSerialLabels\(printWindow, labels, \{ width, height, showName, showSn \}\)/);
  assert.doesNotMatch(script, /@page \{ size: \$\{width\}mm \$\{height\}mm/);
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

test("iMac Raw TSPL printing uses a new browser asset version", async () => {
  const [layout, loader] = await Promise.all([
    readFile(new URL("../app/views/layout.js", import.meta.url), "utf8"),
    readFile(new URL("../app/public/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /app\.js\?v=20260805-imac-tspl-raw-v20c/);
  assert.match(loader, /common\.js\?v=20260805-imac-tspl-raw-v20c/);
});
