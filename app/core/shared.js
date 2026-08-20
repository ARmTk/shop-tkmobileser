// Shared infrastructure, database access, and reusable helpers.
﻿import http from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import QRCode from "qrcode";
import ExcelJS from "exceljs";
import {
  lineDiscountAmount as calculateLineDiscount,
  shippingQuoteForPostalCode as calculateShippingQuote,
} from "../services/order-service.js";

export const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const port = Number(process.env.PORT || 3000);
export const appName = process.env.APP_NAME || "Phone Shop";
export const sessionSecret = process.env.APP_SECRET || "dev-secret-change-me";
export const databaseUrl =
  process.env.DATABASE_URL ||
  "postgresql://phone_shop:change-this-long-password@localhost:5432/phone_shop";
export const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "public", "uploads");

export const pool = new Pool({
  connectionString: databaseUrl,
});

export const money = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
});

export const packagePresets = [
  ["box_00", "กล่อง 00 · 9.75×14×6 ซม.", "กล่อง", 9.75, 14, 6],
  ["box_0", "กล่อง 0 · 11×17×6 ซม.", "กล่อง", 11, 17, 6],
  ["box_a", "กล่อง A · 14×20×6 ซม.", "กล่อง", 14, 20, 6],
  ["box_aa", "กล่อง AA · 13×17×7 ซม.", "กล่อง", 13, 17, 7],
  ["box_b", "กล่อง B · 17×25×9 ซม.", "กล่อง", 17, 25, 9],
  ["box_2a", "กล่อง 2A · 17×25×12 ซม.", "กล่อง", 17, 25, 12],
  ["box_c", "กล่อง C · 20×30×11 ซม.", "กล่อง", 20, 30, 11],
  ["box_d", "กล่อง D · 22×35×14 ซม.", "กล่อง", 22, 35, 14],
  ["box_e", "กล่อง E · 24×40×17 ซม.", "กล่อง", 24, 40, 17],
  ["box_f", "กล่อง F · 30×45×20 ซม.", "กล่อง", 30, 45, 20],
  ["envelope_doc", "ซองเอกสาร · 25×35×1 ซม.", "ซองเอกสาร", 25, 35, 1],
  ["envelope_s", "ซองพลาสติก S · 20×30×2 ซม.", "ซองพลาสติก", 20, 30, 2],
  ["envelope_m", "ซองพลาสติก M · 28×42×2 ซม.", "ซองพลาสติก", 28, 42, 2],
  ["envelope_l", "ซองพลาสติก L · 35×45×2 ซม.", "ซองพลาสติก", 35, 45, 2],
];
export const weightPresets = [0.1, 0.25, 0.5, 1, 2, 3, 5, 10, 15, 20];

// รายการรหัสไปรษณีย์พื้นที่ห่างไกลตามเอกสาร KERRY ที่ร้านให้มา
// ใช้ราคาเหมาจัดส่งของร้าน: ปกติ 50 บาท / พื้นที่ห่างไกล 110 บาท
export const remoteAreaPostalCodes = new Set([
  "20120", "23170", "50240", "50250", "50260", "50270", "50310", "50350", "51160", "52160", "52180", "55220",
  "57170", "57180", "57260", "57310", "57430", "57800", "58110", "58120", "58130", "58140", "58150",
  "63170", "67260", "71180", "71240", "81140", "81150", "82160", "84280", "84360", "84510", "94120", "94230",
  "94000", "95000", "95110", "95130", "95150", "95160", "95170", "96000", "96110", "96120", "96130", "96140", "96150", "96160", "96190", "96210", "96220",
]);

export function shippingQuoteForPostalCode(value, settings = {}, packagePreset = "") {
  return calculateShippingQuote(value, remoteAreaPostalCodes, settings, packagePreset);
}

export const deviceGroups = [
  "\u0e21\u0e37\u0e2d\u0e16\u0e37\u0e2d",
  "\u0e41\u0e17\u0e47\u0e1a\u0e40\u0e25\u0e47\u0e15",
  "\u0e19\u0e32\u0e2c\u0e34\u0e01\u0e32",
  "\u0e42\u0e19\u0e49\u0e15\u0e1a\u0e38\u0e4a\u0e01",
  "\u0e2b\u0e39\u0e1f\u0e31\u0e07",
  "\u0e2d\u0e37\u0e48\u0e19\u0e46",
];

export const productCategories = ["อะไหล่", "accessory", "เครื่องมือ"];
export const sparePartTypes = [
  "หน้าจอ",
  "แบตเตอรี่",
  "กล้อง",
  "ลำโพง",
  "ไมค์",
  "แพรชาร์จ",
  "แพรปุ่ม",
  "แพรสแกน",
  "ฝาหลัง",
  "บอดี้",
  "เมนบอร์ด",
  "อะไหล่อื่นๆ",
];
export const accessoryTypes = ["สายชาร์จ", "หัวชาร์จ", "ฟิล์ม", "เคส", "หูฟัง", "อุปกรณ์เสริมอื่นๆ"];
export const productUnits = ["ชิ้น", "จอ", "ก้อน", "ชุด", "เส้น", "อัน", "แผ่น", "กล่อง", "ม้วน"];

export function groupForDeviceType(deviceType) {
  if (deviceType === "Apple Watch") return deviceGroups[2];
  if (deviceType === "iPad") return deviceGroups[1];
  if (deviceType === "MacBook") return deviceGroups[3];
  if (deviceType === "AirPods") return deviceGroups[4];
  return deviceGroups[0];
}

