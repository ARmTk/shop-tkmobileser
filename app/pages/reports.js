import * as shared from "../core/shared.js";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;

async function reportsPage(req, res, session) {
  const [revenue, stockValue, topProducts] = await Promise.all([
    pool.query(`
      select
        coalesce(sum(total),0) as revenue,
        coalesce(sum(discount),0) as discount,
        coalesce(sum(vat_amount),0) as vat
      from orders
      where payment_status = 'paid'
    `),
    pool.query("select coalesce(sum(stock_on_hand * cost),0) as stock_cost from products where is_active"),
    pool.query(`
      select oi.sku, oi.name, sum(oi.quantity)::int as qty, sum(oi.line_total) as total
      from order_items oi
      join orders o on o.id = oi.order_id
      where o.payment_status = 'paid'
      group by oi.sku, oi.name
      order by qty desc
      limit 10
    `),
  ]);
  res.end(
    page({
      title: "รายงาน",
      active: "/reports",
      session,
      content: `
      <section class="grid cols-4">
        <div class="metric"><div class="label">รายรับยืนยันแล้ว</div><div class="value">${money.format(revenue.rows[0].revenue)}</div></div>
        <div class="metric"><div class="label">ส่วนลดรวม</div><div class="value">${money.format(revenue.rows[0].discount)}</div></div>
        <div class="metric"><div class="label">VAT รวม</div><div class="value">${money.format(revenue.rows[0].vat)}</div></div>
        <div class="metric"><div class="label">มูลค่าทุนคงคลัง</div><div class="value">${money.format(stockValue.rows[0].stock_cost)}</div></div>
      </section>
      <section class="panel">
        <h2>สินค้าขายดี</h2>
        ${table(
          ["SKU", "สินค้า", "จำนวนขาย", "ยอดขาย"],
          topProducts.rows.map((p) => [p.sku, p.name, p.qty, money.format(p.total)]),
        )}
      </section>
      <section class="panel">
        <h2>VAT รองรับอนาคต</h2>
        <p class="muted">ระบบเก็บ subtotal, discount, vat_rate, vat_amount และ total ไว้ในออเดอร์แล้ว ตอนนี้ค่า VAT ตั้งต้นเป็น 0 เพื่อรอเปิดใช้งานเมื่อจดบริษัทหรือจด VAT.</p>
      </section>`,
    }),
  );
}

export { reportsPage };
