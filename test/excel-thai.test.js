import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("KEX workbook template retains Thai headers and sample data", async () => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path.join(root, "app", "scripts", "KEXImportTemplate.xlsx"));
  const sheet = workbook.getWorksheet("Sheet1");

  assert.ok(sheet);
  assert.match(sheet.getCell("A1").text, /KEX/);
  assert.match(sheet.getCell("B4").text, /ชื่อผู้รับ/);
  assert.match(sheet.getCell("D4").text, /ที่อยู่/);
  assert.match(sheet.getCell("G4").text, /ชื่อสินค้า/);
  assert.match(sheet.getCell("B5").text, /คุณตัวอย่าง/);
});