export const appleCatalog = [
  ["iPhone", "iPhone 8"],
  ["iPhone", "iPhone 8 Plus"],
  ["iPhone", "iPhone X"],
  ["iPhone", "iPhone XR"],
  ["iPhone", "iPhone XS"],
  ["iPhone", "iPhone XS Max"],
  ["iPhone", "iPhone 11"],
  ["iPhone", "iPhone 11 Pro"],
  ["iPhone", "iPhone 11 Pro Max"],
  ["iPhone", "iPhone SE (2nd generation)"],
  ["iPhone", "iPhone 12 mini"],
  ["iPhone", "iPhone 12"],
  ["iPhone", "iPhone 12 Pro"],
  ["iPhone", "iPhone 12 Pro Max"],
  ["iPhone", "iPhone 13 mini"],
  ["iPhone", "iPhone 13"],
  ["iPhone", "iPhone 13 Pro"],
  ["iPhone", "iPhone 13 Pro Max"],
  ["iPhone", "iPhone SE (3rd generation)"],
  ["iPhone", "iPhone 14"],
  ["iPhone", "iPhone 14 Plus"],
  ["iPhone", "iPhone 14 Pro"],
  ["iPhone", "iPhone 14 Pro Max"],
  ["iPhone", "iPhone 15"],
  ["iPhone", "iPhone 15 Plus"],
  ["iPhone", "iPhone 15 Pro"],
  ["iPhone", "iPhone 15 Pro Max"],
  ["iPhone", "iPhone 16"],
  ["iPhone", "iPhone 16 Plus"],
  ["iPhone", "iPhone 16 Pro"],
  ["iPhone", "iPhone 16 Pro Max"],
  ["iPhone", "iPhone 16e"],
  ["iPhone", "iPhone 17"],
  ["iPhone", "iPhone Air"],
  ["iPhone", "iPhone 17 Pro"],
  ["iPhone", "iPhone 17 Pro Max"],
  ["iPhone", "iPhone 17e"],
  ["Apple Watch", "Apple Watch Series 3 38mm"],
  ["Apple Watch", "Apple Watch Series 3 42mm"],
  ["Apple Watch", "Apple Watch Series 4 40mm"],
  ["Apple Watch", "Apple Watch Series 4 44mm"],
  ["Apple Watch", "Apple Watch Series 5 40mm"],
  ["Apple Watch", "Apple Watch Series 5 44mm"],
  ["Apple Watch", "Apple Watch SE (1st generation) 40mm"],
  ["Apple Watch", "Apple Watch SE (1st generation) 44mm"],
  ["Apple Watch", "Apple Watch Series 6 40mm"],
  ["Apple Watch", "Apple Watch Series 6 44mm"],
  ["Apple Watch", "Apple Watch Series 7 41mm"],
  ["Apple Watch", "Apple Watch Series 7 45mm"],
  ["Apple Watch", "Apple Watch SE (2nd generation) 40mm"],
  ["Apple Watch", "Apple Watch SE (2nd generation) 44mm"],
  ["Apple Watch", "Apple Watch Series 8 41mm"],
  ["Apple Watch", "Apple Watch Series 8 45mm"],
  ["Apple Watch", "Apple Watch Ultra 49mm"],
  ["Apple Watch", "Apple Watch Series 9 41mm"],
  ["Apple Watch", "Apple Watch Series 9 45mm"],
  ["Apple Watch", "Apple Watch Ultra 2 49mm"],
  ["Apple Watch", "Apple Watch Series 10 42mm"],
  ["Apple Watch", "Apple Watch Series 10 46mm"],
  ["Apple Watch", "Apple Watch SE 3 40mm"],
  ["Apple Watch", "Apple Watch SE 3 44mm"],
  ["Apple Watch", "Apple Watch Series 11 42mm"],
  ["Apple Watch", "Apple Watch Series 11 46mm"],
  ["Apple Watch", "Apple Watch Ultra 3 49mm"],
  ["iPad", "iPad (5th generation)"],
  ["iPad", "iPad (6th generation)"],
  ["iPad", "iPad (7th generation)"],
  ["iPad", "iPad (8th generation)"],
  ["iPad", "iPad (9th generation)"],
  ["iPad", "iPad (10th generation)"],
  ["iPad", "iPad (11th generation)"],
  ["iPad", "iPad mini (5th generation)"],
  ["iPad", "iPad mini (6th generation)"],
  ["iPad", "iPad mini (7th generation)"],
  ["iPad", "iPad Air (3rd generation)"],
  ["iPad", "iPad Air (4th generation)"],
  ["iPad", "iPad Air (5th generation)"],
  ["iPad", "iPad Air 11-inch (M2)"],
  ["iPad", "iPad Air 13-inch (M2)"],
  ["iPad", "iPad Air 11-inch (M3)"],
  ["iPad", "iPad Air 13-inch (M3)"],
  ["iPad", "iPad Air 11-inch (M4)"],
  ["iPad", "iPad Air 13-inch (M4)"],
  ["iPad", "iPad Pro 10.5-inch"],
  ["iPad", "iPad Pro 12.9-inch (2nd generation)"],
  ["iPad", "iPad Pro 11-inch (1st generation)"],
  ["iPad", "iPad Pro 12.9-inch (3rd generation)"],
  ["iPad", "iPad Pro 11-inch (2nd generation)"],
  ["iPad", "iPad Pro 12.9-inch (4th generation)"],
  ["iPad", "iPad Pro 11-inch (3rd generation)"],
  ["iPad", "iPad Pro 12.9-inch (5th generation)"],
  ["iPad", "iPad Pro 11-inch (4th generation)"],
  ["iPad", "iPad Pro 12.9-inch (6th generation)"],
  ["iPad", "iPad Pro 11-inch (M4)"],
  ["iPad", "iPad Pro 13-inch (M4)"],
  ["iPad", "iPad Pro 11-inch (M5)"],
  ["iPad", "iPad Pro 13-inch (M5)"],
  ["MacBook", "MacBook 12-inch (2017)"],
  ["MacBook", "MacBook Air 13-inch (2017)"],
  ["MacBook", "MacBook Air 13-inch Retina (2018)"],
  ["MacBook", "MacBook Air 13-inch Retina (2019)"],
  ["MacBook", "MacBook Air 13-inch Intel (2020)"],
  ["MacBook", "MacBook Air 13-inch M1 (2020)"],
  ["MacBook", "MacBook Air 13-inch M2 (2022)"],
  ["MacBook", "MacBook Air 15-inch M2 (2023)"],
  ["MacBook", "MacBook Air 13-inch M3 (2024)"],
  ["MacBook", "MacBook Air 15-inch M3 (2024)"],
  ["MacBook", "MacBook Air 13-inch M4 (2025)"],
  ["MacBook", "MacBook Air 15-inch M4 (2025)"],
  ["MacBook", "MacBook Air 13-inch M5 (2026)"],
  ["MacBook", "MacBook Air 15-inch M5 (2026)"],
  ["MacBook", "MacBook Pro 13-inch (2017)"],
  ["MacBook", "MacBook Pro 15-inch (2017)"],
  ["MacBook", "MacBook Pro 13-inch (2018)"],
  ["MacBook", "MacBook Pro 15-inch (2018)"],
  ["MacBook", "MacBook Pro 13-inch (2019)"],
  ["MacBook", "MacBook Pro 15-inch (2019)"],
  ["MacBook", "MacBook Pro 16-inch (2019)"],
  ["MacBook", "MacBook Pro 13-inch Intel (2020)"],
  ["MacBook", "MacBook Pro 13-inch M1 (2020)"],
  ["MacBook", "MacBook Pro 14-inch M1 Pro/Max (2021)"],
  ["MacBook", "MacBook Pro 16-inch M1 Pro/Max (2021)"],
  ["MacBook", "MacBook Pro 13-inch M2 (2022)"],
  ["MacBook", "MacBook Pro 14-inch M2 Pro/Max (2023)"],
  ["MacBook", "MacBook Pro 16-inch M2 Pro/Max (2023)"],
  ["MacBook", "MacBook Pro 14-inch M3/M3 Pro/M3 Max (2023)"],
  ["MacBook", "MacBook Pro 16-inch M3 Pro/M3 Max (2023)"],
  ["MacBook", "MacBook Pro 14-inch M4/M4 Pro/M4 Max (2024)"],
  ["MacBook", "MacBook Pro 16-inch M4 Pro/M4 Max (2024)"],
  ["MacBook", "MacBook Pro 14-inch M5 (2025)"],
  ["MacBook", "MacBook Pro 14-inch M5 Pro/M5 Max (2026)"],
  ["MacBook", "MacBook Pro 16-inch M5 Pro/M5 Max (2026)"],
  ["AirPods", "AirPods 3"],
  ["AirPods", "AirPods 4"],
  ["AirPods", "AirPods Pro 1"],
  ["AirPods", "AirPods Pro 2"],
  ["AirPods", "AirPods Pro 3"],
];

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function safeFacebookUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (url.protocol !== "https:" || !["facebook.com", "m.facebook.com", "messenger.com", "m.me"].includes(host)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function stripShippingAddressFromNote(value) {
  return String(value || "")
    .replace(/(?:^|\s+\/\s+)ที่อยู่จัดส่ง:\s*.*?(?=\s+\/\s+|$)/, "")
    .replace(/^\s+\/\s+|\s+\/\s+$/g, "")
    .trim();
}

export const code39Patterns = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw",
  "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
  A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn",
  F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn",
  P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn",
  Z: "nwwnwnnnn", "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn",
  "$": "nwnwnwnnn", "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn",
};

