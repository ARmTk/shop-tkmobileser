export function renderNav(active) {
  const groups = [
    ["ภาพรวม", [["/", "ภาพรวม", "⌂"]]],
    ["งานขาย", [
      ["/pos", "ขายหน้าร้าน", "⌁"],
      ["/orders", "ออเดอร์", "▣", [
        ["pending_payment", "รอชำระ", "pending"],
        ["waiting_pack", "รอแพ็ค", "waiting"],
        ["packing", "กำลังแพ็ค", "packing"],
        ["ready_to_ship", "พร้อมจัดส่ง", "ready"],
        ["kex_processing", "กำลังจัดส่ง", "processing"],
        ["shipped", "จัดส่งแล้ว", "shipped"],
        ["delivered", "ส่งสำเร็จ", "delivered"],
        ["completed", "สำเร็จ", "completed"],
        ["cancelled", "ยกเลิก", "cancelled"],
      ]],
    ]],
    ["สินค้า", [["/stock", "สินค้าและสต๊อก", "□"], ["/phone-models", "รุ่นอุปกรณ์", "◇"]]],
    ["จัดการ", [["/reports", "รายงาน", "▥"], ["/settings", "ตั้งค่า", "⚙"], ["/test-reset", "รีเซ็ตทดสอบ", "↺"]]],
  ];
  const renderItem = ([href, label, icon, children]) => {
    const isOrder = href === "/orders";
    const isActive = active === href || (isOrder && active.startsWith("/orders"));
    return `<a class="${isActive ? "active" : ""}" href="${href}"><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span></a>${children ? `<div class="nav-order-statuses">${children.map(([status, statusLabel, color]) => {
      const statusHref = `/orders?status=${status}`;
      return `<a class="nav-order-status nav-order-status-${color} ${active === statusHref ? "active" : ""}" href="${statusHref}"><i aria-hidden="true"></i><span>${statusLabel}</span></a>`;
    }).join("")}</div>` : ""}`;
  };
  return groups.map(([group, items]) => `
      <div class="nav-group">
        <div class="nav-group-label">${group}</div>
        ${items.map(renderItem).join("")}
      </div>`).join("");
}

export function renderPage({ title, active = "/", session, content, appName, escapeHtml }) {
  const pageName = active === "/" ? "dashboard" : active.slice(1).replace(/[^a-z0-9]+/gi, "-") || "page";
  return `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} - ${escapeHtml(appName)}</title>
  <link rel="stylesheet" href="/public/styles.css?v=20260729-modern-retail-pos">
</head>
<body class="page-${pageName}">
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
        <div>
          <span class="topbar-eyebrow">${escapeHtml(appName)}</span>
          <h1>${escapeHtml(title)}</h1>
        </div>
        <div class="actions">
          <span class="topbar-status"><i></i>พร้อมใช้งาน</span>
          <span class="muted">${escapeHtml(session?.name || "")}</span>
          <a class="button secondary" href="/logout">ออกจากระบบ</a>
        </div>
      </div>
      ${content}
    </main>
  </div>
  <script src="/vendor/pdf-lib.min.js?v=1.17.1"></script>
  <script src="/public/app.js?v=20260730-serial-workspace-compact-v1"></script>
</body>
</html>`;
}
