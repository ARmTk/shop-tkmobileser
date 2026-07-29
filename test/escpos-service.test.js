import test from "node:test";
import assert from "node:assert/strict";
import {
  buildEscPosPayload,
  encodeTis620,
  escPosTextWidth,
  formatEscPosLine,
  normalizeThaiCodePage,
  sanitizeEscPosText,
} from "../app/services/escpos-service.js";

test("TIS-620 encoder preserves Thai receipt text instead of replacing it", () => {
  assert.deepEqual(
    [...encodeTis620("กข ฿")],
    [0xa1, 0xa2, 0x20, 0xdf],
  );
  assert.equal(encodeTis620("สวัสดี").includes(0x3f), false);
});

test("ESC/POS payload initializes printer and selects Thai code page", () => {
  const payload = buildEscPosPayload("ร้านทดสอบ", { codePage: 20 });
  assert.deepEqual([...payload.subarray(0, 5)], [0x1b, 0x40, 0x1b, 0x74, 20]);
  assert.deepEqual([...payload.subarray(-4)], [0x1d, 0x56, 0x42, 0x00]);
  assert.equal(payload.subarray(5, -4).includes(0x3f), false);
});

test("Thai combining marks do not consume an extra receipt column", () => {
  assert.equal(escPosTextWidth("ดี"), 1);
  const line = formatEscPosLine("สินค้าไทย", "฿100.00", 20);
  assert.equal(escPosTextWidth(line), 20);
  assert.equal(line.endsWith("฿100.00"), true);
});

test("unsupported characters are replaced deterministically", () => {
  assert.equal(sanitizeEscPosText("ไทย🙂"), "ไทย?");
  assert.equal(normalizeThaiCodePage("not-a-page"), 20);
  assert.equal(normalizeThaiCodePage("26"), 26);
});
