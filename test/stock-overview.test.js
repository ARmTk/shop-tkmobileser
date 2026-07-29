import assert from "node:assert/strict";
import test from "node:test";
import { stockOverview } from "../app/pages/stock.js";

test("stock overview prioritizes available, reserved, and low-stock totals", () => {
  const overview = stockOverview([
    { stock_on_hand: 5, stock_reserved: 2, low_stock_threshold: 2 },
    { stock_on_hand: 1, stock_reserved: 1, low_stock_threshold: 1 },
  ]);

  assert.deepEqual(overview, { products: 2, onHand: 6, reserved: 3, available: 3, lowStock: 1 });
});
