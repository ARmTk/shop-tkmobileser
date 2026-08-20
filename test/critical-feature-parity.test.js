import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = async (relativePath) => readFile(new URL(`../${relativePath}`, import.meta.url), "utf8");

test("critical user workflows keep their page, route, and client integration contracts", async () => {
  const [router, settings, products, stock, orders, pos, commonJs] = await Promise.all([
    source("app/routes/router.js"),
    source("app/pages/settings.js"),
    source("app/pages/products.js"),
    source("app/pages/stock.js"),
    source("app/pages/orders.js"),
    source("app/pages/pos.js"),
    source("app/public/js/common.js"),
  ]);

  const contracts = [
    ["Extension settings card", settings, /Phone Shop Facebook Assistant/],
    ["Extension download route", router, /phone-shop-facebook-assistant-v1\.0\.25\.zip/],
    ["Messenger extension handshake", commonJs, /PREPARE_FACEBOOK_RECEIPT/],
    ["Stock faceted filter", stock, /stockFilterActiveCount/],
    ["KEX export workflow", orders, /data-kex-export/],
    ["Product deletion action", router, /action === "delete"/],
    ["Product deletion confirmation", products, /name="confirmation"/],
    ["macOS printer installer", router, /TK-30x20-4B-2054A-iMac\.zip/],
    ["POS workspace", pos, /class="panel pos-workspace"/],
  ];

  for (const [name, contents, marker] of contracts) {
    assert.match(contents, marker, `${name} contract is missing`);
  }
});
