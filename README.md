# Phone Shop System

ระบบจัดการร้านมือถือด้วย Node.js และ PostgreSQL รองรับสินค้า สต๊อก POS ออเดอร์
การจัดส่ง ใบเสร็จ และการพิมพ์ ESC/POS ภาษาไทย

## เริ่มต้นใช้งาน

ต้องใช้ Node.js 20 ขึ้นไปและ PostgreSQL

```sh
npm install
copy .env.example .env
npm start
```

ตั้งค่า environment ตาม `.env.example` โดยเฉพาะ `APP_SECRET` และ `DATABASE_URL`
ก่อนใช้งานจริง

## ตรวจสอบคุณภาพ

```sh
npm run check
npm test
```

`npm run check` ตรวจ encoding ของซอร์สทั้งหมดแบบ strict UTF-8 ส่วน `npm test`
ครอบคลุมการรับข้อความไทย, multipart, request limits, การคำนวณออเดอร์ และ
ESC/POS TIS-620

CI จะต้องผ่านทั้ง `npm run check` และ `npm test` ก่อนนำขึ้น Production โดยไฟล์
`test/critical-feature-parity.test.js` ทำหน้าที่เป็นสัญญาป้องกัน route, หน้าจอ และ
ไฟล์ดาวน์โหลดที่สำคัญไม่ให้หายระหว่าง refactor

## การนำขึ้น Production

สร้าง image จาก commit ที่ต้องการนำขึ้นเท่านั้น และส่ง revision เข้า image label:

```sh
docker build --build-arg APP_REVISION=$(git rev-parse HEAD) -t phone-shop-app:$(git rev-parse HEAD) .
```

ตั้ง `APP_REVISION` ใน `.env` ให้ตรงกับ commit แล้วใช้
`deploy/docker-compose.production.yml` การย้อนกลับทำได้โดยเปลี่ยนค่านี้กลับเป็น
image tag ก่อนหน้า หลังจากสำรองฐานข้อมูล ไฟล์ runtime และ compose ทุกครั้ง

## เครื่องพิมพ์ ESC/POS ภาษาไทย

ไฟล์ `.escpos` เลือก Thai character code table ด้วยคำสั่ง `ESC t` และ encode
ข้อความเป็น TIS-620 ค่าเริ่มต้นคือ page 20 หากรุ่นเครื่องพิมพ์ใช้ตารางอื่น
ให้กำหนด `ESCPOS_THAI_CODE_PAGE` เป็นค่า 20-26 ตามคู่มือของรุ่นนั้น
