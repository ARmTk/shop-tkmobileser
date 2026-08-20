import * as shared from "../core/shared.js";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;

export function stockOverview(rows) {
  return rows.reduce((summary, product) => {
    const onHand = Number(product.stock_on_hand || 0);
    const reserved = Number(product.stock_reserved || 0);
    const available = onHand - reserved;
    summary.onHand += onHand;
    summary.reserved += reserved;
    summary.available += available;
    if (available <= Number(product.low_stock_threshold || 0)) summary.lowStock += 1;
    return summary;
  }, { products: rows.length, onHand: 0, reserved: 0, available: 0, lowStock: 0 });
}

export function stockFilterActiveCount({ category = "", type = "", model = "", available = false } = {}) {
  return [category, type, model, available].filter(Boolean).length;
}

async function stockPage(req, res, session) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const error = url.searchParams.get("error") || "";
  const deletedSku = url.searchParams.get("deleted") || "";
  const keyword = url.searchParams.get("q")?.trim() || "";
  const categoryFilter = url.searchParams.get("category")?.trim() || "";
  const typeFilter = url.searchParams.get("type")?.trim() || "";
  const modelFilter = url.searchParams.get("model")?.trim() || "";
  const availableOnly = url.searchParams.get("available") === "1";
  const [products, allProducts, movements] = await Promise.all([
    pool.query(
      `select p.id, p.sku, p.name, p.brand, p.model, p.part_type, p.cost, p.price, p.wholesale_price, p.low_stock_threshold, p.stock_on_hand, p.stock_reserved, p.track_serial,
         coalesce(c.name, 'ไม่ระบุหมวดหมู่') as category_name,
         (select count(*)::int from product_serials ps where ps.product_id = p.id and ps.status = 'available') as serial_available
       from products p
       left join categories c on c.id = p.category_id
       where p.is_active
         and ($1::text = '' or concat_ws(' ', p.sku, p.name, p.brand, p.model, p.part_type, c.name) ilike '%' || $1 || '%')
         and ($2::text = '' or coalesce(c.name, 'ไม่ระบุหมวดหมู่') = $2)
         and ($3::text = '' or coalesce(p.part_type, 'ไม่ระบุประเภท') = $3)
         and ($4::text = '' or coalesce(p.model, 'ไม่ระบุรุ่น') = $4)
         and ($5::boolean = false or (p.stock_on_hand - p.stock_reserved) > 0)
       order by p.name`,
      [keyword, categoryFilter, typeFilter, modelFilter, availableOnly],
    ),
    pool.query(`select p.id, p.sku, p.name, p.brand, p.model, p.part_type, p.cost, p.stock_on_hand, p.stock_reserved,
        coalesce(c.name, 'ไม่ระบุหมวดหมู่') as category_name
      from products p left join categories c on c.id = p.category_id
      where p.is_active order by p.name`),
    pool.query(`
      select sm.*, p.sku, p.name, u.name as user_name
      from stock_movements sm
      join products p on p.id = sm.product_id
      left join users u on u.id = sm.created_by
      order by sm.created_at desc
      limit 80
    `),
  ]);
  const options = allProducts.rows
    .map((p) => `<option value="${p.id}" data-cost="${Number(p.cost || 0)}">${escapeHtml(p.sku)} - ${escapeHtml(p.name)} ${escapeHtml([p.brand, p.model, p.part_type].filter(Boolean).join(" / "))}</option>`)
    .join("");
  const inventoryRows = allProducts.rows;
  const overview = stockOverview(products.rows);
  const countValues = (rows, field, emptyLabel) => {
    const counts = new Map();
    for (const row of rows) {
      const value = row[field] || emptyLabel;
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], "th"));
  };
  const categories = countValues(inventoryRows, "category_name", "ไม่ระบุหมวดหมู่");
  const rowsInCategory = categoryFilter ? inventoryRows.filter((p) => p.category_name === categoryFilter) : inventoryRows;
  const types = countValues(rowsInCategory, "part_type", "ไม่ระบุประเภท");
  const rowsInType = typeFilter
    ? rowsInCategory.filter((p) => (p.part_type || "ไม่ระบุประเภท") === typeFilter)
    : rowsInCategory;
  const models = countValues(rowsInType, "model", "ไม่ระบุรุ่น");
  const filterHref = ({ category = categoryFilter, type = typeFilter, model = modelFilter, q = keyword, available = availableOnly } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (type) params.set("type", type);
    if (model) params.set("model", model);
    if (available) params.set("available", "1");
    return `/stock${params.size ? `?${params.toString()}` : ""}`;
  };
  const activeFilterCount = stockFilterActiveCount({
    category: categoryFilter,
    type: typeFilter,
    model: modelFilter,
    available: availableOnly,
  });
  const filterLinks = (items, key, selected, resets = {}, allCount = 0) => {
    const allTarget = { category: categoryFilter, type: typeFilter, model: modelFilter, ...resets, [key]: "" };
    const allLink = `<a class="stock-filter-link stock-filter-link-all ${selected ? "" : "active"}" href="${escapeHtml(filterHref(allTarget))}" data-filter-value="ทั้งหมด" ${selected ? "" : "aria-current=\"page\""}><span>ทั้งหมด</span><strong>${allCount}</strong></a>`;
    const itemLinks = items
      .map(([value, count]) => {
        const next = { category: categoryFilter, type: typeFilter, model: modelFilter, ...resets, [key]: value };
        const isSelected = selected === value;
        return `<a class="stock-filter-link ${isSelected ? "active" : ""}" href="${escapeHtml(filterHref(next))}" data-filter-value="${escapeHtml(value)}" ${isSelected ? "aria-current=\"page\"" : ""}><span>${escapeHtml(value)}</span><strong>${count}</strong></a>`;
      })
      .join("");
    return `${allLink}${itemLinks}`;
  };
  const filterGroup = ({ key, title, hint, items, selected, resets = {}, allCount = 0, enabled = true, emptyMessage = "" }) => {
    const headingId = `stock-filter-${key}-title`;
    const searchable = enabled && items.length > 8;
    return `<section class="stock-filter-group ${enabled ? "" : "is-disabled"}" aria-labelledby="${headingId}" ${enabled ? "" : "aria-disabled=\"true\""}>
      <div class="stock-filter-group-head">
        <div><h3 id="${headingId}">${escapeHtml(title)}</h3><p>${escapeHtml(hint)}</p></div>
        ${selected ? `<a href="${escapeHtml(filterHref({ category: categoryFilter, type: typeFilter, model: modelFilter, ...resets, [key]: "" }))}" aria-label="ล้างตัวกรอง${escapeHtml(title)}">ล้าง</a>` : ""}
      </div>
      ${enabled ? `${searchable ? `<label class="stock-filter-search"><span class="sr-only">ค้นหา${escapeHtml(title)}</span><input type="search" placeholder="ค้นหา${escapeHtml(title)}" autocomplete="off" data-stock-filter-search aria-controls="stock-filter-${key}-list"><span class="stock-filter-search-status" aria-live="polite"></span></label>` : ""}
        <nav class="stock-filter-list ${key === "model" ? "stock-model-list" : ""}" id="stock-filter-${key}-list" aria-label="${escapeHtml(title)}">${filterLinks(items, key, selected, resets, allCount)}</nav>
        <p class="stock-filter-no-match" data-stock-filter-no-match hidden>ไม่พบตัวเลือกที่ค้นหา</p>` : `<div class="stock-filter-empty"><span aria-hidden="true">—</span><p>${escapeHtml(emptyMessage)}</p></div>`}
    </section>`;
  };
  const activeFilterChips = [
    keyword ? `<a class="stock-filter-chip" href="${escapeHtml(filterHref({ q: "" }))}" aria-label="ล้างคำค้นหา ${escapeHtml(keyword)}"><span>ค้นหา: ${escapeHtml(keyword)}</span><b aria-hidden="true">×</b></a>` : "",
    categoryFilter ? `<a class="stock-filter-chip" href="${escapeHtml(filterHref({ category: "", type: "", model: "" }))}" aria-label="ล้างหมวดหมู่ ${escapeHtml(categoryFilter)}"><span>หมวดหมู่: ${escapeHtml(categoryFilter)}</span><b aria-hidden="true">×</b></a>` : "",
    typeFilter ? `<a class="stock-filter-chip" href="${escapeHtml(filterHref({ type: "", model: "" }))}" aria-label="ล้างประเภท ${escapeHtml(typeFilter)}"><span>ประเภท: ${escapeHtml(typeFilter)}</span><b aria-hidden="true">×</b></a>` : "",
    modelFilter ? `<a class="stock-filter-chip" href="${escapeHtml(filterHref({ model: "" }))}" aria-label="ล้างรุ่น ${escapeHtml(modelFilter)}"><span>รุ่น: ${escapeHtml(modelFilter)}</span><b aria-hidden="true">×</b></a>` : "",
    availableOnly ? `<a class="stock-filter-chip" href="${escapeHtml(filterHref({ available: false }))}" aria-label="ยกเลิกตัวกรองเฉพาะสินค้าพร้อมขาย"><span>เฉพาะพร้อมขาย</span><b aria-hidden="true">×</b></a>` : "",
  ].filter(Boolean).join("");
  const stockMobileCards = products.rows
    .map((p) => {
      const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
      return `<article class="stock-mobile-card">
        <div class="stock-mobile-card-head">
          <div><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.sku)}</span></div>
          <span class="tag ${available <= Number(p.low_stock_threshold || 0) ? "warn" : "ok"}">${available} พร้อมขาย</span>
        </div>
        <div class="stock-mobile-detail">${escapeHtml([p.brand, p.model, p.part_type].filter(Boolean).join(" / ") || "ไม่ระบุรายละเอียด")}</div>
        <div class="stock-mobile-metrics">
          <div><span>ทั้งหมด</span><strong>${Number(p.stock_on_hand)}</strong></div>
          <div><span>จอง</span><strong>${Number(p.stock_reserved)}</strong></div>
          <div><span>SN พร้อมขาย</span><strong>${p.track_serial ? Number(p.serial_available || 0) : "ไม่คุม"}</strong></div>
          <div><span>ราคาหน้าร้าน</span><strong>${money.format(p.price)}</strong></div>
        </div>
        <div class="actions"><button type="button" data-stock-adjust data-product-id="${p.id}" data-product-name="${escapeHtml(p.name)}" data-product-sku="${escapeHtml(p.sku)}" data-product-available="${available}" data-product-on-hand="${Number(p.stock_on_hand)}" data-product-reserved="${Number(p.stock_reserved)}" data-product-cost="${Number(p.cost || 0)}">ปรับสต๊อก</button><a class="button secondary stock-mobile-action" href="/products/${p.id}/edit">แก้ไขสินค้า</a></div>
      </article>`;
    })
    .join("");
  res.end(
    page({
      title: "สินค้าและสต๊อก",
      active: "/stock",
      session,
      content: `
      ${deletedSku ? `<div class="notice">ลบสินค้า <strong>${escapeHtml(deletedSku)}</strong> เรียบร้อยแล้ว</div>` : ""}
      <section class="panel stock-workspace">
        <div class="actions stock-intro" style="justify-content: space-between;">
          <div>
            <h2>สินค้าและสต๊อก</h2>
            <p class="muted">จัดการข้อมูลสินค้า ตรวจยอดพร้อมขาย ปรับจำนวน และดูประวัติสต๊อกได้ในหน้าเดียว</p>
          </div>
          <a class="button" href="/products?create=1">เพิ่มสินค้าใหม่</a>
        </div>
        <form method="get" action="/stock" class="stock-search-form stock-search-primary">
          <input type="hidden" name="category" value="${escapeHtml(categoryFilter)}">
          <input type="hidden" name="type" value="${escapeHtml(typeFilter)}">
          <input type="hidden" name="model" value="${escapeHtml(modelFilter)}">
          <input type="hidden" name="available" value="${availableOnly ? "1" : ""}">
          <div><label>ค้นหาสินค้า</label><input name="q" value="${escapeHtml(keyword)}" placeholder="ชื่อสินค้า, SKU, รุ่น หรือสแกนบาร์โค้ด"></div>
          <button type="submit">ค้นหา</button>
          <a class="button secondary" href="/stock">ล้าง</a>
        </form>
        <div class="stock-overview" aria-label="สรุปสต๊อกตามตัวกรองปัจจุบัน">
          <div><span>รายการสินค้า</span><strong>${overview.products}</strong><small>ตามตัวกรองปัจจุบัน</small></div>
          <div class="stock-overview-available"><span>พร้อมขาย</span><strong>${overview.available}</strong><small>หน่วยที่หยิบขายได้</small></div>
          <div><span>ถูกจอง</span><strong>${overview.reserved}</strong><small>รอปิดการขาย</small></div>
          <div class="stock-overview-low"><span>ต้องเติมสต๊อก</span><strong>${overview.lowStock}</strong><small>ต่ำกว่าเกณฑ์ที่ตั้งไว้</small></div>
        </div>
        <div class="stock-browser">
          <details class="stock-filter-drawer" data-stock-filter-drawer ${categoryFilter || typeFilter || modelFilter || availableOnly ? "open" : ""}>
            <summary><span class="stock-filter-summary-label"><span class="stock-filter-icon" aria-hidden="true"></span><span>ตัวกรองสินค้า</span></span><strong>${activeFilterCount ? `${activeFilterCount} ตัวกรอง` : "ยังไม่กรอง"}</strong><span class="stock-filter-chevron" aria-hidden="true"></span></summary>
            <aside class="stock-filter-panel">
              <div class="stock-filter-panel-head">
                <div><h2>กรองสินค้า</h2><p>เลือกหมวดหมู่ ประเภท และรุ่นตามลำดับ</p></div>
                <a class="stock-filter-reset ${activeFilterCount || keyword ? "" : "is-disabled"}" href="/stock" ${activeFilterCount || keyword ? "" : "aria-disabled=\"true\" tabindex=\"-1\""}>ล้างทั้งหมด</a>
              </div>
              <div class="stock-filter-availability" role="group" aria-label="สถานะสินค้า">
                <span>สถานะสินค้า</span>
                <div class="stock-filter-segments">
                  <a class="${availableOnly ? "" : "active"}" href="${escapeHtml(filterHref({ available: false }))}" ${availableOnly ? "" : "aria-current=\"page\""}>ทั้งหมด</a>
                  <a class="${availableOnly ? "active" : ""}" href="${escapeHtml(filterHref({ available: true }))}" ${availableOnly ? "aria-current=\"page\"" : ""}>พร้อมขาย</a>
                </div>
              </div>
              <div class="stock-filter-groups">
                ${filterGroup({ key: "category", title: "หมวดหมู่", hint: "เลือกกลุ่มสินค้าหลัก", items: categories, selected: categoryFilter, resets: { type: "", model: "" }, allCount: inventoryRows.length })}
                ${filterGroup({ key: "type", title: "ประเภท", hint: categoryFilter ? `ตัวเลือกใน ${categoryFilter}` : "เลือกหมวดหมู่ก่อน", items: types, selected: typeFilter, resets: { model: "" }, allCount: rowsInCategory.length, enabled: Boolean(categoryFilter), emptyMessage: "เลือกหมวดหมู่เพื่อดูประเภทสินค้า" })}
                ${filterGroup({ key: "model", title: "รุ่น", hint: typeFilter ? `ตัวเลือกใน ${typeFilter}` : "เลือกประเภทก่อน", items: models, selected: modelFilter, allCount: rowsInType.length, enabled: Boolean(typeFilter), emptyMessage: "เลือกประเภทเพื่อดูรุ่นสินค้า" })}
              </div>
            </aside>
          </details>
          <div class="stock-results">
            <div class="stock-filter-summary">
              <span class="tag info">${products.rows.length} รายการ</span>
              ${activeFilterChips ? `<div class="stock-active-filters" aria-label="ตัวกรองที่ใช้งาน">${activeFilterChips}</div>` : `<span class="stock-filter-default-summary">แสดงสินค้าทั้งหมด</span>`}
            </div>
        ${products.rows.length ? `<div class="stock-desktop-table">${table(
          ["สินค้า", "รายละเอียด", "สต๊อก", "พร้อมขาย", "SN", "ราคา", "จัดการ"],
          products.rows.map((p) => {
            const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
            const lowStock = available <= Number(p.low_stock_threshold || 0);
            return [
              `<div class="stock-product-cell"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.sku)}</span></div>`,
              `<div class="stock-detail-cell"><strong>${escapeHtml([p.brand, p.model].filter(Boolean).join(" / ") || "ไม่ระบุรุ่น")}</strong><span>${escapeHtml(p.part_type || "ไม่ระบุประเภท")} · ${escapeHtml(p.category_name)}</span></div>`,
              `<div class="stock-quantity-cell"><strong>${Number(p.stock_on_hand)}</strong><span>จอง ${Number(p.stock_reserved)}</span></div>`,
              `<span class="stock-availability ${lowStock ? "is-low" : ""}"><strong>${available}</strong><small>${lowStock ? "ต้องเติม" : "พร้อมขาย"}</small></span>`,
              p.track_serial ? `<span class="tag ok">${Number(p.serial_available || 0)}</span>` : `<span class="muted">ไม่คุม</span>`,
              `<div class="stock-price-cell"><strong>${money.format(p.price)}</strong><span>ทุน ${money.format(p.cost)}</span></div>`,
              `<div class="actions stock-row-actions"><button type="button" data-stock-adjust data-product-id="${p.id}" data-product-name="${escapeHtml(p.name)}" data-product-sku="${escapeHtml(p.sku)}" data-product-available="${available}" data-product-on-hand="${Number(p.stock_on_hand)}" data-product-reserved="${Number(p.stock_reserved)}" data-product-cost="${Number(p.cost || 0)}">ปรับสต๊อก</button><a class="button secondary" href="/products/${p.id}/edit">แก้ไข</a>${p.track_serial ? `<a class="button secondary" href="/products/${p.id}/serials">SN</a>` : ""}</div>`,
            ];
          }),
          true,
        )}</div>
        <div class="stock-mobile-list">${stockMobileCards}</div>` : `<div class="stock-empty-state"><span class="stock-empty-icon" aria-hidden="true"></span><h3>ไม่พบสินค้าที่ตรงกับเงื่อนไข</h3><p>ลองเปลี่ยนคำค้นหา หรือล้างตัวกรองบางรายการแล้วค้นหาอีกครั้ง</p><a class="button secondary" href="/stock">ล้างตัวกรอง</a></div>`}
          </div>
        </div>
      </section>
      <script src="/public/js/pages/stock.js?v=20260813-filter-v2" defer></script>
      <template data-stock-adjust-template>
        <div class="modal-window stock-adjust-modal" role="dialog" aria-modal="true" aria-labelledby="stock-adjust-title">
          <div class="modal-head"><div><span class="tag info">ปรับสต๊อก</span><h2 id="stock-adjust-title">ปรับจำนวนสินค้า</h2><p class="muted" data-stock-adjust-product></p></div><button type="button" class="secondary" data-close-stock-adjust>ปิด</button></div>
          <div class="stock-adjust-summary"><div><span>มีทั้งหมด</span><strong data-stock-adjust-on-hand>-</strong></div><div><span>จอง</span><strong data-stock-adjust-reserved>-</strong></div><div><span>พร้อมขาย</span><strong data-stock-adjust-available>-</strong></div></div>
          <form method="post" action="/stock" class="form-grid stock-adjust-form"><input type="hidden" name="product_id" data-stock-adjust-product-id><div><label>รายการ</label><input type="text" data-stock-adjust-product-label readonly></div><div><label>ประเภท *</label><select name="movement_type" required><option value="receive">รับสินค้าเข้า</option><option value="adjust_in">ปรับเพิ่ม</option><option value="adjust_out">ปรับลด</option><option value="damage">เสีย / เคลม</option></select></div><div><label>จำนวน *</label><input name="quantity" data-stock-adjust-quantity type="number" min="1" value="1" required inputmode="numeric"></div><div><label>ต้นทุนต่อหน่วย</label><input name="unit_cost" data-stock-adjust-cost type="number" min="0" step="0.01" value="0"></div><div class="span-2"><label>หมายเหตุ</label><input name="note" placeholder="เช่น รับของล็อตใหม่ / นับสต๊อก / สินค้าชำรุด"></div><div class="span-2 actions"><button type="submit">บันทึกการปรับสต๊อก</button><button type="button" class="secondary" data-close-stock-adjust>ยกเลิก</button></div></form>
        </div>
      </template>
      <section class="panel">
        <h2>ประวัติสต๊อก</h2>
        ${table(
          ["เวลา", "SKU", "สินค้า", "ประเภท", "จำนวน", "หมายเหตุ"],
          movements.rows.map((m) => [
            new Date(m.created_at).toLocaleString("th-TH"),
            m.sku,
            m.name,
            m.movement_type,
            m.quantity,
            m.note || "-",
          ]),
        )}
      </section>`,
    }),
  );
}

