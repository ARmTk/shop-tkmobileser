import * as shared from "../core/shared.js";
import path from "node:path";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;
const execFileAsync = promisify(execFile);
const backupRoot = process.env.BACKUP_DIR || "/data/backups";

function backupSlug(value) {
  return String(value || "version").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "version";
}

async function versionBackups() {
  await mkdir(backupRoot, { recursive: true });
  const entries = await readdir(backupRoot, { withFileTypes: true });
  const backups = await Promise.all(entries.filter((entry) => entry.isDirectory()).map(async (entry) => {
    try {
      const folder = path.join(backupRoot, entry.name);
      const metadata = JSON.parse(await readFile(path.join(folder, "metadata.json"), "utf8"));
      const archive = await stat(path.join(folder, "app.tar.gz"));
      return { id: entry.name, ...metadata, size: archive.size };
    } catch (_) {
      return null;
    }
  }));
  return backups.filter(Boolean).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

async function backupsPage(req, res, session, url) {
  if (session.role !== "owner") return redirect(res, "/settings");
  const backups = await versionBackups();
  const created = url.searchParams.get("created");
  res.end(page({
    title: "สำรองเวอร์ชัน",
    active: "/backups",
    session,
    content: `<section class="panel"><span class="tag ok">VERSION BACKUP</span><h2>สำรองเวอร์ชันระบบ</h2><p class="muted">แต่ละ snapshot เก็บซอร์สโค้ดของระบบและค่าตั้งค่าร้านไว้บนเซิร์ฟเวอร์ สำหรับย้อนตรวจหรือกู้คืนเมื่อการแก้ไขครั้งถัดไปมีปัญหา</p>${created ? `<p class="success">บันทึกเวอร์ชัน ${escapeHtml(created)} เรียบร้อยแล้ว</p>` : ""}<form method="post" action="/backups" class="form-grid"><div><label>ชื่อเวอร์ชัน</label><input name="label" required maxlength="48" placeholder="เช่น ก่อนแก้งาน KEX"></div><div class="span-2"><label>รายละเอียด</label><input name="notes" maxlength="180" placeholder="บันทึกสิ่งที่เปลี่ยนในเวอร์ชันนี้"></div><div><button type="submit">บันทึกเวอร์ชันปัจจุบัน</button></div></form></section><section class="panel"><div class="actions" style="justify-content:space-between"><h2>เวอร์ชันที่บันทึกไว้</h2><span class="muted">${backups.length} เวอร์ชัน</span></div>${backups.length ? `<div class="backup-version-list">${backups.map((backup) => `<article class="backup-version-card"><div><strong>${escapeHtml(backup.label || backup.id)}</strong><p>${escapeHtml(backup.notes || "ไม่ได้ระบุรายละเอียด")}</p><small>${new Date(backup.created_at).toLocaleString("th-TH")} · โดย ${escapeHtml(backup.created_by || "ระบบ")}</small></div><div class="backup-version-actions"><span class="tag ok">${(backup.size / 1024).toFixed(1)} KB</span><a class="button secondary" href="/backups/${encodeURIComponent(backup.id)}/download">ดาวน์โหลดไฟล์</a></div></article>`).join("")}</div>` : `<p class="muted">ยังไม่มีเวอร์ชันที่บันทึกไว้</p>`}</section>`,
  }));
}

async function createVersionBackup(req, res, session) {
  if (session.role !== "owner") return redirect(res, "/settings");
  const data = await body(req);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const id = `v-${timestamp}-${backupSlug(data.label)}`;
  const folder = path.join(backupRoot, id);
  await mkdir(folder, { recursive: true });
  await execFileAsync("tar", ["-czf", path.join(folder, "app.tar.gz"), "-C", "/app", "app"]);
  const settings = await pool.query("select key, value from settings order by key");
  await writeFile(path.join(folder, "metadata.json"), JSON.stringify({ id, label: String(data.label || "").trim(), notes: String(data.notes || "").trim(), created_at: new Date().toISOString(), created_by: session.name, settings: Object.fromEntries(settings.rows.map((row) => [row.key, row.value])) }, null, 2));
  redirect(res, `/backups?created=${encodeURIComponent(data.label || id)}`);
}

async function downloadVersionBackup(req, res, session, backupId) {
  if (session.role !== "owner" || !/^v-[a-zA-Z0-9_-]+$/.test(backupId)) return redirect(res, "/backups");
  const file = path.join(backupRoot, backupId, "app.tar.gz");
  try {
    const archive = await readFile(file);
    res.writeHead(200, { "Content-Type": "application/gzip", "Content-Disposition": `attachment; filename=\"${backupId}.tar.gz\"`, "Content-Length": archive.length });
    res.end(archive);
  } catch (_) {
    redirect(res, "/backups");
  }
}

async function settingsPage(req, res, session) {
  const settings = await getSettings();
  const shippingRateRows = packagePresets.map(([key, label]) => `<div class="shipping-rate-row"><span>${escapeHtml(label)}</span><label><span class="mobile-rate-label">พื้นที่ปกติ</span><input name="shipping_rate_${key}_standard" type="number" min="0" step="1" value="${escapeHtml(settings[`shipping_rate_${key}_standard`])}" required></label><label><span class="mobile-rate-label">พื้นที่ห่างไกล</span><input name="shipping_rate_${key}_remote" type="number" min="0" step="1" value="${escapeHtml(settings[`shipping_rate_${key}_remote`])}" required></label></div>`).join("");
  res.end(
    page({
      title: "ตั้งค่า",
      active: "/settings",
      session,
      content: `
      <section class="panel">
        <h2>สถานะระบบ</h2>
        <p>ระบบพร้อมสำหรับสต๊อก, ออเดอร์, จองของ, ขายหน้าร้าน และรายงานพื้นฐาน</p>
        <p class="muted">บัญชีที่ใช้งานอยู่: ${escapeHtml(session.name)}</p>
      </section>
      <section class="panel">
        <h2>ข้อมูลร้านและการรับเงิน</h2>
        <form method="post" action="/settings/shop" class="form-grid">
          <div><label>ชื่อร้านบนใบเสร็จ</label><input name="shop_name" value="${escapeHtml(settings.shop_name)}"></div>
          <div><label>เบอร์ร้าน</label><input name="shop_phone" value="${escapeHtml(settings.shop_phone)}"></div>
          <div><label>เบอร์/เลขพร้อมเพย์</label><input name="promptpay_id" value="${escapeHtml(settings.promptpay_id)}" placeholder="เบอร์มือถือ 10 หลัก หรือเลขบัตร/นิติบุคคล"></div>
          <div><label>ธนาคาร</label><input name="bank_name" value="${escapeHtml(settings.bank_name)}"></div>
          <div><label>เลขบัญชี</label><input name="bank_account_no" value="${escapeHtml(settings.bank_account_no)}"></div>
          <div><label>ชื่อบัญชี</label><input name="bank_account_name" value="${escapeHtml(settings.bank_account_name)}"></div>
          <div><label>&nbsp;</label><button type="submit">บันทึกข้อมูลร้าน</button></div>
        </form>
        <p class="muted">ข้อมูลนี้จะใช้บนใบเสร็จ, QR พร้อมเพย์ และหน้าชำระเงินโอนบัญชี</p>
      </section>
      <section class="panel">
        <h2>ที่อยู่ผู้ส่งสำหรับ KEX</h2>
        <form method="post" action="/settings/shop" class="form-grid">
          <div><label>ชื่อผู้ส่ง/ชื่อร้าน *</label><input name="sender_name" value="${escapeHtml(settings.sender_name)}" placeholder="ชื่อผู้ส่งบน KEX" required></div>
          <div><label>เบอร์โทรผู้ส่ง *</label><input name="sender_phone" value="${escapeHtml(settings.sender_phone)}" inputmode="tel" placeholder="0812345678" required></div>
          <div class="span-2"><label>บ้านเลขที่ / หมู่ / ซอย / ถนน *</label><input name="sender_address" value="${escapeHtml(settings.sender_address)}" placeholder="เลขที่ หมู่ ซอย ถนน" required></div>
          <div><label>ตำบล/แขวง *</label><input name="sender_subdistrict" value="${escapeHtml(settings.sender_subdistrict)}" required></div>
          <div><label>อำเภอ/เขต *</label><input name="sender_district" value="${escapeHtml(settings.sender_district)}" required></div>
          <div><label>จังหวัด *</label><input name="sender_province" value="${escapeHtml(settings.sender_province)}" required></div>
          <div><label>รหัสไปรษณีย์ *</label><input name="sender_postal_code" value="${escapeHtml(settings.sender_postal_code)}" inputmode="numeric" pattern="[0-9]{5}" placeholder="10100" required></div>
          <div><label>&nbsp;</label><button type="submit">บันทึกที่อยู่ผู้ส่ง</button></div>
        </form>
        <p class="muted">เก็บไว้เป็นข้อมูลผู้ส่งมาตรฐานสำหรับงานจัดส่ง KEX</p>
      </section>
      <section class="panel shipping-rates-panel">
        <h2>ค่าจัดส่งตามขนาดกล่อง</h2>
        <p class="muted">ระบบจะเลือกค่าตามขนาดกล่องที่เลือกในออเดอร์ และตรวจพื้นที่ห่างไกลจากรหัสไปรษณีย์อัตโนมัติ</p>
        <form method="post" action="/settings/shop">
          <div class="shipping-rate-table"><div class="shipping-rate-row shipping-rate-head"><span>ขนาดกล่อง/ซอง</span><span>พื้นที่ปกติ (บาท)</span><span>พื้นที่ห่างไกล (บาท)</span></div>${shippingRateRows}</div>
          <div class="actions"><button type="submit">บันทึกค่าจัดส่ง</button></div>
        </form>
      </section>
      <section class="panel">
        <h2>ข้อความแจ้งใบเสร็จ</h2>
        <form method="post" action="/settings/shop" class="form-grid">
          <div class="span-2"><label>ข้อความที่จะวางใน Facebook Messenger พร้อมใบเสร็จ/ใบแจ้งยอด</label><textarea name="receipt_message_template" rows="7" required>${escapeHtml(settings.receipt_message_template)}</textarea></div>
          <div class="span-2"><p class="muted">ใช้ตัวแปรได้: <code>{customer_name}</code> ชื่อลูกค้า · <code>{order_no}</code> เลขออเดอร์ · <code>{total}</code> ยอดที่ต้องโอน · <code>{bank_details}</code> ธนาคาร/เลขบัญชี/ชื่อบัญชี (แสดงเฉพาะเมื่อเลือกโอนบัญชี)</p></div>
          <div><button type="submit">บันทึกข้อความใบเสร็จ</button></div>
        </form>
      </section>
      <section class="panel">
        <h2>ข้อความแจ้งเลขพัสดุ</h2>
        <form method="post" action="/settings/shop" class="form-grid">
          <div class="span-2"><label>ข้อความที่จะวางใน Facebook Messenger</label><textarea name="tracking_message_template" rows="9" required>${escapeHtml(settings.tracking_message_template)}</textarea></div>
          <div class="span-2"><p class="muted">ใช้ตัวแปรได้: <code>{customer_name}</code> ชื่อลูกค้า · <code>{order_no}</code> เลขออเดอร์ · <code>{carrier}</code> ขนส่ง · <code>{tracking_no}</code> เลขพัสดุ · <code>{tracking_url}</code> ลิงก์ติดตาม</p></div>
          <div><button type="submit">บันทึกข้อความ</button></div>
        </form>
      </section>
      <section class="panel">
        <h2>เปลี่ยนรหัสผ่าน</h2>
        <form method="post" action="/settings/password" class="form-grid">
          <div><label>รหัสผ่านใหม่</label><input name="password" type="password" minlength="10" required></div>
          <div><label>ยืนยันรหัสผ่าน</label><input name="confirm_password" type="password" minlength="10" required></div>
          <div><label>&nbsp;</label><button type="submit">บันทึกรหัสใหม่</button></div>
        </form>
        <p class="muted">ควรใช้รหัสอย่างน้อย 10 ตัวอักษร และไม่ใช้รหัสเดียวกับ VPS หรือบัญชีอื่น</p>
      </section>
      <section class="panel">
        <h2>ส่วนที่เตรียมเชื่อมต่อภายหลัง</h2>
        <p class="muted">Payment Gateway, แจ้งเตือน LINE, ใบปะหน้าขนส่ง และระบบรับซ่อมจะเพิ่มต่อจากแกนสต๊อกนี้</p>
      </section>`,
    }),
  );
}

async function testResetPage(req, res, session, url) {
  const [orders, reserved, linkedSerials] = await Promise.all([
    pool.query("select count(*)::int as count from orders"),
    pool.query("select coalesce(sum(stock_reserved),0)::int as count from products"),
    pool.query("select count(*)::int as count from product_serials where order_id is not null or order_item_id is not null"),
  ]);
  const done = url.searchParams.get("done") === "1";
  const invalid = url.searchParams.get("error") === "confirm";
  res.end(
    page({
      title: "รีเซ็ตออเดอร์ทดสอบ",
      active: "/test-reset",
      session,
      content: `
      <section class="panel test-reset-panel">
        <span class="tag danger">สำหรับทดสอบเท่านั้น</span>
        <h2>รีเซ็ตออเดอร์ พร้อมคืนสต๊อก</h2>
        <p>ใช้เริ่มทดสอบใหม่: ระบบจะลบออเดอร์, รายการชำระเงิน, ประวัติการจัดส่ง และประวัติสต๊อกที่เกิดจากการขาย แล้วคืนสินค้ากลับสู่สถานะพร้อมขาย</p>
        <div class="test-reset-summary">
          <div><span>ออเดอร์ที่จะลบ</span><strong>${orders.rows[0].count}</strong></div>
          <div><span>สต๊อกที่กำลังจอง</span><strong>${reserved.rows[0].count}</strong></div>
          <div><span>SN ที่ผูกกับออเดอร์</span><strong>${linkedSerials.rows[0].count}</strong></div>
        </div>
        ${done ? `<p class="success">รีเซ็ตเรียบร้อยแล้ว: ลบออเดอร์และคืนสต๊อกครบถ้วน</p>` : ""}
        ${invalid ? `<p class="error">กรุณาติ๊กยืนยันและพิมพ์ RESET ให้ถูกต้องก่อนดำเนินการ</p>` : ""}
        <form method="post" action="/test-reset" class="test-reset-form" onsubmit="return confirm('ยืนยันล้างออเดอร์ทดสอบทั้งหมดและคืนสต๊อก?');">
          <label class="checkline"><input type="checkbox" name="acknowledge" value="yes" required> เข้าใจว่าออเดอร์ทั้งหมดจะถูกลบ แต่ข้อมูลสินค้าและลูกค้ายังคงอยู่</label>
          <div><label>พิมพ์ <strong>RESET</strong> เพื่อยืนยัน</label><input name="confirmation" autocomplete="off" required pattern="RESET" placeholder="RESET"></div>
          <div><button class="danger" type="submit">รีเซ็ตออเดอร์และคืนสต๊อก</button></div>
        </form>
      </section>`,
    }),
  );
}

async function resetTestOrders(req, res, session) {
  const data = await body(req);
  if (session.role !== "owner" || data.acknowledge !== "yes" || data.confirmation !== "RESET") {
    return redirect(res, "/test-reset?error=confirm");
  }
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(`
      update products p
         set stock_on_hand = p.stock_on_hand + coalesce((
               select sum(oi.quantity)
                 from order_items oi
                 join orders o on o.id = oi.order_id
                where oi.product_id = p.id
                  and o.payment_status = 'paid'
                  and o.status <> 'cancelled'
             ), 0),
             stock_reserved = greatest(0, p.stock_reserved - coalesce((
               select sum(oi.quantity)
                 from order_items oi
                 join orders o on o.id = oi.order_id
                where oi.product_id = p.id
                  and o.payment_status <> 'paid'
                  and o.status <> 'cancelled'
             ), 0))
    `);
    await client.query(`
      update product_serials
         set status = 'available', order_id = null, order_item_id = null,
             sold_at = null, warranty_expires_at = null, updated_at = now()
       where order_id is not null or order_item_id is not null
    `);
    await client.query("delete from order_item_serials");
    await client.query("delete from payments");
    await client.query("delete from stock_movements where reference_type = 'order'");
    await client.query("delete from orders");
    await client.query("commit");
    redirect(res, "/test-reset?done=1");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function updateShopSettings(req, res) {
  const data = await body(req);
  await saveSettings(data);
  redirect(res, "/settings");
}

async function changePassword(req, res, session) {
  const data = await body(req);
  if (!data.password || data.password.length < 10 || data.password !== data.confirm_password) {
    redirect(res, "/settings");
    return;
  }
  await pool.query("update users set password_hash = $1 where id = $2", [hashPassword(data.password), session.id]);
  res.writeHead(303, {
    Location: "/login",
    "Set-Cookie": "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
  });
  res.end();
}

export { settingsPage, testResetPage, resetTestOrders, updateShopSettings, changePassword, backupsPage, createVersionBackup, downloadVersionBackup };
