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
});
