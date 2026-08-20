import path from "node:path";
import { readFile } from "node:fs/promises";
import * as shared from "../core/shared.js";
import { macos4B2054ATk30x20InstallerZip } from "../core/macos-label-setup.js";
import { dashboard } from "../pages/dashboard.js";
import { productsPage } from "../pages/products.js";
import { phoneModelsPage } from "../pages/products.js";
import { createProduct } from "../pages/products.js";
import { editProductPage } from "../pages/products.js";
import { productSerialsPage } from "../pages/products.js";
import { generateProductSerialsFromStock } from "../pages/products.js";
import { updateProduct } from "../pages/products.js";
import { toggleProduct } from "../pages/products.js";
import { deleteProduct } from "../pages/products.js";
import { createCategory } from "../pages/products.js";
import { createPhoneBrand } from "../pages/products.js";
import { updatePhoneBrand } from "../pages/products.js";
import { deletePhoneBrand } from "../pages/products.js";
import { createPhoneModel } from "../pages/products.js";
import { updatePhoneModel } from "../pages/products.js";
import { deletePhoneModel } from "../pages/products.js";
import { stockPage } from "../pages/stock.js";
import { createStockMovement } from "../pages/stock.js";
import { posPage } from "../pages/pos.js";
import { createPosSale } from "../pages/pos.js";
import { ordersPage } from "../pages/orders.js";
import { newOrderPage } from "../pages/orders.js";
import { createOrder } from "../pages/orders.js";
import { orderDetail } from "../pages/orders.js";
import { receiptPage } from "../pages/orders.js";
import { attachSerialToOrder } from "../pages/orders.js";
import { escposReceipt } from "../pages/orders.js";
import { confirmPackedItem } from "../pages/orders.js";
import { savePackageDetails } from "../pages/orders.js";
import { updatePendingOrderItems } from "../pages/orders.js";
import { updateFacebookContact } from "../pages/orders.js";
import { saveFacebookDisplayName } from "../pages/orders.js";
import { markTrackingSent } from "../pages/orders.js";
import { updateTrackingNumber } from "../pages/orders.js";
import { markInvoiceSent } from "../pages/orders.js";
import { markOrderPaid } from "../pages/orders.js";
import { cancelOrder } from "../pages/orders.js";
import { importKexResults } from "../pages/orders.js";
import { exportKexBatch } from "../pages/orders.js";
import { exportKexEasyShip } from "../pages/orders.js";
import { escposCutTest } from "../pages/orders.js";
import { updateShippingStatus } from "../pages/orders.js";
import { processOrderReturn } from "../pages/orders.js";
import { reportsPage } from "../pages/reports.js";
import { settingsPage } from "../pages/settings.js";
import { testResetPage } from "../pages/settings.js";
import { resetTestOrders } from "../pages/settings.js";
import { updateShopSettings } from "../pages/settings.js";
import { changePassword } from "../pages/settings.js";
const { __dirname, port, appName, sessionSecret, databaseUrl, uploadDir, pool, money, packagePresets, weightPresets, remoteAreaPostalCodes, shippingQuoteForPostalCode, deviceGroups, productCategories, sparePartTypes, accessoryTypes, productUnits, groupForDeviceType, appleCatalog, escapeHtml, toNumber, safeFacebookUrl, stripShippingAddressFromNote, code39Patterns, code39Svg, lineDiscountAmount, tlv, crc16Ccitt, promptPayTarget, promptPayPayload, skuSegment, nextProductSku, nextSerialStart, createProductSerials, warrantyDaysFromText, serialStatusLabel, parseCookies, sign, makeSession, readSession, hashPassword, verifyPassword, body, bodyMulti, asArray, formData, saveProductImage, redirect, nav, page, loginPage, initDb, table, statusTag, orderStatusTag, channelLabel, carrierLabel, defaultTrackingMessageTemplate, defaultReceiptMessageTemplate, trackingMessageForOrder, receiptMessageForOrder, trackingNoticeSection, trackingUrl, productForm, savePosCustomer, getSettings, saveSettings, normalizeShippingAddress, formatThaiPhone, parseKexShipment, normalizeKexLocation, shortFacebookUrl, formatKexAddress, escposText, escposLine, kexAddress, kexRecipientName, kexRecipientPhone, kexCodAmount, normalizedHeader, normalizeRecipientMatch, parseKexRecipientInfo, recipientAddressScore, findKexOrderByRecipient, recalculatePendingOrder, nextOrderNo, notFound } = shared;

