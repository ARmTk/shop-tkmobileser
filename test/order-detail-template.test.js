import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("order detail renders its item table without referencing the order-list result", async () => {
  const source = await readFile(new URL("../app/pages/orders.js", import.meta.url), "utf8");
  const detailStart = source.indexOf("async function orderDetail");
  const detailEnd = source.indexOf("\nasync function", detailStart + 1);
  const detailSource = source.slice(detailStart, detailEnd);

  assert.ok(detailStart >= 0, "orderDetail function must exist");
  assert.match(detailSource, /สินค้าในออเดอร์/);
  assert.doesNotMatch(detailSource, /orders\.rows/);
});
