import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("serial label template avoids repeating the SKU beneath the serial barcode", async () => {
  const template = await readFile(new URL("../app/pages/products.js", import.meta.url), "utf8");
  assert.doesNotMatch(template, /label-product-sku/);
  assert.doesNotMatch(template, /data-label-show-sku/);
  assert.match(template, /label-serial-code/);
});
