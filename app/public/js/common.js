const thb = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
});

const pageScrollKey = `phone-shop:scroll:${window.location.pathname}`;
const pageScrollCookie = `phone_shop_scroll_${window.location.pathname.replace(/[^a-z0-9]/gi, "_")}`;

function savePageScrollPosition() {
  try {
    const position = String(Math.max(0, Math.round(window.scrollY)));
    sessionStorage.setItem(pageScrollKey, position);
    localStorage.setItem(pageScrollKey, position);
    document.cookie = `${pageScrollCookie}=${position}; Path=/; Max-Age=604800; SameSite=Lax`;
  } catch (_) {
    // The page remains usable when browser storage is unavailable.
  }
}

function restorePageScrollPosition() {
  try {
    const cookieValue = document.cookie
      .split("; ")
      .find((item) => item.startsWith(`${pageScrollCookie}=`))
      ?.split("=")[1];
    const savedPosition = Number(sessionStorage.getItem(pageScrollKey) || localStorage.getItem(pageScrollKey) || cookieValue);
    if (!Number.isFinite(savedPosition) || savedPosition <= 0) return;
    const applyPosition = () => window.scrollTo({ top: savedPosition, left: 0, behavior: "auto" });
    requestAnimationFrame(() => requestAnimationFrame(applyPosition));
    setTimeout(applyPosition, 120);
  } catch (_) {
    // The page remains usable when browser storage is unavailable.
  }
}

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

window.addEventListener("load", restorePageScrollPosition);
window.addEventListener("pageshow", restorePageScrollPosition);
window.addEventListener("pagehide", savePageScrollPosition);

let scrollSaveQueued = false;
window.addEventListener("scroll", () => {
  if (scrollSaveQueued) return;
  scrollSaveQueued = true;
  requestAnimationFrame(() => {
    savePageScrollPosition();
    scrollSaveQueued = false;
  });
}, { passive: true });

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
  const href = link.getAttribute("href") || "";
  if (href.startsWith("#") || href.startsWith("javascript:")) return;
  savePageScrollPosition();
}, { capture: true });

document.addEventListener("submit", savePageScrollPosition, { capture: true });

const textDelete = "\u0e25\u0e1a";
const textDiscount = "\u0e25\u0e14";
const textDiscountBaht = "\u0e25\u0e14\u0e1a\u0e32\u0e17";
const textDiscountPercent = "\u0e25\u0e14%";
const textPieces = "\u0e0a\u0e34\u0e49\u0e19";
const textTools = "\u0e40\u0e04\u0e23\u0e37\u0e48\u0e2d\u0e07\u0e21\u0e37\u0e2d";
const textWalkIn = "\u0e25\u0e39\u0e01\u0e04\u0e49\u0e32\u0e2b\u0e19\u0e49\u0e32\u0e23\u0e49\u0e32\u0e19";
const textNoShipping = "\u0e22\u0e31\u0e07\u0e44\u0e21\u0e48\u0e44\u0e14\u0e49\u0e43\u0e2a\u0e48\u0e02\u0e49\u0e2d\u0e21\u0e39\u0e25\u0e08\u0e31\u0e14\u0e2a\u0e48\u0e07";
const textSelectProductFirst = "\u0e01\u0e23\u0e38\u0e13\u0e32\u0e40\u0e25\u0e37\u0e2d\u0e01\u0e2a\u0e34\u0e19\u0e04\u0e49\u0e32\u0e01\u0e48\u0e2d\u0e19\u0e02\u0e32\u0e22";
const textCashNotEnough = "\u0e08\u0e33\u0e19\u0e27\u0e19\u0e40\u0e07\u0e34\u0e19\u0e17\u0e35\u0e48\u0e23\u0e31\u0e1a\u0e21\u0e32\u0e22\u0e31\u0e07\u0e44\u0e21\u0e48\u0e1e\u0e2d\u0e01\u0e31\u0e1a\u0e22\u0e2d\u0e14\u0e2a\u0e38\u0e17\u0e18\u0e34";
const textTotalDue = "\u0e22\u0e2d\u0e14\u0e17\u0e35\u0e48\u0e15\u0e49\u0e2d\u0e07\u0e0a\u0e33\u0e23\u0e30";
const textNetTotal = "\u0e22\u0e2d\u0e14\u0e2a\u0e38\u0e17\u0e18\u0e34";
const textCashReceived = "\u0e23\u0e31\u0e1a\u0e40\u0e07\u0e34\u0e19\u0e2a\u0e14\u0e08\u0e32\u0e01\u0e25\u0e39\u0e01\u0e04\u0e49\u0e32";
const textChange = "\u0e40\u0e07\u0e34\u0e19\u0e17\u0e2d\u0e19";
const textSavePrint = "\u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01\u0e41\u0e25\u0e30\u0e1e\u0e34\u0e21\u0e1e\u0e4c\u0e43\u0e1a\u0e40\u0e2a\u0e23\u0e47\u0e08";
const textCloseSale = "\u0e1b\u0e34\u0e14\u0e08\u0e1a\u0e01\u0e32\u0e23\u0e02\u0e32\u0e22";
const textSaveOrder = "\u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01\u0e2d\u0e2d\u0e40\u0e14\u0e2d\u0e23\u0e4c";
const textTransferType = "\u0e23\u0e39\u0e1b\u0e41\u0e1a\u0e1a\u0e01\u0e32\u0e23\u0e42\u0e2d\u0e19";
const textPromptPay = "QR Code \u0e1e\u0e23\u0e49\u0e2d\u0e21\u0e40\u0e1e\u0e22\u0e4c";
const textBank = "\u0e1a\u0e31\u0e0d\u0e0a\u0e35\u0e18\u0e19\u0e32\u0e04\u0e32\u0e23";
const textGateway = "Payment Gateway";
const textBankInfo = "\u0e18\u0e19\u0e32\u0e04\u0e32\u0e23: \u0e15\u0e31\u0e49\u0e07\u0e04\u0e48\u0e32\u0e20\u0e32\u0e22\u0e2b\u0e25\u0e31\u0e07<br>\u0e40\u0e25\u0e02\u0e1a\u0e31\u0e0d\u0e0a\u0e35: 000-000-0000<br>\u0e0a\u0e37\u0e48\u0e2d\u0e1a\u0e31\u0e0d\u0e0a\u0e35: Phone Shop";
const textReserveStock = "\u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01\u0e40\u0e1b\u0e47\u0e19\u0e23\u0e2d\u0e0a\u0e33\u0e23\u0e30\u0e41\u0e25\u0e30\u0e08\u0e2d\u0e07\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e44\u0e27\u0e49\u0e01\u0e48\u0e2d\u0e19";
const textGatewayInfo = "\u0e17\u0e14\u0e2a\u0e2d\u0e1a flow Gateway: \u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01\u0e0a\u0e33\u0e23\u0e30\u0e41\u0e25\u0e49\u0e27\u0e41\u0e25\u0e30\u0e15\u0e31\u0e14\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e17\u0e31\u0e19\u0e17\u0e35";
const textNotSet = "\u0e22\u0e31\u0e07\u0e44\u0e21\u0e48\u0e44\u0e14\u0e49\u0e15\u0e31\u0e49\u0e07\u0e04\u0e48\u0e32";
const checkoutTexts = {
  cash: {
    title: "\u0e23\u0e31\u0e1a\u0e40\u0e07\u0e34\u0e19\u0e2a\u0e14",
    subtitle: "\u0e01\u0e23\u0e2d\u0e01\u0e08\u0e33\u0e19\u0e27\u0e19\u0e40\u0e07\u0e34\u0e19\u0e17\u0e35\u0e48\u0e23\u0e31\u0e1a \u0e23\u0e30\u0e1a\u0e1a\u0e08\u0e30\u0e04\u0e33\u0e19\u0e27\u0e13\u0e40\u0e07\u0e34\u0e19\u0e17\u0e2d\u0e19\u0e41\u0e25\u0e30\u0e15\u0e31\u0e14\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e17\u0e31\u0e19\u0e17\u0e35",
  },
  transfer: {
    title: "\u0e22\u0e37\u0e19\u0e22\u0e31\u0e19\u0e01\u0e32\u0e23\u0e42\u0e2d\u0e19",
    subtitle: "\u0e1e\u0e23\u0e49\u0e2d\u0e21\u0e40\u0e1e\u0e22\u0e4c/\u0e1a\u0e31\u0e0d\u0e0a\u0e35\u0e18\u0e19\u0e32\u0e04\u0e32\u0e23\u0e08\u0e30\u0e08\u0e2d\u0e07\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e44\u0e27\u0e49\u0e01\u0e48\u0e2d\u0e19 \u0e2a\u0e48\u0e27\u0e19 Gateway \u0e08\u0e30\u0e22\u0e37\u0e19\u0e22\u0e31\u0e19\u0e2d\u0e31\u0e15\u0e42\u0e19\u0e21\u0e31\u0e15\u0e34",
  },
  credit: {
    title: "\u0e02\u0e32\u0e22\u0e40\u0e04\u0e23\u0e14\u0e34\u0e15",
    subtitle: "\u0e22\u0e37\u0e19\u0e22\u0e31\u0e19\u0e41\u0e25\u0e49\u0e27\u0e23\u0e30\u0e1a\u0e1a\u0e08\u0e30\u0e15\u0e31\u0e14\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e41\u0e25\u0e30\u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01\u0e40\u0e1b\u0e47\u0e19\u0e0a\u0e33\u0e23\u0e30\u0e41\u0e25\u0e49\u0e27",
  },
};

