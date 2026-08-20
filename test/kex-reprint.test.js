import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("KEX export control remains visible and supports a safe re-download flow", async () => {
  const ordersSource = await readFile(new URL("../app/pages/orders.js", import.meta.url), "utf8");
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");

  assert.match(ordersSource, /const reprintableKex = allOrders\.rows\.filter\(\(o\) => o\.status === "shipped"/);
  assert.match(ordersSource, /<button type="button" data-kex-export>เลือกและดาวน์โหลดไฟล์ KEX<\/button>/);
  assert.match(ordersSource, /data-kex-reprint-order/);
  assert.match(ordersSource, /class="kex-export-body"/);
  assert.match(ordersSource, /class="kex-export-section"/);
  assert.match(await readFile(new URL("../app/public/css/common.css", import.meta.url), "utf8"), /\.kex-export-modal \{ width: min\(620px, calc\(100vw - 48px\)\)/);
  assert.match(ordersSource, /const allowReprint = url\.searchParams\.get\("reprint"\) === "1"/);
  assert.match(ordersSource, /allowReprint \? \["ready_to_ship", "kex_processing", "shipped"\]/);
  assert.match(script, /data-kex-reprint-order/);
  assert.match(script, /query\.set\("reprint", "1"\)/);
});