export function code39Svg(value) {
  const clean = String(value || "").toUpperCase().replace(/[^0-9A-Z. $/+%-]/g, "-");
  const encoded = `*${clean}*`;
  const narrow = 2;
  const wide = 5;
  const gap = 2;
  let x = 0;
  const bars = [];
  for (const character of encoded) {
    const pattern = code39Patterns[character] || code39Patterns["-"];
    for (let index = 0; index < pattern.length; index += 1) {
      const width = pattern[index] === "w" ? wide : narrow;
      if (index % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${width}" height="42"/>`);
      x += width;
    }
    x += gap;
  }
  return `<svg class="serial-barcode" viewBox="0 0 ${x} 42" preserveAspectRatio="none" role="img" aria-label="บาร์โค้ด ${escapeHtml(clean)}"><g fill="#000">${bars.join("")}</g></svg>`;
}

export function lineDiscountAmount(gross, type, value) {
  return calculateLineDiscount(gross, type, value);
}

export function tlv(id, value) {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

export function crc16Ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function promptPayTarget(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) return `0066${digits.slice(1)}`;
  return digits;
}

export function promptPayPayload(promptpayId, amount) {
  const target = promptPayTarget(promptpayId);
  if (!target) return "";
  const merchantAccount = tlv("00", "A000000677010111") + tlv("01", target);
  const withoutCrc = [
    tlv("00", "01"),
    tlv("01", "12"),
    tlv("29", merchantAccount),
    tlv("53", "764"),
    tlv("54", Number(amount || 0).toFixed(2)),
    tlv("58", "TH"),
    tlv("59", "PHONE SHOP"),
    tlv("60", "BANGKOK"),
  ].join("") + "6304";
  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}

export function skuSegment(value, fallback = "GEN") {
  const text = String(value || "").trim();
  const known = {
    Apple: "APL",
    อะไหล่: "SP",
    accessory: "ACC",
    เครื่องมือ: "TOOL",
    หน้าจอ: "LCD",
    แบตเตอรี่: "BAT",
    กล้อง: "CAM",
    ลำโพง: "SPK",
    ไมค์: "MIC",
    แพรชาร์จ: "CHG",
    แพรปุ่ม: "BTN",
    แพรสแกน: "SCAN",
    ฝาหลัง: "BACK",
    บอดี้: "BODY",
    เมนบอร์ด: "BOARD",
    "อะไหล่อื่นๆ": "PART",
    สายชาร์จ: "CABLE",
    หัวชาร์จ: "ADAPTER",
    ฟิล์ม: "FILM",
    เคส: "CASE",
    หูฟัง: "EAR",
    "อุปกรณ์เสริมอื่นๆ": "ACC",
  };
  if (known[text]) return known[text];
  if (/^iPhone\s+/i.test(text)) return `IP${text.replace(/^iPhone\s+/i, "")}`;
  if (/^iPad\s+/i.test(text)) return `IPAD${text.replace(/^iPad\s+/i, "")}`;
  if (/^Apple Watch\s+/i.test(text)) return `AW${text.replace(/^Apple Watch\s+/i, "")}`;
  if (/^MacBook\s+/i.test(text)) return `MB${text.replace(/^MacBook\s+/i, "")}`;
  const code = text
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .toUpperCase()
    .slice(0, 12);
  return code || fallback;
}

export async function nextProductSku({ categoryName, brand, model, partType }) {
  const prefix = [
    skuSegment(categoryName, "PRD"),
    skuSegment(brand, "GEN"),
    model ? skuSegment(model, "MODEL") : null,
    partType ? skuSegment(partType, "TYPE") : null,
  ]
    .filter(Boolean)
    .join("-")
    .replaceAll("--", "-");

  for (let i = 1; i <= 20; i += 1) {
    const result = await pool.query("select count(*)::int as count from products where sku like $1", [`${prefix}-%`]);
    const candidate = `${prefix}-${String(result.rows[0].count + i).padStart(4, "0")}`;
    const exists = await pool.query("select 1 from products where sku = $1", [candidate]);
    if (!exists.rows.length) return candidate;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export async function nextSerialStart(client, sku) {
  const result = await client.query(
    `select serial_code
     from product_serials
     where serial_code like $1
     order by serial_code desc
     limit 1`,
    [`${sku}-%`],
  );
  const last = result.rows[0]?.serial_code || "";
  const match = last.match(/-(\d+)$/);
  return match ? Number(match[1]) + 1 : 1;
}

export async function createProductSerials(client, { productId, sku, quantity, note }) {
  const count = Math.max(0, Math.trunc(Number(quantity || 0)));
  if (!count) return [];
  const start = await nextSerialStart(client, sku);
  const serials = [];
  for (let index = 0; index < count; index += 1) {
    const serialCode = `${sku}-${String(start + index).padStart(6, "0")}`;
    await client.query(
      `insert into product_serials (product_id, serial_code, status, note)
       values ($1,$2,'available',$3)
       on conflict (serial_code) do nothing`,
      [productId, serialCode, note || null],
    );
    serials.push(serialCode);
  }
  return serials;
}

export function warrantyDaysFromText(text) {
  const value = String(text || "");
  const match = value.match(/(\d+)/);
  if (!match) return 0;
  const amount = Number(match[1]);
  if (/ปี/.test(value)) return amount * 365;
  if (/เดือน/.test(value)) return amount * 30;
  return amount;
}

export function serialStatusLabel(status) {
  const labels = {
    available: ["พร้อมขาย", "ok"],
    reserved: ["จอง", "warn"],
    sold: ["ขายแล้ว", "info"],
    claim: ["เคลม", "warn"],
    lost: ["ตัดออก", "danger"],
  };
  const [label, tone] = labels[status] || [status || "-", ""];
  return `<span class="tag ${tone}">${escapeHtml(label)}</span>`;
}

export function parseCookies(req) {
  const cookies = {};
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key) cookies[key] = decodeURIComponent(rest.join("="));
  }
  return cookies;
}

export function sign(value) {
  return crypto.createHmac("sha256", sessionSecret).update(value).digest("hex");
}

export function makeSession(user) {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      name: user.name,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSession(req) {
  const token = parseCookies(req).session;
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || signature !== sign(payload)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!session.exp || session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const candidate = hashPassword(password, salt).split(":")[1];
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(candidate));
}

export async function body(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  const params = new URLSearchParams(raw);
  return Object.fromEntries(params.entries());
}

export async function bodyMulti(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  const params = new URLSearchParams(raw);
  const result = {};
  for (const [key, value] of params.entries()) {
    if (Object.hasOwn(result, key)) {
      result[key] = Array.isArray(result[key]) ? [...result[key], value] : [result[key], value];
    } else {
      result[key] = value;
    }
  }
  return result;
}

export function asArray(value) {
  if (Array.isArray(value)) return value;
  return value === undefined ? [] : [value];
}

export async function formData(req) {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.startsWith("multipart/form-data")) return body(req);

  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/);
  if (!boundaryMatch) return {};
  const boundary = `--${boundaryMatch[1] || boundaryMatch[2]}`;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  const bodyText = buffer.toString("latin1");
  const result = {};
  const files = {};

  for (const rawPart of bodyText.split(boundary)) {
    if (!rawPart || rawPart === "--\r\n" || rawPart === "--") continue;
    const part = rawPart.replace(/^\r\n/, "").replace(/\r\n--$/, "");
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd < 0) continue;
    const headerText = part.slice(0, headerEnd);
    const contentText = part.slice(headerEnd + 4).replace(/\r\n$/, "");
    const name = headerText.match(/name="([^"]+)"/)?.[1];
    if (!name) continue;
    const filename = headerText.match(/filename="([^"]*)"/)?.[1];
    if (filename) {
      const contentTypeMatch = headerText.match(/content-type:\s*([^\r\n]+)/i);
      files[name] = {
        filename,
        contentType: contentTypeMatch?.[1] || "application/octet-stream",
        buffer: Buffer.from(contentText, "latin1"),
      };
    } else {
      result[name] = Buffer.from(contentText, "latin1").toString("utf8");
    }
  }

  result.files = files;
  return result;
}