document.addEventListener("change", (event) => {
  if (event.target.matches("[data-serial-checkbox]")) {
    updateSelectedLabelCount();
    return;
  }

  if (event.target.matches("[data-label-preset]")) {
    applyLabelPreset(event.target.value);
    saveLabelSettings();
    return;
  }

  if (event.target.matches("[data-label-show-name], [data-label-show-sn]")) {
    saveLabelSettings();
    return;
  }

  if (event.target.name === "brand") {
    const form = event.target.closest("form");
    const modelSelect = form?.querySelector('select[name="model"]');
    if (!modelSelect) return;

    const brand = event.target.value;
    for (const option of modelSelect.options) {
      if (!option.dataset.brand) {
        option.hidden = false;
        continue;
      }
      option.hidden = Boolean(brand) && option.dataset.brand !== brand;
    }
    modelSelect.value = "";
    return;
  }

  if (event.target.name === "category_id") {
    updatePartTypeOptions(event.target.closest("form"));
    return;
  }

  if (event.target.matches("[data-price-type], [data-line-discount-type]")) {
    updatePosCart();
    return;
  }

  if (event.target.closest("[data-bulk-stock-form]")) {
    updateBulkTotal(event.target.closest("[data-bulk-stock-form]"));
  }
});

document.addEventListener("input", (event) => {
  if (event.target.matches("[data-shipping-raw]")) {
    fillKexFieldsFromRaw(event.target);
    return;
  }

  if (event.target.matches("[data-label-width], [data-label-height], [data-label-padding], [data-label-gap], [data-label-columns]")) {
    const preset = document.querySelector("[data-label-preset]");
    if (preset) preset.value = "custom";
    saveLabelSettings();
    return;
  }

  if (event.target.closest("[data-bulk-stock-form]")) {
    updateBulkTotal(event.target.closest("[data-bulk-stock-form]"));
    return;
  }

  if (event.target.matches("[data-product-search]")) {
    filterProductPicker(event.target);
    return;
  }

  if (event.target.matches("[data-pos-product-search]")) {
    searchPosProducts(event.target);
    return;
  }

  if (event.target.matches("[data-order-product-search]")) {
    filterOrderProductPicker(event.target);
    return;
  }

  if (event.target.matches("[data-customer-search]")) {
    filterCustomerList(event.target);
    return;
  }

  if (event.target.matches("[data-cart-quantity], [data-line-discount-value]")) {
    updatePosCart();
    return;
  }

  if (event.target.matches("[data-cash-input]")) {
    updateCashChange();
  }
});

document.addEventListener("keydown", (event) => {
  if (!event.target.matches("[data-pos-product-search]") || event.key !== "Enter") return;
  event.preventDefault();
  addScannedProduct(event.target);
});

function fillKexFieldsFromRaw(textarea) {
  const form = textarea.closest("form");
  if (!form) return;
  const raw = String(textarea.value || "").replace(/\r\n/g, "\n").trim();
  const lines = raw.split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const provinces = "กรุงเทพมหานคร|กระบี่|กาญจนบุรี|กาฬสินธุ์|กำแพงเพชร|ขอนแก่น|จันทบุรี|ฉะเชิงเทรา|ชลบุรี|ชัยนาท|ชัยภูมิ|ชุมพร|เชียงราย|เชียงใหม่|ตรัง|ตราด|ตาก|นครนายก|นครปฐม|นครพนม|นครราชสีมา|นครศรีธรรมราช|นครสวรรค์|นนทบุรี|นราธิวาส|น่าน|บึงกาฬ|บุรีรัมย์|ปทุมธานี|ประจวบคีรีขันธ์|ปราจีนบุรี|ปัตตานี|พระนครศรีอยุธยา|พะเยา|พังงา|พัทลุง|พิจิตร|พิษณุโลก|ภูเก็ต|มหาสารคาม|มุกดาหาร|แม่ฮ่องสอน|ยโสธร|ร้อยเอ็ด|ระนอง|ระยอง|ราชบุรี|ลพบุรี|ลำปาง|ลำพูน|ศรีสะเกษ|สกลนคร|สงขลา|สตูล|สมุทรปราการ|สมุทรสงคราม|สมุทรสาคร|สระบุรี|สระแก้ว|สิงห์บุรี|สุพรรณบุรี|สุราษฎร์ธานี|สุรินทร์|สุโขทัย|หนองคาย|หนองบัวลำภู|อำนาจเจริญ|อุดรธานี|อุตรดิตถ์|อุทัยธานี|อุบลราชธานี|อ่างทอง|เพชรบุรี|เพชรบูรณ์|แพร่".split("|");
  const recipientLine = lines.find((line) => /^(?:ส่งถึง|ผู้รับ|ชื่อ(?:ผู้รับ)?|เรียน)\s*[:：-]?/i.test(line));
  const recipient = recipientLine?.replace(/^(?:ส่งถึง|ผู้รับ|ชื่อ(?:ผู้รับ)?|เรียน)\s*[:：-]?\s*/i, "").trim() || "";
  const phoneMatch = raw.match(/0\d(?:[\s-]?\d){8,9}/);
  const phoneDigits = String(phoneMatch?.[0] || "").replace(/\D/g, "");
  const phone = /^0\d{9}$/.test(phoneDigits) ? `${phoneDigits.slice(0, 3)}-${phoneDigits.slice(3, 6)}-${phoneDigits.slice(6)}` : "";
  const province = provinces.sort((a, b) => b.length - a.length).find((name) => raw.includes(name)) || raw.match(/(?:จ\.|จังหวัด)\s*([^\s,]+)/)?.[1] || "";
  const postalCode = raw.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0] || "";
  const subdistrict = raw.match(/(?:ต\.|ตำบล|แขวง)\s*([^\n,]+)/i)?.[1]?.replace(/\s*(?:อ\.|อำเภอ|เขต|จ\.|จังหวัด|\d{5}).*$/i, "").trim() || "";
  const district = raw.match(/(?:อ\.|อำเภอ|เขต)\s*([^\n,]+)/i)?.[1]?.replace(province, "").replace(/\d{5}/g, "").trim() || "";
  const address = lines
    .filter((line) => line !== recipientLine)
    .filter((line) => !/ที่อยู่.*(?:จัดส่ง|ส่งสินค้า)|(?:โทร|tel|phone|มือถือ)\s*[:：]?/i.test(line) && !/0\d(?:[\s-]?\d){8,9}/.test(line))
    .map((line) => line.replace(/(?:ต\.|ตำบล|แขวง|อ\.|อำเภอ|เขต|จ\.|จังหวัด)\s*.*/i, "").replace(province, "").replace(/\b\d{5}\b/g, "").trim())
    .filter(Boolean).join(" ").replace(/\s+/g, " ");
  const location = [subdistrict, district, province, postalCode].filter(Boolean).join(", ");
  const set = (selector, value) => { const input = form.querySelector(selector); if (input && value) input.value = value; };
  set("[data-kex-recipient]", recipient);
  set("[data-kex-phone]", phone);
  set("[data-kex-address]", address);
  set("[data-kex-location]", location);
}

