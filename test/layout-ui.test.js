import assert from "node:assert/strict";
import test from "node:test";
import { renderPage } from "../app/views/layout.js";

test("POS layout exposes the modern retail page hooks and accessible navigation", () => {
  const html = renderPage({
    title: "ขายหน้าร้าน",
    active: "/pos",
    session: { name: "พนักงานทดสอบ" },
    content: "<section>POS content</section>",
    appName: "TK Mobile Service",
    escapeHtml: (value) => String(value),
  });

  assert.match(html, /<body class="page-pos">/);
  assert.match(html, /class="topbar-status"><i><\/i>พร้อมใช้งาน/);
  assert.match(html, /href="\/pos"><span class="nav-icon" aria-hidden="true">⌁<\/span><span>ขายหน้าร้าน<\/span><\/a>/);
  assert.match(html, /class="active" href="\/pos"/);
});
