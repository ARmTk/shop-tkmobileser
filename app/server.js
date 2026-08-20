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
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("เกิดข้อผิดพลาดในระบบ");
  });
}).listen(shared.port, () => {
  console.log(`${shared.appName} running on port ${shared.port}`);
});