document.addEventListener("click", (event) => {
  const stockAdjustButton = event.target.closest("[data-stock-adjust]");
  if (stockAdjustButton) {
    event.preventDefault();
    if (document.querySelector("[data-stock-adjust-modal]")) return;
    const template = document.querySelector("[data-stock-adjust-template]");
    if (!template) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.dataset.stockAdjustModal = "";
    modal.appendChild(template.content.cloneNode(true));
    const setText = (selector, value) => {
      const element = modal.querySelector(selector);
      if (element) element.textContent = value;
    };
    const setValue = (selector, value) => {
      const element = modal.querySelector(selector);
      if (element) element.value = value;
    };
    const name = stockAdjustButton.dataset.productName || "สินค้า";
    const sku = stockAdjustButton.dataset.productSku || "-";
    setText("[data-stock-adjust-product]", `${sku} · ${name}`);
    setValue("[data-stock-adjust-product-label]", `${sku} · ${name}`);
    setValue("[data-stock-adjust-product-id]", stockAdjustButton.dataset.productId || "");
    setValue("[data-stock-adjust-cost]", stockAdjustButton.dataset.productCost || "0");
    setText("[data-stock-adjust-on-hand]", stockAdjustButton.dataset.productOnHand || "0");
    setText("[data-stock-adjust-reserved]", stockAdjustButton.dataset.productReserved || "0");
    setText("[data-stock-adjust-available]", stockAdjustButton.dataset.productAvailable || "0");
    document.body.appendChild(modal);
    modal.querySelector("[data-stock-adjust-quantity]")?.focus();
    return;
  }

  const closeStockAdjust = event.target.closest("[data-close-stock-adjust]");
  if (closeStockAdjust) {
    closeStockAdjust.closest("[data-stock-adjust-modal]")?.remove();
    return;
  }

  if (event.target.matches("[data-stock-adjust-modal]")) {
    event.target.remove();
    return;
  }

  const kexExport = event.target.closest("[data-kex-export]");
  if (kexExport) {
    event.preventDefault();
    if (document.querySelector("[data-kex-export-modal]")) return;
    const template = document.querySelector("[data-kex-export-template]");
    if (!template) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.dataset.kexExportModal = "";
    modal.appendChild(template.content.cloneNode(true));
    document.body.appendChild(modal);
    return;
  }

  const trackingNoticeButton = event.target.closest("[data-tracking-notice-order]");
  if (trackingNoticeButton) {
    if (document.querySelector("[data-tracking-notice-modal]")) return;
    const orderNo = trackingNoticeButton.dataset.trackingNoticeOrder;
    const template = [...document.querySelectorAll("[data-tracking-notice-template]")]
      .find((item) => item.dataset.orderNo === orderNo);
    if (!template) return;
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.dataset.trackingNoticeModal = "";
    modal.appendChild(template.content.cloneNode(true));
    document.body.appendChild(modal);
    return;
  }

  const closeTrackingNotice = event.target.closest("[data-close-tracking-notice]");
  if (closeTrackingNotice) {
    closeTrackingNotice.closest("[data-tracking-notice-modal]")?.remove();
    return;
  }

  const closeKexExport = event.target.closest("[data-close-kex-export]");
  if (closeKexExport) {
    closeKexExport.closest("[data-kex-export-modal]")?.remove();
    return;
  }

  const kexDownload = event.target.closest("[data-kex-download]");
  if (kexDownload) {
    const modal = kexDownload.closest("[data-kex-export-modal]");
    const exportOrders = [...(modal?.querySelectorAll("[data-kex-export-order]:checked") || [])].map((input) => input.value);
    const reprintOrders = [...(modal?.querySelectorAll("[data-kex-reprint-order]:checked") || [])].map((input) => input.value);
    const orders = [...exportOrders, ...reprintOrders];
    const status = modal?.querySelector("[data-kex-export-status]");
    if (!orders.length) {
      if (status) status.textContent = "กรุณาเลือกออเดอร์อย่างน้อย 1 รายการ";
      return;
    }
    kexDownload.disabled = true;
    if (status) status.textContent = `กำลังสร้างไฟล์ KEX สำหรับ ${orders.length} ออเดอร์...`;
    const query = new URLSearchParams();
    orders.forEach((orderNo) => query.append("order", orderNo));
    if (reprintOrders.length) query.set("reprint", "1");
    const downloadUrl = `/shipping/kex-export.xlsx?${query.toString()}`;
    window.location.assign(downloadUrl);
    return;
  }

  const facebookOpenChatButton = event.target.closest("[data-facebook-open-chat]");
  if (facebookOpenChatButton) {
    const requestId = `phone-shop-open-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const original = facebookOpenChatButton.textContent;
    facebookOpenChatButton.disabled = true;
    facebookOpenChatButton.textContent = "กำลังเปิดแชต...";
    const timeout = setTimeout(() => {
      facebookOpenChatButton.disabled = false;
      facebookOpenChatButton.textContent = original;
    }, 12000);
    const onResult = (messageEvent) => {
      const data = messageEvent.data;
      if (messageEvent.source !== window || data?.source !== "phone-shop-facebook-assistant" || data.requestId !== requestId) return;
      clearTimeout(timeout);
      window.removeEventListener("message", onResult);
      facebookOpenChatButton.disabled = false;
      if (data.ok && data.customerName && facebookOpenChatButton.dataset.orderNo) {
        fetch(`/orders/${encodeURIComponent(facebookOpenChatButton.dataset.orderNo)}/facebook-name`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ facebook_display_name: data.customerName }).toString(),
        }).then(() => {
          const label = document.querySelector("[data-order-customer-name]");
          if (label) label.textContent = data.customerName;
        }).catch(() => {});
      }
      facebookOpenChatButton.textContent = data.ok ? (data.customerName ? `ดึงชื่อ ${data.customerName} แล้ว` : "เปิดแชตแล้ว") : original;
      if (data.ok) setTimeout(() => { facebookOpenChatButton.textContent = original; }, 2500);
    };
    window.addEventListener("message", onResult);
    window.postMessage({
      source: "phone-shop-web",
      type: "OPEN_FACEBOOK_CHAT",
      requestId,
      chatUrl: facebookOpenChatButton.dataset.chatUrl || "",
    }, window.location.origin);
    return;
  }

  const facebookDraftButton = event.target.closest("[data-facebook-draft]");
  if (facebookDraftButton) {
    const chatUrl = facebookDraftButton.dataset.chatUrl || "";
    const isMobileSave = facebookDraftButton.hasAttribute("data-mobile-save")
      && window.matchMedia("(max-width: 760px)").matches;
    if (isMobileSave) {
      const saveImageUrl = new URL(facebookDraftButton.dataset.saveImageUrl || "", window.location.origin).href;
      window.location.href = saveImageUrl;
      return;
    }
    const requestId = `phone-shop-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const status = document.querySelector("[data-facebook-draft-status]");
    const original = facebookDraftButton.textContent;
    facebookDraftButton.disabled = true;
    facebookDraftButton.textContent = "กำลังเตรียมใบเสร็จ...";
    if (status) status.textContent = "กำลังเชื่อม Chrome Extension และสร้างร่าง Messenger";
    const timeout = setTimeout(() => {
      facebookDraftButton.disabled = false;
      facebookDraftButton.textContent = original;
      if (status) status.textContent = "ไม่พบ Phone Shop Facebook Assistant กรุณาติดตั้ง/เปิด Extension แล้วลองใหม่";
    }, 12000);
    const onResult = (messageEvent) => {
      const data = messageEvent.data;
      if (messageEvent.source !== window || data?.source !== "phone-shop-facebook-assistant" || data.requestId !== requestId) return;
      clearTimeout(timeout);
      window.removeEventListener("message", onResult);
      facebookDraftButton.disabled = false;
      facebookDraftButton.textContent = original;
      if (status) status.textContent = data.ok
        ? "เตรียมร่างใน Messenger แล้ว กรุณาตรวจชื่อผู้รับ ภาพ และข้อความก่อนกดส่ง"
        : `เตรียมร่างไม่สำเร็จ: ${data.error || "กรุณาลองใหม่"}`;
    };
    window.addEventListener("message", onResult);
    window.postMessage({
      source: "phone-shop-web",
      type: "PREPARE_FACEBOOK_RECEIPT",
      requestId,
      chatUrl,
      receiptUrl: new URL(facebookDraftButton.dataset.receiptUrl, window.location.origin).href,
      message: facebookDraftButton.dataset.message || "",
    }, window.location.origin);
    return;
  }

  const trackingDraftButton = event.target.closest("[data-facebook-tracking-draft]");
  if (trackingDraftButton) {
    const requestId = `phone-shop-tracking-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const original = trackingDraftButton.textContent;
    const status = trackingDraftButton.closest(".tracking-notice-item")?.querySelector("[data-facebook-tracking-status]") || document.querySelector("[data-facebook-tracking-status]");
    trackingDraftButton.disabled = true;
    trackingDraftButton.textContent = "กำลังเตรียมข้อความ...";
    if (status) status.textContent = "กำลังเปิดแชตและวางลิงก์ติดตามพัสดุ";
    const timeout = setTimeout(() => {
      trackingDraftButton.disabled = false;
      trackingDraftButton.textContent = original;
      if (status) status.textContent = "เชื่อมต่อ Messenger ไม่สำเร็จ กรุณาลองใหม่";
    }, 15000);
    const onResult = (messageEvent) => {
      const data = messageEvent.data;
      if (messageEvent.source !== window || data?.source !== "phone-shop-facebook-assistant" || data.requestId !== requestId) return;
      clearTimeout(timeout);
      window.removeEventListener("message", onResult);
      trackingDraftButton.disabled = false;
      trackingDraftButton.textContent = original;
      if (status) status.textContent = data.ok ? "วางข้อความพร้อมลิงก์ติดตามแล้ว กรุณาตรวจและกดส่งใน Messenger" : `เตรียมข้อความไม่สำเร็จ: ${data.error || "กรุณาลองใหม่"}`;
    };
    window.addEventListener("message", onResult);
    window.postMessage({
      source: "phone-shop-web",
      type: "PREPARE_FACEBOOK_MESSAGE",
      requestId,
      chatUrl: trackingDraftButton.dataset.chatUrl || "",
      message: trackingDraftButton.hasAttribute("data-message-encoded") ? decodeURIComponent(trackingDraftButton.dataset.message || "") : (trackingDraftButton.dataset.message || ""),
    }, window.location.origin);
    return;
  }

  const openChatButton = event.target.closest("[data-open-chat-and-copy]");
  if (openChatButton) {
    const chatUrl = openChatButton.dataset.chatUrl || "";
    const message = openChatButton.dataset.message || "";
    if (chatUrl) window.open(chatUrl, "_blank", "noopener,noreferrer");
    const original = openChatButton.textContent;
    const copy = navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(message)
      : Promise.reject(new Error("clipboard unavailable"));
    copy
      .catch(() => {
        const area = document.createElement("textarea");
        area.value = message;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      })
      .finally(() => {
        openChatButton.textContent = "เปิดแชตแล้ว · วางข้อความได้เลย";
        setTimeout(() => { openChatButton.textContent = original; }, 2500);
      });
    return;
  }

  const copyMessageButton = event.target.closest("[data-copy-message]");
  if (copyMessageButton) {
    const message = copyMessageButton.dataset.copyMessage || "";
    const original = copyMessageButton.textContent;
    const copy = navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(message)
      : Promise.reject(new Error("clipboard unavailable"));
    copy
      .catch(() => {
        const area = document.createElement("textarea");
        area.value = message;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      })
      .finally(() => {
        copyMessageButton.textContent = "คัดลอกแล้ว";
        setTimeout(() => { copyMessageButton.textContent = original; }, 1800);
      });
    return;
  }

  const menuButton = event.target.closest("[data-mobile-menu-button]");
  if (menuButton) {
    const nav = document.querySelector("[data-main-nav]");
    const isOpen = nav?.classList.toggle("mobile-open") || false;
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "ปิดเมนู" : "เปิดเมนู");
    return;
  }

  if (event.target.closest("[data-main-nav] a")) {
    document.querySelector("[data-main-nav]")?.classList.remove("mobile-open");
    document.querySelector("[data-mobile-menu-button]")?.setAttribute("aria-expanded", "false");
    return;
  }

  if (event.target.matches("[data-serial-checkbox]")) {
    updateSelectedLabelCount();
    return;
  }

  const selectionButton = event.target.closest("[data-select-labels]");
  if (selectionButton) {
    selectSerialLabels(selectionButton.dataset.selectLabels);
    return;
  }

  if (event.target.closest("[data-open-label-settings]")) {
    const modal = document.querySelector("[data-label-settings-modal]");
    if (!modal) return;
    modal.hidden = false;
    modal.querySelector("[data-label-preset]")?.focus();
    return;
  }

  if (event.target.closest("[data-apply-printer-profile]")) {
    applyPrinterProfile4B2054A();
    return;
  }

  if (event.target.closest("[data-apply-imac-printer-profile]")) {
    applyPrinterProfileIMac();
    return;
  }

  if (
    event.target.closest("[data-close-label-settings]")
    || event.target.matches("[data-label-settings-modal]")
  ) {
    const modal = document.querySelector("[data-label-settings-modal]");
    if (modal) modal.hidden = true;
    return;
  }

  if (event.target.closest("[data-print-labels]")) {
    printSelectedSerialLabels();
    return;
  }

  const openPicker = event.target.closest("[data-open-product-picker]");
  if (openPicker) {
    const picker = document.querySelector("[data-product-picker]");
    if (!picker) return;
    picker.hidden = false;
    refreshPickerPrices();
    const search = picker.querySelector("[data-product-search]");
    if (search) {
      search.value = "";
      filterProductPicker(search);
      search.focus();
    }
    return;
  }

  const openOrderPicker = event.target.closest("[data-open-order-product-picker]");
  if (openOrderPicker) {
    const picker = document.querySelector("[data-order-product-picker]");
    if (!picker) return;
    picker.hidden = false;
    const search = picker.querySelector("[data-order-product-search]");
    if (search) {
      search.value = "";
      filterOrderProductPicker(search);
      search.focus();
    }
    return;
  }

  if (event.target.closest("[data-close-order-product-picker]") || event.target.matches("[data-order-product-picker]")) {
    closeOrderProductPicker();
    return;
  }

  const orderProductButton = event.target.closest("[data-order-pick-product]");
  if (orderProductButton) {
    const form = document.querySelector("[data-order-add-product-form]");
    if (form) {
      form.querySelector("[data-order-product-id]").value = orderProductButton.dataset.productId;
      form.querySelector("[data-order-product-label]").textContent = orderProductButton.dataset.productLabel;
      form.hidden = false;
      form.querySelector('input[name="quantity"]')?.focus();
    }
    closeOrderProductPicker();
    return;
  }

  if (event.target.closest("[data-cancel-order-product]")) {
    const form = document.querySelector("[data-order-add-product-form]");
    if (form) { form.hidden = true; form.reset(); }
    return;
  }

  if (event.target.closest("[data-close-product-picker]")) {
    closeProductPicker();
    return;
  }

  if (event.target.matches("[data-product-picker]")) {
    closeProductPicker();
    return;
  }

  const productButton = event.target.closest("[data-pick-product]");
  if (productButton) {
    addProductToCart(productButton);
    closeProductPicker();
    return;
  }

  const openCustomer = event.target.closest("[data-open-customer-modal]");
  if (openCustomer) {
    const modal = document.querySelector("[data-customer-modal]");
    if (!modal) return;
    modal.hidden = false;
    modal.querySelector("[data-customer-search]")?.focus();
    return;
  }

  if (event.target.closest("[data-close-customer-modal]")) {
    closeCustomerModal();
    return;
  }

  if (event.target.matches("[data-customer-modal]")) {
    closeCustomerModal();
    return;
  }

  if (event.target.closest("[data-close-checkout-modal]")) {
    closeCheckoutModal();
    return;
  }

  if (event.target.matches("[data-checkout-modal]")) {
    closeCheckoutModal();
    return;
  }

  const submitCheckout = event.target.closest("[data-submit-checkout]");
  if (submitCheckout) {
    submitPosCheckout(submitCheckout.dataset.print === "1");
    return;
  }

  const customerButton = event.target.closest("[data-select-customer]");
  if (customerButton) {
    fillCustomerForm(customerButton.dataset);
    return;
  }

  if (event.target.closest("[data-apply-customer]")) {
    updateCustomerSummary();
    closeCustomerModal();
    return;
  }

  const removeCartLine = event.target.closest("[data-remove-cart-line]");
  if (removeCartLine) {
    removeCartLine.closest("[data-cart-line]")?.remove();
    updatePosCart();
    return;
  }

  const addButton = event.target.closest("[data-add-bulk-row]");
  if (addButton) {
    const form = addButton.closest("[data-bulk-stock-form]");
    const rows = form?.querySelector(".bulk-rows");
    const template = form?.querySelector("#bulk-row-template");
    if (!rows || !template) return;
    rows.insertAdjacentHTML("beforeend", template.innerHTML);
    updateBulkTotal(form);
    return;
  }

  const removeButton = event.target.closest(".remove-bulk-row");
  if (removeButton) {
    const form = removeButton.closest("[data-bulk-stock-form]");
    const row = removeButton.closest(".bulk-row");
    if (form?.querySelectorAll(".bulk-row").length > 1) {
      row?.remove();
    } else {
      row?.querySelectorAll("input").forEach((input) => {
        input.value = input.name === "quantity" ? "1" : "0";
      });
      const select = row?.querySelector("select");
      if (select) select.value = "";
    }
    updateBulkTotal(form);
  }
});

document.addEventListener("submit", (event) => {
  const orderAddForm = event.target.closest("[data-order-add-product-form]");
  if (orderAddForm && !orderAddForm.querySelector("[data-order-product-id]")?.value) {
    event.preventDefault();
    orderAddForm.querySelector("[data-open-order-product-picker]")?.click();
    return;
  }
  const form = event.target.closest("[data-pos-form]");
  if (!form) return;
  updatePosCart();
  if (!form.querySelector("[data-cart-line]")) {
    event.preventDefault();
    form.querySelector("[data-open-product-picker]")?.click();
    return;
  }
  if (form.dataset.readySubmit === "1") return;
  const isFacebookOnline = form.querySelector("[data-sales-channel]")?.value === "online"
    && form.querySelector("[data-online-channel]")?.value === "facebook";
  const displayNameInput = form.querySelector("[data-facebook-display-name]");
  const chatUrl = form.querySelector('input[name="facebook_chat_url"]')?.value || "";
  if (isFacebookOnline && !displayNameInput?.value && !form.dataset.facebookNameAttempted) {
    event.preventDefault();
    form.dataset.facebookNameAttempted = "1";
    setPosLoading(form, "กำลังดึงชื่อลูกค้าจาก Facebook...");
    requestFacebookCustomerName(chatUrl).then((name) => {
      if (displayNameInput && name) {
        displayNameInput.value = name;
        displayNameInput.setCustomValidity("");
      }
      if (!name) {
        clearPosLoading(form);
        displayNameInput?.setCustomValidity("ดึงชื่อจาก Facebook ไม่สำเร็จ กรุณากรอกชื่อก่อนออกบิล");
        displayNameInput?.reportValidity();
        displayNameInput?.focus();
        return;
      }
      clearPosLoading(form);
      openCheckoutModal();
    });
    return;
  }
  event.preventDefault();
  openCheckoutModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    const labelSettings = document.querySelector("[data-label-settings-modal]");
    if (labelSettings && !labelSettings.hidden) {
      labelSettings.hidden = true;
      document.querySelector("[data-open-label-settings]")?.focus();
    }
    closeProductPicker();
    closeOrderProductPicker();
    closeCustomerModal();
    closeCheckoutModal();
  }
});

document.addEventListener("change", (event) => {
  if (event.target.matches("[data-kex-import-file]")) {
    const form = event.target.closest("[data-kex-import-form]");
    const file = event.target.files?.[0];
    const submit = form?.querySelector("[data-kex-import-submit]");
    if (!form || !file) { if (submit) submit.disabled = true; return; }
    const reader = new FileReader();
    reader.onload = () => {
      form.querySelector("[data-kex-import-base64]").value = String(reader.result || "").split(",")[1] || "";
      submit.disabled = !form.querySelector("[data-kex-import-base64]").value;
    };
    reader.readAsDataURL(file);
    return;
  }
  if (event.target.matches("[data-sales-channel]")) {
    const posForm = event.target.closest("[data-pos-form]");
    const paymentMethod = posForm?.querySelector("[data-payment-method]");
    const onlineField = posForm?.querySelector("[data-online-channel-field]");
    const facebookFields = posForm?.querySelectorAll("[data-facebook-contact-fields]") || [];
    const facebookRequiredFields = posForm?.querySelectorAll("[data-facebook-required]") || [];
    const isFacebook = event.target.value === "online"
      && (posForm?.querySelector("[data-online-channel]")?.value || "facebook") === "facebook";
    if (onlineField) onlineField.hidden = event.target.value !== "online";
    facebookFields.forEach((field) => { field.hidden = !isFacebook; });
    facebookRequiredFields.forEach((field) => { field.required = isFacebook; });
    if (event.target.value === "online" && paymentMethod) {
      paymentMethod.value = "transfer";
      updateCheckoutPanels();
    }
    return;
  }
  if (event.target.matches("[data-payment-method]")) {
    updateCheckoutPanels();
    return;
  }
  if (event.target.matches("[data-transfer-select]")) {
    updateTransferInfo();
  }
});

function currentPriceType() {
  return document.querySelector("[data-price-type]")?.value === "wholesale" ? "wholesale" : "retail";
}

function productPriceFromButton(button) {
  return currentPriceType() === "wholesale"
    ? Number(button.dataset.productWholesalePrice || 0)
    : Number(button.dataset.productPrice || 0);
}

function productPriceLabelFromButton(button) {
  if (currentPriceType() === "wholesale") {
    return button.dataset.productWholesalePriceLabel || thb.format(productPriceFromButton(button));
  }
  return button.dataset.productPriceLabel || thb.format(productPriceFromButton(button));
}

function addProductToCart(button) {
  const form = document.querySelector("[data-pos-form]");
  const list = form?.querySelector("[data-cart-items]");
  if (!form || !list) return;

  const id = button.dataset.productId || "";
  const existing = list.querySelector(`[data-cart-line][data-product-id="${cssEscape(id)}"]`);
  if (existing) {
    const quantity = existing.querySelector("[data-cart-quantity]");
    const max = Number(quantity.max || 999999);
    quantity.value = Math.min(max, Number(quantity.value || 0) + 1);
    updatePosCart();
    return;
  }

  const name = button.dataset.productName || "";
  const sku = button.dataset.productSku || "";
  const detail = button.dataset.productDetail || "";
  const retailPrice = Number(button.dataset.productPrice || 0);
  const wholesalePrice = Number(button.dataset.productWholesalePrice || 0);
  const available = Math.max(1, Number(button.dataset.productAvailable || 1));
  list.insertAdjacentHTML(
    "beforeend",
    `<div class="cart-line" data-cart-line data-product-id="${escapeHtml(id)}" data-retail-price="${retailPrice}" data-wholesale-price="${wholesalePrice}">
      <input type="hidden" name="product_id" value="${escapeHtml(id)}">
      <div class="cart-product">
        <strong>${escapeHtml(name)}</strong>
        <span>${escapeHtml([sku, detail].filter(Boolean).join(" / "))}</span>
      </div>
      <div class="cart-price" data-cart-unit-price>${thb.format(productPriceFromButton(button))}</div>
      <input class="cart-qty" name="quantity" type="number" min="1" max="${available}" value="1" data-cart-quantity>
      <div class="line-discount">
        <select name="line_discount_type" data-line-discount-type>
          <option value="amount">${textDiscountBaht}</option>
          <option value="percent">${textDiscountPercent}</option>
        </select>
        <input name="line_discount_value" type="number" min="0" step="0.01" value="0" data-line-discount-value>
        <span data-line-discount-label>${textDiscount} ${thb.format(0)}</span>
      </div>
      <strong class="cart-line-total" data-cart-line-total>${thb.format(productPriceFromButton(button))}</strong>
      <button type="button" class="danger" data-remove-cart-line>${textDelete}</button>
    </div>`,
  );
  updatePosCart();
}

function updatePosCart() {
  const form = document.querySelector("[data-pos-form]");
  if (!form) return;

  const type = currentPriceType();
  let subtotal = 0;
  let discountTotal = 0;
  let count = 0;
  for (const line of form.querySelectorAll("[data-cart-line]")) {
    const price = type === "wholesale" ? Number(line.dataset.wholesalePrice || 0) : Number(line.dataset.retailPrice || 0);
    const quantityInput = line.querySelector("[data-cart-quantity]");
    const max = Number(quantityInput.max || 999999);
    const quantity = Math.max(1, Math.min(max, Math.trunc(Number(quantityInput.value || 1))));
    quantityInput.value = String(quantity);
    const gross = price * quantity;
    const discountType = line.querySelector("[data-line-discount-type]")?.value === "percent" ? "percent" : "amount";
    const discountValue = Math.max(0, Number(line.querySelector("[data-line-discount-value]")?.value || 0));
    const lineDiscount = discountType === "percent"
      ? Math.min(gross, (gross * Math.min(discountValue, 100)) / 100)
      : Math.min(gross, discountValue);
    const lineTotal = Math.max(0, gross - lineDiscount);
    subtotal += gross;
    discountTotal += lineDiscount;
    count += quantity;
    line.querySelector("[data-cart-unit-price]").textContent = thb.format(price);
    line.querySelector("[data-line-discount-label]").textContent = `${textDiscount} ${thb.format(lineDiscount)}`;
    line.querySelector("[data-cart-line-total]").textContent = thb.format(lineTotal);
  }

  const total = Math.max(0, subtotal - discountTotal);
  form.querySelector("[data-pos-subtotal]").textContent = thb.format(subtotal);
  form.querySelector("[data-pos-discount-label]").textContent = thb.format(discountTotal);
  form.querySelector("[data-pos-total]").textContent = thb.format(total);
  form.dataset.posTotal = String(total);
  form.querySelector("[data-cart-count]").textContent = `${count} ${textPieces}`;
  form.querySelector(".cart-empty")?.toggleAttribute("hidden", count > 0);
  refreshPickerPrices();
}

function refreshPickerPrices() {
  for (const item of document.querySelectorAll("[data-pick-product]")) {
    const priceText = item.querySelector("[data-picker-price]");
    if (priceText) priceText.textContent = productPriceLabelFromButton(item);
  }
}

function closeProductPicker() {
  const picker = document.querySelector("[data-product-picker]");
  if (picker) picker.hidden = true;
}

function closeOrderProductPicker() {
  const picker = document.querySelector("[data-order-product-picker]");
  if (picker) picker.hidden = true;
}

function filterOrderProductPicker(input) {
  const query = input.value.trim().toLowerCase();
  const picker = input.closest("[data-order-product-picker]");
  for (const item of picker?.querySelectorAll("[data-order-pick-product]") || []) {
    item.hidden = Boolean(query) && !item.dataset.search.includes(query);
  }
}

function closeCustomerModal() {
  const modal = document.querySelector("[data-customer-modal]");
  if (modal) modal.hidden = true;
}

function closeCheckoutModal() {
  const modal = document.querySelector("[data-checkout-modal]");
  if (modal) {
    modal.hidden = true;
    const content = modal.querySelector("[data-checkout-content]");
    if (content) content.innerHTML = "";
  }
}

function openCheckoutModal() {
  const form = document.querySelector("[data-pos-form]");
  if (!form?.querySelector("[data-cart-line]")) {
    window.alert(textSelectProductFirst);
    return;
  }
  const modal = document.querySelector("[data-checkout-modal]");
  if (!modal) return;
  updateCheckoutPanels();
  modal.hidden = false;
}

function updateCheckoutPanels() {
  const form = document.querySelector("[data-pos-form]");
  const modal = document.querySelector("[data-checkout-modal]");
  if (!form || !modal) return;
  const total = Number(form.dataset.posTotal || 0);
  const method = form.querySelector("[data-payment-method]")?.value || "cash";
  modal.querySelector("#checkout-modal-title").textContent = checkoutTexts[method]?.title || checkoutTexts.cash.title;
  modal.querySelector("[data-checkout-subtitle]").textContent = checkoutTexts[method]?.subtitle || checkoutTexts.cash.subtitle;
  const content = modal.querySelector("[data-checkout-content]");
  if (!content) return;
  if (method === "cash") {
    content.innerHTML = cashCheckoutHtml(total);
  } else if (method === "transfer") {
    content.innerHTML = transferCheckoutHtml(total);
    updateTransferInfo();
  } else {
    content.innerHTML = creditCheckoutHtml(total);
  }
  updateCashChange();
}

function cashCheckoutHtml(total) {
  return `<div class="checkout-panel">
    <div class="payment-info"><strong>\u0e40\u0e07\u0e34\u0e19\u0e2a\u0e14</strong><span>\u0e23\u0e31\u0e1a\u0e40\u0e07\u0e34\u0e19\u0e08\u0e32\u0e01\u0e25\u0e39\u0e01\u0e04\u0e49\u0e32\u0e41\u0e25\u0e49\u0e27\u0e23\u0e30\u0e1a\u0e1a\u0e08\u0e30\u0e15\u0e31\u0e14\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e17\u0e31\u0e19\u0e17\u0e35</span></div>
    <div class="checkout-total"><span>${textNetTotal}</span><strong>${thb.format(total)}</strong></div>
    <div><label>${textCashReceived}</label><input type="number" min="0" step="0.01" data-cash-input></div>
    <div class="checkout-total"><span>${textChange}</span><strong data-change-label>${thb.format(0)}</strong></div>
    <div class="actions">
      <button type="button" data-submit-checkout data-print="1">${textSavePrint}</button>
      <button type="button" class="secondary" data-submit-checkout data-print="0">${textCloseSale}</button>
    </div>
  </div>`;
}

function transferCheckoutHtml(total) {
  return `<div class="checkout-panel">
    <div class="checkout-total"><span>${textTotalDue}</span><strong>${thb.format(total)}</strong></div>
    <div><label>${textTransferType}</label><select data-transfer-select><option value="promptpay">${textPromptPay}</option><option value="bank">${textBank}</option><option value="gateway">${textGateway}</option></select></div>
    <div class="payment-info" data-transfer-info></div>
    <div class="actions">
      <button type="button" data-submit-checkout data-print="1">บันทึกและพิมพ์ใบแจ้งชำระ</button>
      <button type="button" class="secondary" data-submit-checkout data-print="0">บันทึกแล้วไปยืนยันโอน</button>
    </div>
  </div>`;
}

function creditCheckoutHtml(total) {
  return `<div class="checkout-panel">
    <div class="payment-info"><strong>\u0e40\u0e04\u0e23\u0e14\u0e34\u0e15</strong><span>\u0e22\u0e37\u0e19\u0e22\u0e31\u0e19\u0e41\u0e25\u0e49\u0e27\u0e23\u0e30\u0e1a\u0e1a\u0e08\u0e30\u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01\u0e0a\u0e33\u0e23\u0e30\u0e41\u0e25\u0e49\u0e27\u0e41\u0e25\u0e30\u0e15\u0e31\u0e14\u0e2a\u0e15\u0e4a\u0e2d\u0e01\u0e17\u0e31\u0e19\u0e17\u0e35</span></div>
    <div class="checkout-total"><span>${textNetTotal}</span><strong>${thb.format(total)}</strong></div>
    <div class="actions">
      <button type="button" data-submit-checkout data-print="1">${textSavePrint}</button>
      <button type="button" class="secondary" data-submit-checkout data-print="0">${textCloseSale}</button>
    </div>
  </div>`;
}

function updateTransferInfo() {
  const modal = document.querySelector("[data-checkout-modal]");
  const form = document.querySelector("[data-pos-form]");
  if (!modal) return;
  const transferType = modal.querySelector("[data-transfer-select]")?.value || "promptpay";
  const info = modal.querySelector("[data-transfer-info]");
  if (!info) return;
  if (transferType === "bank") {
    const bankName = form?.dataset.bankName || textNotSet;
    const accountNo = form?.dataset.bankAccountNo || textNotSet;
    const accountName = form?.dataset.bankAccountName || textNotSet;
    info.innerHTML = `<strong>${textBank}</strong><span>\u0e18\u0e19\u0e32\u0e04\u0e32\u0e23: ${escapeHtml(bankName)}<br>\u0e40\u0e25\u0e02\u0e1a\u0e31\u0e0d\u0e0a\u0e35: ${escapeHtml(accountNo)}<br>\u0e0a\u0e37\u0e48\u0e2d\u0e1a\u0e31\u0e0d\u0e0a\u0e35: ${escapeHtml(accountName)}</span><span>${textReserveStock}</span>`;
  } else if (transferType === "gateway") {
    info.innerHTML = `<strong>${textGateway}</strong><span>${textGatewayInfo}</span>`;
  } else {
    const promptpay = form?.dataset.promptpayId || textNotSet;
    info.innerHTML = `<strong>${textPromptPay}</strong><span>\u0e1e\u0e23\u0e49\u0e2d\u0e21\u0e40\u0e1e\u0e22\u0e4c: ${escapeHtml(promptpay)}</span><span>${textReserveStock}</span>`;
  }
}

function updateCashChange() {
  const form = document.querySelector("[data-pos-form]");
  const modal = document.querySelector("[data-checkout-modal]");
  if (!form || !modal) return;
  const changeLabel = modal.querySelector("[data-change-label]");
  if (!changeLabel) return;
  const total = Number(form.dataset.posTotal || 0);
  const received = Number(modal.querySelector("[data-cash-input]")?.value || 0);
  changeLabel.textContent = thb.format(Math.max(0, received - total));
}

function requestFacebookCustomerName(chatUrl) {
  return new Promise((resolve) => {
    if (!chatUrl) { resolve(""); return; }
    const requestId = `phone-shop-name-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const onResult = (messageEvent) => {
      const data = messageEvent.data;
      if (messageEvent.source !== window || data?.source !== "phone-shop-facebook-assistant" || data.requestId !== requestId) return;
      clearTimeout(timeout);
      window.removeEventListener("message", onResult);
      resolve(data.ok ? String(data.customerName || "").trim() : "");
    };
    const timeout = setTimeout(() => {
      window.removeEventListener("message", onResult);
      resolve("");
    }, 12000);
    window.addEventListener("message", onResult);
    window.postMessage({ source: "phone-shop-web", type: "FETCH_FACEBOOK_NAME", requestId, chatUrl }, window.location.origin);
  });
}

