import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import {
  HttpInputError,
  parseMultipartBuffer,
  parseUrlEncodedBuffer,
  readRequestBuffer,
} from "../app/core/request-body.js";

function requestFrom(chunks, headers = {}) {
  const request = Readable.from(chunks);
  request.headers = headers;
  return request;
}

test("URL-encoded parser round-trips Thai text", () => {
  const raw = Buffer.from(new URLSearchParams({
    name: "หน้าจอไอโฟน",
    note: "ทดสอบภาษาไทย ฿",
  }).toString());
  assert.deepEqual(parseUrlEncodedBuffer(raw), {
    name: "หน้าจอไอโฟน",
    note: "ทดสอบภาษาไทย ฿",
  });
});

test("URL-encoded multi parser preserves repeated fields", () => {
  assert.deepEqual(
    parseUrlEncodedBuffer(Buffer.from("item=จอ&item=แบตเตอรี่"), { multiple: true }),
    { item: ["จอ", "แบตเตอรี่"] },
  );
});

test("multipart parser preserves Thai fields, UTF-8 filenames, and binary bytes", () => {
  const boundary = "codex-boundary";
  const filename = Buffer.from("รูปสินค้า.png").toString("latin1");
  const binary = Buffer.from([0x00, 0xff, 0x2d, 0x2d, 0x41, 0x0d, 0x0a]);
  const payload = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="name"\r\n\r\nชื่อสินค้าไทย\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="product_image"; filename="${filename}"\r\nContent-Type: image/png\r\n\r\n`, "latin1"),
    binary,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const parsed = parseMultipartBuffer(payload, `multipart/form-data; boundary="${boundary}"`);
  assert.equal(parsed.name, "ชื่อสินค้าไทย");
  assert.equal(parsed.files.product_image.filename, "รูปสินค้า.png");
  assert.equal(parsed.files.product_image.contentType, "image/png");
  assert.deepEqual(parsed.files.product_image.buffer, binary);
});

test("request reader rejects oversized streamed and declared payloads", async () => {
  await assert.rejects(
    readRequestBuffer(requestFrom([Buffer.alloc(5), Buffer.alloc(6)]), 10),
    (error) => error instanceof HttpInputError && error.statusCode === 413,
  );
  await assert.rejects(
    readRequestBuffer(requestFrom([], { "content-length": "11" }), 10),
    (error) => error instanceof HttpInputError && error.statusCode === 413,
  );
});

test("parsers reject invalid UTF-8 and malformed multipart input", () => {
  assert.throws(
    () => parseUrlEncodedBuffer(Buffer.from([0xc3, 0x28])),
    (error) => error instanceof HttpInputError && error.statusCode === 400,
  );
  assert.throws(
    () => parseMultipartBuffer(Buffer.from("broken"), "multipart/form-data; boundary=x"),
    (error) => error instanceof HttpInputError && error.statusCode === 400,
  );
});
