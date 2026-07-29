const SHOP_ORIGIN = "https://shop.tkmobileservice.com";
const FACEBOOK_ORIGIN = "https://www.facebook.com";

function safeUrl(value, origin) {
  try {
    const url = new URL(value);
    return url.origin === origin ? url : null;
  } catch {
    return null;
  }
}

function waitForTab(tabId, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error("หน้าเว็บโหลดไม่สำเร็จภายในเวลาที่กำหนด"));
    }, timeoutMs);
    const listener = (updatedId, changeInfo) => {
      if (updatedId !== tabId || changeInfo.status !== "complete") return;
      clearTimeout(timeout);
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    };
    chrome.tabs.onUpdated.addListener(listener);
    chrome.tabs.get(tabId).then((tab) => {
      if (tab.status === "complete") {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }).catch(reject);
  });
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function captureReceipt(receiptUrl) {
  const tab = await chrome.tabs.create({ url: receiptUrl.href, active: true });
  try {
    await waitForTab(tab.id);
    const [{ result: metrics }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const receipt = document.querySelector(".receipt");
        const rect = receipt?.getBoundingClientRect();
        return rect ? {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          viewportWidth: window.innerWidth,
        } : null;
      },
    });
    if (!metrics) throw new Error("ไม่พบใบเสร็จในหน้าออเดอร์");

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const sourceBlob = await (await fetch(dataUrl)).blob();
    const bitmap = await createImageBitmap(sourceBlob);
    const scale = bitmap.width / metrics.viewportWidth;
    const width = Math.max(1, Math.round(metrics.width * scale));
    const height = Math.max(1, Math.min(bitmap.height, Math.round(metrics.height * scale)));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    context.drawImage(
      bitmap,
      Math.round(metrics.x * scale),
      Math.round(metrics.y * scale),
      width,
      height,
      0,
      0,
      width,
      height,
    );
    bitmap.close();
    const cropped = await canvas.convertToBlob({ type: "image/png" });
    return arrayBufferToBase64(await cropped.arrayBuffer());
  } finally {
    if (tab?.id) await chrome.tabs.remove(tab.id).catch(() => {});
  }
}

async function openMessenger(chatUrl, { focus = true } = {}) {
  const tabs = await chrome.tabs.query({ url: "https://www.facebook.com/messages/*" });
  const targetPath = chatUrl.pathname.replace(/\/$/, "");
  let tab = tabs.find((candidate) => {
    try { return new URL(candidate.url).pathname.replace(/\/$/, "") === targetPath; }
    catch { return false; }
  });
  if (tab) {
    tab = await chrome.tabs.update(tab.id, { active: focus, url: chatUrl.href });
  } else {
    tab = await chrome.tabs.create({ url: chatUrl.href, active: focus });
  }
  if (focus) await chrome.windows.update(tab.windowId, { focused: true });
  await waitForTab(tab.id);
  if (focus) {
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
  }
  return tab;
}

async function activateMessengerConversation(tabId, targetPath) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    args: [targetPath],
    func: async (expectedPath) => {
      const normalize = (value) => value.replace(/\/$/, "");
      const threadId = normalize(expectedPath).split("/").pop();
      const started = Date.now();
      let activated = false;
      while (Date.now() - started < 15000) {
        const matchingLink = [...document.querySelectorAll('a[href*="/messages/"]')].find((link) => {
          try {
            const path = normalize(new URL(link.href).pathname);
            return path === normalize(expectedPath) || path.endsWith(`/t/${threadId}`);
          } catch {
            return false;
          }
        });
        if (matchingLink && !activated) {
          matchingLink.click();
          activated = true;
          await new Promise((resolve) => setTimeout(resolve, 300));
          continue;
        }
        const composer = [...document.querySelectorAll('[contenteditable="true"][role="textbox"]')]
          .find((element) => /เขียนถึง|write to/i.test(element.getAttribute("aria-label") || ""));
        if (composer) return true;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      return false;
    },
  });
  if (!result) throw new Error("เปิดห้องสนทนาลูกค้าใน Messenger ไม่สำเร็จ");
}

