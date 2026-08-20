import * as shared from "../core/shared.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import ExcelJS from "exceljs";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;
const kexTemplatePath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "KEXImportTemplate.xlsx");

function cleanFacebookDisplayName(value) {
  return String(value || "")
    .replace(/(?:กำลังใช้งาน|กำลังออนไลน์|active\s*now|online\s*now)/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

async function ordersPage(req, res, session) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const orders = await pool.query("select * from orders order by created_at desc limit 100");
  const settings = await getSettings();
  const readyKex = orders.rows.filter((o) => o.status === "ready_to_ship" && o.shipping_provider === "kerry" && Number(o.package_weight) > 0);
  const processingKex = orders.rows.filter((o) => o.status === "kex_processing" && o.shipping_provider === "kerry");
  const exportableKex = [...readyKex, ...processingKex];
  const trackingNoticeOrders = orders.rows.filter((o) => o.status === "shipped" && o.tracking_no && o.tracking_sent_no !== o.tracking_no && safeFacebookUrl(o.facebook_chat_url));
  const trackingModalTemplate = (order) => {
    const chatUrl = safeFacebookUrl(order.facebook_chat_url);
    const message = trackingMessageForOrder(order, settings.tracking_message_template);
    return `<template data-tracking-notice-template data-order-no="${escapeHtml(order.order_no)}"><div class="modal-window kex-export-modal tracking-notice-modal" role="dialog" aria-modal="true" aria-labelledby="tracking-notice-title"><div class="modal-head"><div><span class="tag warn">รอส่งเลขพัสดุ</span><h2 id="tracking-notice-title">ส่งลิงก์ติดตามให้ลูกค้า</h2><p class="muted">เปิด Messenger เพื่อวางข้อความ กดส่งใน Messenger แล้วกลับมากด “ส่งและบันทึก”</p></div><button type="button" class="secondary" data-close-tracking-notice>ปิด</button></div><div class="kex-export-list"><div class="kex-export-item tracking-notice-item"><span><strong>${escapeHtml(order.order_no)}</strong><small>${escapeHtml(order.customer_name || "-")} · ${escapeHtml(carrierLabel(order.shipping_provider))} · ${escapeHtml(order.tracking_no)}</small></span><div class="actions">${chatUrl ? `<button type="button" data-facebook-tracking-draft data-chat-url="${escapeHtml(chatUrl)}" data-message-encoded data-message="${escapeHtml(encodeURIComponent(message))}">เปิด Messenger</button>` : `<button type="button" class="secondary" data-copy-message="${escapeHtml(message)}">คัดลอกข้อความจัดส่ง</button>`}<form method="post" action="/orders/${encodeURIComponent(order.order_no)}/tracking-sent?return=orders" data-confirm-tracking-sent><button type="submit">ส่งและบันทึก</button></form></div><small class="muted" data-facebook-tracking-status></small></div></div></div></template>`;
  };
  const imported = Number(url.searchParams.get("kex_imported") || 0);
  const importErrors = Number(url.searchParams.get("kex_errors") || 0);
  res.end(
    page({
      title: "ออเดอร์",
      active: "/orders",
      session,
      content: `
      <section class="panel kex-batch-panel">
        <div class="actions" style="justify-content:space-between"><div><h2>ส่งออกและรับเลขพัสดุ KEX</h2><p class="muted">พร้อม Export ${readyKex.length} ออเดอร์${processingKex.length ? ` · รอนำเข้าระบบ KEX - เรียกรถเข้ารับ ${processingKex.length} ออเดอร์` : ""}</p></div>${exportableKex.length ? `<button type="button" data-kex-export>เลือกและดาวน์โหลดไฟล์ KEX</button>` : ""}</div>
        ${imported || importErrors ? `<p class="${importErrors ? "error" : "success"}">นำเข้าเลขพัสดุสำเร็จ ${imported} ออเดอร์${importErrors ? ` · จับคู่ไม่ได้ ${importErrors} รายการ` : ""}</p>` : ""}
        <form method="post" action="/shipping/kex-import" class="form-grid" data-kex-import-form>
          <div class="span-2"><label>ไฟล์ผลลัพธ์จาก KEX</label><input type="file" accept=".xlsx" data-kex-import-file required><input type="hidden" name="file_base64" data-kex-import-base64></div>
          <div><label>&nbsp;</label><button type="submit" data-kex-import-submit disabled>นำเข้าเลขพัสดุและปิดงานส่ง</button></div>
        </form>
        ${processingKex.length ? `<p class="kex-processing-note">รอนำเข้าระบบ KEX - เรียกรถเข้ารับ ${processingKex.length} ออเดอร์ · รอไฟล์ Excel จาก KEX เพื่อรับเลขพัสดุ</p>` : ""}
        <p class="muted">ระบบจับคู่ Ref #1 กับเลขออเดอร์ แล้วบันทึก tracking และเปลี่ยนเป็น “จัดส่งแล้ว” อัตโนมัติ</p>
        ${exportableKex.length ? `<template data-kex-export-template><div class="modal-window kex-export-modal" role="dialog" aria-modal="true" aria-labelledby="kex-export-title"><div class="modal-head"><div><span class="tag warn">KEX EXPORT</span><h2 id="kex-export-title">เลือกออเดอร์สำหรับดาวน์โหลด</h2><p class="muted">รายการพร้อมจัดส่งจะเปลี่ยนเป็น “รอนำเข้าระบบ KEX - เรียกรถเข้ารับ” หลังเริ่มดาวน์โหลด ส่วนรายการสถานะนี้เลือกเพื่อดาวน์โหลดซ้ำได้</p></div><button type="button" class="secondary" data-close-kex-export>ปิด</button></div><div class="kex-export-list">${exportableKex.map((o) => `<label class="kex-export-item"><input type="checkbox" value="${escapeHtml(o.order_no)}" data-kex-export-order checked><span><strong>${escapeHtml(o.order_no)}</strong><small>${escapeHtml(o.customer_name || "-")} · ${statusTag(o.status, o.payment_status)}</small></span><span>${money.format(o.total)}</span></label>`).join("")}</div><div class="actions"><button type="button" data-kex-download>ดาวน์โหลดไฟล์ KEX</button><button type="button" class="secondary" data-close-kex-export>ยกเลิก</button></div><p class="muted" data-kex-export-status></p></div></template>` : ""}
      </section>
      <section class="panel">
        <div class="actions" style="justify-content: space-between;">
          <h2>รายการออเดอร์</h2>
          
        </div>
        ${table(
          ["เลข", "ช่องทาง", "ขนส่ง", "ลูกค้า", "สถานะ", "จ่ายเงิน", "ยอด", "วันที่", "จัดการ"],
          orders.rows.map((o) => [
            `<a href="/orders/${o.order_no}">${escapeHtml(o.order_no)}</a>`,
            channelLabel(o),
            carrierLabel(o.shipping_provider),
            o.customer_name || "-",
            orderStatusTag(o),
            o.payment_status,
            money.format(o.total),
            new Date(o.created_at).toLocaleString("th-TH"),
            o.status === "shipped" && o.tracking_no && o.tracking_sent_no !== o.tracking_no
              ? `<button type="button" data-tracking-notice-order="${escapeHtml(o.order_no)}">ส่งเลขพัสดุ</button>`
              : "-",
          ]),
          true,
        )}
        ${trackingNoticeOrders.map(trackingModalTemplate).join("")}
      </section>`,
    }),
  );
}

async function newOrderPage(req, res, session) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const error = url.searchParams.get("error") || "";
  const products = await pool.query(
    "select id, sku, name, brand, model, part_type, price, stock_on_hand, stock_reserved from products where is_active order by name",
  );
  const productOptions = products.rows
    .map((p) => {
      const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
      const label = `${p.sku} - ${p.name} ${[p.brand, p.model, p.part_type].filter(Boolean).join(" / ")} (${money.format(p.price)})`;
      return `<option value="${p.id}" ${available <= 0 ? "disabled" : ""}>${escapeHtml(label)} - พร้อมขาย ${available}</option>`;
    })
    .join("");
  res.end(
    page({
      title: "สร้างออเดอร์ออนไลน์",
      active: "/orders",
      session,
      content: `
      <section class="panel">
        ${error === "stock" ? `<p class="error">สินค้าไม่พอจอง กรุณาตรวจจำนวนพร้อมขายก่อนสร้างออเดอร์</p>` : ""}
        ${error === "facebook_url" ? `<p class="error">กรุณากรอก URL แชต Messenger ก่อนสร้างออเดอร์</p>` : ""}
        ${error === "facebook_name" ? `<p class="error">ยังไม่มีชื่อลูกค้า Facebook กรุณาดึงหรือกรอกชื่อก่อนออกบิล</p>` : ""}
        <form method="post" action="/orders" class="form-grid">
          <div><label>ช่องทางออนไลน์</label><select name="online_channel"><option value="facebook">Facebook ส่วนตัว</option><option value="line" disabled>LINE (เร็ว ๆ นี้)</option><option value="tiktok" disabled>TikTok (เร็ว ๆ นี้)</option></select></div>
          <div><label>ชื่อลูกค้า</label><input name="customer_name" required></div>
          <div><label>เบอร์โทร</label><input name="customer_phone"></div>
          <div class="span-2"><label>URL แชต Messenger *</label><input name="facebook_chat_url" type="url" required placeholder="https://www.facebook.com/messages/t/... หรือ https://m.me/..."></div>
          <div><label>วิธีชำระ</label><select name="payment_method"><option value="transfer">โอนบัญชี</option><option value="promptpay">PromptPay</option><option value="gateway">Payment Gateway ภายหลัง</option><option value="cod">COD</option></select></div>
          <div><label>ส่วนลด</label><input name="discount" type="number" step="0.01" value="0"></div>
          <div class="span-2"><label>สินค้า</label><select name="product_id" required>${productOptions}</select></div>
          <div><label>จำนวน</label><input name="quantity" type="number" min="1" value="1" required></div>
          <div><label>&nbsp;</label><button type="submit">สร้างและจองสินค้า</button></div>
          <div class="span-4"><label>หมายเหตุ</label><textarea name="note"></textarea></div>
        </form>
      </section>`,
    }),
  );
}

