import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("KEX Excel exports retain their required workbook and path imports", async () => {
  const source = await readFile(new URL("../app/pages/orders.js", import.meta.url), "utf8");

  assert.match(source, /import path from "node:path"/);
  assert.match(source, /import \{ fileURLToPath \} from "node:url"/);
  assert.match(source, /import ExcelJS from "exceljs"/);
  assert.match(source, /async function exportKexBatch/);
  assert.match(source, /new ExcelJS\.Workbook\(\)/);
  assert.match(source, /const kexTemplatePath = path\.join\(path\.dirname\(fileURLToPath\(import\.meta\.url\)\), "\.\.", "scripts", "KEXImportTemplate\.xlsx"\)/);
  assert.match(source, /workbook\.xlsx\.readFile\(kexTemplatePath\)/);
});