export async function saveProductImage(file) {
  if (!file?.filename || !file.buffer?.length) return null;
  if (!file.contentType.startsWith("image/")) return null;
  const extMap = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
  };
  const ext = extMap[file.contentType] || path.extname(file.filename).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext)) return null;
  await mkdir(uploadDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext === ".jpeg" ? ".jpg" : ext}`;
  await writeFile(path.join(uploadDir, filename), file.buffer);
  return `/uploads/${filename}`;
}

export function redirect(res, location) {
  res.writeHead(303, { Location: location });
  res.end();
}

import { renderNav, renderPage } from "../views/layout.js";

export function nav(active) {
  return renderNav(active);
}

export function page({ title, active = "/", session, content }) {
  return renderPage({ title, active, session, content, appName, escapeHtml });
}

export function loginPage(error = "") {
  return `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>เข้าสู่ระบบ - ${escapeHtml(appName)}</title>
  <link rel="stylesheet" href="/public/styles.css">
</head>
<body>
  <main class="login">
    <section class="panel">
      <h1>${escapeHtml(appName)}</h1>
      <p class="muted">ระบบจัดการร้านมือถือ</p>
      ${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
      <form method="post" action="/login">
        <p><label>อีเมล</label><input name="email" type="email" value="admin@shop.local" required></p>
        <p><label>รหัสผ่าน</label><input name="password" type="password" required></p>
        <button type="submit">เข้าสู่ระบบ</button>
      </form>
      <p class="muted">เริ่มต้น: admin@shop.local / เปลี่ยนรหัสทันทีหลังใช้งานครั้งแรก</p>
    </section>
  </main>
</body>
</html>`;
}

export async function initDb() {
  await mkdir(uploadDir, { recursive: true });
  await pool.query(`
    create table if not exists users (
      id serial primary key,
      name text not null,
      email text not null unique,
      password_hash text not null,
      role text not null default 'owner',
      created_at timestamptz not null default now()
    );

    create table if not exists categories (
      id serial primary key,
      name text not null unique,
      created_at timestamptz not null default now()
    );

    create table if not exists phone_brands (
      id serial primary key,
      name text not null unique,
      created_at timestamptz not null default now()
    );

    create table if not exists phone_models (
      id serial primary key,
      brand_id integer not null references phone_brands(id) on delete cascade,
      device_group text not null default 'มือถือ',
      device_type text not null default 'iPhone',
      name text not null,
      created_at timestamptz not null default now(),
      unique (brand_id, name)
    );

    alter table phone_models add column if not exists device_group text not null default 'มือถือ';
    alter table phone_models add column if not exists device_type text not null default 'iPhone';

    create table if not exists products (
      id serial primary key,
      sku text not null unique,
      name text not null,
      category_id integer references categories(id),
      brand text,
      model text,
      part_type text,
      compatible_models text,
      color text,
      location text,
      unit text not null default 'ชิ้น',
      supplier text,
      warranty text,
      imported_at date,
      image_path text,
      cost numeric(12,2) not null default 0,
      price numeric(12,2) not null default 0,
      wholesale_price numeric(12,2) not null default 0,
      internal_price numeric(12,2) not null default 0,
      stock_on_hand integer not null default 0,
      stock_reserved integer not null default 0,
      low_stock_threshold integer not null default 1,
      is_active boolean not null default true,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );

    alter table products add column if not exists model text;
    alter table products add column if not exists part_type text;
    alter table products add column if not exists unit text not null default 'ชิ้น';
    alter table products add column if not exists supplier text;
    alter table products add column if not exists warranty text;
    alter table products add column if not exists imported_at date;
    alter table products add column if not exists image_path text;
    alter table products add column if not exists wholesale_price numeric(12,2) not null default 0;
    alter table products add column if not exists internal_price numeric(12,2) not null default 0;
    alter table products add column if not exists track_serial boolean not null default false;

    create table if not exists stock_movements (
      id serial primary key,
      product_id integer not null references products(id),
      movement_type text not null,
      quantity integer not null,
      unit_cost numeric(12,2),
      reference_type text,
      reference_id integer,
      note text,
      created_by integer references users(id),
      created_at timestamptz not null default now()
    );

    create table if not exists customers (
      id serial primary key,
      name text not null,
      phone text,
      line_id text,
      address text,
      tax_id text,
      created_at timestamptz not null default now()
    );

    create table if not exists orders (
      id serial primary key,
      order_no text not null unique,
      channel text not null default 'online',
      customer_id integer references customers(id),
      customer_name text,
      customer_phone text,
      status text not null default 'pending_payment',
      payment_status text not null default 'unpaid',
      payment_method text,
      subtotal numeric(12,2) not null default 0,
      discount numeric(12,2) not null default 0,
      vat_rate numeric(5,2) not null default 0,
      vat_amount numeric(12,2) not null default 0,
      total numeric(12,2) not null default 0,
      note text,
      created_by integer references users(id),
      created_at timestamptz not null default now(),
      paid_at timestamptz
    );

    alter table orders add column if not exists online_channel text;
    alter table orders add column if not exists shipping_provider text;
    alter table orders add column if not exists shipping_service text;
    alter table orders add column if not exists tracking_no text;
    alter table orders add column if not exists tracking_url text;
    alter table orders add column if not exists packed_at timestamptz;
    alter table orders add column if not exists shipped_at timestamptz;
    alter table orders add column if not exists delivered_at timestamptz;
    alter table orders add column if not exists invoice_revision integer not null default 1;
    alter table orders add column if not exists invoice_sent_revision integer not null default 1;
    alter table orders add column if not exists invoice_sent_at timestamptz;
    alter table orders add column if not exists invoice_sent_by integer references users(id);
    alter table orders add column if not exists package_type text;
    alter table orders add column if not exists package_weight numeric(10,3);
    alter table orders add column if not exists package_width numeric(10,2);
    alter table orders add column if not exists package_length numeric(10,2);
    alter table orders add column if not exists package_height numeric(10,2);
    alter table orders add column if not exists facebook_customer_url text;
    alter table orders add column if not exists facebook_chat_url text;
    alter table orders add column if not exists shipping_address text;
    alter table orders add column if not exists shipping_address_raw text;
    alter table orders add column if not exists shipping_address_kex text;
    alter table orders add column if not exists shipping_kex_recipient text;
    alter table orders add column if not exists shipping_kex_phone text;
    alter table orders add column if not exists shipping_kex_address text;
    alter table orders add column if not exists shipping_kex_location text;
    alter table orders add column if not exists shipping_kex_postal_code text;
    alter table orders add column if not exists shipping_fee numeric(12,2) not null default 0;
    alter table orders add column if not exists shipping_zone text;
    alter table customers add column if not exists facebook_chat_url text;
    alter table customers add column if not exists shipping_address_raw text;
    alter table customers add column if not exists shipping_address_kex text;
    alter table customers add column if not exists shipping_kex_recipient text;
    alter table customers add column if not exists shipping_kex_phone text;
    alter table customers add column if not exists shipping_kex_address text;
    alter table customers add column if not exists shipping_kex_location text;
    alter table customers add column if not exists shipping_kex_postal_code text;
    alter table orders add column if not exists facebook_display_name text;
    alter table customers add column if not exists facebook_display_name text;
    alter table orders add column if not exists tracking_sent_at timestamptz;
    alter table orders add column if not exists tracking_sent_by integer references users(id);
    alter table orders add column if not exists tracking_sent_no text;

    update orders
       set online_channel = channel, channel = 'online'
     where channel in ('facebook', 'line', 'tiktok');

    update orders
       set status = 'waiting_pack'
     where channel = 'online' and payment_status = 'paid' and status = 'paid';

    create table if not exists order_shipping_events (
      id serial primary key,
      order_id integer not null references orders(id) on delete cascade,
      status text not null,
      note text,
      created_by integer references users(id),
      created_at timestamptz not null default now()
    );

    create table if not exists order_items (
      id serial primary key,
      order_id integer not null references orders(id) on delete cascade,
      product_id integer not null references products(id),
      sku text not null,
      name text not null,
      quantity integer not null,
      unit_price numeric(12,2) not null,
      unit_cost numeric(12,2) not null default 0,
      line_total numeric(12,2) not null
    );

    alter table order_items add column if not exists discount_type text not null default 'amount';
    alter table order_items add column if not exists discount_value numeric(12,2) not null default 0;
    alter table order_items add column if not exists discount_amount numeric(12,2) not null default 0;
    alter table order_items add column if not exists packed_quantity integer not null default 0;

    create table if not exists product_serials (
      id serial primary key,
      product_id integer not null references products(id) on delete cascade,
      serial_code text not null unique,
      status text not null default 'available',
      order_id integer references orders(id),
      order_item_id integer references order_items(id),
      sold_at timestamptz,
      warranty_expires_at date,
      note text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );

    create table if not exists order_item_serials (
      id serial primary key,
      order_id integer not null references orders(id) on delete cascade,
      order_item_id integer not null references order_items(id) on delete cascade,
      product_serial_id integer not null references product_serials(id),
      serial_code text not null,
      created_at timestamptz not null default now(),
      unique (product_serial_id),
      unique (order_id, serial_code)
    );

    create table if not exists payments (
      id serial primary key,
      order_id integer references orders(id),
      amount numeric(12,2) not null,
      method text not null,
      status text not null default 'pending',
      provider text,
      provider_ref text,
      note text,
      created_at timestamptz not null default now(),
      confirmed_at timestamptz
    );

    create table if not exists settings (
      key text primary key,
      value text not null
    );
  `);

  const count = await pool.query("select count(*)::int as count from users");
  if (count.rows[0].count === 0) {
    await pool.query(
      "insert into users (name, email, password_hash, role) values ($1, $2, $3, $4)",
      ["Owner", "admin@shop.local", hashPassword("ChangeMe123!"), "owner"],
    );
  }

  for (const name of productCategories) {
    await pool.query("insert into categories (name) values ($1) on conflict (name) do nothing", [name]);
  }
  const spareCategory = await pool.query("select id from categories where name = $1", ["อะไหล่"]);
  await pool.query(
    "update products set category_id = $1 where category_id in (select id from categories where name <> all($2::text[]))",
    [spareCategory.rows[0].id, productCategories],
  );
  await pool.query("delete from categories where name <> all($1::text[])", [productCategories]);

  await pool.query("insert into phone_brands (name) values ('Apple') on conflict (name) do nothing");
  await pool.query("delete from phone_brands where name <> 'Apple'");
  const appleBrand = await pool.query("select id from phone_brands where name = 'Apple'");
  await pool.query(
    `delete from phone_models
     where brand_id = $1
       and device_type = 'Apple Watch'
       and name not like '%mm'
       and not exists (select 1 from products where products.model = phone_models.name)`,
    [appleBrand.rows[0].id],
  );
  for (const [deviceType, modelName] of appleCatalog) {
    const deviceGroup = groupForDeviceType(deviceType);
    await pool.query(
      `insert into phone_models (brand_id, device_group, device_type, name)
       values ($1, $2, $3, $4)
       on conflict (brand_id, name) do update set
         device_group = excluded.device_group,
         device_type = excluded.device_type`,
      [appleBrand.rows[0].id, deviceGroup, deviceType, modelName],
    );
  }
  for (const type of ["iPhone", "Apple Watch", "iPad", "MacBook", "AirPods"]) {
    await pool.query("update phone_models set device_group = $1 where device_type = $2", [
      groupForDeviceType(type),
      type,
    ]);
  }

  // AirPods batteries are independently replaceable repair parts.  Keep left
  // and right as separate products so stock, serials, and repair invoices can
  // never be mixed up.  Quantities and prices stay at zero until the shop adds
  // the actual stock lot.
  const batteryCategory = await pool.query("select id from categories where name = 'อะไหล่'");
  const airPodsBatteryProducts = [
    ["BAT-AP3-L", "แบตเตอรี่ AirPods 3 — Left (L)", "AirPods 3"],
    ["BAT-AP3-R", "แบตเตอรี่ AirPods 3 — Right (R)", "AirPods 3"],
    ["BAT-AP4-L", "แบตเตอรี่ AirPods 4 — Left (L)", "AirPods 4"],
    ["BAT-AP4-R", "แบตเตอรี่ AirPods 4 — Right (R)", "AirPods 4"],
    ["BAT-APP1-L", "แบตเตอรี่ AirPods Pro 1 — Left (L)", "AirPods Pro 1"],
    ["BAT-APP1-R", "แบตเตอรี่ AirPods Pro 1 — Right (R)", "AirPods Pro 1"],
    ["BAT-APP2-L", "แบตเตอรี่ AirPods Pro 2 — Left (L)", "AirPods Pro 2"],
    ["BAT-APP2-R", "แบตเตอรี่ AirPods Pro 2 — Right (R)", "AirPods Pro 2"],
    ["BAT-APP3-L", "แบตเตอรี่ AirPods Pro 3 — Left (L)", "AirPods Pro 3"],
    ["BAT-APP3-R", "แบตเตอรี่ AirPods Pro 3 — Right (R)", "AirPods Pro 3"],
  ];
  if (batteryCategory.rows[0]) {
    for (const [sku, name, model] of airPodsBatteryProducts) {
      await pool.query(
        `insert into products
          (sku, name, category_id, brand, model, part_type, unit, stock_on_hand, low_stock_threshold, track_serial)
         values ($1,$2,$3,'Apple',$4,'แบตเตอรี่','ก้อน',0,1,true)
         on conflict (sku) do update set
           name = excluded.name,
           category_id = excluded.category_id,
           brand = excluded.brand,
           model = excluded.model,
           part_type = excluded.part_type,
           unit = excluded.unit,
           track_serial = true,
           updated_at = now()`,
        [sku, name, batteryCategory.rows[0].id, model],
      );
    }
  }
}



export function table(headers, rows, raw = false) {
  return `<table><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${
    rows.length
      ? rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${raw ? cell : escapeHtml(cell)}</td>`).join("")}</tr>`,
          )
          .join("")
      : `<tr><td colspan="${headers.length}" class="muted">ยังไม่มีข้อมูล</td></tr>`
  }</tbody></table>`;
}

export function statusTag(status, paymentStatus) {
  const label = {
    pending_payment: "รอชำระเงิน",
    paid: "ชำระแล้ว",
    waiting_pack: "รอแพ็ค",
    packing: "กำลังแพ็ค",
    ready_to_ship: "พร้อมจัดส่ง",
    kex_processing: "รอนำเข้าระบบ KEX - เรียกรถเข้ารับ",
    shipped: "จัดส่งแล้ว",
    delivered: "ส่งสำเร็จ",
    preparing: "เตรียมสินค้า",
    completed: "สำเร็จ",
    cancelled: "ยกเลิก",
  }[status] || status;
  const cls = status === "kex_processing" || status === "cancelled" ? "warn" : paymentStatus === "paid" ? "ok" : "";
  return `<span class="tag ${cls}">${escapeHtml(label)}</span>`;
}

export function orderStatusTag(order) {
  if (order.status === "shipped" && order.tracking_no) {
    if (order.tracking_sent_no === order.tracking_no) return `<span class="tag ok">แจ้งเลขพัสดุแล้ว</span>`;
    return `<span class="tag warn">รอส่งเลขพัสดุ</span>`;
  }
  return statusTag(order.status, order.payment_status);
}

export function channelLabel(order) {
  if (order.channel === "pos") return "ขายหน้าร้าน";
  const online = { facebook: "Facebook", line: "Line", tiktok: "TikTok" }[order.online_channel];
  return online ? `ขายออนไลน์ · ${online}` : "ขายออนไลน์";
}

export function carrierLabel(provider) {
  return { kerry: "KEX Express", thailand_post: "ไปรษณีย์ไทย", flash: "Flash Express", jandt: "J&T Express", dhl: "DHL", other: "อื่น ๆ" }[provider] || "ยังไม่เลือก";
}

export const defaultTrackingMessageTemplate = "สวัสดีคุณ {customer_name}\n\nออเดอร์ {order_no} จัดส่งแล้ว\nขนส่ง: {carrier}\nเลขพัสดุ: {tracking_no}\n\nขอบคุณครับ\n\nติดตามพัสดุ: {tracking_url}";
export const defaultReceiptMessageTemplate = "สวัสดีคุณ {customer_name}\n\nใบแจ้งยอดออเดอร์ {order_no}\nยอดที่ต้องโอน {total}\n\n{bank_details}\n\nกรุณาตรวจสอบยอดล่าสุดก่อนโอน ขอบคุณครับ";

export function trackingMessageForOrder(order, template = defaultTrackingMessageTemplate) {
  const values = {
    customer_name: order.customer_name || "ลูกค้า",
    order_no: order.order_no || "-",
    carrier: carrierLabel(order.shipping_provider),
    tracking_no: order.tracking_no || "-",
    tracking_url: order.tracking_url || "",
  };
  return String(template || defaultTrackingMessageTemplate)
    .replace(/\{(customer_name|order_no|carrier|tracking_no|tracking_url)\}/g, (_, key) => values[key])
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function receiptMessageForOrder(order, settings, template = defaultReceiptMessageTemplate) {
  const isBankTransfer = ["transfer", "transfer_bank"].includes(String(order.payment_method || ""));
  const bankDetails = isBankTransfer
    ? [
        settings.bank_name ? `ธนาคาร: ${settings.bank_name}` : "",
        settings.bank_account_no ? `เลขบัญชี: ${settings.bank_account_no}` : "",
        settings.bank_account_name ? `ชื่อบัญชี: ${settings.bank_account_name}` : "",
      ].filter(Boolean).join("\n")
    : "";
  const values = {
    customer_name: order.customer_name || "ลูกค้า",
    order_no: order.order_no || "-",
    total: money.format(order.total || 0),
    bank_details: bankDetails,
  };
  return String(template || defaultReceiptMessageTemplate)
    .replace(/\{(customer_name|order_no|total|bank_details)\}/g, (_, key) => values[key])
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function trackingNoticeSection(order, facebookChatUrl, messageTemplate) {
  const message = trackingMessageForOrder(order, messageTemplate);
  const encodedMessage = encodeURIComponent(message);
  const needsNotice = order.status === "shipped" && order.tracking_no && order.tracking_sent_no !== order.tracking_no;
  if (needsNotice) {
    return `<section class="panel invoice-resend-alert tracking-notice-top"><div><span class="tag warn">รอส่งเลขพัสดุ</span><h2>${escapeHtml(carrierLabel(order.shipping_provider))} · ${escapeHtml(order.tracking_no)}</h2></div><div class="actions">${facebookChatUrl ? `<button type="button" data-facebook-tracking-draft data-chat-url="${escapeHtml(facebookChatUrl)}" data-message-encoded data-message="${escapeHtml(encodedMessage)}">เปิด Messenger และวางข้อความ</button>` : `<button type="button" class="secondary" data-copy-message="${escapeHtml(message)}">คัดลอกข้อความจัดส่ง</button>`}<form method="post" action="/orders/${encodeURIComponent(order.order_no)}/tracking-sent" onsubmit="return confirm('ยืนยันว่าได้ส่งเลขพัสดุให้ลูกค้าแล้ว?');"><button type="submit">ส่งและบันทึก</button></form></div>${facebookChatUrl ? `<p class="muted" data-facebook-tracking-status>1) เปิด Messenger และกดส่งข้อความ  2) กลับมากด “ส่งและบันทึก”</p>` : ""}</section>`;
  }
  return order.tracking_sent_at && order.tracking_sent_no === order.tracking_no
    ? `<section class="panel invoice-sent-ok"><span class="tag ok">แจ้งเลขพัสดุแล้ว</span> ${escapeHtml(order.tracking_sent_no)} · ${new Date(order.tracking_sent_at).toLocaleString("th-TH")}</section>`
    : "";
}

export async function trackingUrl(provider, trackingNo) {
  if (!trackingNo) return "";
  const encoded = encodeURIComponent(trackingNo);
  if (provider === "kerry") {
    try {
      const response = await fetch("https://io.th.kex-express.com/firstmile-api/v3/keweb/tracking/encrypt-consignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consignment_no: [trackingNo] }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await response.json();
      const token = String(data?.result || "").trim();
      if (response.ok && token) return `https://th.kex-express.com/th/track/?track=${token}`;
    } catch {
      // KEX tracking page still lets the customer enter the tracking number manually.
    }
    return "https://th.kex-express.com/th/track-parcel";
  }
  return {
    thailand_post: `https://track.thailandpost.co.th/?trackNumber=${encoded}`,
    flash: `https://www.flashexpress.com/fle/tracking?se=${encoded}`,
    jandt: `https://www.jtexpress.co.th/index/query/gzquery.html?billcode=${encoded}`,
    dhl: `https://www.dhl.com/th-th/home/tracking.html?tracking-id=${encoded}`,
  }[provider] || "";
}

