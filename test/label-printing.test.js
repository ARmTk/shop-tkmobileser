import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("label printing rasterizes SVG barcodes for thermal printer compatibility", async () => {
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");
  assert.match(script, /async function rasterizeSerialBarcodes/);
  assert.match(script, /canvas\.toDataURL\("image\/png"\)/);
  assert.match(script, /await rasterizeSerialBarcodes\(labels\)/);
});
