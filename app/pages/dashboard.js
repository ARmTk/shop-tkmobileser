import * as shared from "../core/shared.js";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;

async function dashboard(req, res, session) {
  const [metrics, lowStock, recentOrders] = await Promise.all([
    pool.query(`
      select
        (select count(*) from products where is_active) as products,
        (select coalesce(sum(stock_on_hand), 0) from products where is_active) as stock_units,
        (select count(*) from orders where status = 'pending_payment') as pending_orders,
        (select coalesce(sum(total), 0) from orders where payment_status = 'paid') as paid_revenue
    `),
    pool.query(`
      select sku, name, stock_on_hand, stock_reserved, low_stock_threshold
      from products
      where is_active and (stock_on_hand - stock_reserved) <= low_stock_threshold
      order by (stock_on_hand - stock_reserved), name
      limit 8
    `),
    pool.query(`
      select order_no, channel, customer_name, status, payment_status, total, created_at
      from orders
      order by created_at desc
      limit 8
    `),
  ]);
  const row = metrics.rows[0];
  res.end(
    page({
      title: "Insight DashBoard",
      active: "/",
      session,
      content: `
      <section class="grid cols-4">
        <div class="metric"><div class="label">รายการสินค้า</div><div class="value">${row.products}</div></div>
        <div class="metric"><div class="label">จำนวนสต๊อกทั้งหมด</div><div class="value">${row.stock_units}</div></div>
        <div class="metric"><div class="label">ออเดอร์รอชำระ</div><div class="value">${row.pending_orders}</div></div>
        <div class="metric"><div class="label">รายรับยืนยันแล้ว</div><div class="value">${money.format(row.paid_revenue)}</div></div>
      </section>
      <section class="grid cols-2">
        <div class="panel">
          <h2>สินค้าใกล้หมด</h2>
          ${table(
            ["SKU", "สินค้า", "พร้อมขาย", "จอง"],
            lowStock.rows.map((p) => [
              p.sku,
              p.name,
              Number(p.stock_on_hand) - Number(p.stock_reserved),
              p.stock_reserved,
            ]),
          )}
        </div>
        <div class="panel">
          <h2>ออเดอร์ล่าสุด</h2>
          ${table(
            ["เลขออเดอร์", "ช่องทาง", "ลูกค้า", "สถานะ", "ยอด"],
            recentOrders.rows.map((o) => [
              `<a href="/orders/${o.order_no}">${escapeHtml(o.order_no)}</a>`,
              o.channel,
              o.customer_name || "-",
              statusTag(o.status, o.payment_status),
              money.format(o.total),
            ]),
            true,
          )}
        </div>
      </section>`,
    }),
  );
}

export { dashboard };