export function productForm({ action, product = {}, categories, brands, models, submitLabel, includeInitialStock = false }) {
  const selectedCategory = String(product.category_id || categories.rows[0]?.id || "");
  const brandOptions = brands.rows
    .map((b) => `<option value="${escapeHtml(b.name)}" ${b.name === product.brand ? "selected" : ""}>${escapeHtml(b.name)}</option>`)
    .join("");
  const unitOptions = productUnits
    .map((unit) => `<option ${unit === (product.unit || productUnits[0]) ? "selected" : ""}>${escapeHtml(unit)}</option>`)
    .join("");
  const categoryOptions = categories.rows
    .map(
      (c) =>
        `<option value="${c.id}" data-name="${escapeHtml(c.name)}" ${String(c.id) === selectedCategory ? "selected" : ""}>${escapeHtml(c.name)}</option>`,
    )
    .join("");
  const partTypeOptions = [
    ...sparePartTypes.map((type) => ({ category: "อะไหล่", type })),
    ...accessoryTypes.map((type) => ({ category: "accessory", type })),
  ]
    .map(
      (item) =>
        `<option value="${escapeHtml(item.type)}" data-category="${escapeHtml(item.category)}" ${item.type === product.part_type ? "selected" : ""}>${escapeHtml(item.type)}</option>`,
    )
    .join("");
  const modelOptions = models.rows
    .map(
      (m) =>
        `<option value="${escapeHtml(m.name)}" data-brand="${escapeHtml(m.brand_name)}" ${m.name === product.model ? "selected" : ""}>${escapeHtml(m.device_group)} / ${escapeHtml(m.device_type)} - ${escapeHtml(m.name)}</option>`,
    )
    .join("");
  return `
    <form method="post" action="${action}" class="form-grid" enctype="multipart/form-data">
      <div><label>SKU</label><input name="sku" value="${escapeHtml(product.sku || "")}" placeholder="เว้นว่างเพื่อให้ระบบสร้างให้"></div>
      <div class="span-2"><label>ชื่อสินค้า</label><input name="name" value="${escapeHtml(product.name || "")}" required></div>
      <div><label>หมวดหมู่</label><select name="category_id" required>${categoryOptions}</select></div>
      <div><label>แบรนด์</label><select name="brand"><option value="">- เลือกแบรนด์ -</option>${brandOptions}</select></div>
      <div><label>รุ่นหลัก</label><select name="model"><option value="">- เลือกรุ่น -</option>${modelOptions}</select></div>
      <div><label>ประเภทสินค้า</label><select name="part_type"><option value="">- ไม่ต้องระบุ -</option>${partTypeOptions}</select></div>
      <div><label>หน่วยนับสินค้า</label><select name="unit">${unitOptions}</select></div>
      <div><label>รุ่นที่ใช้ร่วมกัน</label><input name="compatible_models" value="${escapeHtml(product.compatible_models || "")}" placeholder="iPhone 11 / 11 Pro"></div>
      <div><label>สี</label><input name="color" value="${escapeHtml(product.color || "")}"></div>
      <div><label>ตำแหน่งเก็บ</label><input name="location" value="${escapeHtml(product.location || "")}"></div>
      <div><label>ที่มาของสินค้า</label><input name="supplier" value="${escapeHtml(product.supplier || "")}" placeholder="ร้าน/ตัวแทน/ล็อตสินค้า"></div>
      <div><label>การรับประกัน</label><input name="warranty" value="${escapeHtml(product.warranty || "")}" placeholder="เช่น 7 วัน, 30 วัน, ไม่มีประกัน"></div>
      <div><label>คุมรายชิ้น/SN</label><label class="checkline"><input name="track_serial" type="checkbox" ${product.track_serial || !product.id ? "checked" : ""}> สร้างบาร์โค้ดรายชิ้นอัตโนมัติ</label></div>
      <div><label>วันที่นำเข้าสินค้า</label><input name="imported_at" type="date" value="${product.imported_at ? new Date(product.imported_at).toISOString().slice(0, 10) : ""}"></div>
      <div><label>รูปสินค้า</label><input name="product_image" type="file" accept="image/*"></div>
      <div><label>ต้นทุน</label><input name="cost" type="number" step="0.01" value="${Number(product.cost || 0)}"></div>
      <div><label>ราคาขายหน้าร้าน</label><input name="price" type="number" step="0.01" value="${Number(product.price || 0)}"></div>
      <div><label>ราคาขายส่ง</label><input name="wholesale_price" type="number" step="0.01" value="${Number(product.wholesale_price || 0)}"></div>
      <div><label>ราคาตัดสต๊อกภายในร้าน</label><input name="internal_price" type="number" step="0.01" value="${Number(product.internal_price || 0)}"></div>
      ${
        includeInitialStock
          ? `<div><label>สต๊อกตั้งต้นตอนสร้างสินค้า</label><input name="initial_stock" type="number" value="0"><small class="muted">ใช้เฉพาะใส่ยอดครั้งแรก ถ้ารับเข้าเพิ่มให้ไปหน้าสต๊อก</small></div>`
          : ""
      }
      <div><label>เตือนใกล้หมด</label><input name="low_stock_threshold" type="number" value="${Number(product.low_stock_threshold || 1)}"></div>
      <div class="span-4"><button type="submit">${submitLabel}</button></div>
    </form>`;
}






































