import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { macos4B2054ATk30x20Setup, macos4B2054ATk30x20InstallerZip } from "../app/core/macos-label-setup.js";

test("macOS 4BARCODE setup creates only the TK 30x20 custom paper size", () => {
  assert.match(macos4B2054ATk30x20Setup, /4BARCODE 4B-2054A/);
  assert.match(macos4B2054ATk30x20Setup, /paper_name="TK 30x20"/);
  assert.match(macos4B2054ATk30x20Setup, /width real 85\.039370/);
  assert.match(macos4B2054ATk30x20Setup, /height real 56\.692913/);
  assert.match(macos4B2054ATk30x20Setup, /bottom real 0/);
  assert.match(macos4B2054ATk30x20Setup, /defaults import com\.apple\.print\.custompapers/);
  assert.match(macos4B2054ATk30x20Setup, /lpinfo -v/);
  assert.match(macos4B2054ATk30x20Setup, /lpadmin[\s\S]*-p "\$queue_name"/);
  assert.match(macos4B2054ATk30x20Setup, /PageSize=Custom\.30x20mm/);
  assert.match(macos4B2054ATk30x20Setup, /Rotate=0/);
  assert.match(macos4B2054ATk30x20Setup, /orientation-requested=3/);
  assert.doesNotMatch(macos4B2054ATk30x20Setup, /orientation-requested=4|-o landscape|rm -rf/);
});

test("macOS setup ZIP retains an executable installer file", () => {
  const zip = macos4B2054ATk30x20InstallerZip();
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert.match(zip.toString("utf8"), /TK-30x20-4B-2054A\.command/);
  assert.match(zip.toString("utf8"), /TK-SHOP-iMac-Guide\.html/);
  assert.match(zip.toString("utf8"), /คู่มือติดตั้งเครื่องพิมพ์ TK SHOP บน iMac/);
  const directoryOffset = zip.readUInt32LE(zip.length - 6);
  assert.equal(zip.readUInt32LE(directoryOffset), 0x02014b50);
  assert.equal(zip.readUInt32LE(directoryOffset + 38) >>> 16, 0o100755);
});

test("download route is authenticated and returns the macOS setup as an attachment", async () => {
  const router = await readFile(new URL("../app/routes/router.js", import.meta.url), "utf8");
  assert.match(router, /url\.pathname === "\/downloads\/TK-30x20-4B-2054A-iMac\.zip"/);
  assert.match(router, /filename="TK-30x20-4B-2054A-iMac\.zip"/);
  assert.match(router, /macos4B2054ATk30x20InstallerZip/);
  assert.match(router, /"Content-Type": "application\/zip"/);
  assert.match(router, /"Cache-Control": "no-store"/);
});


test("macOS installer adds a narrowly scoped Raw TSPL watcher", () => {
  assert.match(macos4B2054ATk30x20Setup, /TK-Labels-\*\.tspl/);
  assert.match(macos4B2054ATk30x20Setup, /size < 4910[\s\S]*size % 4910 != 0/);
  assert.match(macos4B2054ATk30x20Setup, /DENSITY 9/);
  assert.match(macos4B2054ATk30x20Setup, /_4BARCODE_4B_2054A TK_4BARCODE_4B_2054A/);
  assert.match(macos4B2054ATk30x20Setup, /lpr -P "\$queue" -o raw "\$file"/);
  assert.match(macos4B2054ATk30x20Setup, /TK-Labels-Printed/);
  assert.match(macos4B2054ATk30x20Setup, /TK-Labels-Failed/);
  assert.match(macos4B2054ATk30x20Setup, /WatchPaths/);
  assert.match(macos4B2054ATk30x20Setup, /now - mtime >= 2/);
  assert.match(macos4B2054ATk30x20Setup, /daemon-error.log/);
  assert.match(macos4B2054ATk30x20Setup, /zmodload zsh\/zselect/);
  assert.match(macos4B2054ATk30x20Setup, /pending=.*TK-Labels-/);
  assert.doesNotMatch(macos4B2054ATk30x20Setup, /\/bin\/sleep 3/);
});


test("product page shows the iMac guide and combined download", async () => {
  const products = await readFile(new URL("../app/pages/products.js", import.meta.url), "utf8");
  assert.match(products, /ดูคู่มือติดตั้งทีละขั้น/);
  assert.match(products, /ดาวน์โหลดชุดติดตั้ง \+ คู่มือ/);
  assert.match(products, /ถามตำแหน่งบันทึกไฟล์ก่อนดาวน์โหลด/);
});