async function readMessengerCustomerName(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const clean = (value) => String(value || "")
        .replace(/บัญชีที่ตรวจสอบยืนยันแล้ว/gi, "")
        .replace(/Verified account/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      const ignored = /^(?:Messenger|Facebook|แชท|Chats|การสนทนา|ค้นหา|เขียนข้อความ|เขียนถึง)$/i;
      const main = document.querySelector('[role="main"]') || document.body;
      const headings = [...main.querySelectorAll('h1, h2, [role="heading"]')]
        .map((element) => clean(element.textContent))
        .filter((value) => value && value.length <= 100 && !ignored.test(value));
      const conversationHeading = headings.find((value) => /^การสนทนากับ\s+/.test(value));
      if (conversationHeading) return conversationHeading.replace(/^การสนทนากับ\s+/, "").trim();
      const headerLink = [...main.querySelectorAll('a[href]')]
        .map((element) => clean(element.textContent))
        .find((value) => value && value.length <= 100 && !ignored.test(value));
      if (headerLink) return headerLink;
      if (headings.length) return headings[0];
      const title = clean(document.title).replace(/\s*[|·-]\s*(?:Messenger|Facebook).*$/i, "");
      return title && !ignored.test(title) ? title : "";
    },
  });
  return String(result || "").trim();
}

async function sendTextWithShiftEnter(tabId, message) {
  const lines = String(message || "").replace(/\r\n/g, "\n").split("\n");
  await chrome.debugger.attach({ tabId }, "1.3");
  try {
    for (let index = 0; index < lines.length; index += 1) {
      if (lines[index]) await chrome.debugger.sendCommand({ tabId }, "Input.insertText", { text: lines[index] });
      if (index < lines.length - 1) {
        const enter = { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers: 8 };
        await chrome.debugger.sendCommand({ tabId }, "Input.dispatchKeyEvent", enter);
        await chrome.debugger.sendCommand({ tabId }, "Input.dispatchKeyEvent", { ...enter, type: "keyUp" });
      }
    }
  } finally {
    await chrome.debugger.detach({ tabId }).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.url && !sender.url.startsWith(`${SHOP_ORIGIN}/`)) return false;
  if (!["PREPARE_FACEBOOK_RECEIPT", "PREPARE_FACEBOOK_MESSAGE", "OPEN_FACEBOOK_CHAT", "FETCH_FACEBOOK_NAME"].includes(message?.type)) return false;

  (async () => {
    const chatUrl = safeUrl(message.chatUrl, FACEBOOK_ORIGIN);
    if (!chatUrl || !chatUrl.pathname.startsWith("/messages/")) throw new Error("ลิงก์แชต Facebook ไม่ถูกต้อง");
    if (message.type === "OPEN_FACEBOOK_CHAT" || message.type === "FETCH_FACEBOOK_NAME") {
      const messengerTab = await openMessenger(chatUrl, { focus: message.type === "OPEN_FACEBOOK_CHAT" });
      await activateMessengerConversation(messengerTab.id, chatUrl.pathname);
      sendResponse({ ok: true, customerName: await readMessengerCustomerName(messengerTab.id) });
      return;
    }
    if (message.type === "PREPARE_FACEBOOK_MESSAGE") {
      const messengerTab = await openMessenger(chatUrl);
      await activateMessengerConversation(messengerTab.id, chatUrl.pathname);
      await chrome.tabs.update(messengerTab.id, { active: true });
      await chrome.windows.update(messengerTab.windowId, { focused: true });
      const response = await chrome.tabs.sendMessage(messengerTab.id, {
        type: "PHONE_SHOP_PREPARE_DRAFT",
        message: "",
      });
      if (!response?.ok) throw new Error(response?.error || "ไม่สามารถเตรียมร่างใน Messenger ได้");
      await sendTextWithShiftEnter(messengerTab.id, message.message);
      sendResponse({ ok: true });
      return;
    }
    const receiptUrl = safeUrl(message.receiptUrl, SHOP_ORIGIN);
    if (!receiptUrl || !receiptUrl.pathname.includes("/receipt")) throw new Error("ลิงก์ใบเสร็จไม่ถูกต้อง");
    const messengerTab = await openMessenger(chatUrl);
    await activateMessengerConversation(messengerTab.id, chatUrl.pathname);
    const imageBase64 = await captureReceipt(receiptUrl);
    await chrome.tabs.update(messengerTab.id, { active: true });
    await chrome.windows.update(messengerTab.windowId, { focused: true });
    const response = await chrome.tabs.sendMessage(messengerTab.id, {
      type: "PHONE_SHOP_PREPARE_DRAFT",
      imageBase64,
      filename: `receipt-${receiptUrl.pathname.split("/")[2] || "order"}.png`,
    });
    if (!response?.ok) throw new Error(response?.error || "ไม่สามารถเตรียมร่างใน Messenger ได้");
    await sendTextWithShiftEnter(messengerTab.id, message.message);
    sendResponse({ ok: true });
  })().catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});