export async function savePosCustomer(client, data) {
  const existingId = Number(data.customer_id);
  const name = String(data.customer_name || "").trim() || "ลูกค้าหน้าร้าน";
  const phone = String(data.customer_phone || "").trim() || null;
  const lineId = String(data.line_id || "").trim() || null;
  const address = String(data.address || "").trim() || null;
  const taxId = String(data.tax_id || "").trim() || null;
  const hasContactDetail = phone || lineId || address || taxId || name !== "ลูกค้าหน้าร้าน";

  if (!hasContactDetail) {
    return { id: null, name, phone, address: null };
  }

  if (Number.isInteger(existingId) && existingId > 0) {
    const updated = await client.query(
      `update customers
       set name = $1, phone = $2, line_id = $3, address = coalesce($4, address), tax_id = $5
       where id = $6
       returning id, address`,
      [name, phone, lineId, address, taxId, existingId],
    );
    if (updated.rows.length) return { id: updated.rows[0].id, name, phone, address: updated.rows[0].address };
  }

  const inserted = await client.query(
    `insert into customers (name, phone, line_id, address, tax_id)
     values ($1,$2,$3,$4,$5)
     returning id`,
    [name, phone, lineId, address, taxId],
  );
  return { id: inserted.rows[0].id, name, phone, address };
}

