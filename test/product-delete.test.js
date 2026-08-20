import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("product deletion is routed through a dedicated POST action", async () => {
  const router = await readFile(new URL("../app/routes/router.js", import.meta.url), "utf8");
  assert.match(router, /edit\|toggle\|delete/);
  assert.match(router, /action === "delete"/);
  assert.match(router, /deleteProduct\(req, res, id\)/);
});

test("product deletion requires the exact SKU and preserves sales history", async () => {
  const source = await readFile(new URL("../app/pages/products.js", import.meta.url), "utf8");
  assert.match(source, /name="confirmation" required/);
  assert.match(source, /data\.confirmation \|\| ""/);
  assert.match(source, /exists\(select 1 from order_items where product_id = \$1\)/);
  assert.match(source, /exists\(select 1 from order_returns where product_id = \$1\)/);
  assert.match(source, /has_assigned_serials/);
  assert.match(source, /Number\(current\.stock_reserved\) > 0/);
});

test("safe product deletion removes dependent stock history before the product", async () => {
  const source = await readFile(new URL("../app/pages/products.js", import.meta.url), "utf8");
  const movementDelete = source.indexOf('delete from stock_movements where product_id = $1');
  const productDelete = source.indexOf('delete from products where id = $1');
  assert.ok(movementDelete > 0);
  assert.ok(productDelete > movementDelete);
  assert.match(source, /\/stock\?deleted=\$\{encodeURIComponent\(current\.sku\)\}/);
});
