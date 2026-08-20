import * as shared from "../core/shared.js";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;

export function isSellableProduct(product) {
  return Number(product.stock_on_hand || 0) - Number(product.stock_reserved || 0) > 0;
}

async function posPage(req, res, session) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const error = url.searchParams.get("error") || "";
  const receiptOrderNo = url.searchParams.get("receipt") || "";
  const settings = await getSettings();
  const products = await pool.query(
    "select id, sku, name, brand, model, part_type, price, wholesale_price, stock_on_hand, stock_reserved, image_path from products where is_active and stock_on_hand > stock_reserved order by name",
  );
  const customers = await pool.query("select id, name, phone, line_id, address, tax_id from customers order by created_at desc limit 80");
  const productCards = products.rows
    .filter(isSellableProduct)
    .map((p) => {
      const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
      const detail = [p.brand, p.model, p.part_type].filter(Boolean).join(" / ");
      const search = [p.sku, p.name, detail].filter(Boolean).join(" ").toLowerCase();
      const image = p.image_path
        ? `<img class="product-thumb" src="${escapeHtml(p.image_path)}" alt="">`
        : `<div class="product-thumb product-thumb-placeholder">ไม่มีรูป</div>`;
      return `
        <button
          type="button"
          class="picker-item"
          data-pick-product
          data-product-id="${p.id}"
          data-product-sku="${escapeHtml(p.sku)}"
          data-product-name="${escapeHtml(p.name)}"
          data-product-detail="${escapeHtml(detail)}"
          data-product-price="${Number(p.price)}"
          data-product-wholesale-price="${Number(p.wholesale_price)}"
          data-product-price-label="${escapeHtml(money.format(p.price))}"
          data-product-wholesale-price-label="${escapeHtml(money.format(p.wholesale_price))}"
          data-product-available="${available}"
          data-search="${escapeHtml(search)}"
          ${available <= 0 ? "disabled" : ""}
        >
          ${image}
          <span class="picker-main">
            <strong>${escapeHtml(p.name)}</strong>
            <span>${escapeHtml(p.sku)}</span>
            <span>${escapeHtml(detail || "-")}</span>
          </span>
          <span class="picker-side">
            <strong data-picker-price>${money.format(p.price)}</strong>
            <span class="${available <= 0 ? "tag warn" : "tag ok"}">พร้อมขาย ${available}</span>
          </span>
        </button>`;
    })
    .join("");
  const customerCards = customers.rows
    .map((c) => {
      const search = [c.name, c.phone, c.line_id, c.address].filter(Boolean).join(" ").toLowerCase();
      return `
        <button
          type="button"
          class="customer-item"
          data-select-customer
          data-customer-id="${c.id}"
          data-customer-name="${escapeHtml(c.name)}"
          data-customer-phone="${escapeHtml(c.phone || "")}"
          data-customer-line="${escapeHtml(c.line_id || "")}"
          data-customer-address="${escapeHtml(c.address || "")}"
          data-customer-tax="${escapeHtml(c.tax_id || "")}"
          data-search="${escapeHtml(search)}"
        >
          <strong>${escapeHtml(c.name)}</strong>
          <span>${escapeHtml([c.phone, c.line_id].filter(Boolean).join(" / ") || "-")}</span>
        </button>`;
    })
    .join("");
  res.end(
    page({
      title: "ขายหน้าร้าน",
      active: "/pos",
      session,
      content: `
      <section class="panel pos-workspace">
        <div class="pos-workspace-head">
          <div>
            <span class="pos-eyebrow">หน้าขายหน้าร้าน</span>
            <h2>ออกบิลขายเร็ว</h2>
            <p>ค้นหา สแกนสินค้า และรับชำระเงินได้ในหน้าจอเดียว</p>
          </div>
          <div class="pos-workspace-status"><i></i><span>พร้อมขาย</span><small>บันทึกสต๊อกแบบเรียลไทม์</small></div>
        </div>
        ${error === "stock" ? `<p class="error">สินค้าไม่พอขาย กรุณาตรวจจำนวนพร้อมขายก่อนทำรายการ</p>` : ""}
        ${error === "empty" ? `<p class="error">กรุณาเลือกสินค้าอย่างน้อย 1 รายการก่อนขาย</p>` : ""}
        ${error === "facebook_url" ? `<p class="error">กรุณากรอก URL แชต Messenger ก่อนบันทึกการขาย</p>` : ""}
        <form method="post" action="/pos" class="pos-form" data-pos-form
          data-promptpay-id="${escapeHtml(settings.promptpay_id)}"
          data-bank-name="${escapeHtml(settings.bank_name)}"
          data-bank-account-no="${escapeHtml(settings.bank_account_no)}"
          data-bank-account-name="${escapeHtml(settings.bank_account_name)}">
          <div class="pos-layout">
            <div class="pos-left">
              <div class="pos-actions">
                <div>
                  <strong>รายการสินค้า</strong>
                  <span class="muted" data-cart-count>0 รายการ</span>
                </div>
                <div class="pos-product-search" data-pos-product-search-group>
                  <label for="pos-product-search">ค้นหาสินค้า / สแกนบาร์โค้ด</label>
                  <input id="pos-product-search" type="search" data-pos-product-search autocomplete="off" placeholder="สแกนบาร์โค้ด หรือพิมพ์ SKU / ชื่อสินค้า" aria-describedby="pos-product-search-help">
                  <small id="pos-product-search-help" class="muted" data-pos-product-search-status>พิมพ์เพื่อค้นหา หรือยิงบาร์โค้ดแล้วกด Enter</small>
                </div>
                <button type="button" class="select-product-button" data-open-product-picker>
                  <span class="select-product-icon">+</span>
                  เลือกสินค้า
                </button>
              </div>
              <div class="cart-box">
                <div class="cart-head">
                  <strong>สินค้า</strong>
                  <span class="muted">ลดรายชิ้นได้ทั้งบาทหรือเปอร์เซ็นต์</span>
                </div>
                <div class="cart-lines" data-cart-items>
                  <div class="cart-empty">ยังไม่มีสินค้าในบิล กดเลือกสินค้าเพื่อเพิ่มเข้าตะกร้า</div>
                </div>
              </div>
            </div>
            <div class="pos-right">
              <div class="pos-summary">
                <h2>สรุปยอด</h2>
                <div class="pos-settings">
                  <div><label>ประเภทการขาย</label><select name="sales_channel" data-sales-channel><option value="pos">ขายหน้าร้าน</option><option value="online">ขายออนไลน์</option></select></div>
                  <div data-online-channel-field hidden><label>ช่องทางออนไลน์</label><select name="online_channel" data-online-channel><option value="facebook">Facebook ส่วนตัว</option><option value="line" disabled>LINE (เร็ว ๆ นี้)</option><option value="tiktok" disabled>TikTok (เร็ว ๆ นี้)</option></select></div>
                  <div data-facebook-contact-fields hidden><label>ชื่อ Facebook</label><input name="facebook_display_name" data-facebook-display-name placeholder="ระบบดึงให้ก่อนออกบิล หากไม่สำเร็จให้กรอกเอง"></div>
                  <div class="span-2" data-facebook-contact-fields hidden><label>URL แชต Messenger *</label><input name="facebook_chat_url" type="url" data-facebook-required placeholder="https://www.facebook.com/messages/t/... หรือ https://m.me/..."></div>
                  <div><label>วิธีชำระเงิน</label><select name="payment_method" data-payment-method><option value="cash">เงินสด</option><option value="transfer">โอน</option><option value="credit">เครดิต</option></select></div>
                  <div><label>ประเภทราคา</label><select name="price_type" data-price-type><option value="retail">ขายหน้าร้าน</option><option value="wholesale">ขายส่ง</option></select></div>
                </div>
                <div class="customer-summary" style="display:none">
                  <div>
                    <label>ลูกค้า/จัดส่ง</label>
                    <strong data-customer-summary-name>ลูกค้าหน้าร้าน</strong>
                    <span data-customer-summary-detail>ยังไม่ได้ใส่ข้อมูลจัดส่ง</span>
                  </div>
                  <button type="button" class="secondary" data-open-customer-modal>รายละเอียด</button>
                </div>
                <div class="pos-total">
                  <div><span>รวมสินค้า</span><strong data-pos-subtotal>฿0.00</strong></div>
                  <div><span>ส่วนลดรวม</span><strong data-pos-discount-label>฿0.00</strong></div>
                  <div class="grand"><span>ยอดสุทธิ</span><strong data-pos-total>฿0.00</strong></div>
                </div>
                <button type="submit" class="checkout-button">ขาย</button>
              </div>
            </div>
          </div>
          <input type="hidden" name="transfer_method" data-transfer-method>
          <input type="hidden" name="cash_received" data-cash-received>
          <input type="hidden" name="print_after" data-print-after>
          <div class="pos-loading" data-pos-loading hidden role="status" aria-live="polite"><span class="pos-spinner" aria-hidden="true"></span><strong data-pos-loading-text>กำลังดำเนินการ...</strong><span>กรุณารอสักครู่</span></div>
          <div class="modal-backdrop" data-customer-modal hidden>
            <div class="modal-window customer-modal-window" role="dialog" aria-modal="true" aria-labelledby="customer-modal-title">
              <div class="modal-head">
                <div>
                  <h2 id="customer-modal-title">รายละเอียดลูกค้า/จัดส่ง</h2>
                  <p class="muted">ค้นหาลูกค้าเก่า หรือกรอกข้อมูลใหม่เพื่อเก็บไว้ใช้ครั้งต่อไป</p>
                </div>
                <button type="button" class="secondary" data-close-customer-modal>ปิด</button>
              </div>
              <div class="customer-modal-grid">
                <div class="customer-search-panel">
                  <input data-customer-search placeholder="ค้นหาชื่อ เบอร์โทร Line หรือที่อยู่">
                  <div class="customer-list">${customerCards || `<div class="muted">ยังไม่มีข้อมูลลูกค้าเก่า</div>`}</div>
                </div>
                <div class="customer-form-panel">
                  <div><label>ชื่อลูกค้า</label><input name="customer_name" data-customer-name value="ลูกค้าหน้าร้าน"></div>
                  <div><label>เบอร์โทร</label><input name="customer_phone" data-customer-phone></div>
                  <div><label>Line ID</label><input name="line_id" data-customer-line></div>
                  <div><label>เลขผู้เสียภาษี</label><input name="tax_id" data-customer-tax></div>
                  <button type="button" data-apply-customer>ใช้ข้อมูลนี้</button>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-backdrop" data-checkout-modal hidden>
            <div class="modal-window checkout-modal-window" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title">
              <div class="modal-head">
                <div>
                  <h2 id="checkout-modal-title">ยืนยันการขาย</h2>
                  <p class="muted" data-checkout-subtitle>ตรวจสอบยอดก่อนบันทึก</p>
                </div>
                <button type="button" class="secondary" data-close-checkout-modal>ปิด</button>
              </div>
              <div data-checkout-content></div>
            </div>
          </div>
        </form>
      </section>
      <div class="modal-backdrop" data-product-picker hidden>
        <div class="modal-window" role="dialog" aria-modal="true" aria-labelledby="product-picker-title">
          <div class="modal-head">
            <div>
              <h2 id="product-picker-title">เลือกสินค้า</h2>
              <p class="muted">แสดงเฉพาะสินค้าที่พร้อมขาย ค้นหาแล้วกดรายการที่ต้องการขาย</p>
            </div>
            <button type="button" class="secondary" data-close-product-picker>ปิด</button>
          </div>
          <input data-product-search placeholder="ค้นหา SKU, ชื่อสินค้า, รุ่น หรือประเภทอะไหล่">
          <div class="picker-list">${productCards}</div>
        </div>
      </div>
      ${
        receiptOrderNo
          ? `<div class="modal-backdrop" data-sale-complete-modal>
              <div class="modal-window sale-complete-window" role="dialog" aria-modal="true" aria-labelledby="sale-complete-title">
                <div class="modal-head">
                  <div>
                    <h2 id="sale-complete-title">ขายสำเร็จ</h2>
                    <p class="muted">บันทึกบิล ${escapeHtml(receiptOrderNo)} เรียบร้อยแล้ว</p>
                  </div>
                </div>
                <div class="checkout-total"><span>เลขที่บิล</span><strong>${escapeHtml(receiptOrderNo)}</strong></div>
                <div class="actions">
                  <a class="button" href="/orders/${encodeURIComponent(receiptOrderNo)}/receipt?print=1" target="_blank">พิมพ์ใบเสร็จ</a>
                  <a class="button secondary" href="/orders/${encodeURIComponent(receiptOrderNo)}">ดูออเดอร์</a>
                  <a class="button secondary" href="/pos">ปิดการขาย</a>
                </div>
              </div>
            </div>`
          : ""
      }`,
    }),
  );
}