export async function getSettings() {
  const defaults = {
    shop_name: appName,
    shop_phone: "",
    promptpay_id: "",
    bank_name: "",
    bank_account_no: "",
    bank_account_name: "",
    sender_name: "",
    sender_phone: "",
    sender_address: "",
    sender_subdistrict: "",
    sender_district: "",
    sender_province: "",
    sender_postal_code: "",
    receipt_message_template: defaultReceiptMessageTemplate,
    tracking_message_template: defaultTrackingMessageTemplate,
  };
  for (const [key] of packagePresets) {
    defaults[`shipping_rate_${key}_standard`] = "50";
    defaults[`shipping_rate_${key}_remote`] = "110";
  }
  const result = await pool.query("select key, value from settings");
  for (const row of result.rows) {
    defaults[row.key] = row.value;
  }
  return defaults;
}

export async function saveSettings(data) {
  const keys = ["shop_name", "shop_phone", "promptpay_id", "bank_name", "bank_account_no", "bank_account_name", "sender_name", "sender_phone", "sender_address", "sender_subdistrict", "sender_district", "sender_province", "sender_postal_code", "receipt_message_template", "tracking_message_template"];
  keys.push(...packagePresets.flatMap(([key]) => [`shipping_rate_${key}_standard`, `shipping_rate_${key}_remote`]));
  for (const key of keys) {
    if (!(key in data)) continue;
    await pool.query(
      `insert into settings (key, value) values ($1, $2)
       on conflict (key) do update set value = excluded.value`,
      [key, String(data[key] || "").trim()],
    );
  }
}



















export function normalizeShippingAddress(value) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .replace(/[|]+/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n") || "";
}

