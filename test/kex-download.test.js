import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("KEX batch download uses a top-level navigation and does not cancel it with a timed reload", async () => {
  const script = await readFile(new URL("../app/public/js/common.js", import.meta.url), "utf8");
  const start = script.indexOf('const kexDownload = event.target.closest("[data-kex-download]")');
  const end = script.indexOf('const facebookOpenChatButton', start);
  const section = script.slice(start, end);

  assert.ok(start >= 0, "KEX download handler must exist");
  assert.match(section, /window\.location\.assign\(downloadUrl\)/);
  assert.doesNotMatch(section, /document\.createElement\("iframe"/);
  assert.doesNotMatch(section, /window\.setTimeout\(\(\) => window\.location\.reload/);
});