function setPosLoading(form, message) {
  const loading = form?.querySelector("[data-pos-loading]");
  if (!loading) return;
  loading.querySelector("[data-pos-loading-text]").textContent = message;
  loading.hidden = false;
  form.setAttribute("aria-busy", "true");
}

function clearPosLoading(form) {
  const loading = form?.querySelector("[data-pos-loading]");
  if (loading) loading.hidden = true;
  form?.removeAttribute("aria-busy");
}

function submitPosCheckout(printAfter) {
  const form = document.querySelector("[data-pos-form]");
  const modal = document.querySelector("[data-checkout-modal]");
  if (!form || !modal) return;
  const method = form.querySelector("[data-payment-method]")?.value || "cash";
  const total = Number(form.dataset.posTotal || 0);
  const cashReceived = Number(modal.querySelector("[data-cash-input]")?.value || 0);
  if (method === "cash" && cashReceived < total) {
    window.alert(textCashNotEnough);
    return;
  }
  form.querySelector("[data-cash-received]").value = method === "cash" ? String(cashReceived) : "";
  form.querySelector("[data-transfer-method]").value = method === "transfer" ? (modal.querySelector("[data-transfer-select]")?.value || "promptpay") : "";
  form.querySelector("[data-print-after]").value = printAfter ? "1" : "0";
  setPosLoading(form, "กำลังบันทึกออเดอร์และตัดสต๊อก...");
  form.dataset.readySubmit = "1";
  form.requestSubmit();
}

