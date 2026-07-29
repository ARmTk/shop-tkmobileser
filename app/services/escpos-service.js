const THAI_CODE_PAGE_MIN = 20;
const THAI_CODE_PAGE_MAX = 26;

function isThaiCombiningMark(character) {
  const codePoint = character.codePointAt(0);
  return (
    (codePoint >= 0x0e31 && codePoint <= 0x0e3a) ||
    (codePoint >= 0x0e47 && codePoint <= 0x0e4e)
  );
}

function printableCharacter(character) {
  const codePoint = character.codePointAt(0);
  if (character === "\n" || character === "\r") return character;
  if (codePoint >= 0x20 && codePoint <= 0x7e) return character;
  if (codePoint >= 0x0e01 && codePoint <= 0x0e5b) return character;
  return "?";
}

export function sanitizeEscPosText(value) {
  return [...String(value ?? "").normalize("NFC")].map(printableCharacter).join("");
}

export function escPosTextWidth(value) {
  let width = 0;
  for (const character of sanitizeEscPosText(value)) {
    if (character !== "\n" && character !== "\r" && !isThaiCombiningMark(character)) width += 1;
  }
  return width;
}

export function truncateEscPosText(value, maxWidth) {
  let result = "";
  let width = 0;
  for (const character of sanitizeEscPosText(value)) {
    const characterWidth =
      character === "\n" || character === "\r" || isThaiCombiningMark(character) ? 0 : 1;
    if (width + characterWidth > maxWidth) break;
    result += character;
    width += characterWidth;
  }
  return result;
}

export function formatEscPosLine(left, right = "", width = 42) {
  const cleanRight = truncateEscPosText(right, width);
  const rightWidth = escPosTextWidth(cleanRight);
  const maxLeftWidth = Math.max(0, width - rightWidth - (rightWidth ? 1 : 0));
  const cleanLeft = truncateEscPosText(left, maxLeftWidth);
  const spaces = Math.max(0, width - escPosTextWidth(cleanLeft) - rightWidth);
  return `${cleanLeft}${" ".repeat(spaces)}${cleanRight}`;
}

export function encodeTis620(value) {
  const bytes = [];
  for (const character of sanitizeEscPosText(value)) {
    const codePoint = character.codePointAt(0);
    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint >= 0x0e01 && codePoint <= 0x0e3a) {
      bytes.push(codePoint - 0x0e01 + 0xa1);
    } else if (codePoint === 0x0e3f) {
      bytes.push(0xdf);
    } else if (codePoint >= 0x0e40 && codePoint <= 0x0e5b) {
      bytes.push(codePoint - 0x0e40 + 0xe0);
    } else {
      bytes.push(0x3f);
    }
  }
  return Buffer.from(bytes);
}

export function normalizeThaiCodePage(value, fallback = 20) {
  const codePage = Number.parseInt(String(value ?? ""), 10);
  return codePage >= THAI_CODE_PAGE_MIN && codePage <= THAI_CODE_PAGE_MAX
    ? codePage
    : fallback;
}

export function buildEscPosPayload(text, options = {}) {
  const codePage = normalizeThaiCodePage(options.codePage);
  const initialize = Buffer.from([0x1b, 0x40]);
  const selectThaiCodePage = Buffer.from([0x1b, 0x74, codePage]);
  const content = encodeTis620(text);
  const cut = Buffer.from([0x1d, 0x56, 0x42, 0x00]);
  return Buffer.concat([initialize, selectThaiCodePage, content, cut]);
}
