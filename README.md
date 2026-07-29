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

## เครื่องพิมพ์ ESC/POS ภาษาไทย

ไฟล์ `.escpos` เลือก Thai character code table ด้วยคำสั่ง `ESC t` และ encode
ข้อความเป็น TIS-620 ค่าเริ่มต้นคือ page 20 หากรุ่นเครื่องพิมพ์ใช้ตารางอื่น
ให้กำหนด `ESCPOS_THAI_CODE_PAGE` เป็นค่า 20-26 ตามคู่มือของรุ่นนั้น