async function createOrder(req, res, session) {
  const data = await body(req);
  const qty = Math.max(1, Math.trunc(toNumber(data.quantity, 1)));
  const onlineChannel = ["facebook", "line", "tiktok"].includes(data.online_channel) ? data.online_channel : "facebook";
  const facebookChatUrl = onlineChannel === "facebook" ? safeFacebookUrl(data.facebook_chat_url) : null;
  if (onlineChannel === "facebook" && !facebookChatUrl) {
    return redirect(res, "/orders/new?error=facebook_url");
  }
  const orderNo = await nextOrderNo("ORD");
  const client = await pool.connect();
  try {
    await client.query("begin");
    const product = await client.query("select * from products where id = $1 and is_active for update", [data.product_id]);
    if (!product.rows.length) {
      await client.query("rollback");
      return redirect(res, "/orders/new?error=stock");
    }
    const p = product.rows[0];
    const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
    if (available < qty) {
      await client.query("rollback");
      return redirect(res, "/orders/new?error=stock");
    }
    const subtotal = Number(p.price) * qty;
    const discount = Math.max(0, toNumber(data.discount));
    const total = Math.max(0, subtotal - discount);
    const order = await client.query(
      `insert into orders
        (order_no, channel, online_channel, customer_name, customer_phone, status, payment_status, payment_method, subtotal, discount, total, note, created_by, invoice_sent_revision, facebook_customer_url, facebook_chat_url)
       values ($1,'online',$2,$3,$4,'pending_payment','unpaid',$5,$6,$7,$8,$9,$10,0,$11,$12)
       returning id`,
      [
        orderNo,
        onlineChannel,
        data.customer_name,
        data.customer_phone || null,
        data.payment_method,
        subtotal,
        discount,
        total,
        data.note || null,
        session.id,
        null,
        facebookChatUrl,
      ],
    );
    await client.query(
      `insert into order_items (order_id, product_id, sku, name, quantity, unit_price, unit_cost, line_total)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [order.rows[0].id, p.id, p.sku, p.name, qty, p.price, p.cost, subtotal],
    );
    await client.query("update products set stock_reserved = stock_reserved + $1, updated_at = now() where id = $2", [
      qty,
      p.id,
    ]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  redirect(res, `/orders/${orderNo}`);
}

async function orderDetail(req, res, session, orderNo) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const serialError = url.searchParams.get("serial_error") || "";
  const settings = await getSettings();
  const order = await pool.query("select * from orders where order_no = $1", [orderNo]);
  if (!order.rows.length) return notFound(res);
  const o = order.rows[0];
  const displayCustomerName = cleanFacebookDisplayName(o.facebook_display_name || o.customer_name) || "-";
  const items = await pool.query(
    `select oi.*, p.track_serial, p.warranty
     from order_items oi
     join products p on p.id = oi.product_id
     where oi.order_id = $1
     order by oi.id`,
    [o.id],
  );
  const editable = o.status === "pending_payment" && o.payment_status !== "paid";
  const availableProducts = editable
    ? await pool.query("select id, sku, name, brand, model, part_type, price, stock_on_hand, stock_reserved, image_path from products where is_active order by name")
    : { rows: [] };
  const shippingEvents = await pool.query("select * from order_shipping_events where order_id = $1 order by created_at desc", [o.id]);
  const itemSerials = await pool.query(
    `select ois.*, ps.warranty_expires_at, ps.status
     from order_item_serials ois
     join product_serials ps on ps.id = ois.product_serial_id
     where ois.order_id = $1
     order by ois.id`,
    [o.id],
  );
  const serialsByItem = new Map();
  for (const serial of itemSerials.rows) {
    const list = serialsByItem.get(Number(serial.order_item_id)) || [];
    list.push(serial);
    serialsByItem.set(Number(serial.order_item_id), list);
  }
  const serialErrorText = {
    not_paid: "กรุณายืนยันชำระเงินก่อนสแกน SN",
    not_found: "ไม่พบ SN นี้ในระบบ",
    used: "SN นี้ถูกใช้ไปแล้วหรือไม่พร้อมขาย",
    mismatch: "SN นี้ไม่ตรงกับสินค้าในออเดอร์ หรือจำนวน SN ครบแล้ว",
    not_packing: "เริ่มแพ็คสินค้าก่อนสแกน SN",
  }[serialError] || "";
  const packingError = url.searchParams.get("packing_error") === "incomplete";
  const hasIncompleteSerials = items.rows.some((item) => {
    const scanned = serialsByItem.get(Number(item.id)) || [];
    return item.track_serial && scanned.length < Number(item.quantity);
  });
  const needsInvoiceResend = o.status === "pending_payment" && o.payment_status !== "paid" && Number(o.invoice_sent_revision) < Number(o.invoice_revision);
  const facebookOpenUrl = safeFacebookUrl(o.facebook_chat_url);
  const shippingRaw = o.shipping_address_raw || o.shipping_address || "";
  const orderDisplayNote = stripShippingAddressFromNote(o.note);
  const parsedKexShipment = parseKexShipment(shippingRaw, o.customer_name, o.customer_phone);
  const kexShipment = {
    ...parsedKexShipment,
    recipient: o.shipping_kex_recipient || parsedKexShipment.recipient,
    phone: o.shipping_kex_phone || parsedKexShipment.phone,
    address: o.shipping_kex_address || parsedKexShipment.address,
    location: o.shipping_kex_location || parsedKexShipment.location,
    postalCode: o.shipping_kex_postal_code || parsedKexShipment.postalCode,
  };
  const selectedPackagePreset = packagePresets.find(([, , type, width, length, height]) => o.package_type === type && Number(o.package_width) === width && Number(o.package_length) === length && Number(o.package_height) === height)?.[0] || "";
  const shippingQuote = shippingQuoteForPostalCode(kexShipment.postalCode, settings, selectedPackagePreset);
  const shippingSetup = `<section class="shipping-choice-card"><div><span class="facebook-contact-eyebrow">การจัดส่ง</span><h3>เลือกขนส่งและขนาดกล่อง</h3><p class="muted">เลือกก่อนส่งใบแจ้งยอด เพื่อบันทึกข้อมูลพัสดุและค่าส่งให้ครบ</p></div><div class="shipping-choice-fields"><div><label>บริษัทขนส่ง *</label><select name="shipping_provider" required><option value="">เลือกบริษัทขนส่ง</option><option value="kerry" ${o.shipping_provider === "kerry" ? "selected" : ""}>KEX Express</option><option value="thailand_post" ${o.shipping_provider === "thailand_post" ? "selected" : ""}>ไปรษณีย์ไทย</option><option value="flash" ${o.shipping_provider === "flash" ? "selected" : ""}>Flash Express</option><option value="jandt" ${o.shipping_provider === "jandt" ? "selected" : ""}>J&T Express</option><option value="dhl" ${o.shipping_provider === "dhl" ? "selected" : ""}>DHL</option><option value="other" ${o.shipping_provider === "other" ? "selected" : ""}>อื่น ๆ</option></select></div><div><label>ขนาดกล่องหรือซอง *</label><select name="package_preset" data-package-preset required><option value="">เลือกขนาดมาตรฐาน</option>${packagePresets.map(([key, label, type, width, length, height]) => { const quote = shippingQuoteForPostalCode(kexShipment.postalCode, settings, key); return `<option value="${key}" data-shipping-fee="${quote.fee}" data-shipping-label="${escapeHtml(quote.label)}" ${o.package_type === type && Number(o.package_width) === width && Number(o.package_length) === length && Number(o.package_height) === height ? "selected" : ""}>${label}</option>`; }).join("")}</select></div><div><label>น้ำหนักพัสดุ *</label><select name="package_weight" required><option value="">เลือกน้ำหนัก</option>${weightPresets.map((weight) => `<option value="${weight}" ${Number(o.package_weight) === weight ? "selected" : ""}>ไม่เกิน ${weight < 1 ? `${weight * 1000} กรัม` : `${weight} กก.`}</option>`).join("")}</select></div></div></section>`;
  const shortChatUrl = shortFacebookUrl(facebookOpenUrl);
  const invoiceMessage = receiptMessageForOrder(o, settings, settings.receipt_message_template);
  const needsTrackingNotice = o.status === "shipped" && o.tracking_no && o.tracking_sent_no !== o.tracking_no;
  const trackingNotice = trackingNoticeSection(o, facebookOpenUrl, settings.tracking_message_template);
  const needsShippingAddressBeforeInvoice = o.channel === "online" && o.online_channel === "facebook" && (!kexShipment.recipient || !kexShipment.address || !kexShipment.postalCode || !o.shipping_provider || Number(o.package_weight) <= 0 || Number(o.shipping_fee) <= 0);
  const canPrintShippingDocuments = o.payment_status === "paid" && o.status !== "cancelled" && Boolean(kexShipment.recipient && kexShipment.address);
  const documentPrintActions = canPrintShippingDocuments
    ? `<a class="button" href="/orders/${encodeURIComponent(o.order_no)}/receipt?print=all" target="_blank">พิมพ์ทั้งหมด</a><a class="button secondary" href="/orders/${encodeURIComponent(o.order_no)}/receipt?print=1" target="_blank">พิมพ์ใบเสร็จ 80mm</a><a class="button secondary" href="/orders/${encodeURIComponent(o.order_no)}/receipt?document=label&print=1" target="_blank">พิมพ์ใบปะหน้ากล่อง</a>`
    : o.status !== "cancelled" && !needsInvoiceResend
      ? `<a class="button" href="/orders/${encodeURIComponent(o.order_no)}/receipt?print=1" target="_blank">${o.payment_status === "paid" ? "พิมพ์ใบเสร็จ 80mm" : "พิมพ์ใบแจ้งยอด"}</a>`
      : "";
  const invoiceResendSection = needsInvoiceResend && needsShippingAddressBeforeInvoice
    ? `<section class="panel invoice-resend-alert"><div><span class="tag warn">รอข้อมูลจัดส่ง</span><h2>ขอที่อยู่จัดส่งก่อนส่งใบแจ้งยอด</h2><p>กรอกชื่อผู้รับ ที่อยู่ และรหัสไปรษณีย์ แล้วกดบันทึกข้อมูล KEX ด้านบน ระบบจะตรวจพื้นที่และบวกค่าจัดส่งเข้าบิลก่อนเปิดปุ่มส่งบิลให้ลูกค้า</p></div></section>`
    : needsInvoiceResend ? `<section class="panel invoice-resend-alert"><div><span class="tag warn">ต้องส่งยอดใหม่</span><h2>ใบแจ้งยอดแก้ไขครั้งที่ ${o.invoice_revision}</h2><p>ยอดที่ลูกค้าต้องโอนล่าสุด <strong>${money.format(o.total)}</strong></p></div><div class="actions invoice-action-steps"><a class="button invoice-step-print" href="/orders/${encodeURIComponent(o.order_no)}/receipt?print=1" target="_blank">พิมพ์ใบแจ้งยอดใหม่</a>${facebookOpenUrl ? `<button type="button" class="invoice-step-send" data-facebook-draft data-mobile-save data-chat-url="${escapeHtml(facebookOpenUrl)}" data-receipt-url="/orders/${encodeURIComponent(o.order_no)}/receipt?image=1" data-save-image-url="/orders/${encodeURIComponent(o.order_no)}/receipt?save_image=1" data-message="${escapeHtml(invoiceMessage)}"><span class="desktop-label">ส่งใบเสร็จทาง Facebook Messenger</span><span class="mobile-label">บันทึกใบเสร็จเป็นภาพ</span></button>` : `<button type="button" class="secondary" data-copy-message="${escapeHtml(invoiceMessage)}">คัดลอกข้อความยอดโอน</button>`}<form method="post" action="/orders/${encodeURIComponent(o.order_no)}/invoice-sent"><button class="invoice-step-complete" type="submit">บันทึกว่าส่งให้ลูกค้าแล้ว</button></form></div><p class="muted" data-facebook-draft-status><span class="desktop-label">ตรวจสอบใบแจ้งยอดและข้อความก่อนบันทึกว่าส่งให้ลูกค้าแล้ว</span><span class="mobile-label">ระบบจะบันทึกใบเสร็จเป็นไฟล์ PNG เพื่อเลือกส่งจากแกลเลอรี</span></p></section>` : o.status === "pending_payment" && o.invoice_sent_at ? `<section class="panel invoice-sent-ok"><span class="tag ok">ส่งยอดล่าสุดแล้ว</span> Revision ${o.invoice_sent_revision} · ${new Date(o.invoice_sent_at).toLocaleString("th-TH")}</section>` : "";
  res.end(
    page({
      title: `ออเดอร์ ${o.order_no}`,
      active: "/orders",
      session,
      content: `
      <section class="panel">
        <div class="grid cols-4">
          <div><label>ช่องทาง</label><strong>${escapeHtml(channelLabel(o))}</strong></div>
          <div><label>ลูกค้า</label><strong data-order-customer-name>${escapeHtml(displayCustomerName)}</strong></div>
          <div><label>สถานะ</label>${statusTag(o.status, o.payment_status)}</div>
          <div><label>ค่าจัดส่ง</label><strong>${Number(o.shipping_fee) > 0 ? (o.shipping_zone === "remote" ? `พื้นที่ห่างไกล ${money.format(o.shipping_fee)}` : money.format(o.shipping_fee)) : "รอคำนวณ"}</strong></div>
          <div><label>ยอดรวม</label><strong>${money.format(o.total)}</strong></div>
        </div>
        ${orderDisplayNote ? `<p class="muted">${escapeHtml(orderDisplayNote)}</p>` : ""}
        <div class="actions">
          ${
            o.status === "pending_payment" && o.payment_status !== "paid" && !needsInvoiceResend
              ? `<form method="post" action="/orders/${o.order_no}/paid"><button type="submit">ยืนยันชำระเงิน</button></form>`
              : ""
          }
          ${
            o.status !== "cancelled" && o.payment_status !== "paid"
              ? `<form method="post" action="/orders/${o.order_no}/cancel"><button class="danger" type="submit">ยกเลิกและคืนจอง</button></form>`
              : ""
          }
          ${documentPrintActions}
          <a class="button secondary" href="/orders">กลับรายการออเดอร์</a>
        </div>
      </section>
      ${trackingNotice}
      ${o.channel === "online" && o.online_channel === "facebook" ? `<section class="panel facebook-contact-card">
        <div class="facebook-contact-head"><div><span class="facebook-contact-eyebrow">FACEBOOK MESSENGER</span><h2>ติดต่อลูกค้าทาง Facebook</h2><span class="muted">เปิดห้องสนทนาและดึงชื่อ Facebook มาใช้ในใบเสร็จ</span></div>${facebookOpenUrl ? `<button type="button" class="facebook-chat-button" data-facebook-open-chat data-order-no="${escapeHtml(o.order_no)}" data-chat-url="${escapeHtml(facebookOpenUrl)}">เปิดแชตและดึงชื่อลูกค้า</button>` : `<span class="tag warn">ยังไม่มีลิงก์แชต</span>`}</div>
        <form method="post" action="/orders/${encodeURIComponent(o.order_no)}/facebook-name?return=order" class="facebook-name-editor"><label for="facebook-display-name">ชื่อลูกค้าในใบเสร็จ</label><div class="facebook-name-controls"><input id="facebook-display-name" name="facebook_display_name" required maxlength="160" value="${escapeHtml(displayCustomerName)}" placeholder="ชื่อ Facebook ของลูกค้า"><button type="submit">บันทึกชื่อ</button></div></form>
        <form method="post" action="/orders/${encodeURIComponent(o.order_no)}/facebook-contact" class="facebook-contact-form">
          <details class="chat-url-details" ${facebookOpenUrl ? "" : "open"}><summary><span>URL แชต Messenger</span><strong>${escapeHtml(shortChatUrl || "ยังไม่ได้ระบุ")}</strong></summary><input name="facebook_chat_url" type="url" required value="${escapeHtml(o.facebook_chat_url || "")}" placeholder="https://m.me/..."><span class="muted">กดเพื่อแก้ไขลิงก์แชต</span></details>
          <div class="shipping-raw-field"><label>ข้อความที่อยู่จากลูกค้า</label><textarea name="shipping_address_raw" data-shipping-raw rows="6" placeholder="วางข้อความที่ลูกค้าส่งมาได้ทั้งก้อน">${escapeHtml(shippingRaw)}</textarea><span class="muted">เมื่อวางหรือแก้ไขข้อความ ระบบจะแยกข้อมูล KEX ด้านล่างทันที</span></div>
          <section class="kex-address-preview"><div><span class="facebook-contact-eyebrow">KEX READY</span><h3>ตรวจสอบและแก้ไขข้อมูลสำหรับ KEX</h3><p class="muted">ระบบแยกจากข้อความลูกค้าให้ทันที แก้เฉพาะช่องที่คลาดเคลื่อน แล้วบันทึกได้ทันที</p></div><div class="kex-fields"><div><label>ชื่อ *</label><input name="shipping_kex_recipient" data-kex-recipient required value="${escapeHtml(kexShipment.recipient || "")}" placeholder="ชื่อผู้รับ"></div><div><label>เบอร์โทรศัพท์ *</label><input name="shipping_kex_phone" data-kex-phone required inputmode="tel" value="${escapeHtml(kexShipment.phone || "")}" placeholder="0812345678"></div><div class="span-2"><label>ที่อยู่ *</label><input name="shipping_kex_address" data-kex-address required value="${escapeHtml(kexShipment.address || "")}" placeholder="บ้านเลขที่ หมู่ ซอย ถนน"></div><div class="span-2"><label>แขวง/เขต/จังหวัด/รหัสไปรษณีย์ *</label><input name="shipping_kex_location" data-kex-location required value="${escapeHtml(kexShipment.location || "")}" placeholder="ตำบล, อำเภอ, จังหวัด, รหัสไปรษณีย์"></div></div><p class="shipping-quote ${shippingQuote.postalCode && selectedPackagePreset ? "" : "muted"}" data-shipping-quote><strong>ค่าจัดส่งในบิล:</strong> <span data-shipping-quote-value>${shippingQuote.postalCode ? (selectedPackagePreset ? `${shippingQuote.label} ${money.format(shippingQuote.fee)}` : "เลือกขนาดกล่องเพื่อคำนวณ") : "รอรหัสไปรษณีย์เพื่อคำนวณ"}</span></p></section>
          ${shippingSetup}
          <div class="facebook-contact-actions"><button type="submit">บันทึกและอัปเดตข้อมูล KEX</button></div>
        </form>
      </section>` : ""}
      ${invoiceResendSection}
      ${o.channel === "online" && o.payment_status === "paid" ? `
      <section class="panel shipping-workflow">
        <h2>แพ็คและจัดส่ง</h2>
        <div class="shipping-steps">
          ${["waiting_pack", "packing", "ready_to_ship", "kex_processing", "shipped", "delivered"].map((status) => `<span class="shipping-step ${o.status === status ? "active" : ""}">${statusTag(status, "paid")}</span>`).join("")}
        </div>
        ${o.status === "waiting_pack" ? `<form method="post" action="/orders/${o.order_no}/shipping-status"><input type="hidden" name="status" value="packing"><button>เริ่มแพ็คสินค้า</button></form>` : ""}
        ${o.status === "packing" ? `${packingError ? `<p class="error">ยังยืนยันสินค้าไม่ครบ กรุณาสแกน SN หรือยืนยันจำนวนสินค้าทุกรายการก่อน</p>` : ""}<form method="post" action="/orders/${o.order_no}/shipping-status"><input type="hidden" name="status" value="ready_to_ship"><button>ตรวจครบแล้ว พร้อมจัดส่ง</button></form>` : ""}
        ${o.status === "ready_to_ship" ? `<form method="post" action="/orders/${o.order_no}/package" class="form-grid package-form">
          <div><label>บริษัทขนส่ง</label><select name="shipping_provider" required><option value="kerry" ${o.shipping_provider === "kerry" ? "selected" : ""}>KEX Express</option><option value="thailand_post" ${o.shipping_provider === "thailand_post" ? "selected" : ""}>ไปรษณีย์ไทย</option><option value="flash" ${o.shipping_provider === "flash" ? "selected" : ""}>Flash Express</option><option value="jandt" ${o.shipping_provider === "jandt" ? "selected" : ""}>J&T Express</option><option value="dhl" ${o.shipping_provider === "dhl" ? "selected" : ""}>DHL</option><option value="other" ${o.shipping_provider === "other" ? "selected" : ""}>อื่น ๆ</option></select></div>
          <div class="span-2"><label>ขนาดกล่องหรือซอง</label><select name="package_preset" required><option value="">เลือกขนาดมาตรฐาน</option>${packagePresets.map(([key,label,type,width,length,height]) => `<option value="${key}" ${o.package_type === type && Number(o.package_width) === width && Number(o.package_length) === length && Number(o.package_height) === height ? "selected" : ""}>${label}</option>`).join("")}</select></div>
          <div><label>น้ำหนักมาตรฐาน</label><select name="package_weight" required><option value="">เลือกน้ำหนัก</option>${weightPresets.map((weight) => `<option value="${weight}" ${Number(o.package_weight) === weight ? "selected" : ""}>ไม่เกิน ${weight < 1 ? `${weight * 1000} กรัม` : `${weight} กก.`}</option>`).join("")}</select></div>
          <div><label>&nbsp;</label><button>บันทึกข้อมูลการจัดส่ง</button></div>
        </form>
        ${Number(o.package_weight) > 0 ? o.shipping_provider === "kerry" ? `<p class="success">ข้อมูลกล่องพร้อมแล้ว เลือกส่งออก KEX รวมจากหน้าออเดอร์ หรือเปลี่ยนสถานะรายการนี้ได้ทันที</p><div class="actions"><form method="post" action="/orders/${o.order_no}/shipping-status"><input type="hidden" name="status" value="kex_processing"><button>รอนำเข้าระบบ KEX - เรียกรถเข้ารับ</button></form><a class="button secondary" href="/orders">ไปหน้า Export KEX</a></div>` : `<p class="success">บันทึกข้อมูลสำหรับ ${escapeHtml(carrierLabel(o.shipping_provider))} แล้ว</p>` : `<p class="muted">เลือกบริษัท ขนาด และน้ำหนักมาตรฐานก่อนดำเนินการ</p>`}` : ""}
        ${["ready_to_ship", "kex_processing"].includes(o.status) ? `<div class="shipping-card manual-tracking-card"><div><strong>บันทึกเลขพัสดุเอง</strong><p class="muted">ใช้เมื่อส่งกับขนส่งโดยไม่ผ่านการนำเข้าไฟล์ ระบบจะสร้างลิงก์ติดตามและเปิดขั้นตอนแจ้งลูกค้าต่อให้ทันที</p></div><form method="post" action="/orders/${o.order_no}/shipping-status" class="form-grid"><input type="hidden" name="status" value="shipped"><div><label>บริษัทขนส่ง *</label><select name="shipping_provider" required><option value="kerry" ${o.shipping_provider === "kerry" ? "selected" : ""}>KEX Express</option><option value="thailand_post" ${o.shipping_provider === "thailand_post" ? "selected" : ""}>ไปรษณีย์ไทย</option><option value="flash" ${o.shipping_provider === "flash" ? "selected" : ""}>Flash Express</option><option value="jandt" ${o.shipping_provider === "jandt" ? "selected" : ""}>J&T Express</option><option value="dhl" ${o.shipping_provider === "dhl" ? "selected" : ""}>DHL</option><option value="other" ${o.shipping_provider === "other" ? "selected" : ""}>อื่น ๆ</option></select></div><div><label>เลขพัสดุ *</label><input name="tracking_no" required maxlength="120" autocomplete="off" placeholder="สแกนหรือพิมพ์เลขพัสดุ"></div><div class="form-actions"><button>บันทึกเลขพัสดุและจัดส่ง</button></div></form></div>` : ""}
        ${o.status === "kex_processing" ? `<p class="kex-processing-note">รอนำเข้าระบบ KEX - เรียกรถเข้ารับ · รอไฟล์ Excel จาก KEX พร้อมเลขพัสดุ</p><a class="button" href="/orders">ไปนำเข้า Excel จาก KEX</a>` : ""}
        ${o.status === "shipped" ? `<div class="shipping-card"><strong>${escapeHtml(o.shipping_provider || "ขนส่ง")}</strong><span>${escapeHtml(o.tracking_no || "-")}</span>${o.tracking_url ? `<a href="${escapeHtml(o.tracking_url)}" target="_blank" rel="noopener">ติดตามพัสดุ</a>` : ""}</div><form method="post" action="/orders/${o.order_no}/shipping-status"><input type="hidden" name="status" value="delivered"><button>ยืนยันส่งสำเร็จ</button></form>` : ""}
        ${o.status === "delivered" ? `<p class="success">ส่งสินค้าเรียบร้อยแล้ว ${o.tracking_no ? `เลขพัสดุ ${escapeHtml(o.tracking_no)}` : ""}</p>` : ""}
        ${shippingEvents.rows.length ? `<div class="shipping-history"><h3>ประวัติ</h3>${shippingEvents.rows.map((e) => `<p>${statusTag(e.status, "paid")} <span class="muted">${new Date(e.created_at).toLocaleString("th-TH")}${e.note ? ` · ${escapeHtml(e.note)}` : ""}</span></p>`).join("")}</div>` : ""}
      </section>` : ""}
      <section class="panel">
        <h2>สินค้าในออเดอร์</h2>
        ${table(
          ["SKU", "สินค้า", "จำนวน", "ราคา", "ส่วนลด", "SN ที่ผูกแล้ว", "รวม"],
          items.rows.map((i) => {
            const serials = serialsByItem.get(Number(i.id)) || [];
            return [
            i.sku,
            i.name,
            i.quantity,
            money.format(i.unit_price),
            Number(i.discount_amount || 0) > 0
              ? `${money.format(i.discount_amount)} ${i.discount_type === "percent" ? `(${Number(i.discount_value)}%)` : ""}`
              : "-",
            i.track_serial
              ? serials.length
                ? serials
                    .map((s) => `${escapeHtml(s.serial_code)}${s.warranty_expires_at ? ` <span class="muted">(ประกันถึง ${new Date(s.warranty_expires_at).toLocaleDateString("th-TH")})</span>` : ""}`)
                    .join("<br>")
                : `<span class="tag warn">รอสแกน ${i.quantity} ชิ้น</span>`
              : `<span class="muted">ไม่คุมรายชิ้น</span>`,
            money.format(i.line_total),
          ];
          }),
          true,
        )}
      </section>
      ${editable ? `
      <section class="panel">
        <div class="pos-actions">
          <div><h2>จัดการสินค้าในออเดอร์</h2><span class="muted">${items.rows.reduce((sum, i) => sum + Number(i.quantity), 0)} ชิ้น · แก้ไขได้ระหว่างรอโอนเงิน</span></div>
          <button type="button" class="select-product-button" data-open-order-product-picker><span class="select-product-icon">+</span>เลือกสินค้า</button>
        </div>
        <div class="cart-box order-cart-box"><div class="cart-head"><strong>สินค้า</strong><span class="muted">ปรับจำนวนหรือลบรายการได้ทันที</span></div><div class="cart-lines">
          ${items.rows.map((i) => `<form method="post" action="/orders/${encodeURIComponent(o.order_no)}/items" class="cart-line order-cart-line">
            <input type="hidden" name="item_id" value="${i.id}">
            <div class="cart-product"><strong>${escapeHtml(i.name)}</strong><span>${escapeHtml(i.sku)}</span></div>
            <div class="cart-price">${money.format(i.unit_price)}</div>
            <input class="cart-qty" name="quantity" type="number" min="1" value="${i.quantity}" required>
            <div class="order-line-summary"><span class="muted">รวม</span><strong>${money.format(i.line_total)}</strong></div>
            <button name="action" value="update">บันทึก</button>
            <button name="action" value="remove" class="danger">ลบ</button>
          </form>`).join("")}
        </div></div>
        <form method="post" action="/orders/${encodeURIComponent(o.order_no)}/items" class="order-add-bar" data-order-add-product-form hidden>
          <input type="hidden" name="action" value="add"><input type="hidden" name="product_id" required data-order-product-id>
          <div><label>สินค้าที่เลือก</label><strong data-order-product-label>-</strong></div>
          <label>จำนวน <input name="quantity" type="number" min="1" value="1" required></label>
          <button>เพิ่มเข้าออเดอร์</button><button type="button" class="secondary" data-cancel-order-product>ยกเลิก</button>
        </form>
        <div class="modal-backdrop" data-order-product-picker hidden>
          <div class="modal-window" role="dialog" aria-modal="true" aria-labelledby="order-product-picker-title">
            <div class="modal-head"><div><h2 id="order-product-picker-title">เลือกสินค้าเพิ่มในออเดอร์</h2><p class="muted">ค้นหาแล้วกดสินค้าที่ต้องการ</p></div><button type="button" class="secondary" data-close-order-product-picker>ปิด</button></div>
            <input data-order-product-search placeholder="ค้นหา SKU, ชื่อสินค้า, รุ่น หรือประเภทอะไหล่">
            <div class="picker-list">${availableProducts.rows.map((p) => {
              const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
              const detail = [p.brand, p.model, p.part_type].filter(Boolean).join(" / ");
              const search = [p.sku, p.name, detail].filter(Boolean).join(" ").toLowerCase();
              const image = p.image_path ? `<img class="product-thumb" src="${escapeHtml(p.image_path)}" alt="">` : `<div class="product-thumb product-thumb-placeholder">ไม่มีรูป</div>`;
              return `<button type="button" class="picker-item" data-order-pick-product data-product-id="${p.id}" data-product-label="${escapeHtml(`${p.sku} · ${p.name}`)}" data-search="${escapeHtml(search)}" ${available <= 0 ? "disabled" : ""}>${image}<span class="picker-main"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.sku)}</span><span>${escapeHtml(detail || "-")}</span></span><span class="picker-side"><strong>${money.format(p.price)}</strong><span class="${available <= 0 ? "tag warn" : "tag ok"}">พร้อมขาย ${available}</span></span></button>`;
            }).join("")}</div>
          </div>
        </div>
      </section>` : ""}
      ${o.status === "packing" ? `<section class="panel packing-checklist">
        <h2>ตรวจสินค้าเข้ากล่อง</h2><p class="muted">สแกน SN ของสินค้าที่คุมรายชิ้น และยืนยันสินค้าที่ไม่คุม SN ให้ครบก่อนปิดกล่อง</p>
        <div class="packing-items">${items.rows.map((i) => { const serials = serialsByItem.get(Number(i.id)) || []; const checked = i.track_serial ? serials.length : Number(i.packed_quantity || 0); const complete = checked >= Number(i.quantity); return `<div class="packing-item ${complete ? "complete" : ""}"><div><strong>${escapeHtml(i.name)}</strong><span>${escapeHtml(i.sku)}</span></div><span class="tag ${complete ? "ok" : "warn"}">${checked}/${i.quantity} ชิ้น</span>${!i.track_serial && !complete ? `<form method="post" action="/orders/${encodeURIComponent(o.order_no)}/pack-item"><input type="hidden" name="item_id" value="${i.id}"><button>ยืนยันหยิบครบ ${i.quantity} ชิ้น</button></form>` : ""}</div>`; }).join("")}</div>
        ${hasIncompleteSerials ? `<h3>สแกน SN รายชิ้น</h3>${serialErrorText ? `<p class="error">${escapeHtml(serialErrorText)}</p>` : ""}<form method="post" action="/orders/${encodeURIComponent(o.order_no)}/serials" class="form-grid"><div class="span-2"><label>ยิง/กรอก SN</label><input name="serial_code" required autofocus placeholder="เช่น SP-APL-IP11-LCD-0001-000001"></div><div><label>&nbsp;</label><button type="submit">ผูก SN เข้าบิล</button></div></form>` : `<p class="success">สแกน SN ครบแล้ว · สินค้าที่เหลือไม่ต้องสแกน SN</p>`}
      </section>` : ""}`,
    }),
  );
}

async function receiptPage(req, res, session, orderNo) {
  const order = await pool.query("select * from orders where order_no = $1", [orderNo]);
  if (!order.rows.length) return notFound(res);
  const o = order.rows[0];
  if (o.status === "cancelled") return redirect(res, `/orders/${encodeURIComponent(orderNo)}`);
  const receiptUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const printMode = receiptUrl.searchParams.get("print");
  const labelOnly = receiptUrl.searchParams.get("document") === "label";
  const printAll = printMode === "all";
  const shouldAutoPrint = printMode === "1" || printAll;
  const imageMode = receiptUrl.searchParams.get("image") === "1";
  const saveImageMode = receiptUrl.searchParams.get("save_image") === "1";
  const settings = await getSettings();
  const items = await pool.query("select * from order_items where order_id = $1 order by id", [o.id]);
  const origin = `${req.headers["x-forwarded-proto"] || "http"}://${req.headers.host}`;
  const orderUrl = `${origin}/orders/${encodeURIComponent(o.order_no)}`;
  const isPaid = o.payment_status === "paid";
  const receiptMoney = (value) => money.format(value).replace(/^฿\s?/, "");
  const promptpayPayloadText = !isPaid && o.payment_method === "transfer_promptpay" ? promptPayPayload(settings.promptpay_id, o.total) : "";
  const qrContent = promptpayPayloadText || orderUrl;
  const qrDataUrl = await QRCode.toDataURL(qrContent, { margin: 1, width: 132 });
  const qrCaption = promptpayPayloadText ? `สแกนจ่ายพร้อมเพย์ ${receiptMoney(o.total)}` : isPaid ? "ชำระเงินแล้ว · สแกนเพื่อดูรายละเอียดออเดอร์" : "สแกนเพื่อดูรายละเอียดบิล";
  const channelLabel = {
    pos: "หน้าร้าน",
    facebook: "Facebook",
    line: "Line",
    tiktok: "TikTok",
    online: "ออนไลน์",
  }[o.channel] || o.channel;
  const paymentLabel = {
    cash: "เงินสด",
    transfer: "โอนบัญชี",
    transfer_promptpay: "โอน QR Code พร้อมเพย์",
    transfer_bank: "โอนบัญชีธนาคาร",
    transfer_gateway: "Payment Gateway",
    credit: "เครดิต",
    promptpay: "PromptPay",
    card: "บัตร",
    cod: "COD",
    gateway: "Payment Gateway",
  }[o.payment_method] || o.payment_method || "-";
  const createdAt = new Date(o.created_at).toLocaleString("th-TH");
  const receiptShipping = parseKexShipment(o.shipping_address_raw || o.shipping_address || "", "", "");
  const receiptShippingRecipient = o.shipping_kex_recipient || receiptShipping.recipient;
  const receiptShippingAddress = o.shipping_address_kex || [receiptShipping.address, receiptShipping.location].filter(Boolean).join(" ");
  const labelRecipient = o.shipping_kex_recipient || receiptShippingRecipient || o.customer_name || "-";
  const labelPhone = o.shipping_kex_phone || o.customer_phone || "-";
  const labelAddress = receiptShippingAddress || "ยังไม่ได้ระบุที่อยู่จัดส่ง";
  const senderName = settings.sender_name || settings.shop_name || appName;
  const senderPhone = settings.sender_phone || settings.shop_phone || "-";
  const senderAddress = [settings.sender_address, settings.sender_subdistrict, settings.sender_district, settings.sender_province, settings.sender_postal_code].filter(Boolean).join(" ") || "ยังไม่ได้ตั้งค่าที่อยู่ผู้ส่ง";
  const labelQrContent = o.tracking_url || `${o.order_no}\n${labelRecipient}\n${labelPhone}\n${labelAddress}`;
  const labelQrDataUrl = await QRCode.toDataURL(labelQrContent, { margin: 1, width: 126 });
  const labelReference = o.tracking_no || o.order_no;
  const receiptNote = stripShippingAddressFromNote(o.note)
    .replace(/รอโอนผ่าน QR Code พร้อมเพย์/g, "")
    .trim();
  const paymentStatusLabel = isPaid ? "ชำระเงินแล้ว" : "รอยืนยันการโอน";
  const itemRows = items.rows
    .map((i) => {
      const discountText = Number(i.discount_amount || 0) > 0
        ? `<div class="muted">ลด ${receiptMoney(i.discount_amount)}${i.discount_type === "percent" ? ` (${Number(i.discount_value)}%)` : ""}</div>`
        : "";
      return `
        <tr>
          <td>
            <strong>${escapeHtml(i.name)}</strong>
            <div class="muted">${escapeHtml(i.sku)}</div>
            ${discountText}
          </td>
          <td class="num qty">${i.quantity}&nbsp;&nbsp;</td>
          <td class="num price">${receiptMoney(i.unit_price)}&nbsp;&nbsp;</td>
          <td class="num total">${receiptMoney(i.line_total)}</td>
        </tr>`;
    })
    .join("");
  const shippingLabelSection = `
    <section class="shipping-label section-printer">
      <div class="label-title">ใบปะหน้ากล่อง</div>
      <div class="label-parties">
        <section><span>ผู้ส่ง (Sender)</span><strong>${escapeHtml(senderName)}</strong><div>โทร ${escapeHtml(senderPhone)}</div><p>${escapeHtml(senderAddress)}</p></section>
        <section><span>ผู้รับ (Receiver)</span><strong>${escapeHtml(labelRecipient)}</strong><div>โทร ${escapeHtml(labelPhone)}</div><p>${escapeHtml(labelAddress)}</p></section>
      </div>
      <div class="label-footer">
        <div><span>เลขที่จัดส่ง</span><strong>${escapeHtml(o.order_no)}</strong>${o.tracking_no ? `<small>เลขพัสดุ ${escapeHtml(o.tracking_no)}</small>` : ""}<small>${escapeHtml(createdAt)}</small></div>
        <img src="${labelQrDataUrl}" alt="QR ข้อมูลจัดส่ง ${escapeHtml(labelReference)}">
      </div>
    </section>`;

  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(`<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ใบเสร็จ ${escapeHtml(o.order_no)}</title>
  <style>
    @page { margin: 0; }
    * { box-sizing: border-box; }
    html { width: 80mm; }
    body {
      margin: 0;
      background: #f3f4f6;
      color: #111;
      font-family: Arial, "Noto Sans Thai", sans-serif;
      font-size: 12px;
    }
    .receipt {
      width: 80mm;
      margin: 12px auto;
      padding: 10px;
      background: #fff;
    }
    .shipping-label {
      width: 80mm;
      margin: 12px auto;
      padding: 8px;
      border: 2px solid #111;
      background: #fff;
      font-size: 12px;
    }
    .label-title { margin: -8px -8px 8px; padding: 7px 8px; background: #111; color: #fff; font-size: 16px; font-weight: 800; text-align: center; }
    .label-parties { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #111; }
    .label-parties section { min-width: 0; padding: 8px; border-right: 1px solid #111; }
    .label-parties section:last-child { border-right: 0; }
    .label-parties span, .label-footer span { display: block; margin-bottom: 5px; color: #555; font-size: 10px; font-weight: 700; }
    .label-parties strong { display: block; font-size: 13px; overflow-wrap: anywhere; }
    .label-parties p { margin: 5px 0 0; line-height: 1.35; overflow-wrap: anywhere; }
    .label-footer { display: grid; grid-template-columns: 1fr 34mm; align-items: center; min-height: 38mm; border: 1px solid #111; border-top: 0; }
    .label-footer > div { display: grid; gap: 4px; padding: 8px; }
    .label-footer strong { font-size: 13px; overflow-wrap: anywhere; }
    .label-footer small { color: #333; }
    .label-footer img { width: 32mm; height: 32mm; margin: 1mm; justify-self: center; }
    .printer-block { width: 100%; }
    .section-printer.S80 { max-width: 80mm; }
    .center { text-align: center; }
    .shop { font-size: 18px; font-weight: 800; }
    .muted { color: #555; font-size: 11px; }
    .line { border-top: 1px dashed #111; margin: 8px 0; }
    .meta { display: grid; gap: 2px; }
    table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; }
    th, td { padding: 4px 0; vertical-align: top; }
    th { border-bottom: 1px solid #111; text-align: left; font-size: 11px; }
    .num { text-align: right; white-space: nowrap; }
    th:first-child, td:first-child { width: 35%; }
    th.qty, td.qty { width: 12%; padding-right: 10px; }
    th.price, td.price { width: 26%; padding-left: 4px; padding-right: 4px; border-left: 9px solid #fff; }
    th.total, td.total { width: 27%; padding-left: 4px; border-left: 7px solid #fff; }
    td.price, td.total { font-size: 10px; font-variant-numeric: tabular-nums; }
    .totals { display: grid; gap: 3px; margin-top: 6px; }
    .totals div { display: flex; justify-content: space-between; gap: 8px; }
    .grand { font-size: 16px; font-weight: 800; }
    .qr img { width: 132px; height: 132px; }
    .actions { width: 80mm; margin: 12px auto; display: flex; gap: 8px; }
    body.image-mode { width: 80mm; min-height: 0; background: #fff; overflow: hidden; }
    body.image-mode .actions { display: none; }
    body.image-mode .receipt { margin: 0; }
    .print-frame { position: fixed; width: 0; height: 0; border: 0; opacity: 0; pointer-events: none; }
    button, a {
      border: 1px solid #111;
      background: #111;
      color: #fff;
      padding: 9px 12px;
      border-radius: 6px;
      text-decoration: none;
      font: inherit;
      cursor: pointer;
    }
    a { background: #fff; color: #111; }
    @media print {
      * {
        print-color-adjust: exact !important;
        color-adjust: exact !important;
        -webkit-print-color-adjust: exact !important;
      }
      html, body { width: 80mm; height: auto; }
      body { background: #fff; }
      .printer-block { width: 100% !important; }
      .printer-block .section-printer {
        width: 100% !important;
        max-width: 80mm !important;
        min-height: 0;
        margin: 0;
        padding: 0 0 10mm;
      }
      .printer-block.print-all .receipt { break-after: page; page-break-after: always; }
      .printer-block .shipping-label { padding: 8px; }
      .actions { display: none; }
    }
  </style>
</head>
<body${imageMode ? ` class="image-mode"` : ""}>
  <div class="actions">
    ${printAll ? `<button onclick="printReceipt()">พิมพ์ทั้งหมด</button>` : labelOnly ? `<button onclick="printReceipt()">พิมพ์ใบปะหน้ากล่อง</button>` : `<button onclick="printReceipt()">พิมพ์ใบเสร็จ</button><a href="/orders/${encodeURIComponent(o.order_no)}/receipt?print=all" target="_blank">พิมพ์ทั้งหมด</a><a href="/orders/${encodeURIComponent(o.order_no)}/receipt?document=label&print=1" target="_blank">พิมพ์ใบปะหน้ากล่อง</a><button onclick="saveReceiptImage()">บันทึกเป็นภาพ PNG</button>`}
    <a href="/orders/${encodeURIComponent(o.order_no)}">กลับออเดอร์</a>
  </div>
  <div id="printer-block" class="printer-block${printAll ? " print-all" : ""}">
    ${!labelOnly ? `
    <section class="receipt section-printer S80">
      <div class="center">
        <div class="shop">${escapeHtml(settings.shop_name || appName)}</div>
        <div class="muted">ใบเสร็จรับเงิน / Receipt</div>
        ${settings.shop_phone ? `<div class="muted">โทร ${escapeHtml(settings.shop_phone)}</div>` : ""}
      </div>
      <div class="line"></div>
      <div class="meta">
        <div><strong>เลขที่:</strong> ${escapeHtml(o.order_no)}</div>
        <div><strong>วันที่:</strong> ${escapeHtml(createdAt)}</div>
        <div><strong>ช่องทาง:</strong> ${escapeHtml(channelLabel)}</div>
        <div><strong>ชำระ:</strong> ${escapeHtml(paymentLabel)}</div>
        <div><strong>สถานะชำระ:</strong> ${escapeHtml(paymentStatusLabel)}</div>
        <div><strong>ลูกค้า:</strong> ${escapeHtml(o.customer_name || "-")}</div>
        ${o.customer_phone ? `<div><strong>โทร:</strong> ${escapeHtml(o.customer_phone)}</div>` : ""}
      </div>
      ${receiptShippingAddress ? `<div class="line"></div><div class="meta"><div><strong>ที่อยู่จัดส่ง:</strong></div>${receiptShippingRecipient ? `<div><strong>${escapeHtml(receiptShippingRecipient)}</strong></div>` : ""}<div class="muted">${escapeHtml(receiptShippingAddress)}</div></div>` : ""}
      ${receiptNote ? `<div class="line"></div><div class="muted">${escapeHtml(receiptNote)}</div>` : ""}
      <div class="line"></div>
      <table>
        <thead>
          <tr><th>สินค้า</th><th class="num qty">จำนวน</th><th class="num price">ราคา</th><th class="num total">รวม</th></tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>
      <div class="line"></div>
      <div class="totals">
        <div><span>รวมสินค้า</span><strong>${receiptMoney(o.subtotal)}</strong></div>
        <div><span>ส่วนลด</span><strong>${receiptMoney(o.discount)}</strong></div>
        ${Number(o.shipping_fee) > 0 ? `<div><span>ค่าจัดส่ง${o.shipping_zone === "remote" ? " (พื้นที่ห่างไกล)" : ""}</span><strong>${receiptMoney(o.shipping_fee)}</strong></div>` : ""}
        <div><span>VAT</span><strong>${receiptMoney(o.vat_amount)}</strong></div>
        <div class="grand"><span>ยอดสุทธิ</span><strong>${receiptMoney(o.total)}</strong></div>
      </div>
      <div class="line"></div>
      <div class="center qr">
        <img src="${qrDataUrl}" alt="QR Code">
        <div class="muted">${escapeHtml(qrCaption)}</div>
      </div>
      <div class="line"></div>
      <div class="center muted">ขอบคุณที่ใช้บริการ</div>
    </section>
    ` : ""}
    ${labelOnly || printAll ? shippingLabelSection : ""}
  </div>
  <script src="/vendor/html2canvas.min.js"></script>
  <script>
    const autoPrintReceipt = ${shouldAutoPrint ? "true" : "false"};
    const autoSaveReceiptImage = ${saveImageMode ? "true" : "false"};

    async function saveReceiptImage() {
      const receipt = document.querySelector(".receipt");
      if (!receipt) return;
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      if (typeof html2canvas !== "function") {
        alert("ยังโหลดระบบสร้างภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        return;
      }
      const canvas = await html2canvas(receipt, {
        backgroundColor: "#ffffff",
        scale: 3,
        useCORS: true,
        logging: false,
        width: Math.ceil(receipt.getBoundingClientRect().width),
        height: Math.ceil(receipt.scrollHeight),
        scrollX: 0,
        scrollY: 0,
      });
      const imageUrl = canvas.toDataURL("image/png", 1);
      document.documentElement.style.width = "100%";
      document.body.style.cssText = "width:100%;min-height:100vh;margin:0;background:#f3f4f6";
      const preview = document.createElement("main");
      preview.style.cssText = "width:min(100%,960px);margin:0 auto;padding:18px;display:grid;gap:14px;min-height:100vh";
      const title = document.createElement("h1");
      title.textContent = "บันทึกใบเสร็จเป็นภาพ";
      title.style.cssText = "margin:0;font-size:22px";
      const instruction = document.createElement("p");
      instruction.textContent = "กดดาวน์โหลด PNG หรือแตะค้างที่ภาพเพื่อบันทึกลงเครื่อง";
      instruction.style.cssText = "margin:0;color:#555";
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "ภาพใบเสร็จ ${escapeHtml(o.order_no)}";
      image.style.cssText = "display:block;width:100%;height:auto;background:#fff;border:1px solid #ddd;border-radius:10px";
      const actions = document.createElement("div");
      actions.style.cssText = "display:flex;flex-wrap:wrap;gap:10px";
      const download = document.createElement("a");
      download.href = imageUrl;
      download.download = "receipt-${escapeHtml(o.order_no)}.png";
      download.textContent = "ดาวน์โหลด PNG";
      download.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border-radius:8px;background:#111;color:#fff;text-decoration:none";
      const back = document.createElement("a");
      back.href = "/orders/${encodeURIComponent(o.order_no)}";
      back.textContent = "กลับหน้าออเดอร์";
      back.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border:1px solid #aaa;border-radius:8px;background:#fff;color:#111;text-decoration:none";
      actions.append(download, back);
      preview.append(title, instruction, actions, image);
      document.body.replaceChildren(preview);
    }

    function printReceipt() {
      const receipt = document.querySelector("#printer-block");
      const styles = [...document.querySelectorAll("style")].map((style) => style.outerHTML).join("");
      if (!receipt) return window.print();
      const frame = document.createElement("iframe");
      frame.className = "print-frame";
      document.body.appendChild(frame);
      const doc = frame.contentDocument || frame.contentWindow.document;
      doc.open();
      doc.write("<!doctype html><html lang='th'><head><meta charset='utf-8'><title>Receipt</title>" + styles + "</head><body>" + receipt.outerHTML + "</body></html>");
      doc.close();
      frame.onload = () => {
        const printWindow = frame.contentWindow;
        printWindow.focus();
        printWindow.print();
        setTimeout(() => frame.remove(), 1200);
      };
    }

    window.addEventListener("load", () => {
      if (autoPrintReceipt) {
        setTimeout(() => printReceipt(), 350);
      }
      if (autoSaveReceiptImage) {
        setTimeout(() => saveReceiptImage(), 450);
      }
    });
  </script>
</body>
</html>`);
}

