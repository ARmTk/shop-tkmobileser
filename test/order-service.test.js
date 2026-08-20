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
    shippingQuoteForPostalCode("99 หมู่ 1 อ.ปาย จ.แม่ฮ่องสอน 58130", remote, { shipping_rate_box_s_remote: "125" }, "box_s"),
    {
      postalCode: "58130",
      isRemote: true,
      zone: "remote",
      fee: 125,
      label: "พื้นที่ห่างไกล",
    },
  );
});

test("shipping rates use the selected package and wait for one when it is missing", () => {
  const remote = new Set(["58130"]);
  const settings = { shipping_rate_box_s_standard: "65", shipping_rate_box_s_remote: "125" };
  assert.equal(shippingQuoteForPostalCode("83150", remote, settings, "box_s").fee, 65);
  assert.equal(shippingQuoteForPostalCode("", remote, settings, "box_s").fee, 0);
  assert.equal(shippingQuoteForPostalCode("83150", remote, settings).fee, 0);
});
