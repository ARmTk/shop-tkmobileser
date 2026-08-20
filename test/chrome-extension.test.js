import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createRoute } from "../app/routes/router.js";
import { makeSession } from "../app/core/shared.js";

const downloadPath = new URL(
  "../app/public/downloads/phone-shop-facebook-assistant-v1.0.25.zip",
  import.meta.url,
);

test("Chrome Extension archive is the same complete v1.0.25 package as the tracked source", async () => {
  const zip = await readFile(downloadPath);
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert.ok(zip.length > 5_000);
  for (const name of ["manifest.json", "background.js", "messenger-draft.js", "shop-bridge.js", "README.md"]) {
    assert.match(zip.toString("utf8"), new RegExp(name.replace(".", "\\.")));
  }
  assert.equal(
    createHash("sha256").update(zip).digest("hex"),
    "40c4b517f5a7e6deee1b5eb13d6ada6d8a7053b54d54d9ae76fc158eccf1cb82",
  );

  const manifest = JSON.parse(await readFile(new URL("../phone-shop-facebook-assistant/manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.version, "1.0.25");
  assert.equal(manifest.name, "Phone Shop Facebook Assistant");
});

test("Extension download stays authenticated and visible in Settings", async () => {
  const [router, settings] = await Promise.all([
    readFile(new URL("../app/routes/router.js", import.meta.url), "utf8"),
    readFile(new URL("../app/pages/settings.js", import.meta.url), "utf8"),
  ]);
  const authGate = router.indexOf("const session = readSession(req)");
  const route = router.indexOf('url.pathname === "/downloads/phone-shop-facebook-assistant-v1.0.25.zip"');
  assert.ok(authGate >= 0 && route > authGate, "download route must remain behind the session gate");
  assert.match(router, /filename="phone-shop-facebook-assistant-v1\.0\.25\.zip"/);
  assert.match(router, /"Content-Type": "application\/zip"/);
  assert.match(router, /"Cache-Control": "private, no-store"/);
  assert.match(settings, /Phone Shop Facebook Assistant/);
  assert.match(settings, /href="\/downloads\/phone-shop-facebook-assistant-v1\.0\.25\.zip" download/);
  assert.match(settings, /chrome:\/\/extensions/);
  assert.match(settings, /extension-install-steps/);
});

function requestDownload(cookie = "") {
  return new Promise((resolve, reject) => {
    const response = {
      statusCode: 0,
      headers: {},
      writeHead(statusCode, headers = {}) {
        this.statusCode = statusCode;
        this.headers = headers;
      },
      setHeader(name, value) {
        this.headers[name] = value;
      },
      end(body) {
        resolve({ statusCode: this.statusCode, headers: this.headers, body });
      },
    };
    createRoute()(
      {
        method: "GET",
        url: "/downloads/phone-shop-facebook-assistant-v1.0.25.zip",
        headers: { host: "shop.test", cookie },
      },
      response,
    ).catch(reject);
  });
}

test("Extension download redirects guests and serves the verified ZIP to signed-in staff", async () => {
  const guest = await requestDownload();
  assert.equal(guest.statusCode, 303);
  assert.equal(guest.headers.Location, "/login");

  const session = makeSession({ id: 1, name: "Owner", role: "owner" });
  const signedIn = await requestDownload(`session=${encodeURIComponent(session)}`);
  assert.equal(signedIn.statusCode, 200);
  assert.equal(signedIn.headers["Content-Type"], "application/zip");
  assert.equal(signedIn.headers["Content-Length"], signedIn.body.length);
  assert.equal(
    createHash("sha256").update(signedIn.body).digest("hex"),
    "40c4b517f5a7e6deee1b5eb13d6ada6d8a7053b54d54d9ae76fc158eccf1cb82",
  );
});