async function attachSerialToOrder(req, res, orderNo) {
  const data = await body(req);
  const serialCode = String(data.serial_code || "").trim().toUpperCase();
  if (!serialCode) return redirect(res, `/orders/${encodeURIComponent(orderNo)}?serial_error=not_found`);
  const compactMatch = serialCode.match(/^Z([0-9A-Z]+)$/);
  const compactSerialId = compactMatch ? Number.parseInt(compactMatch[1], 36) : null;
  const client = await pool.connect();
  try {
    await client.query("begin");
    const order = await client.query("select * from orders where order_no = $1 for update", [orderNo]);
    if (!order.rows.length) {
      await client.query("rollback");
      return notFound(res);
    }
    const o = order.rows[0];
    if (o.status !== "packing") {
      await client.query("rollback");
      return redirect(res, `/orders/${encodeURIComponent(orderNo)}?serial_error=not_packing`);
    }
    if (o.payment_status !== "paid") {
      await client.query("rollback");
      return redirect(res, `/orders/${encodeURIComponent(orderNo)}?serial_error=not_paid`);
    }
    const serial = await client.query(
      `select ps.*, p.warranty
       from product_serials ps
       join products p on p.id = ps.product_id
       where upper(ps.serial_code) = $1
          or ($2::integer is not null and ps.id = $2)
       for update of ps`,
      [serialCode, Number.isSafeInteger(compactSerialId) ? compactSerialId : null],
    );
    if (!serial.rows.length) {
      await client.query("rollback");
      return redirect(res, `/orders/${encodeURIComponent(orderNo)}?serial_error=not_found`);
    }
    const ps = serial.rows[0];
    if (ps.status !== "available") {
      await client.query("rollback");
      return redirect(res, `/orders/${encodeURIComponent(orderNo)}?serial_error=used`);
    }
    const item = await client.query(
      `select oi.*, count(ois.id)::int as assigned_count
       from order_items oi
       left join order_item_serials ois on ois.order_item_id = oi.id
       where oi.order_id = $1 and oi.product_id = $2
       group by oi.id
       having oi.quantity > count(ois.id)
       order by oi.id
       limit 1`,
      [o.id, ps.product_id],
    );
    if (!item.rows.length) {
      await client.query("rollback");
      return redirect(res, `/orders/${encodeURIComponent(orderNo)}?serial_error=mismatch`);
    }
    const orderItem = item.rows[0];
    const warrantyDays = warrantyDaysFromText(ps.warranty);
    const warrantyExpiresAt = warrantyDays > 0 ? new Date(Date.now() + warrantyDays * 24 * 60 * 60 * 1000) : null;
    await client.query(
      `insert into order_item_serials (order_id, order_item_id, product_serial_id, serial_code)
       values ($1,$2,$3,$4)`,
      [o.id, orderItem.id, ps.id, ps.serial_code],
    );
    await client.query(
      `update product_serials set
         status = 'sold',
         order_id = $1,
         order_item_id = $2,
         sold_at = now(),
         warranty_expires_at = $3,
         updated_at = now()
       where id = $4`,
      [o.id, orderItem.id, warrantyExpiresAt, ps.id],
    );
    await client.query("commit");
    return redirect(res, `/orders/${encodeURIComponent(orderNo)}`);
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function escposReceipt(req, res, session, orderNo) {
  const order = await pool.query("select * from orders where order_no = $1", [orderNo]);
  if (!order.rows.length) return notFound(res);
  const o = order.rows[0];
  if (o.status === "cancelled") return redirect(res, `/orders/${encodeURIComponent(orderNo)}`);
  const settings = await getSettings();
  const items = await pool.query("select * from order_items where order_id = $1 order by id", [o.id]);
  const createdAt = new Date(o.created_at).toLocaleString("th-TH");
  const lines = [
    escposText(settings.shop_name || appName),
    "Receipt",
    "-".repeat(42),
    escposLine("No", o.order_no),
    escposLine("Date", createdAt),
    escposLine("Pay", o.payment_method || "-"),
    escposLine("Customer", o.customer_name || "-"),
    "-".repeat(42),
  ];
  for (const item of items.rows) {
    lines.push(escposText(item.name));
    lines.push(escposLine(`${item.quantity} x ${money.format(item.unit_price)}`, money.format(item.line_total)));
  }
  lines.push(
    "-".repeat(42),
    escposLine("Subtotal", money.format(o.subtotal)),
    escposLine("Discount", money.format(o.discount)),
    ...(Number(o.shipping_fee) > 0 ? [escposLine(o.shipping_zone === "remote" ? "Remote shipping" : "Shipping", money.format(o.shipping_fee))] : []),
    escposLine("VAT", money.format(o.vat_amount)),
    escposLine("Total", money.format(o.total)),
    "-".repeat(42),
    "Thank you",
    "\n\n\n",
  );
  const body = Buffer.from(lines.join("\n"), "ascii");
  const cut = Buffer.from([0x1d, 0x56, 0x42, 0x00]);
  const init = Buffer.from([0x1b, 0x40]);
  const payload = Buffer.concat([init, body, cut]);
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("Content-Disposition", `attachment; filename="${o.order_no}.escpos"`);
  res.end(payload);
}

async function confirmPackedItem(req, orderNo) {
  const data = await body(req);
  await pool.query(`update order_items oi set packed_quantity = oi.quantity from orders o, products p where oi.id = $1 and oi.order_id = o.id and oi.product_id = p.id and o.order_no = $2 and o.status = 'packing' and o.payment_status = 'paid' and p.track_serial = false`, [data.item_id, orderNo]);
}

async function savePackageDetails(req, orderNo) {
  const data = await body(req);
  const preset = packagePresets.find(([key]) => key === data.package_preset);
  if (!preset) return;
  const [, , type, width, length, height] = preset;
  const provider = ["kerry","thailand_post","flash","jandt","dhl","other"].includes(data.shipping_provider) ? data.shipping_provider : "kerry";
  await pool.query(`update orders set package_type=$2, package_weight=$3, package_width=$4, package_length=$5, package_height=$6, shipping_provider=$7 where order_no=$1 and status='ready_to_ship'`, [orderNo, type, Math.max(0, toNumber(data.package_weight)), width, length, height, provider]);
}

async function updatePendingOrderItems(req, orderNo) {
  const data = await body(req);
  const action = ["add", "update", "remove"].includes(data.action) ? data.action : "update";
  const client = await pool.connect();
  try {
    await client.query("begin");
    const orderResult = await client.query("select * from orders where order_no = $1 for update", [orderNo]);
    if (!orderResult.rows.length) return await client.query("rollback");
    const order = orderResult.rows[0];
    if (order.status !== "pending_payment" || order.payment_status === "paid") return await client.query("rollback");

    if (action === "add") {
      const quantity = Math.max(1, Math.trunc(toNumber(data.quantity, 1)));
      const product = await client.query("select * from products where id = $1 and is_active for update", [data.product_id]);
      if (!product.rows.length || Number(product.rows[0].stock_on_hand) - Number(product.rows[0].stock_reserved) < quantity) return await client.query("rollback");
      const p = product.rows[0];
      const existing = await client.query("select * from order_items where order_id = $1 and product_id = $2 for update", [order.id, p.id]);
      if (existing.rows.length) {
        await client.query("update order_items set quantity = quantity + $2 where id = $1", [existing.rows[0].id, quantity]);
      } else {
        await client.query(
          "insert into order_items (order_id, product_id, sku, name, quantity, unit_price, unit_cost, line_total) values ($1,$2,$3,$4,$5,$6,$7,$8)",
          [order.id, p.id, p.sku, p.name, quantity, p.price, p.cost, Number(p.price) * quantity],
        );
      }
      await client.query("update products set stock_reserved = stock_reserved + $1, updated_at = now() where id = $2", [quantity, p.id]);
    } else {
      const itemResult = await client.query("select * from order_items where id = $1 and order_id = $2 for update", [data.item_id, order.id]);
      if (!itemResult.rows.length) return await client.query("rollback");
      const item = itemResult.rows[0];
      const product = await client.query("select * from products where id = $1 for update", [item.product_id]);
      if (action === "remove") {
        await client.query("delete from order_items where id = $1", [item.id]);
        await client.query("update products set stock_reserved = greatest(stock_reserved - $1, 0), updated_at = now() where id = $2", [item.quantity, item.product_id]);
      } else {
        const quantity = Math.max(1, Math.trunc(toNumber(data.quantity, item.quantity)));
        const delta = quantity - Number(item.quantity);
        if (delta > 0 && Number(product.rows[0].stock_on_hand) - Number(product.rows[0].stock_reserved) < delta) return await client.query("rollback");
        await client.query("update order_items set quantity = $2 where id = $1", [item.id, quantity]);
        await client.query("update products set stock_reserved = stock_reserved + $1, updated_at = now() where id = $2", [delta, item.product_id]);
      }
    }
    await recalculatePendingOrder(client, order);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function updateFacebookContact(req, orderNo) {
  const data = await body(req);
  const rawAddress = normalizeShippingAddress(data.shipping_address_raw);
  const current = await pool.query("select customer_name, customer_phone, facebook_display_name from orders where order_no=$1", [orderNo]);
  if (!current.rows.length) return;
  const detected = parseKexShipment(rawAddress, current.rows[0]?.customer_name, current.rows[0]?.customer_phone);
  const recipient = String(data.shipping_kex_recipient || detected.recipient || "").trim() || null;
  const phone = formatThaiPhone(data.shipping_kex_phone || detected.phone) || null;
  const address = String(data.shipping_kex_address || detected.address || "").replace(/\s+/g, " ").trim() || null;
  const location = normalizeKexLocation(data.shipping_kex_location || detected.location);
  const postalCode = location.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0] || detected.postalCode || null;
  const preset = packagePresets.find(([key]) => key === data.package_preset);
  const provider = ["kerry", "thailand_post", "flash", "jandt", "dhl", "other"].includes(data.shipping_provider) ? data.shipping_provider : null;
  const requestedWeight = Math.max(0, toNumber(data.package_weight));
  const packageWeight = weightPresets.includes(requestedWeight) ? requestedWeight : null;
  const [, , packageType, packageWidth, packageLength, packageHeight] = preset || [];
  const settings = await getSettings();
  const shippingQuote = shippingQuoteForPostalCode(postalCode, settings, preset?.[0] || "");
  const kexAddress = [address, location].filter(Boolean).join(" ") || null;
  const chatUrl = safeFacebookUrl(data.facebook_chat_url);
  const existingCustomer = chatUrl
    ? await pool.query("select id from customers where facebook_chat_url=$1 order by id desc limit 1", [chatUrl])
    : { rows: [] };
  let customerId;
  if (existingCustomer.rows.length) {
    customerId = existingCustomer.rows[0].id;
    await pool.query(
      `update customers set name=coalesce(facebook_display_name, name), phone=$2, address=$3, facebook_chat_url=$4, shipping_address_raw=$5, shipping_address_kex=$6,
        shipping_kex_recipient=$1, shipping_kex_phone=$2, shipping_kex_address=$7, shipping_kex_location=$8, shipping_kex_postal_code=$9
       where id=$10`,
      [recipient || "ลูกค้า Facebook", phone, kexAddress, chatUrl, rawAddress || null, kexAddress, address, location || null, postalCode, customerId],
    );
  } else {
    const created = await pool.query(
      `insert into customers (name, phone, address, facebook_chat_url, shipping_address_raw, shipping_address_kex, shipping_kex_recipient, shipping_kex_phone, shipping_kex_address, shipping_kex_location, shipping_kex_postal_code)
       values ($1,$2,$3,$4,$5,$6,$10,$2,$7,$8,$9) returning id`,
      ["ลูกค้า Facebook", phone, kexAddress, chatUrl, rawAddress || null, kexAddress, address, location || null, postalCode, recipient],
    );
    customerId = created.rows[0].id;
  }
  await pool.query(
    `update orders set facebook_customer_url=null, facebook_chat_url=$2, shipping_address_raw=$3, shipping_address_kex=$4, shipping_address=$4,
      shipping_kex_recipient=$5, shipping_kex_phone=$6, shipping_kex_address=$7, shipping_kex_location=$8, shipping_kex_postal_code=$9,
      customer_id=$10, shipping_fee=$11, shipping_zone=$12, package_type=coalesce($13, package_type), package_weight=coalesce($14, package_weight),
      package_width=coalesce($15, package_width), package_length=coalesce($16, package_length), package_height=coalesce($17, package_height), shipping_provider=coalesce($18, shipping_provider), total=greatest(0, subtotal-discount+$11),
      invoice_revision=case when shipping_fee is distinct from $11 then invoice_revision + 1 else invoice_revision end,
      customer_name=coalesce(facebook_display_name, customer_name), customer_phone=coalesce($6, customer_phone)
     where order_no=$1 and channel='online' and online_channel='facebook'`,
    [orderNo, chatUrl, rawAddress, kexAddress, recipient, phone, address, location || null, postalCode, customerId, shippingQuote.fee, shippingQuote.zone, packageType || null, packageWeight, packageWidth || null, packageLength || null, packageHeight || null, provider],
  );
}

async function saveFacebookDisplayName(req, orderNo) {
  const data = await body(req);
  const name = cleanFacebookDisplayName(data.facebook_display_name);
  if (!name) return;
  const result = await pool.query(
    `update orders set facebook_display_name=$2, customer_name=$2
     where order_no=$1 and channel='online' and online_channel='facebook'
     returning facebook_chat_url`,
    [orderNo, name],
  );
  const chatUrl = result.rows[0]?.facebook_chat_url;
  if (chatUrl) {
    await pool.query("update customers set facebook_display_name=$2, name=$2 where facebook_chat_url=$1", [chatUrl, name]);
  }
}

async function markTrackingSent(orderNo, session) {
  await pool.query(
    `update orders set tracking_sent_at=now(), tracking_sent_by=$2, tracking_sent_no=tracking_no
     where order_no=$1 and status='shipped' and tracking_no is not null`,
    [orderNo, session.id],
  );
}

async function markInvoiceSent(orderNo, session) {
  await pool.query(`update orders set invoice_sent_revision = invoice_revision, invoice_sent_at = now(), invoice_sent_by = $2 where order_no = $1 and status = 'pending_payment' and payment_status <> 'paid'`, [orderNo, session.id]);
}

async function markOrderPaid(orderNo) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const order = await client.query("select * from orders where order_no = $1 for update", [orderNo]);
    if (!order.rows.length || order.rows[0].payment_status === "paid" || order.rows[0].status !== "pending_payment") {
      await client.query("commit");
      return;
    }
    const o = order.rows[0];
    const items = await client.query("select * from order_items where order_id = $1", [o.id]);
    for (const item of items.rows) {
      await client.query(
        "update products set stock_reserved = greatest(stock_reserved - $1, 0), stock_on_hand = stock_on_hand - $1, updated_at = now() where id = $2",
        [item.quantity, item.product_id],
      );
      await client.query(
        `insert into stock_movements
          (product_id, movement_type, quantity, unit_cost, reference_type, reference_id, note)
         values ($1,'sale',$2,$3,'order',$4,$5)`,
        [item.product_id, -item.quantity, item.unit_cost, o.id, o.order_no],
      );
    }
    await client.query(
      "update orders set payment_status = 'paid', status = $2, paid_at = now() where id = $1",
      [o.id, o.channel === "online" ? "waiting_pack" : "completed"],
    );
    await client.query(
      "insert into payments (order_id, amount, method, status, note, confirmed_at) values ($1,$2,$3,'confirmed','ยืนยันจากหลังบ้าน',now())",
      [o.id, o.total, o.payment_method || "manual"],
    );
    if (o.channel === "online") {
      await client.query(
        "insert into order_shipping_events (order_id, status, note) values ($1,'waiting_pack','ชำระเงินแล้ว รอเข้าคิวแพ็ค')",
        [o.id],
      );
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function cancelOrder(orderNo) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const order = await client.query("select * from orders where order_no = $1 for update", [orderNo]);
    if (!order.rows.length || order.rows[0].payment_status === "paid") {
      await client.query("commit");
      return;
    }
    const o = order.rows[0];
    const items = await client.query("select * from order_items where order_id = $1", [o.id]);
    for (const item of items.rows) {
      await client.query("update products set stock_reserved = greatest(stock_reserved - $1, 0) where id = $2", [
        item.quantity,
        item.product_id,
      ]);
    }
    await client.query("update orders set status = 'cancelled' where id = $1", [o.id]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function importKexResults(req, session) {
  const data = await body(req);
  const buffer = Buffer.from(String(data.file_base64 || ""), "base64");
  if (!buffer.length) return { imported: 0, errors: 1 };
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  let headerRow = 0;
  let refCol = 0;
  let trackingCol = 0;
  let recipientInfoCol = 0;
  let recipientNameCol = 0;
  let recipientPhoneCol = 0;
  let recipientPostalCol = 0;
  let recipientAddressCol = 0;
  for (let rowNo = 1; rowNo <= Math.min(sheet.rowCount, 30); rowNo++) {
    const row = sheet.getRow(rowNo);
    row.eachCell((cell, col) => {
      const header = normalizedHeader(cell.value);
      if (["ref1", "refno1", "reference1", "orderref", "orderno", "ordernumber"].includes(header)) refCol = col;
      if (["trackingno", "trackingnumber", "consignmentno", "consignmentnumber", "waybillno", "waybillnumber", "awb", "parcelno", "parcelnumber"].includes(header)) trackingCol = col;
      if (["recipientinformation", "recipientinfo", "receiverinformation", "ข้อมูลผู้รับ"].includes(header)) recipientInfoCol = col;
      if (["receivername", "recipientname", "ชื่อผู้รับ"].includes(header)) recipientNameCol = col;
      if (["mobile", "phone", "recipientphone", "receiverphone", "เบอร์โทร"].includes(header)) recipientPhoneCol = col;
      if (["postalcode", "postcode", "zip", "รหัสไปรษณีย์"].includes(header)) recipientPostalCol = col;
      if (["address", "recipientaddress", "receiveraddress", "ที่อยู่"].includes(header)) recipientAddressCol = col;
    });
    if (trackingCol && (refCol || recipientInfoCol || (recipientNameCol && recipientPhoneCol && recipientPostalCol))) { headerRow = rowNo; break; }
  }
  if (!headerRow) return { imported: 0, errors: 1 };
  let imported = 0;
  let errors = 0;
  const client = await pool.connect();
  try {
    await client.query("begin");
    for (let rowNo = headerRow + 1; rowNo <= sheet.rowCount; rowNo++) {
      const ref = refCol ? String(sheet.getRow(rowNo).getCell(refCol).text || "").trim() : "";
      const tracking = String(sheet.getRow(rowNo).getCell(trackingCol).text || "").trim();
      const row = sheet.getRow(rowNo);
      const recipientInfo = recipientInfoCol
        ? String(row.getCell(recipientInfoCol).text || "").trim()
        : [
            recipientNameCol ? String(row.getCell(recipientNameCol).text || "").trim() : "",
            recipientPhoneCol ? String(row.getCell(recipientPhoneCol).text || "").trim() : "",
            recipientAddressCol ? String(row.getCell(recipientAddressCol).text || "").trim() : "",
            recipientPostalCol ? String(row.getCell(recipientPostalCol).text || "").trim() : "",
          ].filter(Boolean).join("\n");
      const trackingHeader = normalizedHeader(tracking);
      const recipientHeader = normalizedHeader(recipientInfo);
      if (
        ["trackingno", "trackingnumber", "consignmentno", "consignmentnumber", "waybillno", "waybillnumber", "awb", "parcelno", "parcelnumber", "หมายเลขพัสดุ"].includes(trackingHeader)
        || ["recipientinformation", "recipientinfo", "receiverinformation", "ข้อมูลผู้รับ"].includes(recipientHeader)
      ) continue;
      if (!ref && !tracking && !recipientInfo) continue;
      let orderNo = ref;
      if (!orderNo && recipientInfo) {
        orderNo = await findKexOrderByRecipient(client, recipientInfo) || "";
      }
      if (!orderNo || !tracking) { errors++; continue; }
      const kexTrackingUrl = await trackingUrl("kerry", tracking);
      const result = await client.query(`update orders set shipping_provider='kerry', shipping_service='KEX EasyShip', tracking_no=$2, tracking_url=$3, status='shipped', shipped_at=now(), tracking_sent_at=null, tracking_sent_by=null, tracking_sent_no=null where order_no=$1 and status='kex_processing' returning id`, [orderNo, tracking, kexTrackingUrl]);
      if (!result.rows.length) { errors++; continue; }
      await client.query("insert into order_shipping_events (order_id,status,note,created_by) values ($1,'shipped',$2,$3)", [result.rows[0].id, `KEX EasyShip ${tracking}`, session.id]);
      imported++;
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  return { imported, errors };
}

async function exportKexBatch(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const selectedOrderNos = url.searchParams.getAll("order").map((value) => String(value || "").trim()).filter(Boolean);
  const orders = await pool.query(
    `select o.*, c.address customer_address from orders o left join customers c on c.id=o.customer_id
     where o.status = any($1::text[]) and o.shipping_provider='kerry' and o.package_weight > 0
       and (cardinality($2::text[]) = 0 or o.order_no = any($2::text[]))
     order by o.created_at`,
    [["ready_to_ship", "kex_processing"], selectedOrderNos],
  );
  if (!orders.rows.length) return redirect(res, "/orders");
  const settings = await getSettings();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(kexTemplatePath);
  const sheet = workbook.getWorksheet("Sheet1");
  let rowNo = 9;
  for (const o of orders.rows) {
    const items = await pool.query("select name, quantity from order_items where order_id=$1 order by id", [o.id]);
    const address = kexAddress(o);
    const postalCode = o.shipping_kex_postal_code || address.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0] || "";
    const productName = items.rows.map((i) => `${i.name} x${i.quantity}`).join(", ");
    const row = sheet.getRow(rowNo++);
    row.values = [rowNo - 9, kexRecipientName(o), kexRecipientPhone(o), address, postalCode, kexCodAmount(o), productName, Number(o.package_weight), Number(o.package_width || 0), Number(o.package_length || 0), Number(o.package_height || 0), o.package_type || "กล่อง", o.order_no, o.online_channel || "online", settings.sender_name || o.order_no];
    row.getCell(3).numFmt = "@";
    row.getCell(5).numFmt = "@";
    row.commit();
  }
  const buffer = await workbook.xlsx.writeBuffer();
  const moved = await pool.query("update orders set status='kex_processing' where id = any($1::int[]) and status='ready_to_ship' returning id", [orders.rows.map((o) => o.id)]);
  for (const order of moved.rows) {
    await pool.query("insert into order_shipping_events (order_id,status,note) values ($1,'kex_processing','ส่งออกไฟล์ KEX รอนำเข้า Excel')", [order.id]);
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="KEX-Batch-${new Date().toISOString().slice(0,10)}.xlsx"`);
  res.end(Buffer.from(buffer));
}

async function exportKexEasyShip(res, orderNo) {
  const orderResult = await pool.query(`select o.*, c.address customer_address from orders o left join customers c on c.id=o.customer_id where o.order_no=$1`, [orderNo]);
  if (!orderResult.rows.length) return notFound(res);
  const o = orderResult.rows[0];
  if (!["ready_to_ship","shipped"].includes(o.status) || Number(o.package_weight) <= 0) return redirect(res, `/orders/${encodeURIComponent(orderNo)}`);
  const items = await pool.query("select name, quantity from order_items where order_id=$1 order by id", [o.id]);
  const settings = await getSettings();
  const address = o.shipping_address_kex || formatKexAddress(o.shipping_address || o.customer_address || String(o.note || "").match(/ที่อยู่จัดส่ง:\s*(.*?)(?:\s*\/|$)/)?.[1]) || "";
  const postalCode = o.shipping_kex_postal_code || address.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0] || "";
  const productName = items.rows.map((i) => `${i.name} x${i.quantity}`).join(", ");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(kexTemplatePath);
  const sheet = workbook.getWorksheet("Sheet1");
  const row = sheet.getRow(9);
  row.values = [1, kexRecipientName(o), kexRecipientPhone(o), address, postalCode, kexCodAmount(o), productName, Number(o.package_weight), Number(o.package_width || 0), Number(o.package_length || 0), Number(o.package_height || 0), o.package_type || "กล่อง", o.order_no, o.online_channel || "online", settings.sender_name || o.order_no];
  row.getCell(3).numFmt = "@";
  row.getCell(5).numFmt = "@";
  row.commit();
  const buffer = await workbook.xlsx.writeBuffer();
  if (o.status === "ready_to_ship") {
    await pool.query("update orders set status='kex_processing' where id=$1 and status='ready_to_ship'", [o.id]);
    await pool.query("insert into order_shipping_events (order_id,status,note) values ($1,'kex_processing','ส่งออกไฟล์ KEX รอนำเข้า Excel')", [o.id]);
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="KEX-${o.order_no}.xlsx"`);
  res.end(Buffer.from(buffer));
}

function escposCutTest(res) {
  const payload = Buffer.from([0x1b, 0x40, 0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00]);
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("Content-Disposition", 'attachment; filename="cut-test.escpos"');
  res.end(payload);
}

async function updateShippingStatus(req, res, session, orderNo) {
  const data = await body(req);
  const order = await pool.query("select * from orders where order_no = $1", [orderNo]);
  if (!order.rows.length) return;
  const o = order.rows[0];
  const allowed = { waiting_pack: ["packing"], packing: ["ready_to_ship"], ready_to_ship: ["shipped", "kex_processing"], kex_processing: ["shipped"], shipped: ["delivered"] };
  if (o.channel !== "online" || o.payment_status !== "paid" || !allowed[o.status]?.includes(data.status)) return;
  if (data.status === "kex_processing" && (o.shipping_provider !== "kerry" || Number(o.package_weight) <= 0)) return;
  if (data.status === "ready_to_ship") {
    const incomplete = await pool.query(`select oi.id from order_items oi left join (select order_item_id, count(*)::int serial_count from order_item_serials group by order_item_id) s on s.order_item_id = oi.id join products p on p.id = oi.product_id where oi.order_id = $1 and (case when p.track_serial then coalesce(s.serial_count,0) else oi.packed_quantity end) < oi.quantity limit 1`, [o.id]);
    if (incomplete.rows.length) return false;
  }
  const provider = data.status === "shipped" ? String(data.shipping_provider || "other") : o.shipping_provider;
  const trackingNo = data.status === "shipped" ? String(data.tracking_no || "").trim() : o.tracking_no;
  if (data.status === "shipped" && !trackingNo) return;
  const note = data.status === "shipped" ? `${provider} ${trackingNo}` : data.status === "kex_processing" ? "รอนำเข้าไฟล์ Excel จาก KEX" : null;
  await pool.query(
    `update orders set status = $2,
      shipping_provider = coalesce($3, shipping_provider), shipping_service = coalesce($4, shipping_service),
      tracking_no = coalesce($5, tracking_no), tracking_url = coalesce($6, tracking_url),
      tracking_sent_at = case when $2 = 'shipped' then null else tracking_sent_at end,
      tracking_sent_by = case when $2 = 'shipped' then null else tracking_sent_by end,
      tracking_sent_no = case when $2 = 'shipped' then null else tracking_sent_no end,
      packed_at = case when $2 = 'ready_to_ship' then now() else packed_at end,
      shipped_at = case when $2 = 'shipped' then now() else shipped_at end,
      delivered_at = case when $2 = 'delivered' then now() else delivered_at end
     where id = $1`,
    [o.id, data.status, provider || null, data.shipping_service || null, trackingNo || null, await trackingUrl(provider, trackingNo) || null],
  );
  await pool.query("insert into order_shipping_events (order_id, status, note, created_by) values ($1,$2,$3,$4)", [o.id, data.status, note, session.id]);
}

export { ordersPage, newOrderPage, createOrder, orderDetail, receiptPage, attachSerialToOrder, escposReceipt, confirmPackedItem, savePackageDetails, updatePendingOrderItems, updateFacebookContact, saveFacebookDisplayName, markTrackingSent, markInvoiceSent, markOrderPaid, cancelOrder, importKexResults, exportKexBatch, exportKexEasyShip, escposCutTest, updateShippingStatus };
