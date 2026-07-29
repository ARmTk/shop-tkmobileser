import test from "node:test";
import assert from "node:assert/strict";
import {
  lineDiscountAmount,
  shippingQuoteForPostalCode,
} from "../app/services/order-service.js";

test("discounts are clamped to valid order totals", () => {
  assert.equal(lineDiscountAmount(1000, "percent", 15), 150);
  assert.equal(lineDiscountAmount(1000, "percent", 150), 1000);
  assert.equal(lineDiscountAmount(1000, "fixed", 1200), 1000);
  assert.equal(lineDiscountAmount(-10, "fixed", 5), 0);
});

test("Thai shipping address can be classified by postal code", () => {
  const remote = new Set(["58130"]);
  assert.deepEqual(
    shippingQuoteForPostalCode("99 หมู่ 1 อ.ปาย จ.แม่ฮ่องสอน 58130", remote),
    {
      postalCode: "58130",
      isRemote: true,
      zone: "remote",
      fee: 110,
      label: "พื้นที่ห่างไกล",
    },
  );
});
