import assert from "node:assert/strict";
import test from "node:test";
import { isSellableProduct } from "../app/pages/pos.js";

test("POS product picker includes only products with stock available for sale", () => {
  assert.equal(isSellableProduct({ stock_on_hand: 3, stock_reserved: 1 }), true);
  assert.equal(isSellableProduct({ stock_on_hand: 0, stock_reserved: 0 }), false);
  assert.equal(isSellableProduct({ stock_on_hand: 2, stock_reserved: 2 }), false);
  assert.equal(isSellableProduct({ stock_on_hand: 1, stock_reserved: 4 }), false);
});
