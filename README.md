# Luxem A1 — Personal Study Companion (PATCH 1.0)

เว็บคู่หูสำหรับเรียนหนังสือ *Schwätzt Dir Lëtzebuergesch? – Niveau A1* ด้วยตัวเอง  
ออกแบบในสไตล์ **Warm Academic / Office Workspace** (คล้าย Google Workspace & Gmail) ใช้ฟอนต์ **`Playfair Display`** คู่กับ **`Source Sans 3`** และ **`IBM Plex Sans Thai`** เพื่อให้อ่านทั้งภาษาลักเซมเบิร์ก (`ä ë é`) และภาษาไทยได้สบายตา

## ฟีเจอร์หลัก (PATCH 1.0)

- **Office / Workspace Layout:** แถบค้นหากลางด้านบน (ค้นหาบทเรียน, คำศัพท์, คำสั่งโจทย์ได้ทันที), เมนูซ้ายแบบย่อ/ขยายได้, และแถบเครื่องมือขวาสำหรับเปิดกระดาษทดเร็ว (`Scratchpad`)
- **Chapter Study Workspace:** แบ่งหน้าจอซ้าย-ขวา (ปรับขนาดได้)
  - **ซ้าย:** ตัวอ่าน PDF แบบ Local-only (ไม่อัปโหลดขึ้นเซิร์ฟเวอร์ จำหน้าล่าสุดของแต่ละบทอัตโนมัติ)
  - **ขวา:** คู่มือภาษาไทย (คำศัพท์ประจำบท, ไวยากรณ์ย่อย, โน้ตส่วนตัว, ลิงก์ตรงไป `sdl.inll.lu`)
  - **ด้านล่าง:** แถบควบคุมเสียง (MP3/WAV จากเครื่อง) ปรับความเร็ว `0.75x / 0.9x / 1x / 1.25x`, ย้อน/ข้าม 5s และ **A-B Loop**
- **Instruction Decoder (`?`):** พจนานุกรมคำสั่งโจทย์ที่เจอบ่อยในหนังสือ (`Lauschtert`, `Liest`, `Kräizt un`, `Verbënnt`, `Ergänzt` ฯลฯ)
- **Vocab & Flashcards:** คลังคำศัพท์ A1 + เพิ่มคำศัพท์ส่วนตัว + โหมด Flashcard (`Space` พลิกการ์ด) + Export/Import สำรองข้อมูล JSON
- **Orthografie 2020:** สรุปการออกเสียงสระพิเศษและกฎ `Eifeler Regel`
- **3 ธีมสบายตา:** Light / Warm Sepia / Dark

## การรันในเครื่อง

```bash
npm install
npm run dev
```

## การ Build

```bash
npm run build
```

> **หมายเหตุเรื่องลิขสิทธิ์:** รีโปนี้ไม่เก็บไฟล์ PDF หรือ Audio ของ INLL ไว้ (กันไว้ใน `.gitignore`) ให้ผู้ใช้เลือกเปิดไฟล์ส่วนตัวจากเครื่องในเบราว์เซอร์โดยตรง หรือกดลิงก์ไปยัง `https://sdl.inll.lu/`
