// Pure order calculations. Database and HTTP concerns stay in page modules.
export function lineDiscountAmount(gross, type, value) {
  const safeGross = Math.max(0, Number(gross) || 0);
  const safeValue = Math.max(0, Number(value) || 0);
  const discount = type === "percent" ? (safeGross * Math.min(safeValue, 100)) / 100 : safeValue;
  return Math.min(safeGross, discount);
}

export function shippingQuoteForPostalCode(value, remoteAreaPostalCodes, settings = {}, packagePreset = "") {
  const postalCode = String(value || "").match(/\b\d{5}\b/)?.[0] || "";
  const senderPostalCode = String(settings.sender_postal_code || "").match(/\b\d{5}\b/)?.[0] || "";
  // KEX treats the three southern border provinces as remote destinations,
  // except when the sender and receiver are in the same province.
  const borderProvincePrefix = new Set(["94", "95", "96"]);
  const destinationProvince = postalCode.slice(0, 2);
  const isSameBorderProvince = Boolean(destinationProvince) && destinationProvince === senderPostalCode.slice(0, 2);
  const isRemote = (remoteAreaPostalCodes.has(postalCode) || borderProvincePrefix.has(destinationProvince)) && !isSameBorderProvince;
  const rateKey = `shipping_rate_${packagePreset}_${isRemote ? "remote" : "standard"}`;
  const fallbackRate = isRemote ? 110 : 50;
  const configuredRate = Math.max(0, Number(settings[rateKey]));
  return {
    postalCode,
    isRemote,
    zone: isRemote ? "remote" : "standard",
    fee: postalCode && packagePreset ? (Number.isFinite(configuredRate) ? configuredRate : fallbackRate) : 0,
    label: isRemote ? "พื้นที่ห่างไกล" : "พื้นที่ปกติ",
  };
}
