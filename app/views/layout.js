export function renderNav(active) {
  const groups = [
    ["ภาพรวม", [["/", "Insight DashBoard"]]],
    ["งานขาย", [["/pos", "ขายหน้าร้าน"], ["/orders", "ออเดอร์"]]],
    ["สินค้า", [["/stock", "สินค้าและสต๊อก"], ["/phone-models", "รุ่นอุปกรณ์"]]],
    ["จัดการ", [["/reports", "รายงาน"], ["/settings", "ตั้งค่า"], ["/backups", "สำรองเวอร์ชัน"], ["/test-reset", "รีเซ็ตทดสอบ"]]],
  ];
  return groups.map(([group, items]) => `
      <div class="nav-group">
        <div class="nav-group-label">${group}</div>
        ${items.map(([href, label]) => `<a class="${active === href ? "active" : ""}" href="${href}">${label}</a>`).join("")}
      </div>`).join("");
}

export function renderPage({ title, active = "/", session, content, appName, escapeHtml }) {
  return `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} - ${escapeHtml(appName)}</title>
  <link rel="stylesheet" href="/public/styles.css">
</head>
<body>
  <div class="app">
    <aside class="sidebar">
      <div class="sidebar-head">
        <div class="brand">${escapeHtml(appName)}</div>
        <button class="mobile-menu-button secondary" type="button" aria-label="เปิดเมนู" aria-expanded="false" data-mobile-menu-button>☰</button>
      </div>
      <nav class="nav" data-main-nav>${renderNav(active)}</nav>
    </aside>
    <main class="main">
      <div class="topbar">
        <h1>${escapeHtml(title)}</h1>
        <div class="actions">
          <span class="muted">${escapeHtml(session?.name || "")}</span>
          <a class="button secondary" href="/logout">ออกจากระบบ</a>
        </div>
      </div>
      ${content}
    </main>
  </div>
  <script src="/public/app.js?v=20260712-facebook-assistant-v2"></script>
</body>
</html>`;
}
