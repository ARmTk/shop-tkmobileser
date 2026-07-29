import assert from "node:assert/strict";
import test from "node:test";
import { statusTag } from "../app/core/shared.js";

test("order statuses render distinct color classes", () => {
  assert.match(statusTag("pending_payment", "unpaid"), /tag pending/);
  assert.match(statusTag("packing", "paid"), /tag packing/);
  assert.match(statusTag("ready_to_ship", "paid"), /tag ready/);
  assert.match(statusTag("shipped", "paid"), /tag shipped/);
  assert.match(statusTag("cancelled", "unpaid"), /tag cancelled/);
});