async function createPosSale(req, res, session) {
  const data = await bodyMulti(req);
  const productIds = asArray(data.product_id);
  const quantities = asArray(data.quantity);
  const discountTypes = asArray(data.line_discount_type);
  const discountValues = asArray(data.line_discount_value);
  const requested = new Map();
  productIds.forEach((id, index) => {
    const productId = Number(id);
    const qty = Math.max(1, Math.trunc(toNumber(quantities[index], 1)));
    if (Number.isInteger(productId) && productId > 0) {
      const current = requested.get(productId) || { qty: 0, discountType: "amount", discountValue: 0 };
      current.qty += qty;
      current.discountType = discountTypes[index] === "percent" ? "percent" : "amount";
      current.discountValue = Math.max(0, toNumber(discountValues[index]));
      requested.set(productId, current);
    }
  });
  if (!requested.size) {
    return redirect(res, "/pos?error=empty");
  }
  const priceType = data.price_type === "wholesale" ? "wholesale" : "retail";
  const salesChannel = data.sales_channel === "online" ? "online" : "pos";
  const onlineChannel = salesChannel === "online" && ["facebook", "line", "tiktok"].includes(data.online_channel) ? data.online_channel : null;
  const facebookChatUrl = onlineChannel === "facebook" ? safeFacebookUrl(data.facebook_chat_url) : null;
  const facebookDisplayName = onlineChannel === "facebook" ? String(data.facebook_display_name || "").replace(/\s+/g, " ").trim().slice(0, 160) : null;
  if (onlineChannel === "facebook" && !facebookChatUrl) {
    return redirect(res, "/pos?error=facebook_url");
  }
  if (onlineChannel === "facebook" && !facebookDisplayName) {
    return redirect(res, "/pos?error=facebook_name");
  }
  const selectedPaymentMethod = ["cash", "transfer", "credit"].includes(data.payment_method) ? data.payment_method : "cash";
  const paymentMethod = salesChannel === "pos" ? selectedPaymentMethod : "transfer";
  const transferMethod = ["promptpay", "bank", "gateway"].includes(data.transfer_method) ? data.transfer_method : "";
  const isPendingTransfer = paymentMethod === "transfer" && transferMethod !== "gateway";
  const orderStatus = isPendingTransfer ? "pending_payment" : salesChannel === "online" ? "waiting_pack" : "completed";
  const paymentStatus = isPendingTransfer ? "unpaid" : "paid";
  const paymentMethodForOrder = paymentMethod === "transfer" ? `transfer_${transferMethod || "promptpay"}` : paymentMethod;
  const orderNo = await nextOrderNo("SALE");
  const client = await pool.connect();
  try {
    await client.query("begin");
    const ids = [...requested.keys()];
    const products = await client.query("select * from products where id = any($1::int[]) and is_active for update", [ids]);
    if (products.rows.length !== ids.length) {
      await client.query("rollback");
      return redirect(res, "/pos?error=stock");
    }
    let subtotal = 0;
    let discount = 0;
    for (const p of products.rows) {
      const item = requested.get(Number(p.id));
      const qty = item?.qty || 0;
      const available = Number(p.stock_on_hand) - Number(p.stock_reserved);
      if (available < qty) {
        await client.query("rollback");
        return redirect(res, "/pos?error=stock");
      }
      const unitPrice = priceType === "wholesale" ? Number(p.wholesale_price) : Number(p.price);
      const gross = unitPrice * qty;
      subtotal += gross;
      discount += lineDiscountAmount(gross, item.discountType, item.discountValue);
    }
    const total = Math.max(0, subtotal - discount);
    let customer = await savePosCustomer(client, data);
    if (facebookChatUrl) {
      const savedCustomer = await client.query(
        `select id, name, phone, address, facebook_display_name, shipping_address_raw, shipping_address_kex, shipping_kex_recipient, shipping_kex_phone, shipping_kex_address, shipping_kex_location, shipping_kex_postal_code
         from customers where facebook_chat_url=$1 order by id desc limit 1`,
        [facebookChatUrl],
      );
      if (savedCustomer.rows.length) customer = savedCustomer.rows[0];
    }
    const cashReceived = Math.max(0, toNumber(data.cash_received));
    const changeAmount = paymentMethod === "cash" ? Math.max(0, cashReceived - total) : 0;
    const paymentNote = [
      paymentMethod === "cash" && cashReceived ? `รับเงินสด: ${money.format(cashReceived)} / เงินทอน: ${money.format(changeAmount)}` : "",
      paymentMethod === "transfer" && transferMethod === "bank" ? "โอนผ่านบัญชีธนาคาร" : "",
      paymentMethod === "transfer" && transferMethod === "promptpay" ? "รอโอนผ่าน QR Code พร้อมเพย์" : "",
      paymentMethod === "transfer" && transferMethod === "gateway" ? "Payment Gateway ยืนยันอัตโนมัติ" : "",
    ].filter(Boolean);
    const order = await client.query(
      `insert into orders
        (order_no, channel, online_channel, customer_id, customer_name, customer_phone, status, payment_status, payment_method, subtotal, discount, total, note, created_by, paid_at, invoice_sent_revision, facebook_customer_url, facebook_chat_url, facebook_display_name)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,0,$16,$17,$18)
      returning id`,
      [
        orderNo,
        salesChannel,
        onlineChannel,
        customer.id,
        facebookDisplayName,
        customer.phone,
        orderStatus,
        paymentStatus,
        paymentMethodForOrder,
        subtotal,
        discount,
        total,
        [customer.address ? `ที่อยู่จัดส่ง: ${customer.address}` : "", ...paymentNote].filter(Boolean).join(" / ") || null,
        session.id,
        isPendingTransfer ? null : new Date(),
        null,
        facebookChatUrl,
        facebookDisplayName,
      ],
    );
    if (facebookChatUrl && customer.id) {
      await client.query(
        `update orders o set
          shipping_address_raw=c.shipping_address_raw, shipping_address_kex=c.shipping_address_kex, shipping_address=c.shipping_address_kex,
          shipping_kex_recipient=c.shipping_kex_recipient, shipping_kex_phone=c.shipping_kex_phone,
          shipping_kex_address=c.shipping_kex_address, shipping_kex_location=c.shipping_kex_location, shipping_kex_postal_code=c.shipping_kex_postal_code
         from customers c where o.id=$1 and c.id=$2`,
        [order.rows[0].id, customer.id],
      );
    }
    for (const p of products.rows) {
      const item = requested.get(Number(p.id));
      const qty = item?.qty || 0;
      const unitPrice = priceType === "wholesale" ? Number(p.wholesale_price) : Number(p.price);
      const gross = unitPrice * qty;
      const lineDiscount = lineDiscountAmount(gross, item.discountType, item.discountValue);
      const lineTotal = Math.max(0, gross - lineDiscount);
      await client.query(
        `insert into order_items
          (order_id, product_id, sku, name, quantity, unit_price, unit_cost, discount_type, discount_value, discount_amount, line_total)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [order.rows[0].id, p.id, p.sku, p.name, qty, unitPrice, p.cost, item.discountType, item.discountValue, lineDiscount, lineTotal],
      );
      if (isPendingTransfer) {
        await client.query("update products set stock_reserved = stock_reserved + $1, updated_at = now() where id = $2", [
          qty,
          p.id,
        ]);
      } else {
        await client.query("update products set stock_on_hand = stock_on_hand - $1, updated_at = now() where id = $2", [
          qty,
          p.id,
        ]);
        await client.query(
          `insert into stock_movements
            (product_id, movement_type, quantity, unit_cost, reference_type, reference_id, note, created_by)
           values ($1,'sale',$2,$3,'order',$4,$5,$6)`,
          [p.id, -qty, p.cost, order.rows[0].id, orderNo, session.id],
        );
      }
    }
    await client.query(
      `insert into payments (order_id, amount, method, status, note, confirmed_at)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        order.rows[0].id,
        total,
        paymentMethodForOrder,
        isPendingTransfer ? "pending" : "confirmed",
        isPendingTransfer ? "รอยืนยันการโอน" : "ขายหน้าร้าน",
        isPendingTransfer ? null : new Date(),
      ],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  if (data.print_after === "1" && isPendingTransfer) {
    return redirect(res, `/orders/${encodeURIComponent(orderNo)}`);
  }
  if (data.print_after === "1") {
    return redirect(res, `/pos?receipt=${encodeURIComponent(orderNo)}`);
  }
  if (isPendingTransfer) {
    return redirect(res, `/orders/${encodeURIComponent(orderNo)}`);
  }
  redirect(res, "/pos");
}

export { posPage, createPosSale };
