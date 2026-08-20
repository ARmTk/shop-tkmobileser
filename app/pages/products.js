import * as shared from "../core/shared.js";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;

async function productsPage(req, res, session) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const createOnly = url.searchParams.get("create") === "1";
  if (!createOnly) return redirect(res, "/stock");
  const keyword = url.searchParams.get("q")?.trim() || "";
  const categoryFilter = url.searchParams.get("category_id") || "";
  const brandFilter = url.searchParams.get("brand") || "";
  const modelFilter = url.searchParams.get("model") || "";
  const statusFilter = url.searchParams.get("status") || "";
  const stockFilter = url.searchParams.get("stock") || "";
  const [products, categories, brands, models] = await Promise.all([
    pool.query(`
      select p.*, c.name as category_name,
        (select count(*)::int from product_serials ps where ps.product_id = p.id and ps.status = 'available') as serial_available
      from products p
      left join categories c on c.id = p.category_id
      where ($1::text = '' or concat_ws(' ', p.sku, p.name, p.brand, p.model, p.part_type, p.compatible_models, c.name) ilike '%' || $1 || '%')
        and ($2::int is null or p.category_id = $2::int)
        and ($3::text = '' or p.brand = $3::text)
        and ($4::text = '' or p.model = $4::text)
        and (
          $5::text = ''
          or ($5::text = 'active' and p.is_active)
          or ($5::text = 'inactive' and not p.is_active)
        )
        and (
          $6::text = ''
          or ($6::text = 'low' and p.is_active and (p.stock_on_hand - p.stock_reserved) <= p.low_stock_threshold)
        )
      order by p.created_at desc
    `, [keyword, categoryFilter || null, brandFilter, modelFilter, statusFilter, stockFilter]),
    pool.query(
      `select * from categories
       where name = any($1::text[])
       order by array_position($1::text[], name)`,
      [productCategories],
    ),
    pool.query("select * from phone_brands order by name"),
    pool.query(`
      select m.*, b.name as brand_name
      from phone_models m
      join phone_brands b on b.id = m.brand_id
      order by b.name, m.device_group, m.device_type, m.name
    `),
  ]);
  const categoryFilterOptions = categories.rows
    .map((c) => `<option value="${c.id}" ${String(c.id) === categoryFilter ? "selected" : ""}>${escapeHtml(c.name)}</option>`)
    .join("");
  const brandFilterOptions = brands.rows
    .map((b) => `<option value="${escapeHtml(b.name)}" ${b.name === brandFilter ? "selected" : ""}>${escapeHtml(b.name)}</option>`)
    .join("");
  const modelFilterOptions = models.rows
    .map((m) => `<option value="${escapeHtml(m.name)}" data-brand="${escapeHtml(m.brand_name)}" ${m.name === modelFilter ? "selected" : ""}>${escapeHtml(m.device_group)} / ${escapeHtml(m.device_type)} - ${escapeHtml(m.name)}</option>`)
    .join("");
  if (createOnly) {
    return res.end(
      page({
        title: "เพิ่มสินค้า",
        active: "/stock",
        session,
        content: `<section class="panel"><div class="actions" style="justify-content: space-between;"><div><h2>เพิ่มสินค้า</h2><p class="muted">สร้างสินค้าใหม่ กำหนดราคา ยอดตั้งต้น และข้อมูลสำหรับสต๊อก</p></div><a class="button secondary" href="/stock">กลับสินค้าและสต๊อก</a></div>${productForm({ action: "/products", categories, brands, models, submitLabel: "เพิ่มสินค้า", includeInitialStock: true })}</section>`,
      }),
    );
  }
  res.end(
    page({
      title: "เพิ่มรายการสินค้า",
      active: "/stock",
      session,
      content: `
      <section class="panel">
        <div class="actions" style="justify-content: space-between;">
          <div>
            <h2>เพิ่มรายการสินค้า</h2>
            <p class="muted">ใช้สร้างรหัสสินค้าใหม่ กำหนดข้อมูล รุ่น รูป ราคา และยอดตั้งต้นครั้งแรก</p>
          </div>
          <a class="button secondary" href="/stock">ดูยอดสต๊อก</a>
        </div>
        ${productForm({ action: "/products", categories, brands, models, submitLabel: "เพิ่มสินค้า", includeInitialStock: true })}
      </section>
      <section class="panel">
        <h2>ค้นหาและตัวกรอง</h2>
        <form method="get" action="/products" class="form-grid">
          <div class="span-2"><label>ค้นหา</label><input name="q" value="${escapeHtml(keyword)}" placeholder="SKU, ชื่อสินค้า, รุ่น, ประเภท"></div>
          <div><label>หมวดหมู่</label><select name="category_id"><option value="">ทั้งหมด</option>${categoryFilterOptions}</select></div>
          <div><label>แบรนด์</label><select name="brand"><option value="">ทั้งหมด</option>${brandFilterOptions}</select></div>
          <div><label>รุ่นหลัก</label><select name="model"><option value="">ทั้งหมด</option>${modelFilterOptions}</select></div>
          <div><label>สถานะ</label><select name="status"><option value="">ทั้งหมด</option><option value="active" ${statusFilter === "active" ? "selected" : ""}>เปิดใช้งาน</option><option value="inactive" ${statusFilter === "inactive" ? "selected" : ""}>ปิดใช้งาน</option></select></div>
          <div><label>สต๊อก</label><select name="stock"><option value="">ทั้งหมด</option><option value="low" ${stockFilter === "low" ? "selected" : ""}>ใกล้หมด</option></select></div>
          <div><label>&nbsp;</label><button type="submit">กรอง</button></div>
          <div><label>&nbsp;</label><a class="button secondary" href="/products">ล้างตัวกรอง</a></div>
        </form>
      </section>
      <section class="panel">
        <div class="actions" style="justify-content: space-between;">
          <h2>รายการสินค้า</h2>
          <span class="muted">พบ ${products.rows.length} รายการ</span>
        </div>
        ${table(
          ["รูป", "SKU", "ชื่อ", "สถานะ", "หมวดหมู่", "แบรนด์", "รุ่น", "ประเภท", "หน่วย", "ที่มา", "รับประกัน", "คุม SN", "วันที่นำเข้า", "พร้อมขาย", "หน้าร้าน", "ขายส่ง", "ตัดในร้าน", "จัดการ"],
          products.rows.map((p) => [
            p.image_path ? `<img class="product-thumb" src="${escapeHtml(p.image_path)}" alt="${escapeHtml(p.name)}">` : "-",
            escapeHtml(p.sku),
            escapeHtml(p.name),
            p.is_active ? `<span class="tag ok">เปิดใช้งาน</span>` : `<span class="tag warn">ปิดใช้งาน</span>`,
            escapeHtml(p.category_name || "-"),
            escapeHtml(p.brand || "-"),
            escapeHtml(p.model || p.compatible_models || "-"),
            escapeHtml(p.part_type || p.category_name || "-"),
            escapeHtml(p.unit || "ชิ้น"),
            escapeHtml(p.supplier || "-"),
            escapeHtml(p.warranty || "-"),
            p.track_serial ? `<span class="tag ok">รายชิ้น ${Number(p.serial_available || 0)}</span>` : `<span class="muted">รวม</span>`,
            escapeHtml(p.imported_at ? new Date(p.imported_at).toLocaleDateString("th-TH") : "-"),
            Number(p.stock_on_hand) - Number(p.stock_reserved),
            money.format(p.price),
            money.format(p.wholesale_price),
            money.format(p.internal_price),
            `<div class="actions"><a class="button secondary" href="/products/${p.id}/edit">แก้ไขข้อมูล</a><a class="button secondary" href="/products/${p.id}/serials">ดู SN</a><a class="button secondary" href="/stock?q=${encodeURIComponent(p.sku)}">ดูสต๊อก</a><form method="post" action="/products/${p.id}/toggle"><button class="${p.is_active ? "danger" : ""}" type="submit">${p.is_active ? "ปิดใช้งาน" : "เปิดใช้งาน"}</button></form></div>`,
          ]),
          true,
        )}
      </section>`,
    }),
  );
}