function filterProductPicker(input) {
  const query = input.value.trim().toLowerCase();
  const picker = input.closest("[data-product-picker]");
  for (const item of picker?.querySelectorAll("[data-pick-product]") || []) {
    item.hidden = Boolean(query) && !item.dataset.search.includes(query);
  }
}

function productMatchesQuery(button, query) {
  const normalized = String(query || "").trim().toLowerCase();
  return Boolean(normalized) && String(button.dataset.search || "").includes(normalized);
}

function searchPosProducts(input) {
  const query = input.value.trim();
  const picker = document.querySelector("[data-product-picker]");
  const pickerSearch = picker?.querySelector("[data-product-search]");
  const status = input.closest("[data-pos-product-search-group]")?.querySelector("[data-pos-product-search-status]");
  if (!picker || !pickerSearch) return;

  pickerSearch.value = query;
  filterProductPicker(pickerSearch);
  const matches = [...picker.querySelectorAll("[data-pick-product]")].filter((item) => !item.disabled && !item.hidden);
  if (!query) {
    picker.hidden = true;
    if (status) status.textContent = "พิมพ์เพื่อค้นหา หรือยิงบาร์โค้ดแล้วกด Enter";
    return;
  }
  picker.hidden = false;
  if (status) {
    status.textContent = matches.length
      ? `พบ ${matches.length} รายการ — กด Enter เพื่อเพิ่มรายการที่ตรงกัน`
      : "ไม่พบสินค้า กรุณาตรวจ SKU หรือบาร์โค้ด";
  }
}

