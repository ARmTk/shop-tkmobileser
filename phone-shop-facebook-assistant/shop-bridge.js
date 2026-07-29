window.addEventListener("message", (event) => {
  const data = event.data;
  if (event.source !== window || event.origin !== window.location.origin) return;
  if (data?.source !== "phone-shop-web" || !["PREPARE_FACEBOOK_RECEIPT", "PREPARE_FACEBOOK_MESSAGE", "OPEN_FACEBOOK_CHAT", "FETCH_FACEBOOK_NAME"].includes(data.type)) return;

  chrome.runtime.sendMessage(data, (response) => {
    const error = chrome.runtime.lastError?.message;
    window.postMessage({
      source: "phone-shop-facebook-assistant",
      requestId: data.requestId,
      ok: Boolean(response?.ok) && !error,
      error: error || response?.error || "",
      customerName: response?.customerName || "",
    }, window.location.origin);
  });
});
