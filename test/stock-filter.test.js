import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { stockFilterActiveCount } from "../app/pages/stock.js";

test("stock filter count includes dependent facets and availability", () => {
  assert.equal(stockFilterActiveCount(), 0);
  assert.equal(stockFilterActiveCount({ category: "อะไหล่", available: true }), 2);
  assert.equal(stockFilterActiveCount({ category: "อะไหล่", type: "หน้าจอ", model: "iPhone 15", available: true }), 4);
});

test("stock page renders the accessible faceted filter structure", () => {
  const source = readFileSync(new URL("../app/pages/stock.js", import.meta.url), "utf8");
  assert.match(source, /class="stock-filter-groups"/);
  assert.match(source, /role="group" aria-label="สถานะสินค้า"/);
  assert.match(source, /data-stock-filter-search aria-controls=/);
  assert.match(source, /class="stock-active-filters" aria-label="ตัวกรองที่ใช้งาน"/);
  assert.match(source, /ไม่พบสินค้าที่ตรงกับเงื่อนไข/);
});

test("stock filter styles and behavior cover all interaction states", () => {
  const css = readFileSync(new URL("../app/public/css/pages/stock.css", import.meta.url), "utf8");
  const script = readFileSync(new URL("../app/public/js/pages/stock.js", import.meta.url), "utf8");
  for (const state of ["hover", "focus", "active", "disabled", "loading", "error", "success"]) {
    assert.match(css, new RegExp(state));
  }
  assert.match(css, /min-height: 44px/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(script, /toLocaleLowerCase\("th-TH"\)/);
  assert.match(script, /aria-busy/);
});