async function createStockMovement(req, res, session) {
  const data = await body(req);
  const qty = Math.max(1, Math.trunc(toNumber(data.quantity, 1)));
  const sign = ["adjust_out", "damage"].includes(data.movement_type) ? -1 : 1;
  const client = await pool.connect();
  try {
    await client.query("begin");
    const product = await client.query("select sku, track_serial, stock_on_hand, stock_reserved from products where id = $1 for update", [
      data.product_id,
    ]);
    if (!product.rows.length) {
      await client.query("rollback");
      return redirect(res, "/stock?error=stock");
    }
    const nextStock = Number(product.rows[0].stock_on_hand) + qty * sign;
    if (nextStock < Number(product.rows[0].stock_reserved) || nextStock < 0) {
      await client.query("rollback");
      return redirect(res, "/stock?error=stock");
    }
    await client.query(
      "update products set stock_on_hand = stock_on_hand + $1, updated_at = now() where id = $2",
      [qty * sign, data.product_id],
    );
    await client.query(
      `insert into stock_movements
        (product_id, movement_type, quantity, unit_cost, reference_type, note, created_by)
       values ($1,$2,$3,$4,'manual',$5,$6)`,
      [data.product_id, data.movement_type, qty * sign, toNumber(data.unit_cost), data.note || null, session.id],
    );
    if (sign > 0 && product.rows[0].track_serial) {
      await createProductSerials(client, {
        productId: data.product_id,
        sku: product.rows[0].sku,
        quantity: qty,
        note: data.note || "สร้างจากการรับเข้า/ปรับเพิ่ม",
      });
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  redirect(res, "/stock");
}

export { stockPage, createStockMovement };