async function phoneModelsPage(req, res, session) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const brandFilter = url.searchParams.get("brand_id") || "";
  const groupFilter = url.searchParams.get("device_group") || "";
  const deviceFilter = url.searchParams.get("device_type") || "";
  const [brands, models] = await Promise.all([
    pool.query("select * from phone_brands order by name"),
    pool.query(
      `
      select m.*, b.name as brand_name
      from phone_models m
      join phone_brands b on b.id = m.brand_id
      where ($1::int is null or b.id = $1::int)
        and ($2::text is null or m.device_group = $2::text)
        and ($3::text is null or m.device_type = $3::text)
      order by b.name, m.device_group, m.device_type, m.name
    `,
      [brandFilter || null, groupFilter || null, deviceFilter || null],
    ),
  ]);
  const brandSelectOptions = brands.rows
    .map((b) => `<option value="${b.id}" ${String(b.id) === brandFilter ? "selected" : ""}>${escapeHtml(b.name)}</option>`)
    .join("");
  const groupOptions = deviceGroups
    .map((group) => `<option value="${escapeHtml(group)}" ${group === groupFilter ? "selected" : ""}>${escapeHtml(group)}</option>`)
    .join("");
  const seenTypes = [...new Set(models.rows.map((m) => m.device_type).filter(Boolean))];
  const deviceTypes = [...new Set([...seenTypes, "iPhone", "Apple Watch", "iPad", "MacBook"])];
  const deviceOptions = deviceTypes
    .map((type) => `<option value="${escapeHtml(type)}" ${type === deviceFilter ? "selected" : ""}>${escapeHtml(type)}</option>`)
    .join("");

  res.end(
    page({
      title: "รุ่นอุปกรณ์",
      active: "/phone-models",
      session,
      content: `
      <section class="panel">
        <h2>เพิ่มแบรนด์</h2>
        <form method="post" action="/phone-brands" class="form-grid">
          <div class="span-2"><label>ชื่อแบรนด์</label><input name="name" required placeholder="เช่น Samsung, OPPO, vivo"></div>
          <div><label>&nbsp;</label><button type="submit">เพิ่มแบรนด์</button></div>
        </form>
      </section>
      <section class="panel">
        <h2>ตัวกรอง</h2>
        <form method="get" action="/phone-models" class="form-grid">
          <div><label>แบรนด์</label><select name="brand_id"><option value="">ทั้งหมด</option>${brandSelectOptions}</select></div>
          <div><label>ประเภทกลาง</label><select name="device_group"><option value="">ทั้งหมด</option>${groupOptions}</select></div>
          <div><label>ซีรีส์/ประเภทตามแบรนด์</label><select name="device_type"><option value="">ทั้งหมด</option>${deviceOptions}</select></div>
          <div><label>&nbsp;</label><button type="submit">กรอง</button></div>
          <div><label>&nbsp;</label><a class="button secondary" href="/phone-models">ล้าง</a></div>
        </form>
      </section>
      <section class="panel">
        <h2>เพิ่มรุ่นอุปกรณ์</h2>
        <form method="post" action="/phone-models" class="form-grid">
          <div><label>แบรนด์</label><select name="brand_id" required>${brands.rows
            .map((b) => `<option value="${b.id}">${escapeHtml(b.name)}</option>`)
            .join("")}</select></div>
          <div><label>ประเภทกลาง</label><select name="device_group">${deviceGroups
            .map((group) => `<option>${escapeHtml(group)}</option>`)
            .join("")}</select></div>
          <div><label>ซีรีส์/ประเภทตามแบรนด์</label><input name="device_type" required placeholder="เช่น iPhone, Galaxy, Redmi"></div>
          <div class="span-2"><label>ชื่อรุ่น</label><input name="name" required placeholder="เช่น iPhone 13 Pro Max, Galaxy S24"></div>
          <div><label>&nbsp;</label><button type="submit">เพิ่มรุ่น</button></div>
        </form>
      </section>
      <section class="panel">
        <h2>รายการแบรนด์</h2>
        <p class="muted">เพิ่มเฉพาะแบรนด์ที่ร้านใช้งานจริง เพื่อลดความรกตอนเลือกสินค้า</p>
        <table>
          <thead><tr><th>แบรนด์</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${brands.rows
              .map(
                (b) => `
                <tr>
                  <td>
                    <form method="post" action="/phone-brands/${b.id}/update" class="actions">
                      <input name="name" value="${escapeHtml(b.name)}" required>
                      <button type="submit">บันทึก</button>
                    </form>
                  </td>
                  <td>
                    <form method="post" action="/phone-brands/${b.id}/delete" onsubmit="return confirm('ลบแบรนด์นี้? ถ้ายังมีรุ่นอยู่ ระบบจะไม่ลบให้');">
                      <button class="danger" type="submit">ลบ</button>
                    </form>
                  </td>
                </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </section>
      <section class="panel">
        <h2>รายการรุ่นอุปกรณ์</h2>
        <table>
          <thead><tr><th>แบรนด์</th><th>ประเภทกลาง</th><th>ซีรีส์/ประเภทตามแบรนด์</th><th>รุ่น</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${
              models.rows.length
                ? models.rows
                    .map(
                      (m) => `
                    <tr>
                      <td>${escapeHtml(m.brand_name)}</td>
                      <td>
                        <form method="post" action="/phone-models/${m.id}/update" class="actions">
                          <select name="device_group">
                            ${deviceGroups
                              .map((group) => `<option value="${escapeHtml(group)}" ${group === m.device_group ? "selected" : ""}>${escapeHtml(group)}</option>`)
                              .join("")}
                          </select>
                      </td>
                      <td><input name="device_type" value="${escapeHtml(m.device_type)}" required></td>
                      <td><input name="name" value="${escapeHtml(m.name)}" required></td>
                      <td class="actions">
                          <button type="submit">บันทึก</button>
                        </form>
                        <form method="post" action="/phone-models/${m.id}/delete" onsubmit="return confirm('ลบรุ่นนี้?');">
                          <button class="danger" type="submit">ลบ</button>
                        </form>
                      </td>
                    </tr>`,
                    )
                    .join("")
                : `<tr><td colspan="5" class="muted">ไม่พบข้อมูลตามตัวกรอง</td></tr>`
            }
          </tbody>
        </table>
      </section>`,
    }),
  );
}

async function createProduct(req, res, session) {
  const data = await formData(req);
  const initialStock = Math.max(0, Math.trunc(toNumber(data.initial_stock)));
  const imagePath = await saveProductImage(data.files?.product_image);
  const category = await pool.query("select name from categories where id = $1", [data.category_id || null]);
  const categoryName = category.rows[0]?.name || "";
  const unit = productUnits.includes(data.unit) ? data.unit : productUnits[0];
  let partType = data.part_type || null;
  if (categoryName === "เครื่องมือ") {
    partType = null;
  } else if (categoryName === "อะไหล่" && !sparePartTypes.includes(partType)) {
    partType = null;
  } else if (categoryName === "accessory" && !accessoryTypes.includes(partType)) {
    partType = null;
  }
  const sku =
    data.sku?.trim().toUpperCase() ||
    (await nextProductSku({
      categoryName,
      brand: data.brand,
      model: data.model,
      partType,
    }));
  const trackSerial = data.track_serial === "on";
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await client.query(
      `insert into products
        (sku, name, category_id, brand, model, part_type, unit, compatible_models, color, location, supplier, warranty, imported_at, image_path, cost, price, wholesale_price, internal_price, stock_on_hand, low_stock_threshold, track_serial)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       returning id`,
      [
        sku,
        data.name.trim(),
        data.category_id || null,
        data.brand || null,
        data.model || null,
        partType,
        unit,
        data.compatible_models || null,
        data.color || null,
        data.location || null,
        data.supplier || null,
        data.warranty || null,
        data.imported_at || null,
        imagePath,
        toNumber(data.cost),
        toNumber(data.price),
        toNumber(data.wholesale_price),
        toNumber(data.internal_price),
        initialStock,
        Math.max(0, Math.trunc(toNumber(data.low_stock_threshold, 1))),
        trackSerial,
      ],
    );
    if (initialStock > 0) {
      await client.query(
        `insert into stock_movements
          (product_id, movement_type, quantity, unit_cost, reference_type, note, created_by)
         values ($1, 'initial', $2, $3, 'product', 'สต๊อกเริ่มต้น', $4)`,
        [result.rows[0].id, initialStock, toNumber(data.cost), session.id],
      );
      if (trackSerial) {
        await createProductSerials(client, {
          productId: result.rows[0].id,
          sku,
          quantity: initialStock,
          note: "สร้างจากสต๊อกตั้งต้น",
        });
      }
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

async function editProductPage(req, res, session, id) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const deleteError = url.searchParams.get("delete_error") || "";
  const [product, categories, brands, models] = await Promise.all([
    pool.query(
      `select p.*,
         (select count(*)::int from order_items oi where oi.product_id = p.id) as order_item_count,
         (select count(*)::int from order_returns r where r.product_id = p.id) as return_count,
         (select count(*)::int
            from order_item_serials ois
            join product_serials ps on ps.id = ois.product_serial_id
           where ps.product_id = p.id) as assigned_serial_count
       from products p
       where p.id = $1`,
      [id],
    ),
    pool.query(
      `select * from categories
       where name = any($1::text[])
       order by array_position($1::text[], name)`,
      [productCategories],
    ),
    pool.query("select * from phone_brands order by name"),
    pool.query(`
      select m.*, b.name as brand_name
      from phone_models m
      join phone_brands b on b.id = m.brand_id
      order by b.name, m.device_group, m.device_type, m.name
    `),
  ]);
  if (!product.rows.length) return notFound(res);
  const p = product.rows[0];
  const hasSalesHistory = Number(p.order_item_count) + Number(p.return_count) + Number(p.assigned_serial_count) > 0;
  const deleteBlocked = hasSalesHistory || Number(p.stock_reserved) > 0;
  const deleteErrorMessage = deleteError === "confirmation"
    ? `กรุณาพิมพ์ SKU ${p.sku} ให้ตรงก่อนลบสินค้า`
    : deleteError === "history"
      ? "ลบถาวรไม่ได้ เพราะสินค้านี้มีประวัติออเดอร์ คืนสินค้า หรือ SN ที่ผูกกับการขาย กรุณาปิดใช้งานแทน"
      : deleteError === "reserved"
        ? "ลบถาวรไม่ได้ เพราะสินค้านี้มีสต๊อกที่ถูกจองอยู่ กรุณายกเลิกการจองก่อน"
        : "";
  res.end(
    page({
      title: `แก้ไขสินค้า ${p.sku}`,
      active: "/stock",
      session,
      content: `
      <section class="panel">
        <div class="actions" style="justify-content: space-between;">
           <h2>แก้ไขสินค้า</h2>
           <div class="actions">
             <a class="button secondary" href="/products/${p.id}/serials">ดู SN / บาร์โค้ด</a>
             <a class="button secondary" href="/stock?q=${encodeURIComponent(p.sku)}">ดูสต๊อกสินค้านี้</a>
             <a class="button secondary" href="/stock">กลับสินค้าและสต๊อก</a>
           </div>
        </div>
        ${p.image_path ? `<p><img class="product-thumb large" src="${escapeHtml(p.image_path)}" alt="${escapeHtml(p.name)}"></p>` : ""}
        ${productForm({ action: `/products/${p.id}`, product: p, categories, brands, models, submitLabel: "บันทึกสินค้า" })}
      </section>
      <section class="panel product-delete-panel">
        <h2>ลบสินค้า</h2>
        ${deleteErrorMessage ? `<div class="notice warn">${escapeHtml(deleteErrorMessage)}</div>` : ""}
        ${deleteBlocked
          ? `<div class="notice warn">สินค้านี้ลบถาวรไม่ได้ เนื่องจากมี${hasSalesHistory ? "ประวัติการขาย/คืนสินค้า" : "สต๊อกที่ถูกจอง"} กรุณาใช้ “ปิดใช้งาน” เพื่อเก็บประวัติเดิมไว้</div>
             <form method="post" action="/products/${p.id}/toggle"><button type="submit" class="danger">${p.is_active ? "ปิดใช้งานสินค้า" : "เปิดใช้งานสินค้า"}</button></form>`
          : `<p class="muted">การลบจะนำสินค้า สต๊อกคงเหลือ ประวัติการปรับสต๊อก และ SN ที่ยังไม่ผูกกับการขายออกถาวร</p>
             <form method="post" action="/products/${p.id}/delete" class="form-grid" data-delete-product-form>
               <div class="span-2"><label>พิมพ์ SKU <strong>${escapeHtml(p.sku)}</strong> เพื่อยืนยัน</label><input name="confirmation" required autocomplete="off" placeholder="${escapeHtml(p.sku)}"></div>
               <div class="span-2 actions"><button type="submit" class="danger">ลบสินค้าถาวร</button></div>
             </form>`}
      </section>`,
    }),
  );
}

async function productSerialsPage(req, res, session, id) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const statusFilter = url.searchParams.get("status") || "";
  const keyword = url.searchParams.get("q")?.trim() || "";
  const product = await pool.query(
    `select p.*, c.name as category_name,
       (select count(*)::int from product_serials ps where ps.product_id = p.id and ps.status = 'available') as serial_available,
       (select count(*)::int from product_serials ps where ps.product_id = p.id and ps.status = 'sold') as serial_sold,
       (select count(*)::int from product_serials ps where ps.product_id = p.id) as serial_total
     from products p
     left join categories c on c.id = p.category_id
     where p.id = $1`,
    [id],
  );
  if (!product.rows.length) return notFound(res);
  const p = product.rows[0];
  const serials = await pool.query(
    `select ps.*, o.order_no
     from product_serials ps
     left join orders o on o.id = ps.order_id
     where ps.product_id = $1
       and ($2::text = '' or ps.status = $2::text)
       and ($3::text = '' or concat_ws(' ', ps.serial_code, ps.note, o.order_no) ilike '%' || $3 || '%')
     order by ps.created_at desc, ps.id desc
     limit 500`,
    [id, statusFilter, keyword],
  );
  const available = Number(p.serial_available || 0);
  const stockOnHand = Number(p.stock_on_hand || 0);
  const missing = Math.max(0, stockOnHand - available);
  const generated = Number(url.searchParams.get("generated") || 0);
  const error = url.searchParams.get("error") || "";

  res.end(
    page({
      title: `SN ${p.sku}`,
      active: "/stock",
      session,
      content: `
      <section class="panel">
        <div class="actions" style="justify-content: space-between;">
          <div>
            <h2>SN / บาร์โค้ดรายชิ้น</h2>
            <p class="muted">${escapeHtml(p.sku)} - ${escapeHtml(p.name)}</p>
          </div>
          <div class="actions">
            <a class="button secondary" href="/products/${p.id}/edit">แก้ไขสินค้า</a>
            <a class="button secondary" href="/stock">กลับสินค้าและสต๊อก</a>
          </div>
        </div>
        ${generated ? `<div class="notice ok">สร้าง SN เพิ่มแล้ว ${generated} รายการ</div>` : ""}
        ${error === "none" ? `<div class="notice warn">ไม่มีจำนวนที่ต้องสร้างเพิ่ม ตอนนี้ SN พร้อมขายตรงกับสต๊อกคงเหลือแล้ว</div>` : ""}
        <div class="grid cols-4">
          <div class="metric"><div class="label">สต๊อกคงเหลือ</div><div class="value">${stockOnHand}</div></div>
          <div class="metric"><div class="label">SN พร้อมขาย</div><div class="value">${available}</div></div>
          <div class="metric"><div class="label">ขายแล้ว</div><div class="value">${Number(p.serial_sold || 0)}</div></div>
          <div class="metric"><div class="label">ต้องสร้างเพิ่ม</div><div class="value">${missing}</div></div>
        </div>
        <div class="actions" style="margin-top: 14px;">
          <form method="post" action="/products/${p.id}/serials/generate">
            <button type="submit" ${missing <= 0 ? "disabled" : ""}>สร้าง SN จากสต๊อกคงเหลือ</button>
          </form>
          <span class="muted">ใช้สำหรับสินค้าเก่าที่มีจำนวนคงเหลือ แต่ยังไม่เคยสร้าง SN รายชิ้น</span>
        </div>
      </section>
      <section class="panel no-print label-designer" data-label-designer>
        <div class="actions label-designer-head">
          <div>
            <span class="label-eyebrow">LABEL WORKSPACE</span>
            <h2>ตั้งค่าพิมพ์สติ๊กเกอร์</h2>
            <p class="muted">30 × 20 มม. แนวนอน · Code 128 · เลือก SN แล้วพิมพ์ได้ทันที</p>
          </div>
          <div class="label-print-action">
            <span class="tag info"><strong data-selected-label-count>0</strong> SN ที่เลือก</span>
            <button type="button" class="secondary" data-open-label-settings>ตั้งค่าเครื่องพิมพ์</button>
            <button type="button" data-print-labels>พิมพ์ฉลาก</button>
          </div>
        </div>
        <div class="actions label-selection-actions">
          <button type="button" class="secondary" data-select-labels="all">เลือกทั้งหมด</button>
          <button type="button" class="secondary" data-select-labels="available">เลือกเฉพาะพร้อมขาย</button>
          <button type="button" class="secondary" data-select-labels="none">ยกเลิกทั้งหมด</button>
        </div>
        <div class="modal-backdrop" data-label-settings-modal hidden>
          <div class="modal-window label-settings-modal" role="dialog" aria-modal="true" aria-labelledby="label-settings-title">
            <div class="modal-head">
              <div>
                <span class="label-eyebrow">PRINTER SETTINGS</span>
                <h2 id="label-settings-title">ตั้งค่าเครื่องพิมพ์</h2>
                <p class="muted">ค่าจะถูกบันทึกไว้ในเบราว์เซอร์เครื่องนี้อัตโนมัติ</p>
              </div>
              <button type="button" class="secondary" data-close-label-settings>ปิด</button>
            </div>
            <div class="label-controls">
              <div><label>ขนาดกระดาษ</label><select data-label-preset><option value="30x20" selected>30 x 20 มม. · แนวนอน</option><option value="40x30">40 x 30 มม.</option><option value="50x30">50 x 30 มม.</option><option value="60x40">60 x 40 มม.</option><option value="80x50">80 x 50 มม.</option><option value="custom">กำหนดเอง</option></select></div>
              <div><label>กว้าง (มม.)</label><input type="number" min="20" max="110" step="1" value="30" data-label-width></div>
              <div><label>สูง (มม.)</label><input type="number" min="15" max="150" step="1" value="20" data-label-height></div>
              <div><label>ระยะขอบ (มม.)</label><input type="number" min="0" max="10" step="0.5" value="2" data-label-padding></div>
              <div><label>ช่องว่าง (มม.)</label><input type="number" min="0" max="10" step="0.5" value="0" data-label-gap></div>
              <div><label>จำนวนต่อแถว</label><input type="number" min="1" max="5" step="1" value="1" data-label-columns></div>
            </div>
            <div class="label-options">
              <label class="checkline"><input type="checkbox" checked data-label-show-name> แสดงชื่อสินค้า</label>
              <label class="checkline"><input type="checkbox" checked data-label-show-sn> แสดงเลข SN</label>
              <span class="muted">ใช้ Code 128 แบบกระชับ เหมาะกับฉลากขนาดเล็ก</span>
            </div>
            <input type="hidden" value="4barcode" data-label-printer-profile>
            <div class="printer-profile-card">
              <div>
                <strong>4BARCODE 4B-2054A</strong>
                <span class="muted">ตั้งฉลาก 30 × 20 มม. แนวนอน ระยะขอบ 2 มม. และ 1 ใบต่อแถว</span>
                <small class="muted">ในหน้าพิมพ์ Chrome ให้เลือก Scale 100%, Margins None และปิด Headers and footers</small>
              </div>
              <button type="button" class="secondary" data-apply-printer-profile>ใช้ค่ามาตรฐาน</button>
            </div>
            <div class="printer-profile-card">
              <div>
                <strong>iMac / macOS</strong>
                <span class="muted">ตั้งฉลาก 30 × 20 มม. แนวนอน ระยะขอบ 2 มม. และ 1 ใบต่อแถว</span>
                <small class="muted">ทำครั้งเดียวต่อ iMac แล้วกดพิมพ์จากหน้าเว็บได้ทันที</small>
              <details class="label-printer-guide">
                <summary>ดูคู่มือติดตั้งทีละขั้น</summary>
                <ol>
                  <li>เปิดเครื่อง 4BARCODE และต่อ USB เข้ากับ iMac</li>
                  <li>ดาวน์โหลด ZIP แล้วดับเบิลคลิกเพื่อแตกไฟล์</li>
                  <li>คลิกขวา “TK-30x20-4B-2054A.command” → Open → Open</li>
                  <li>ใส่รหัสผ่าน iMac และกด Allow หากถามสิทธิ์ Downloads</li>
                  <li>Chrome Settings → Downloads → ปิด “ถามตำแหน่งบันทึกไฟล์ก่อนดาวน์โหลด”</li>
                  <li>เลือก SN 1 รายการ แล้วกด “พิมพ์ฉลาก”</li>
                </ol>
              </details>
              </div>
              <div class="actions">
                <a class="button secondary" href="/downloads/TK-30x20-4B-2054A-iMac.zip" download>ดาวน์โหลดชุดติดตั้ง + คู่มือ</a>
                <button type="button" class="secondary" data-apply-imac-printer-profile>ใช้ preset iMac</button>
              </div>
            </div>
            <div class="actions label-settings-footer">
              <span class="muted" data-label-profile-status aria-live="polite"></span>
              <button type="button" data-close-label-settings>บันทึกและปิด</button>
            </div>
          </div>
        </div>
      </section>
      <section class="panel no-print serial-search-panel">
        <form method="get" action="/products/${p.id}/serials" class="serial-search-toolbar">
          <div class="serial-search-heading">
            <h2>ค้นหา SN</h2>
            <span class="muted">SN · หมายเหตุ · เลขบิล</span>
          </div>
          <input name="q" value="${escapeHtml(keyword)}" aria-label="ค้นหา SN หมายเหตุ หรือเลขบิล" placeholder="พิมพ์ SN, หมายเหตุ หรือเลขบิล">
          <select name="status" aria-label="กรองตามสถานะ"><option value="">ทุกสถานะ</option><option value="available" ${statusFilter === "available" ? "selected" : ""}>พร้อมขาย</option><option value="sold" ${statusFilter === "sold" ? "selected" : ""}>ขายแล้ว</option><option value="reserved" ${statusFilter === "reserved" ? "selected" : ""}>จอง</option><option value="claim" ${statusFilter === "claim" ? "selected" : ""}>เคลม</option><option value="lost" ${statusFilter === "lost" ? "selected" : ""}>ตัดออก</option></select>
          <button type="submit">ค้นหา</button>
          <a class="button secondary" href="/products/${p.id}/serials">ล้าง</a>
        </form>
      </section>
      <section class="panel label-print-panel">
        <div class="actions no-print" style="justify-content: space-between;">
          <h2>รายการ SN</h2>
          <span class="muted">แสดงสูงสุด 500 รายการล่าสุด</span>
        </div>
        <div class="serial-label-sample no-print">
          <div>
            <span class="label-eyebrow">LABEL PREVIEW</span>
            <strong>ตัวอย่างฉลาก</strong>
            <small class="muted">แสดงตัวอย่างเพียง 1 ใบ รายการจริงเลือกจากตารางด้านล่าง</small>
          </div>
          <div class="serial-label serial-label-example" aria-label="ตัวอย่างฉลาก">
            <span class="label-product-name">${escapeHtml(p.name)}</span>
            ${code39Svg("P1234-000001")}
            <strong class="label-serial-code">P1234-000001</strong>
          </div>
        </div>
        <div class="serial-label-grid serial-label-source" data-serial-label-grid aria-hidden="true">
          ${serials.rows
            .map(
              (s) => `
              <div class="serial-label" data-serial-label="${escapeHtml(s.serial_code)}" data-serial-status="${escapeHtml(s.status)}">
                <span class="label-product-name">${escapeHtml(p.name)}</span>
                ${code39Svg(s.serial_code)}
                <strong class="label-serial-code">${escapeHtml(s.serial_code)}</strong>
              </div>`,
            )
            .join("")}
        </div>
        <div class="no-print" style="margin-top: 16px;">
          ${table(
            ["เลือก", "SN", "สถานะ", "เลขบิล", "หมดประกัน", "หมายเหตุ", "สร้างเมื่อ"],
            serials.rows.map((s) => [
              `<input type="checkbox" aria-label="เลือก ${escapeHtml(s.serial_code)}" data-serial-checkbox="${escapeHtml(s.serial_code)}" onclick="event.stopPropagation()">`,
              `<strong>${escapeHtml(s.serial_code)}</strong>`,
              serialStatusLabel(s.status),
              s.order_no ? `<a href="/orders/${escapeHtml(s.order_no)}">${escapeHtml(s.order_no)}</a>` : "-",
              s.warranty_expires_at ? new Date(s.warranty_expires_at).toLocaleDateString("th-TH") : "-",
              escapeHtml(s.note || "-"),
              s.created_at ? new Date(s.created_at).toLocaleString("th-TH") : "-",
            ]),
            true,
          )}
        </div>
      </section>`,
    }),
  );
}

async function generateProductSerialsFromStock(req, res, id) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const product = await client.query("select * from products where id = $1 for update", [id]);
    if (!product.rows.length) {
      await client.query("rollback");
      return notFound(res);
    }
    const p = product.rows[0];
    const availableResult = await client.query(
      "select count(*)::int as count from product_serials where product_id = $1 and status = 'available'",
      [id],
    );
    const missing = Math.max(0, Number(p.stock_on_hand || 0) - Number(availableResult.rows[0].count || 0));
    if (missing <= 0) {
      await client.query("rollback");
      return redirect(res, `/products/${id}/serials?error=none`);
    }
    await client.query("update products set track_serial = true, updated_at = now() where id = $1", [id]);
    await createProductSerials(client, {
      productId: id,
      sku: p.sku,
      quantity: missing,
      note: "สร้างจากสต๊อกคงเหลือ",
    });
    await client.query("commit");
    redirect(res, `/products/${id}/serials?generated=${missing}`);
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function updateProduct(req, res, id) {
  const existing = await pool.query("select * from products where id = $1", [id]);
  if (!existing.rows.length) return notFound(res);
  const data = await formData(req);
  const imagePath = (await saveProductImage(data.files?.product_image)) || existing.rows[0].image_path;
  const category = await pool.query("select name from categories where id = $1", [data.category_id || null]);
  const categoryName = category.rows[0]?.name || "";
  const unit = productUnits.includes(data.unit) ? data.unit : productUnits[0];
  let partType = data.part_type || null;
  if (categoryName === "เครื่องมือ") {
    partType = null;
  } else if (categoryName === "อะไหล่" && !sparePartTypes.includes(partType)) {
    partType = null;
  } else if (categoryName === "accessory" && !accessoryTypes.includes(partType)) {
    partType = null;
  }
  const sku =
    data.sku?.trim().toUpperCase() ||
    (await nextProductSku({
      categoryName,
      brand: data.brand,
      model: data.model,
      partType,
    }));

  await pool.query(
    `update products set
       sku = $1,
       name = $2,
       category_id = $3,
       brand = $4,
       model = $5,
       part_type = $6,
       unit = $7,
       compatible_models = $8,
       color = $9,
       location = $10,
       supplier = $11,
       warranty = $12,
       imported_at = $13,
       image_path = $14,
       cost = $15,
       price = $16,
       wholesale_price = $17,
       internal_price = $18,
       low_stock_threshold = $19,
       track_serial = $20,
       updated_at = now()
     where id = $21`,
    [
      sku,
      data.name.trim(),
      data.category_id || null,
      data.brand || null,
      data.model || null,
      partType,
      unit,
      data.compatible_models || null,
      data.color || null,
      data.location || null,
      data.supplier || null,
      data.warranty || null,
      data.imported_at || null,
      imagePath,
      toNumber(data.cost),
      toNumber(data.price),
      toNumber(data.wholesale_price),
      toNumber(data.internal_price),
      Math.max(0, Math.trunc(toNumber(data.low_stock_threshold, 1))),
      data.track_serial === "on",
      id,
    ],
  );
  redirect(res, "/stock");
}

async function toggleProduct(res, id) {
  await pool.query("update products set is_active = not is_active, updated_at = now() where id = $1", [id]);
  redirect(res, "/stock");
}

async function createCategory(req, res) {
  const data = await body(req);
  if (data.name?.trim()) {
    await pool.query("insert into categories (name) values ($1) on conflict (name) do nothing", [data.name.trim()]);
  }
  redirect(res, "/stock");
}

async function createPhoneBrand(req, res) {
  const data = await body(req);
  if (data.name?.trim()) {
    await pool.query("insert into phone_brands (name) values ($1) on conflict (name) do nothing", [data.name.trim()]);
  }
  redirect(res, "/phone-models");
}

async function updatePhoneBrand(req, res, id) {
  const data = await body(req);
  if (data.name?.trim()) {
    await pool.query("update phone_brands set name = $1 where id = $2", [data.name.trim(), id]);
  }
  redirect(res, "/phone-models");
}

async function deletePhoneBrand(res, id) {
  const linkedProducts = await pool.query("select count(*)::int as count from products where brand = (select name from phone_brands where id = $1)", [id]);
  const linkedModels = await pool.query("select count(*)::int as count from phone_models where brand_id = $1", [id]);
  if (linkedProducts.rows[0].count === 0 && linkedModels.rows[0].count === 0) {
    await pool.query("delete from phone_brands where id = $1", [id]);
  }
  redirect(res, "/phone-models");
}

async function createPhoneModel(req, res) {
  const data = await body(req);
  if (data.brand_id && data.name?.trim()) {
    await pool.query(
      `insert into phone_models (brand_id, device_group, device_type, name)
       values ($1, $2, $3, $4)
       on conflict (brand_id, name) do update set
         device_group = excluded.device_group,
         device_type = excluded.device_type`,
      [data.brand_id, data.device_group || deviceGroups[0], data.device_type || "iPhone", data.name.trim()],
    );
  }
  redirect(res, "/phone-models");
}

async function updatePhoneModel(req, res, id) {
  const data = await body(req);
  if (data.name?.trim()) {
    await pool.query("update phone_models set device_group = $1, device_type = $2, name = $3 where id = $4", [
      data.device_group || deviceGroups[0],
      data.device_type || "iPhone",
      data.name.trim(),
      id,
    ]);
  }
  redirect(res, "/phone-models");
}

async function deleteProduct(req, res, id) {
  const data = await body(req);
  const client = await pool.connect();
  try {
    await client.query("begin");
    const product = await client.query(
      "select id, sku, stock_reserved from products where id = $1 for update",
      [id],
    );
    if (!product.rows.length) {
      await client.query("rollback");
      return redirect(res, "/stock");
    }
    const current = product.rows[0];
    if ((data.confirmation || "").trim().toUpperCase() !== current.sku.toUpperCase()) {
      await client.query("rollback");
      return redirect(res, `/products/${id}/edit?delete_error=confirmation`);
    }
    if (Number(current.stock_reserved) > 0) {
      await client.query("rollback");
      return redirect(res, `/products/${id}/edit?delete_error=reserved`);
    }
    const references = await client.query(
      `select
         exists(select 1 from order_items where product_id = $1) as has_order_items,
         exists(select 1 from order_returns where product_id = $1) as has_returns,
         exists(
           select 1
             from order_item_serials ois
             join product_serials ps on ps.id = ois.product_serial_id
            where ps.product_id = $1
         ) as has_assigned_serials`,
      [id],
    );
    const usage = references.rows[0];
    if (usage.has_order_items || usage.has_returns || usage.has_assigned_serials) {
      await client.query("rollback");
      return redirect(res, `/products/${id}/edit?delete_error=history`);
    }
    await client.query("delete from stock_movements where product_id = $1", [id]);
    await client.query("delete from products where id = $1", [id]);
    await client.query("commit");
    return redirect(res, `/stock?deleted=${encodeURIComponent(current.sku)}`);
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function deletePhoneModel(res, id) {
  const model = await pool.query("select name from phone_models where id = $1", [id]);
  if (!model.rows.length) {
    redirect(res, "/phone-models");
    return;
  }
  const linkedProducts = await pool.query("select count(*)::int as count from products where model = $1", [
    model.rows[0].name,
  ]);
  if (linkedProducts.rows[0].count === 0) {
    await pool.query("delete from phone_models where id = $1", [id]);
  }
  redirect(res, "/phone-models");
}

export { productsPage, phoneModelsPage, createProduct, editProductPage, productSerialsPage, generateProductSerialsFromStock, updateProduct, toggleProduct, deleteProduct, createCategory, createPhoneBrand, updatePhoneBrand, deletePhoneBrand, createPhoneModel, updatePhoneModel, deletePhoneModel };