export function createRoute() {
  return async function route(req, res) {

  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/vendor/html2canvas.min.js") {
    try {
      const file = path.join(__dirname, "..", "..", "node_modules", "html2canvas", "dist", "html2canvas.min.js");
      const data = await readFile(file);
      res.writeHead(200, {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
      });
      res.end(data);
    } catch {
      notFound(res);
    }
    return;
  }
  if (url.pathname === "/vendor/pdf-lib.min.js") {
    try {
      const file = path.join(__dirname, "..", "..", "node_modules", "pdf-lib", "dist", "pdf-lib.min.js");
      const data = await readFile(file);
      res.writeHead(200, {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
      });
      return res.end(data);
    } catch {
      return notFound(res);
    }
  }
  if (url.pathname.startsWith("/public/")) {
    const file = path.join(__dirname, "..", url.pathname);
    try {
      const data = await readFile(file);
      const type = file.endsWith(".js") ? "application/javascript; charset=utf-8" : "text/css; charset=utf-8";
      res.writeHead(200, { "Content-Type": type });
      res.end(data);
    } catch {
      notFound(res);
    }
    return;
  }

  if (url.pathname.startsWith("/uploads/")) {
    const file = path.join(uploadDir, path.basename(url.pathname));
    try {
      const data = await readFile(file);
      const ext = path.extname(file).toLowerCase();
      const type =
        ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : ext === ".gif"
              ? "image/gif"
              : ext === ".svg"
                ? "image/svg+xml; charset=utf-8"
                : "image/jpeg";
      res.writeHead(200, { "Content-Type": type });
      res.end(data);
    } catch {
      notFound(res);
    }
    return;
  }

  if (url.pathname === "/login" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(loginPage());
    return;
  }

  if (url.pathname === "/login" && req.method === "POST") {
    const data = await body(req);
    const user = await pool.query("select * from users where email = $1", [data.email]);
    if (!user.rows.length || !verifyPassword(data.password || "", user.rows[0].password_hash)) {
      res.writeHead(401, { "Content-Type": "text/html; charset=utf-8" });
      res.end(loginPage("อีเมลหรือรหัสผ่านไม่ถูกต้อง"));
      return;
    }
    res.writeHead(303, {
      Location: "/",
      "Set-Cookie": `session=${encodeURIComponent(makeSession(user.rows[0]))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`,
    });
    res.end();
    return;
  }

  if (url.pathname === "/logout") {
    res.writeHead(303, {
      Location: "/login",
      "Set-Cookie": "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
    });
    res.end();
    return;
  }

  const session = readSession(req);
  if (!session) {
    redirect(res, "/login");
    return;
  }

  if (url.pathname === "/downloads/TK-30x20-4B-2054A-iMac.zip" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="TK-30x20-4B-2054A-iMac.zip"',
      "Cache-Control": "no-store",
    });
    res.end(macos4B2054ATk30x20InstallerZip());
    return;
  }

  if (url.pathname === "/downloads/phone-shop-facebook-assistant-v1.0.25.zip" && req.method === "GET") {
    try {
      const file = path.join(__dirname, "..", "public", "downloads", "phone-shop-facebook-assistant-v1.0.25.zip");
      const data = await readFile(file);
      res.writeHead(200, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="phone-shop-facebook-assistant-v1.0.25.zip"',
        "Content-Length": data.length,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(data);
    } catch {
      notFound(res);
    }
    return;
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (url.pathname === "/" && req.method === "GET") return dashboard(req, res, session);
  if (url.pathname === "/products" && req.method === "GET") return productsPage(req, res, session);
  if (url.pathname === "/products" && req.method === "POST") return createProduct(req, res, session);
  const productSerialMatch = url.pathname.match(/^\/products\/(\d+)\/serials(?:\/generate)?$/);
  if (productSerialMatch) {
    const [, id] = productSerialMatch;
    if (req.method === "GET" && url.pathname.endsWith("/serials")) return productSerialsPage(req, res, session, id);
    if (req.method === "POST" && url.pathname.endsWith("/serials/generate")) return generateProductSerialsFromStock(req, res, id);
  }
  const productMatch = url.pathname.match(/^\/products\/(\d+)(?:\/(edit|toggle|delete))?$/);
  if (productMatch) {
    const [, id, action] = productMatch;
    if (req.method === "GET" && action === "edit") return editProductPage(req, res, session, id);
    if (req.method === "POST" && !action) return updateProduct(req, res, id);
    if (req.method === "POST" && action === "toggle") return toggleProduct(res, id);
    if (req.method === "POST" && action === "delete") return deleteProduct(req, res, id);
  }
  if (url.pathname === "/categories" && req.method === "POST") return createCategory(req, res);
  if (url.pathname === "/phone-models" && req.method === "GET") return phoneModelsPage(req, res, session);
  if (url.pathname === "/phone-brands" && req.method === "POST") return createPhoneBrand(req, res);
  if (url.pathname === "/phone-models" && req.method === "POST") return createPhoneModel(req, res);
  const phoneBrandMatch = url.pathname.match(/^\/phone-brands\/(\d+)\/(update|delete)$/);
  if (phoneBrandMatch && req.method === "POST") {
    const [, id, action] = phoneBrandMatch;
    if (action === "update") return updatePhoneBrand(req, res, id);
    return deletePhoneBrand(res, id);
  }
  const phoneModelMatch = url.pathname.match(/^\/phone-models\/(\d+)\/(update|delete)$/);
  if (phoneModelMatch && req.method === "POST") {
    const [, id, action] = phoneModelMatch;
    if (action === "update") return updatePhoneModel(req, res, id);
    return deletePhoneModel(res, id);
  }
  if (url.pathname === "/stock" && req.method === "GET") return stockPage(req, res, session);
  if (url.pathname === "/stock" && req.method === "POST") return createStockMovement(req, res, session);
  if (url.pathname === "/pos" && req.method === "GET") return posPage(req, res, session);
  if (url.pathname === "/pos" && req.method === "POST") return createPosSale(req, res, session);
  if (url.pathname === "/orders" && req.method === "GET") return ordersPage(req, res, session);
  if (url.pathname === "/orders/new" && req.method === "GET") return redirect(res, "/pos");
  if (url.pathname === "/orders" && req.method === "POST") return createOrder(req, res, session);
  if (url.pathname === "/shipping/kex-export.xlsx" && req.method === "GET") return exportKexBatch(req, res);
  if (url.pathname === "/shipping/kex-import" && req.method === "POST") {
    const result = await importKexResults(req, session);
    return redirect(res, `/orders?kex_imported=${result.imported}&kex_errors=${result.errors}`);
  }
  if (url.pathname === "/printer/cut-test" && req.method === "GET") return escposCutTest(res);
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/receipt.escpos") && req.method === "GET") {
    return escposReceipt(req, res, session, decodeURIComponent(url.pathname.split("/")[2]));
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/receipt") && req.method === "GET") {
    return receiptPage(req, res, session, decodeURIComponent(url.pathname.split("/")[2]));
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/kex-export.xlsx") && req.method === "GET") {
    return exportKexEasyShip(res, decodeURIComponent(url.pathname.split("/")[2]));
  }
  if (url.pathname.startsWith("/orders/") && req.method === "GET") {
    return orderDetail(req, res, session, decodeURIComponent(url.pathname.split("/")[2]));
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/serials") && req.method === "POST") {
    return attachSerialToOrder(req, res, decodeURIComponent(url.pathname.split("/")[2]));
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/returns") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    const result = await processOrderReturn(req, session, orderNo);
    return redirect(res, `/orders/${encodeURIComponent(orderNo)}${result ? `?return_result=${result}` : ""}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/pack-item") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await confirmPackedItem(req, orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/package") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await savePackageDetails(req, orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/shipping-status") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    const updated = await updateShippingStatus(req, res, session, orderNo);
    return redirect(res, `/orders/${orderNo}${updated === false ? "?packing_error=incomplete" : ""}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/items") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await updatePendingOrderItems(req, orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/facebook-contact") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await updateFacebookContact(req, orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/facebook-name") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await saveFacebookDisplayName(req, orderNo);
    res.statusCode = 204;
    return res.end();
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/tracking-sent") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await markTrackingSent(orderNo, session);
    return redirect(res, url.searchParams.get("return") === "orders" ? "/orders" : `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/tracking") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await updateTrackingNumber(req, session, orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/invoice-sent") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await markInvoiceSent(orderNo, session);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/paid") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await markOrderPaid(orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname.startsWith("/orders/") && url.pathname.endsWith("/cancel") && req.method === "POST") {
    const orderNo = decodeURIComponent(url.pathname.split("/")[2]);
    await cancelOrder(orderNo);
    return redirect(res, `/orders/${orderNo}`);
  }
  if (url.pathname === "/reports" && req.method === "GET") return reportsPage(req, res, session);
  if (url.pathname === "/settings" && req.method === "GET") return settingsPage(req, res, session);
  if (url.pathname === "/test-reset" && req.method === "GET") return testResetPage(req, res, session, url);
  if (url.pathname === "/test-reset" && req.method === "POST") return resetTestOrders(req, res, session);
  if (url.pathname === "/settings/shop" && req.method === "POST") return updateShopSettings(req, res);
  if (url.pathname === "/settings/password" && req.method === "POST") return changePassword(req, res, session);

  notFound(res);

  };
}