function addScannedProduct(input) {
  const query = input.value.trim().toLowerCase();
  const picker = document.querySelector("[data-product-picker]");
  const status = input.closest("[data-pos-product-search-group]")?.querySelector("[data-pos-product-search-status]");
  if (!query || !picker) return false;
  const available = [...picker.querySelectorAll("[data-pick-product]")].filter((item) => !item.disabled);
  const exactSku = available.filter((item) => String(item.dataset.productSku || "").trim().toLowerCase() === query);
  const matches = available.filter((item) => productMatchesQuery(item, query));
  const product = exactSku.length === 1 ? exactSku[0] : matches.length === 1 ? matches[0] : null;
  if (!product) {
    if (status) status.textContent = matches.length > 1 ? "พบหลายรายการ กรุณาเลือกสินค้าจากรายการด้านล่าง" : "ไม่พบสินค้าจากบาร์โค้ดนี้";
    return false;
  }
  addProductToCart(product);
  closeProductPicker();
  input.value = "";
  if (status) status.textContent = `เพิ่ม ${product.dataset.productName || "สินค้า"} ลงตะกร้าแล้ว — พร้อมสแกนรายการถัดไป`;
  input.focus();
  return true;
}

function fillCustomerForm(customer) {
  const form = document.querySelector("[data-pos-form]");
  if (!form) return;
  form.querySelector("[data-customer-id]").value = customer.customerId || "";
  form.querySelector("[data-customer-name]").value = customer.customerName || textWalkIn;
  form.querySelector("[data-customer-phone]").value = customer.customerPhone || "";
  form.querySelector("[data-customer-line]").value = customer.customerLine || "";
  const address = form.querySelector("[data-customer-address]");
  if (address) address.value = customer.customerAddress || "";
  form.querySelector("[data-customer-tax]").value = customer.customerTax || "";
  updateCustomerSummary();
}

