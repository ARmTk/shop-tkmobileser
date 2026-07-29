import assert from "node:assert/strict";
import test from "node:test";
import { code39Svg, shortSerialCode } from "../app/core/shared.js";

test("serial labels encode the complete SN as compact Code 128", () => {
  const serial = "ACC-APL-ADAPTER-0001-000005";
  const svg = code39Svg(serial);
  assert.match(svg, /data-barcode-format="code128"/);
  assert.match(svg, /viewBox="0 0 310 29"/);
  assert.match(svg, new RegExp(`aria-label="บาร์โค้ด ${serial}"`));
  assert.doesNotMatch(svg, />\*ACC-/);
});

test("new serial numbers use the short globally unique product format", () => {
  assert.equal(shortSerialCode(3006, 59), "P3006-000059");
  assert.equal(shortSerialCode("42", "7"), "P42-000007");
});
