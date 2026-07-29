function waitForComposer(timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    let conversationActivated = false;
    const check = () => {
      if (!conversationActivated) {
        const currentPath = location.pathname.replace(/\/$/, "");
        const matchingLink = [...document.querySelectorAll('a[href*="/messages/"]')].find((link) => {
          try { return new URL(link.href).pathname.replace(/\/$/, "") === currentPath; }
          catch { return false; }
        });
        if (matchingLink) {
          matchingLink.click();
          conversationActivated = true;
          setTimeout(check, 300);
          return;
        }
        conversationActivated = true;
      }
      // Messenger can leave the URL on the requested thread while rendering only
      // the conversation list. Activate the matching row before accepting any
      // composer; otherwise a stale/floating composer can receive the draft and
      // the customer conversation never opens.
      const composer = [...document.querySelectorAll('[contenteditable="true"][role="textbox"]')]
        .find((element) => /เขียนถึง|write to/i.test(element.getAttribute("aria-label") || ""));
      if (composer && conversationActivated) return resolve(composer);
      if (Date.now() - started >= timeoutMs) return reject(new Error("ไม่พบช่องเขียนข้อความ Messenger"));
      setTimeout(check, 300);
    };
    check();
  });
}

function base64ToFile(base64, filename) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new File([bytes], filename, { type: "image/png" });
}

function composerText(composer) {
  return String(composer.innerText || composer.textContent || "").trim();
}

function normalizedText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

async function attachImage(composer, file) {
  const transfer = new DataTransfer();
  transfer.items.add(file);
  const fileInput = [...document.querySelectorAll('input[type="file"]')]
    .find((input) => !input.disabled && (!input.accept || input.accept.includes("image") || input.accept.includes("*")));
  if (fileInput) {
    fileInput.files = transfer.files;
    fileInput.dispatchEvent(new Event("input", { bubbles: true }));
    fileInput.dispatchEvent(new Event("change", { bubbles: true }));
  } else {
    composer.dispatchEvent(new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: transfer,
    }));
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "PHONE_SHOP_PREPARE_DRAFT") return false;
  (async () => {
    const composer = await waitForComposer();
    if (composerText(composer)) throw new Error("แชตนี้มีข้อความร่างอยู่แล้ว กรุณาตรวจหรือลบร่างก่อนลองใหม่");
    if (document.querySelector('[aria-label*="ลบเอกสารแนบ"], [aria-label*="Remove attachment"]')) {
      throw new Error("แชตนี้มีไฟล์แนบรอส่งอยู่แล้ว กรุณาตรวจหรือลบก่อนลองใหม่");
    }
    if (message.imageBase64) {
      await attachImage(composer, base64ToFile(message.imageBase64, message.filename || "receipt.png"));
    }
    composer.focus();
    sendResponse({ ok: true });
  })().catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
