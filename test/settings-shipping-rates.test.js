import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Settings keeps editable shipping rates for every package and zone", async () => {
  const source = await readFile(new URL("../app/pages/settings.js", import.meta.url), "utf8");

  assert.match(source, /ค่าจัดส่งตามขนาดกล่อง/);
  assert.match(source, /shipping_rate_\$\{key\}_standard/);
  assert.match(source, /shipping_rate_\$\{key\}_remote/);
  assert.match(source, /บันทึกค่าจัดส่ง/);
});
