import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("KEX processing orders can record a typed tracking number without changing other shipping flows", async () => {
  const source = await readFile(new URL("../app/pages/orders.js", import.meta.url), "utf8");

  assert.match(source, /o\.status === "kex_processing".*name="tracking_no"/s);
  assert.match(source, /name="shipping_provider" value="kerry"/);
  assert.match(source, /kex_processing: "shipped"/);
});

test("ready-to-ship KEX orders can record tracking without an export", async () => {
  const source = await readFile(new URL("../app/pages/orders.js", import.meta.url), "utf8");

  assert.match(source, /o\.status === "ready_to_ship".*กรณีไม่ได้ Export KEX.*name="tracking_no"/s);
  assert.match(source, /ready-to-ship-manual-tracking/);
  assert.match(source, /ready_to_ship: "shipped"/);
});
