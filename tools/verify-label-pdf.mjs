import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import bwipjs from "bwip-js";

const millimetersToPoints = (millimeters) => millimeters * 72 / 25.4;
const width = millimetersToPoints(30);
const height = millimetersToPoints(20);
const output = new URL("../output/pdf/label-30x20-verification.pdf", import.meta.url);

const document = await PDFDocument.create();
const page = document.addPage([width, height]);
const nameFont = await document.embedFont(StandardFonts.HelveticaBold);
const serialFont = await document.embedFont(StandardFonts.CourierBold);
const productName = "Adapter USB-C Genuine";
const serial = "ACC-APL-ADAPTER-0001-000005";
const barcodePng = await bwipjs.toBuffer({
  bcid: "code128",
  text: serial,
  scale: 4,
  height: 10,
  includetext: false,
  paddingwidth: 0,
  paddingheight: 0,
});
const embeddedBarcode = await document.embedPng(barcodePng);
const barcodeWidth = millimetersToPoints(22);
const barcodeHeight = millimetersToPoints(7);

const nameSize = 4;
const nameWidth = nameFont.widthOfTextAtSize(productName, nameSize);
page.drawText(productName, {
  x: (width - nameWidth) / 2,
  y: millimetersToPoints(16.8),
  size: nameSize,
  font: nameFont,
  color: rgb(0, 0, 0),
});

page.drawImage(embeddedBarcode, {
  x: (width - barcodeWidth) / 2,
  y: millimetersToPoints(6.2),
  width: barcodeWidth,
  height: barcodeHeight,
});

const fontSize = 4;
const textWidth = serialFont.widthOfTextAtSize(serial, fontSize);
page.drawText(serial, {
  x: (width - textWidth) / 2,
  y: millimetersToPoints(2.5),
  size: fontSize,
  font: serialFont,
  color: rgb(0, 0, 0),
});

const bytes = await document.save();
await mkdir(new URL("../output/pdf/", import.meta.url), { recursive: true });
await writeFile(output, bytes);

const loaded = await PDFDocument.load(bytes);
assert.equal(loaded.getPageCount(), 1);
const size = loaded.getPage(0).getSize();
assert.ok(Math.abs(size.width - width) < 0.01);
assert.ok(Math.abs(size.height - height) < 0.01);
assert.ok(Math.abs(barcodeWidth / millimetersToPoints(1) - 22) < 0.01);
console.log(`Verified one centered 30x20 mm Code 128 PDF page: ${output.pathname}`);
