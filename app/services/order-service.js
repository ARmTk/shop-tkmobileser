// Pure order calculations. Database and HTTP concerns stay in page modules.
export function lineDiscountAmount(gross, type, value) {
  const safeGross = Math.max(0, Number(gross) || 0);
  const safeValue = Math.max(0, Number(value) || 0);
  const discount = type === "percent" ? (safeGross * Math.min(safeValue, 100)) / 100 : safeValue;
  return Math.min(safeGross, discount);
}

export function shippingQuoteForPostalCode(value, remoteAreaPostalCodes, settings = {}, packagePreset = "") {
  const postalCode = String(value || "").match(/\b\d{5}\b/)?.[0] || "";
  const isRemote = remoteAreaPostalCodes.has(postalCode);
  const rateKey = `shipping_rate_${packagePreset}_${isRemote ? "remote" : "standard"}`;
  const configuredRate = Number(settings[rateKey]);
  const fallbackRate = isRemote ? 110 : 50;
  return {
    postalCode,
    isRemote,
    zone: isRemote ? "remote" : "standard",
    fee: postalCode && packagePreset ? (Number.isFinite(configuredRate) && configuredRate >= 0 ? configuredRate : fallbackRate) : 0,
    label: isRemote ? "พื้นที่ห่างไกล" : "พื้นที่ปกติ",
  };
}
