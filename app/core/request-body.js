const UTF8_DECODER = new TextDecoder("utf-8", { fatal: true });

export class HttpInputError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = "HttpInputError";
    this.statusCode = statusCode;
  }
}

function validLimit(value, fallback) {
  const limit = Number(value);
  return Number.isSafeInteger(limit) && limit > 0 ? limit : fallback;
}

export async function readRequestBuffer(req, maxBytes = 1024 * 1024) {
  const limit = validLimit(maxBytes, 1024 * 1024);
  const declaredLength = Number(req.headers?.["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > limit) {
    throw new HttpInputError(413, "Request body is too large");
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > limit) throw new HttpInputError(413, "Request body is too large");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks, size);
}

export function decodeUtf8(buffer, fieldName = "request body") {
  try {
    return UTF8_DECODER.decode(buffer);
  } catch {
    throw new HttpInputError(400, `Invalid UTF-8 in ${fieldName}`);
  }
}

export function parseUrlEncodedBuffer(buffer, { multiple = false } = {}) {
  const params = new URLSearchParams(decodeUtf8(buffer));
  if (!multiple) return Object.fromEntries(params.entries());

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

function multipartBoundary(contentType) {
  const match = String(contentType || "").match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  const boundary = (match?.[1] || match?.[2] || "").trim();
  if (!boundary || boundary.length > 200 || /[\r\n]/.test(boundary)) {
    throw new HttpInputError(400, "Invalid multipart boundary");
  }
  return boundary;
}

function decodeHeaderFilename(headerText) {
  const encoded = headerText.match(/filename\*=UTF-8''([^;\r\n]+)/i)?.[1];
  if (encoded !== undefined) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      throw new HttpInputError(400, "Invalid multipart filename");
    }
  }

  const raw = headerText.match(/filename="([^"]*)"/i)?.[1];
  if (raw === undefined) return undefined;
  try {
    return decodeUtf8(Buffer.from(raw, "latin1"), "multipart filename");
  } catch {
    return raw;
  }
}

export function parseMultipartBuffer(buffer, contentType) {
  const boundary = multipartBoundary(contentType);
  const firstDelimiter = Buffer.from(`--${boundary}`);
  const nextDelimiter = Buffer.from(`\r\n--${boundary}`);
  const headerSeparator = Buffer.from("\r\n\r\n");
  const result = {};
  const files = {};
  let cursor = buffer.indexOf(firstDelimiter);

  if (cursor !== 0) throw new HttpInputError(400, "Malformed multipart body");
  cursor += firstDelimiter.length;

  while (cursor < buffer.length) {
    if (buffer.subarray(cursor, cursor + 2).equals(Buffer.from("--"))) break;
    if (!buffer.subarray(cursor, cursor + 2).equals(Buffer.from("\r\n"))) {
      throw new HttpInputError(400, "Malformed multipart body");
    }
    cursor += 2;

    const headerEnd = buffer.indexOf(headerSeparator, cursor);
    if (headerEnd < 0) throw new HttpInputError(400, "Malformed multipart headers");
    const headerText = buffer.subarray(cursor, headerEnd).toString("latin1");
    const contentStart = headerEnd + headerSeparator.length;
    const contentEnd = buffer.indexOf(nextDelimiter, contentStart);
    if (contentEnd < 0) throw new HttpInputError(400, "Malformed multipart body");

    const name = headerText.match(/(?:^|;)\s*name="([^"]+)"/i)?.[1];
    if (!name) throw new HttpInputError(400, "Multipart field is missing a name");
    const filename = decodeHeaderFilename(headerText);
    const content = buffer.subarray(contentStart, contentEnd);

    if (filename !== undefined) {
      const partContentType = headerText.match(/(?:^|\r\n)content-type:\s*([^\r\n]+)/i)?.[1];
      files[name] = {
        filename,
        contentType: partContentType?.trim() || "application/octet-stream",
        buffer: Buffer.from(content),
      };
    } else {
      result[name] = decodeUtf8(content, `multipart field "${name}"`);
    }

    cursor = contentEnd + nextDelimiter.length;
  }

  result.files = files;
  return result;
}