function updateCustomerSummary() {
  const form = document.querySelector("[data-pos-form]");
  if (!form) return;
  const name = form.querySelector("[data-customer-name]")?.value.trim() || textWalkIn;
  const phone = form.querySelector("[data-customer-phone]")?.value.trim();
  const address = form.querySelector("[data-customer-address]")?.value.trim();
  form.querySelector("[data-customer-summary-name]").textContent = name;
  form.querySelector("[data-customer-summary-detail]").textContent = [phone, address].filter(Boolean).join(" / ") || textNoShipping;
}

function filterCustomerList(input) {
  const query = input.value.trim().toLowerCase();
  const modal = input.closest("[data-customer-modal]");
  for (const item of modal?.querySelectorAll("[data-select-customer]") || []) {
    item.hidden = Boolean(query) && !item.dataset.search.includes(query);
  }
}

function updatePartTypeOptions(form) {
  const categorySelect = form?.querySelector('select[name="category_id"]');
  const partTypeSelect = form?.querySelector('select[name="part_type"]');
  if (!categorySelect || !partTypeSelect) return;

  const selectedCategory = categorySelect.selectedOptions[0]?.dataset.name || "";
  for (const option of partTypeSelect.options) {
    if (!option.dataset.category) {
      option.hidden = false;
      continue;
    }
    option.hidden = option.dataset.category !== selectedCategory;
  }
  partTypeSelect.disabled = selectedCategory === textTools;
  if (partTypeSelect.disabled || partTypeSelect.selectedOptions[0]?.hidden) {
    partTypeSelect.value = "";
  }
}

function updateBulkTotal(form) {
  if (!form) return;
  let total = 0;
  for (const row of form.querySelectorAll(".bulk-row")) {
    const quantity = Number(row.querySelector('input[name="quantity"]')?.value || 0);
    const cost = Number(row.querySelector('input[name="unit_cost"]')?.value || 0);
    total += quantity * cost;
  }
  const target = form.querySelector("[data-bulk-total]");
  if (target) {
    target.textContent = thb.format(total);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function cssEscape(value) {
  if (window.CSS?.escape) return CSS.escape(value);
  return String(value).replaceAll('"', '\\"');
}

function labelControl(selector, fallback) {
  const value = Number(document.querySelector(selector)?.value);
  return Number.isFinite(value) ? value : fallback;
}

function applyLabelPreset(preset) {
  const sizes = { "30x20": [30, 20], "40x30": [40, 30], "50x30": [50, 30], "60x40": [60, 40], "80x50": [80, 50] };
  if (!sizes[preset]) return;
  const [width, height] = sizes[preset];
  document.querySelector("[data-label-width]").value = width;
  document.querySelector("[data-label-height]").value = height;
}

function applyPrinterProfile4B2054A() {
  applyLabelPrinterProfile("4barcode", "ใช้ค่ามาตรฐาน 4B-2054A แล้ว");
}

function applyPrinterProfileIMac() {
  applyLabelPrinterProfile("imac", "ใช้ preset iMac แล้ว · ใน macOS เลือก Paper Size “TK 30x20” และ Scale 100%");
}

function applyLabelPrinterProfile(printerProfile, statusMessage) {
  const designer = document.querySelector("[data-label-designer]");
  if (!designer) return;
  const values = [
    ["[data-label-preset]", "30x20"],
    ["[data-label-width]", "30"],
    ["[data-label-height]", "20"],
    ["[data-label-padding]", "2"],
    ["[data-label-gap]", "0"],
    ["[data-label-columns]", "1"],
  ];
  for (const [selector, value] of values) {
    const input = designer.querySelector(selector);
    if (input) input.value = value;
  }
  const showName = designer.querySelector("[data-label-show-name]");
  const showSn = designer.querySelector("[data-label-show-sn]");
  const profile = designer.querySelector("[data-label-printer-profile]");
  if (showName) showName.checked = true;
  if (showSn) showSn.checked = true;
  if (profile) profile.value = printerProfile;
  saveLabelSettings();
  const status = designer.querySelector("[data-label-profile-status]");
  if (status) status.textContent = statusMessage;
}

function saveLabelSettings() {
  const designer = document.querySelector("[data-label-designer]");
  if (!designer) return;
  const settings = {
    preset: designer.querySelector("[data-label-preset]")?.value,
    width: designer.querySelector("[data-label-width]")?.value,
    height: designer.querySelector("[data-label-height]")?.value,
    padding: designer.querySelector("[data-label-padding]")?.value,
    gap: designer.querySelector("[data-label-gap]")?.value,
    columns: designer.querySelector("[data-label-columns]")?.value,
    showName: designer.querySelector("[data-label-show-name]")?.checked,
    showSn: designer.querySelector("[data-label-show-sn]")?.checked,
    printerProfile: designer.querySelector("[data-label-printer-profile]")?.value,
  };
  window.localStorage.setItem("phoneShopLabelSettingsV3", JSON.stringify(settings));
}

function loadLabelSettings() {
  const designer = document.querySelector("[data-label-designer]");
  if (!designer) return;
  try {
    const settings = JSON.parse(window.localStorage.getItem("phoneShopLabelSettingsV3") || "null");
    if (!settings) return;
    const fields = [
      ["[data-label-preset]", settings.preset], ["[data-label-width]", settings.width],
      ["[data-label-height]", settings.height], ["[data-label-padding]", settings.padding],
      ["[data-label-gap]", settings.gap], ["[data-label-columns]", settings.columns],
      ["[data-label-printer-profile]", settings.printerProfile],
    ];
    for (const [selector, value] of fields) {
      const input = designer.querySelector(selector);
      if (input && value !== undefined) input.value = value;
    }
    designer.querySelector("[data-label-show-name]").checked = settings.showName !== false;
    designer.querySelector("[data-label-show-sn]").checked = settings.showSn !== false;
  } catch {
    window.localStorage.removeItem("phoneShopLabelSettingsV3");
  }
}

function selectedSerialCodes() {
  return new Set(
    [...document.querySelectorAll("[data-serial-checkbox]:checked")].map((checkbox) => checkbox.dataset.serialCheckbox),
  );
}

function updateSelectedLabelCount() {
  const target = document.querySelector("[data-selected-label-count]");
  if (target) target.textContent = selectedSerialCodes().size;
}

function selectSerialLabels(mode) {
  for (const checkbox of document.querySelectorAll("[data-serial-checkbox]")) {
    const label = document.querySelector(`[data-serial-label="${cssEscape(checkbox.dataset.serialCheckbox)}"]`);
    checkbox.checked = mode === "all" || (mode === "available" && label?.dataset.serialStatus === "available");
  }
  updateSelectedLabelCount();
}

async function rasterizeSerialBarcodes(labels) {
  await Promise.all([...labels].map(async (label) => {
    const barcode = label.querySelector("svg.serial-barcode");
    if (!barcode || barcode.dataset.rasterized) return;
    const xml = new XMLSerializer().serializeToString(barcode);
    const source = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = source;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 180;
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const raster = document.createElement("img");
      raster.className = "serial-barcode";
      raster.alt = barcode.getAttribute("aria-label") || "บาร์โค้ด";
      raster.dataset.rasterized = "1";
      raster.src = canvas.toDataURL("image/png");
      barcode.replaceWith(raster);
    } finally {
      URL.revokeObjectURL(source);
    }
  }));
}

async function rasterizeFullSerialLabel(label, { showName, showSn }) {
  const barcodeSource = label.querySelector(".serial-barcode")?.getAttribute("src") || "";
  const productName = label.querySelector(".label-product-name")?.textContent?.trim() || "";
  const serialCode = label.querySelector(".label-serial-code")?.textContent?.trim() || "";
  const barcode = new Image();
  await new Promise((resolve, reject) => {
    barcode.onload = resolve;
    barcode.onerror = reject;
    barcode.src = barcodeSource;
  });

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  // The 4BARCODE 4B-2054A shifts the physical print origin left by about
  // 1.8 mm on 30x20 mm stock. iMac uses macOS custom paper positioning,
  // so it must retain the centred PDF without that printer-specific offset.
  const printerProfile = document.querySelector("[data-label-printer-profile]")?.value || "4barcode";
  const isImac = printerProfile === "imac";
  const horizontalCalibration = printerProfile === "4barcode" ? 72 : 0;
  const contentCenterX = canvas.width / 2 + horizontalCalibration;
  const contentWidth = isImac ? 1180 : 1080;
  const barcodeWidth = isImac ? 1200 : 1000;
  const barcodeHeight = isImac ? (showName ? 270 : 330) : 390;
  const nameOffset = isImac ? (showName ? 120 : 70) : (showName ? 138 : 90);
  const nameCenterY = isImac ? 70 : 64;
  const serialCenterY = isImac ? 465 : 682;
  const nameFontSize = isImac ? 80 : 68;
  const serialFontSize = isImac ? 88 : 76;
  // The rotated iMac raster maps its 800px feed axis to the 30mm PDF axis.
  // Keep the proven v13 artwork shifted down by 2mm (1mm above v15).
  const imacVerticalOffset = isImac ? 53 : 0;
  if (showName) {
    context.fillStyle = "#000";
    context.font = `700 ${nameFontSize}px Arial, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(productName, contentCenterX, nameCenterY + imacVerticalOffset, contentWidth);
  }
  context.drawImage(barcode, contentCenterX - barcodeWidth / 2, nameOffset + imacVerticalOffset, barcodeWidth, barcodeHeight);
  if (showSn) {
    context.fillStyle = "#000";
    context.font = `700 ${serialFontSize}px Consolas, monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(serialCode, contentCenterX, serialCenterY + imacVerticalOffset, contentWidth);
  }

  // Thermal printers produce sharper output from a true black/white image.
  // Remove anti-aliased gray pixels after drawing the complete label.
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < imageData.data.length; index += 4) {
    const luminance = (
      imageData.data[index]
      + imageData.data[index + 1]
      + imageData.data[index + 2]
    ) / 3;
    const tone = luminance < 205 ? 0 : 255;
    imageData.data[index] = tone;
    imageData.data[index + 1] = tone;
    imageData.data[index + 2] = tone;
    imageData.data[index + 3] = 255;
  }
  context.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

async function buildSerialLabelPdf(labels, { width, height, gap, columns, showName, showSn }) {
  const selectedLabels = [...labels].filter((label) => !label.classList.contains("print-excluded"));
  const pageWidth = columns * width + (columns - 1) * gap;
  const labelImages = await Promise.all(selectedLabels.map((label) => rasterizeFullSerialLabel(label, { showName, showSn })));
  const pdfDocument = await window.PDFLib.PDFDocument.create();
  const mmToPoints = (millimeters) => millimeters * 72 / 25.4;
  const pageWidthPoints = mmToPoints(pageWidth);
  const pageHeightPoints = mmToPoints(height);
  for (const imageData of labelImages) {
    const embeddedImage = await pdfDocument.embedPng(imageData);
    const page = pdfDocument.addPage([pageWidthPoints, pageHeightPoints]);
    // The raster already has the physical 30x20 landscape orientation. Draw
    // it directly so macOS receives a true 20mm page advance with no second
    // rotation that would turn the feed length into 30mm.
    page.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: pageWidthPoints,
      height: pageHeightPoints,
    });
  }
  return pdfDocument.save();
}