export function formatThaiPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return /^0\d{9}$/.test(digits) ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}` : String(value || "").trim();
}

export function parseKexShipment(rawValue, fallbackName = "", fallbackPhone = "") {
  const raw = normalizeShippingAddress(rawValue);
  const lines = raw.split("\n").filter(Boolean);
  const phoneMatch = raw.match(/0\d(?:[\s-]?\d){8,9}/);
  const phone = formatThaiPhone(phoneMatch?.[0] || fallbackPhone);
  const provinces = ["กรุงเทพมหานคร","กระบี่","กาญจนบุรี","กาฬสินธุ์","กำแพงเพชร","ขอนแก่น","จันทบุรี","ฉะเชิงเทรา","ชลบุรี","ชัยนาท","ชัยภูมิ","ชุมพร","เชียงราย","เชียงใหม่","ตรัง","ตราด","ตาก","นครนายก","นครปฐม","นครพนม","นครราชสีมา","นครศรีธรรมราช","นครสวรรค์","นนทบุรี","นราธิวาส","น่าน","บึงกาฬ","บุรีรัมย์","ปทุมธานี","ประจวบคีรีขันธ์","ปราจีนบุรี","ปัตตานี","พระนครศรีอยุธยา","พะเยา","พังงา","พัทลุง","พิจิตร","พิษณุโลก","ภูเก็ต","มหาสารคาม","มุกดาหาร","แม่ฮ่องสอน","ยโสธร","ร้อยเอ็ด","ระนอง","ระยอง","ราชบุรี","ลพบุรี","ลำปาง","ลำพูน","ศรีสะเกษ","สกลนคร","สงขลา","สตูล","สมุทรปราการ","สมุทรสงคราม","สมุทรสาคร","สระบุรี","สระแก้ว","สิงห์บุรี","สุพรรณบุรี","สุราษฎร์ธานี","สุรินทร์","สุโขทัย","หนองคาย","หนองบัวลำภู","อำนาจเจริญ","อุดรธานี","อุตรดิตถ์","อุทัยธานี","อุบลราชธานี","อ่างทอง","เพชรบุรี","เพชรบูรณ์","แพร่","พังงา","พัทลุง"].sort((a, b) => b.length - a.length);
  const recipientLine = lines.find((line) => /^(?:ส่งถึง|ผู้รับ|ชื่อ(?:ผู้รับ)?|เรียน)\s*[:：-]?/i.test(line));
  const recipient = recipientLine
    ? recipientLine.replace(/^(?:ส่งถึง|ผู้รับ|ชื่อ(?:ผู้รับ)?|เรียน)\s*[:：-]?\s*/i, "").trim()
    : "";
  const province = provinces.find((name) => raw.includes(name)) || raw.match(/(?:จ\.|จังหวัด)\s*([^\s,]+)/)?.[1] || "";
  const postalCode = raw.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0] || "";
  const subdistrictMatch = raw.match(/(?:ต\.|ตำบล|แขวง)\s*([^\n,]+)/i);
  const subdistrict = subdistrictMatch?.[1]?.replace(/\s*(?:อ\.|อำเภอ|เขต|จ\.|จังหวัด|\d{5}).*$/i, "").trim() || "";
  const districtMatch = raw.match(/(?:อ\.|อำเภอ|เขต)\s*([^\n,]+)/i);
  const district = districtMatch?.[1]?.replace(province, "").replace(/\d{5}/g, "").trim() || "";
  const addressLines = lines
    .filter((line) => line !== recipientLine)
    .filter((line) => !/ที่อยู่.*(?:จัดส่ง|ส่งสินค้า)|(?:โทร|tel|phone|มือถือ)\s*[:：]?/i.test(line) && !/0\d(?:[\s-]?\d){8,9}/.test(line))
    .map((line) => line.replace(/(?:ต\.|ตำบล|แขวง|อ\.|อำเภอ|เขต|จ\.|จังหวัด)\s*.*/i, "").replace(province, "").replace(/\b\d{5}\b/g, "").trim())
    .filter(Boolean);
  const address = addressLines.join(" ").replace(/\s+/g, " ").trim();
  const location = normalizeKexLocation([subdistrict, district, province, postalCode].filter(Boolean).join(", "));
  return { recipient: recipient || String(fallbackName || "").trim(), phone, address, location, postalCode };
}

export function normalizeKexLocation(value) {
  return String(value || "")
    .replace(/\r?\n/g, ",")
    .split(",")
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(", ");
}

export function shortFacebookUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    const last = url.pathname.split("/").filter(Boolean).at(-1) || "";
    return `${host}${last ? ` / …${last.slice(-10)}` : ""}`;
  } catch {
    return "";
  }
}

export function formatKexAddress(value) {
  const shipment = parseKexShipment(value);
  return [shipment.address, shipment.location].filter(Boolean).join(" ");
}



export function escposText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E\n\r]/g, "?");
}

export function escposLine(left, right = "", width = 42) {
  const cleanLeft = escposText(left).slice(0, width);
  const cleanRight = escposText(right).slice(0, width);
  const spaces = Math.max(1, width - cleanLeft.length - cleanRight.length);
  return `${cleanLeft}${" ".repeat(spaces)}${cleanRight}\n`;
}

























export function kexAddress(order) {
  return order.shipping_address_kex || formatKexAddress(order.shipping_address || order.customer_address || String(order.note || "").match(/ที่อยู่จัดส่ง:\s*(.*?)(?:\s*\/|$)/)?.[1]) || "";
}

export function kexRecipientName(order) {
  return String(order.shipping_kex_recipient || order.customer_name || "").trim();
}

export function kexRecipientPhone(order) {
  return String(order.shipping_kex_phone || order.customer_phone || "").replace(/\D/g, "");
}

export function kexCodAmount(order) {
  const amount = Number(order.total || 0);
  return order.payment_method === "cod" && order.payment_status !== "paid" && amount > 0 ? amount : null;
}



export function normalizedHeader(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9ก-๙]/g, "");
}

export function normalizeRecipientMatch(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9ก-๙]/g, "");
}

export function parseKexRecipientInfo(value) {
  const raw = String(value || "").replace(/\r/g, "").trim();
  const phone = (raw.match(/0\d{8,9}/g) || [])[0] || "";
  const postalCode = (raw.match(/\b\d{5}\b(?!.*\b\d{5}\b)/) || [])[0] || "";
  const lines = raw.split("\n").map((line) => line.trim()).filter(Boolean);
  const name = lines.find((line) => !line.match(/^(?:\(?\+?66|\(?0)\d[\d\s()-]*$/)) || "";
  const address = lines.filter((line) => line !== name && !line.includes(phone)).join(" ");
  return { name, phone, postalCode, address };
}

export function recipientAddressScore(left, right) {
  const tokens = (value) => String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9ก-๙]+/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3);
  const leftTokens = new Set(tokens(left));
  const rightTokens = new Set(tokens(right));
  let matches = 0;
  for (const token of leftTokens) if (rightTokens.has(token)) matches++;
  return matches >= 2 ? 1 : 0;
}

export async function findKexOrderByRecipient(client, recipientInfo) {
  const info = parseKexRecipientInfo(recipientInfo);
  if (!info.phone && !(info.name && info.postalCode)) return null;
  const candidates = await client.query(`
    select order_no, customer_name, customer_phone, shipping_kex_recipient,
           shipping_kex_phone, shipping_kex_address, shipping_kex_location,
           shipping_kex_postal_code, shipping_address_kex
      from orders
     where status='kex_processing'
  `);
  const ranked = candidates.rows.map((order) => {
    const phone = kexRecipientPhone(order);
    const name = String(order.shipping_kex_recipient || order.customer_name || "");
    const postalCode = String(order.shipping_kex_postal_code || order.shipping_address_kex || "").match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0] || "";
    const address = [order.shipping_kex_address, order.shipping_kex_location, order.shipping_address_kex].filter(Boolean).join(" ");
    const samePhone = Boolean(info.phone) && phone === info.phone;
    const sameName = Boolean(info.name) && normalizeRecipientMatch(name) === normalizeRecipientMatch(info.name);
    const samePostal = Boolean(info.postalCode) && postalCode === info.postalCode;
    const eligible = samePhone || (sameName && samePostal);
    return { orderNo: order.order_no, eligible, score: (samePhone ? 5 : 0) + (sameName ? 3 : 0) + (samePostal ? 2 : 0) + recipientAddressScore(address, info.address) };
  }).filter((candidate) => candidate.eligible).sort((a, b) => b.score - a.score);
  if (!ranked.length || (ranked[1] && ranked[1].score === ranked[0].score)) return null;
  return ranked[0].orderNo;
}



export async function recalculatePendingOrder(client, order) {
  const items = await client.query("select * from order_items where order_id = $1 order by id", [order.id]);
  let subtotal = 0;
  let lineDiscount = 0;
  let hasLineDiscount = false;
  for (const item of items.rows) {
    const gross = Number(item.unit_price) * Number(item.quantity);
    const discountAmount = lineDiscountAmount(gross, item.discount_type, item.discount_value);
    subtotal += gross;
    lineDiscount += discountAmount;
    hasLineDiscount ||= Number(item.discount_value) > 0;
    await client.query("update order_items set discount_amount = $2, line_total = $3 where id = $1", [item.id, discountAmount, Math.max(0, gross - discountAmount)]);
  }
  const discount = Math.min(subtotal, hasLineDiscount ? lineDiscount : Number(order.discount || 0));
  const shippingFee = Math.max(0, Number(order.shipping_fee || 0));
  await client.query("update orders set subtotal = $2, discount = $3, total = $4, invoice_revision = invoice_revision + 1 where id = $1", [order.id, subtotal, discount, Math.max(0, subtotal - discount + shippingFee)]);
}







export async function nextOrderNo(prefix) {
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const result = await pool.query("select count(*)::int as count from orders where order_no like $1", [
    `${prefix}-${ymd}-%`,
  ]);
  return `${prefix}-${ymd}-${String(result.rows[0].count + 1).padStart(4, "0")}`;
}

export function notFound(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
}
