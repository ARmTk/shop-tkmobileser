import http from "node:http";
import * as shared from "./core/shared.js";
import { createRoute } from "./routes/router.js";
import * as dashboard from "./pages/dashboard.js";
import * as products from "./pages/products.js";
import * as stock from "./pages/stock.js";
import * as pos from "./pages/pos.js";
import * as orders from "./pages/orders.js";
import * as reports from "./pages/reports.js";
import * as settings from "./pages/settings.js";

const route = createRoute();
await shared.initDb();

http.createServer((req, res) => {
  route(req, res).catch((error) => {
    console.error(error);
    if (res.headersSent) return res.destroy();
    const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    res.writeHead(statusCode, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(statusCode === 413 ? "ข้อมูลที่ส่งมีขนาดใหญ่เกินกำหนด" : statusCode === 400 ? "ข้อมูลที่ส่งมาไม่ถูกต้อง" : "เกิดข้อผิดพลาดในระบบ");
  });
}).listen(shared.port, () => {
  console.log(`${shared.appName} running on port ${shared.port}`);
});