async function printImacSerialLabels(printWindow, labels, { width, height, showName, showSn }) {
  const selectedLabels = [...labels].filter((label) => !label.classList.contains("print-excluded"));
  const labelImages = await Promise.all(
    selectedLabels.map((label) => rasterizeFullSerialLabel(label, { showName, showSn })),
  );
  const imageMarkup = labelImages
    .map((imageData, index) => `<div class="label"><img src="${imageData}" alt="ฉลาก ${index + 1}"></div>`)
    .join("");
  printWindow.document.open();
  printWindow.document.write(`<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <title>พิมพ์ฉลาก ${width}×${height} มม.</title>
  <style>
    @page { size: ${width}mm ${height}mm; margin: 0; }
    html, body { width: ${width}mm; margin: 0; padding: 0; background: #fff; }
    .label {
      box-sizing: border-box;
      width: ${width}mm;
      height: ${height}mm;
      margin: 0;
      padding: 0;
      overflow: hidden;
      break-after: page;
      page-break-after: always;
    }
    .label:last-child { break-after: auto; page-break-after: auto; }
    .label img { display: block; width: 100%; height: 100%; margin: 0; }
  </style>
</head>
<body>${imageMarkup}</body>
</html>`);
  printWindow.document.close();
  await Promise.all([...printWindow.document.images].map((image) => (
    image.complete ? Promise.resolve() : new Promise((resolve, reject) => {
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", reject, { once: true });
    })
  )));
  printWindow.focus();
  printWindow.print();
}

async function printSelectedSerialLabels() {
  const selected = selectedSerialCodes();
  if (!selected.size) {
    window.alert("\u0e01\u0e23\u0e38\u0e13\u0e32\u0e40\u0e25\u0e37\u0e2d\u0e01 SN \u0e17\u0e35\u0e48\u0e15\u0e49\u0e2d\u0e07\u0e01\u0e32\u0e23\u0e1e\u0e34\u0e21\u0e1e\u0e4c\u0e2d\u0e22\u0e48\u0e32\u0e07\u0e19\u0e49\u0e2d\u0e22 1 \u0e23\u0e32\u0e22\u0e01\u0e32\u0e23");
    return;
  }

  // Open synchronously so Chrome allows the exact-size PDF preview.
  const printWindow = window.open("", "_blank", "popup=yes,width=900,height=700");
  if (!printWindow) {
    window.alert("เบราว์เซอร์บล็อกหน้าต่างพิมพ์ กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้ แล้วลองอีกครั้ง");
    return;
  }

  const width = Math.min(110, Math.max(20, labelControl("[data-label-width]", 60)));
  const height = Math.min(150, Math.max(15, labelControl("[data-label-height]", 40)));
  const padding = Math.min(10, Math.max(0, labelControl("[data-label-padding]", 2)));
  const gap = Math.min(10, Math.max(0, labelControl("[data-label-gap]", 0)));
  const columns = Math.min(5, Math.max(1, Math.trunc(labelControl("[data-label-columns]", 1))));
  const labels = document.querySelectorAll("[data-serial-label]");
  const showName = Boolean(document.querySelector("[data-label-show-name]")?.checked);
  const showSn = Boolean(document.querySelector("[data-label-show-sn]")?.checked);
  for (const label of labels) {
    label.classList.toggle("print-excluded", !selected.has(label.dataset.serialLabel));
    label.querySelector(".label-product-name")?.classList.toggle("label-hidden", !showName);
    label.querySelector(".label-serial-code")?.classList.toggle("label-hidden", !showSn);
  }

  await rasterizeSerialBarcodes(labels);
  try {
    const printerProfile = document.querySelector("[data-label-printer-profile]")?.value || "4barcode";
    if (printerProfile === "imac") {
      await printImacSerialLabels(printWindow, labels, { width, height, showName, showSn });
      return;
    }
    const pdfBytes = await buildSerialLabelPdf(labels, { width, height, gap, columns, showName, showSn });
    const pdfUrl = URL.createObjectURL(new Blob([pdfBytes], { type: "application/pdf" }));
    printWindow.location.replace(pdfUrl);
    window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
  } catch (error) {
    printWindow.close();
    console.error(error);
    window.alert("ไม่สามารถสร้างไฟล์ฉลากสำหรับพิมพ์ได้ กรุณาลองอีกครั้ง");
  }
}

window.addEventListener("afterprint", () => {
  document.body.classList.remove("label-printing");
  document.querySelectorAll("[data-serial-label]").forEach((label) => label.classList.remove("print-excluded"));
});

document.addEventListener("input", (event) => {
  if (event.target.matches("[data-facebook-display-name]")) event.target.setCustomValidity("");
});

document.querySelectorAll('form select[name="category_id"]').forEach((select) => {
  updatePartTypeOptions(select.closest("form"));
});

document.querySelectorAll("[data-bulk-stock-form]").forEach(updateBulkTotal);
updatePosCart();
document.querySelectorAll("[data-sales-channel]").forEach((select) => select.dispatchEvent(new Event("change", { bubbles: true })));
updateCustomerSummary();
loadLabelSettings();
updateSelectedLabelCount();
