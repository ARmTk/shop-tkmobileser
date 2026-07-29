import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("serial label template avoids repeating the SKU beneath the serial barcode", async () => {
  const template = await readFile(new URL("../app/pages/products.js", import.meta.url), "utf8");
  assert.doesNotMatch(template, /label-product-sku/);
  assert.doesNotMatch(template, /data-label-show-sku/);
  assert.match(template, /label-serial-code/);
  assert.match(template, /30 x 20 มม\. · แนวนอน/);
  assert.match(template, /value="30" data-label-width/);
  assert.match(template, /value="20" data-label-height/);
  assert.match(template, /LABEL WORKSPACE/);
  assert.match(template, /พิมพ์ฉลาก/);
  assert.match(template, /data-open-label-settings/);
  assert.match(template, /data-label-settings-modal hidden/);
  assert.match(template, /serial-search-toolbar/);
  assert.match(template, /LABEL PREVIEW/);
  assert.match(template, /P1234-000001/);
  assert.match(template, /serial-label-source/);
  assert.match(template, /data-apply-printer-profile/);
  assert.match(template, /4BARCODE 4B-2054A/);
  assert.match(template, /Scale 100%/);
});

test("4B-2054A profile applies and saves the complete 30 x 20 mm configuration", async () => {
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");
  assert.match(script, /function applyPrinterProfile4B2054A\(\)/);
  assert.match(script, /\["\[data-label-preset\]", "30x20"\]/);
  assert.match(script, /\["\[data-label-width\]", "30"\]/);
  assert.match(script, /\["\[data-label-height\]", "20"\]/);
  assert.match(script, /\["\[data-label-padding\]", "2"\]/);
  assert.match(script, /\["\[data-label-gap\]", "0"\]/);
  assert.match(script, /\["\[data-label-columns\]", "1"\]/);
  assert.match(script, /saveLabelSettings\(\)/);
});
