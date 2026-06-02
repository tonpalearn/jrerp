# JR ERP — Product Requirements Document (PRD)

**Version:** 1.0
**วันที่:** 2026-06-02
**เจ้าของ Spec:** Software PM
**สถานะ:** Draft — รอยืนยันจากเจ้าของโปรเจกต์

---

## Problem Statement

JR Aluminium & Glass ใช้ FlowAccount + Excel + Telegram จัดการเอกสารธุรกิจและ workflow การผลิต ทำให้ข้อมูลกระจายหลายระบบ กรอกซ้ำ และไม่มี revision tracking ทีมงาน 15+ คนไม่เห็น status งานแบบ real-time ความเสี่ยงสูงเมื่อปริมาณงานเพิ่ม

**ผลกระทบถ้าไม่แก้:** เอกสารผิดพลาด → ความขัดแย้งกับลูกค้า + ลำดับผลิตสับสน + รายได้หาย

---

## Goals

1. **ลดการกรอกข้อมูลซ้ำ** — เปิดงานครั้งเดียว ออกเอกสาร 6 ชุดได้โดยอัตโนมัติ
2. **Revision tracking** — แก้ใบเสนอราคาได้หลายรอบโดยไม่ทับข้อมูลเก่า
3. **Job status visibility** — ทุกคนในทีมเห็น status งาน real-time
4. **PDF export** — ทุกเอกสารพิมพ์หรือส่งลูกค้าได้ทันที
5. **Auth & security** — สูตรราคาและข้อมูลลูกค้าเข้าถึงได้เฉพาะทีมงาน JR เท่านั้น

---

## Non-Goals (Phase 1)

| ไม่รวมใน Phase 1 | เหตุผล |
|-----------------|--------|
| Multi-currency / ต่างประเทศ | JR ดำเนินงานในไทยทั้งหมด |
| GL / AP / Cost Center | บัญชีเต็มรูปแบบยังไม่อยู่ใน scope ปัจจุบัน |
| E-payment integration | ยืนยันจากเจ้าของโปรเจกต์ก่อน |
| Mobile app | ใช้ browser เปิดได้เพียงพอสำหรับทีม |
| Telegram bot integration | Phase 2 — ต้องการ API token + workflow mapping เพิ่มเติม |

---

## User Stories

### เฟิร์น (Admin / พนักงานทำเอกสาร)
- As เฟิร์น, I want to create a quotation by selecting customer and entering line items, so that ไม่ต้องพิมพ์ชื่อ/ที่อยู่ซ้ำ
- As เฟิร์น, I want to revise a quotation without losing Rev01, so that ลูกค้าขอแก้ราคาได้โดยไม่สับสน
- As เฟิร์น, I want to convert approved quotation to billing in 1 click, so that ไม่ต้องกรอก line items ใหม่
- As เฟิร์น, I want to export any document as PDF, so that ส่งลูกค้าทาง LINE/email ได้ทันที

### แอม (Sales / ประสานงานลูกค้า)
- As แอม, I want to see all jobs and their current status in one screen, so that ติดตามงานได้ไม่ต้องถามทีม
- As แอม, I want to record deposit payment against a billing installment, so that ระบบรู้ว่างานเริ่มผลิตได้แล้ว

### พี่นก (Production Coordinator)
- As พี่นก, I want to see all jobs in queue with production status, so that จัดลำดับผลิตได้
- As พี่นก, I want to update job status (รอผลิต → กำลังผลิต → QC → ติดตั้ง → เสร็จ), so that ทีมทุกคนเห็น progress

### พี่เป / พีเนียน (ช่างวัดจริง)
- As ช่างวัด, I want to see my assigned jobs with customer address and dimensions, so that ไม่ต้องรอรับข้อมูลจาก LINE

### พี่นัท (Owner)
- As owner, I want to see profit margin per job (landed cost vs selling price), so that ตรวจสอบกำไรได้โดยไม่เปิดเผยต่อลูกค้า

---

## Requirements

### Must-Have P0 — MVP ต้องมีครบก่อน Go-Live

#### M01 — Customer Management

| Field | Type | Rule |
|-------|------|------|
| customer_id | UUID | PK, auto-generate |
| name | String | Required |
| tax_id | String | Optional (13 หลัก) |
| address | Text | Required สำหรับเอกสาร |
| phone | String | |
| email | String | |
| customer_type | Enum | `retail` / `project` |
| contact_person | String | |

**Acceptance Criteria:**
- [ ] ค้นหาลูกค้าด้วยชื่อหรือเบอร์โทร
- [ ] สร้างลูกค้าใหม่ได้ไม่เกิน 3 fields (ชื่อ + เบอร์ + ประเภท)
- [ ] แก้ไขข้อมูลลูกค้าได้ โดยไม่กระทบเอกสารที่ออกไปแล้ว (snapshot ณ วันออกเอกสาร)

---

#### M02 — Quotation (ใบเสนอราคา)

**Document Numbering:**
```
QT + YYYY + MM + 4-digit-seq (reset ทุกเดือน)
ตัวอย่าง: QT202606 0001
```

**Revision System:**
```
QT202606 0001 → Rev01 → Rev02 (ไม่ overwrite — เก็บทุก revision)
```

**Header Fields:**

| Field | Type | Rule |
|-------|------|------|
| quotation_id | UUID | PK |
| doc_no | String | Format ด้านบน |
| revision | Int | 0 = ต้นฉบับ, 1 = Rev01, 2 = Rev02 |
| customer_id | FK | Required |
| job_name | String | ชื่องาน |
| issue_date | Date | |
| valid_until | Date | issue_date + 15 วัน (default) |
| customer_type | Enum | ดึงจาก customer แต่แก้ได้ |
| vat_option | Enum | `include_vat` / `exclude_vat` / `withholding_tax` |
| discount_pct | Decimal | manual override |
| install_by_customer | Boolean | false = JR ติดตั้ง, true = ลูกค้าติดตั้งเอง |
| scaffold_surcharge | Decimal | ค่านั่งร้าน (กรอก manual) |
| status | Enum | `draft` / `sent` / `approved` / `cancelled` |
| grand_total | Decimal | computed |

**Line Items (quotation_lines):**

| Field | Type | Rule |
|-------|------|------|
| line_id | UUID | PK |
| quotation_id | FK | |
| line_no | Int | ลำดับ |
| position_name | String | เช่น "ประตูห้องนั่งเล่น" |
| product_model | Enum | Z100 / Z120 / Z145D / Z120W / other |
| width_m | Decimal | |
| height_m | Decimal | |
| fabric_type | String | 0% / 1-2% / 3% / 5% / 10% / 30% / PET |
| control_system | Enum | manual / aok220 / dooya / aok50n |
| area_sqm | Decimal | computed: `max(w×h, min_area[model])` |
| unit_price | Decimal | computed หรือ manual override |
| line_total | Decimal | computed |
| landed_cost | Decimal | hidden — owner role only |

**Price Calculation Business Rules:**

```
1. area_sqm = max(width × height, min_area[model])
   min_area: Z100=3, Z120=3, Z145D=3, Z120W=6

2. ctrl_multiplier = 2 if model=Z145D, else 1

3. landed_cost = (area × fabric_rate[model][fabric]) + (ctrl_cost[system] × ctrl_multiplier)

4. markup: retail=2.0×, project=1.75×
   goods_price = landed_cost × markup[customer_type]

5. total_goods = Σ goods_price (all lines)

6. discount_rate (auto by total_area and customer_type):
   retail:  <15 sqm=0%, ≥15=3%, >30=5%
   project: <200=0%, ≥200=8%, >500=12%, >1000=15%

7. inst_fee = 5,000 + (600 × total_area)   [if install_by_customer=false]
            = 0                              [if install_by_customer=true]

8. subtotal = total_goods - discount_amount + inst_fee + scaffold_surcharge
   subtotal_r100 = round(subtotal / 100) × 100   [round to nearest 100 บาท]

9. vat = subtotal_r100 × 0.07   [if vat_option = include_vat]
10. grand_total = subtotal_r100 + vat
```

**Fabric Rate Table (บาท/ตร.ม.):**

| Model  | 0%    | 1-2%  | 3%    | 5%    | 10%   | 30%   | PET   |
|--------|-------|-------|-------|-------|-------|-------|-------|
| Z100   | 1,220 | 1,160 | 1,220 | 1,090 | 1,090 | 1,090 | 1,290 |
| Z120   | 1,330 | 1,270 | 1,330 | 1,200 | 1,200 | 1,200 | 1,400 |
| Z145D  | 2,390 | 2,390 | 2,390 | 2,390 | 2,390 | 2,390 | 2,390 |
| Z120W  | 2,340 | 2,280 | 2,340 | 2,210 | 2,210 | 2,210 | —     |

**Control System Cost (บาท/ชุด):**

| Code    | ชื่อ          | ราคา  |
|---------|---------------|-------|
| manual  | มือดึง        | 810   |
| aok220  | มอเตอร์ AOK 220V | 2,340 |
| dooya   | มอเตอร์ DOOYA | 2,210 |
| aok50n  | มอเตอร์ AOK 50N | 2,730 |

**Auto-select Model Logic:**
```
if width > 5m  → suggest Z120W
elif height > 3m → suggest Z120
else           → suggest Z100
```

**Validation Rules:**
- Z120W + fabric PET → Error: "รุ่น Z120W ไม่รองรับผ้า PET — กรุณาเลือกผ้าประเภทอื่น"
- width > max_width[model] → Warning: "ขนาดกว้างเกินรุ่น [X] — แนะนำเปลี่ยนเป็น [Y]"
- Z120W → Warning แนะนำใช้มอเตอร์ AOK 50N

**Standard Terms (แสดงบน PDF):**
- ราคายืน 15 วันนับจากวันที่เสนอ
- ผลิตประมาณ 15-30 วันหลังยืนยันแบบและมัดจำ
- ค่านั่งร้าน/อุปกรณ์พิเศษคิดตามหน้างานจริง

**Acceptance Criteria:**
- [ ] สร้าง QT จาก customer ที่มีอยู่ → ชื่อ/ที่อยู่ auto-fill
- [ ] เพิ่ม line item ได้ไม่จำกัด
- [ ] คำนวณราคาอัตโนมัติทุกครั้งที่เปลี่ยน model / size / fabric / control
- [ ] กด "สร้าง Revision" → clone ทั้งหมด เพิ่ม revision+1 ไม่ลบของเก่า
- [ ] Export PDF พร้อม standard terms
- [ ] เปลี่ยน status เป็น `approved` → ปุ่ม "สร้างใบวางบิล" ปรากฏ
- [ ] Owner role เห็น landed cost + margin (%) ใต้ยอดรวม

---

#### M03 — Billing / Invoice (ใบวางบิล)

**Document Numbering:** `BL + YYYY + MM + 4-digit-seq`

**Header Fields:**

| Field | Type | Rule |
|-------|------|------|
| billing_id | UUID | PK |
| doc_no | String | BL format |
| quotation_id | FK | from approved QT |
| customer_id | FK | |
| vat_option | Enum | inherit จาก QT (แก้ได้) |
| status | Enum | `draft` / `sent` / `partially_paid` / `paid` |
| grand_total | Decimal | inherit จาก QT |

**Installment Schedule Engine:**

```
if grand_total ≤ 100,000:
  งวด 1: 70%  of grand_total
  งวด 2: 30%  of grand_total

elif grand_total ≤ 300,000:
  งวด 1: 40%
  งวด 2: 50%
  งวด 3: 10%

elif grand_total ≤ 700,000:
  งวด 1: 35%
  งวด 2: 30%
  งวด 3: grand_total − งวด1 − งวด2 − 40,000
  งวด 4: 40,000 (fixed)

else (> 700,000):
  งวด 1: 25%
  งวด 2: 25%
  งวด 3: 25%
  งวด 4: grand_total − งวด1 − งวด2 − งวด3 − 40,000
  งวด 5: 40,000 (fixed)
```

> ⚠️ **OQ1:** งวดที่ 1 = "มัดจำ" และ trigger สร้าง Job เสมอหรือไม่? → ต้องยืนยันกับเจ้าของโปรเจกต์ก่อน Sprint 3

**billing_installments:**

| Field | Type | Rule |
|-------|------|------|
| installment_id | UUID | PK |
| billing_id | FK | |
| installment_no | Int | 1, 2, 3... |
| percent | Decimal | |
| amount | Decimal | computed |
| due_date | Date | optional |
| paid_at | Timestamp | null = ยังไม่ชำระ |
| payment_method | Enum | `transfer` / `cash` / `cheque` |
| status | Enum | `pending` / `paid` |

**Acceptance Criteria:**
- [ ] เลือก QT approved → ดึง line items + grand_total อัตโนมัติ
- [ ] ระบบคำนวณ installment schedule อัตโนมัติตาม business rule ด้านบน
- [ ] แก้ % ของแต่ละงวดได้ (manual override) แต่ต้องรวมกัน = 100%
- [ ] บันทึกวันชำระ + วิธีชำระแต่ละงวด
- [ ] Export PDF ได้

---

#### M04 — Receipt (ใบเสร็จรับเงิน)

**Document Numbering:** `INV + YYYY + MM + 4-digit-seq`

| Field | Type | Rule |
|-------|------|------|
| receipt_id | UUID | PK |
| doc_no | String | INV format |
| installment_id | FK | ออก 1 ใบต่อ 1 งวด |
| customer_id | FK | |
| issued_at | Timestamp | |
| payment_method | Enum | inherit จาก installment |
| amount | Decimal | inherit จาก installment |

**Acceptance Criteria:**
- [ ] สร้างจาก installment ที่ mark paid เท่านั้น
- [ ] ดึงยอด + ข้อมูลลูกค้าอัตโนมัติ
- [ ] ระบุวิธีรับชำระ (โอน / เงินสด / เช็ค)
- [ ] Export PDF ได้

---

#### M05 — Job Status Tracking

**Status States:**
```
รอผลิต → กำลังผลิต → QC → ติดตั้ง → เสร็จ
```

| Field | Type | Rule |
|-------|------|------|
| job_id | UUID | PK |
| quotation_id | FK | 1 QT = 1 Job |
| status | Enum | waiting / producing / qc / installing / done |
| assigned_installer | FK users | optional |
| scheduled_measure_date | Date | |
| scheduled_install_date | Date | |
| notes | Text | |
| status_updated_at | Timestamp | auto on status change |
| created_at | Timestamp | |

**Acceptance Criteria:**
- [ ] Dashboard แสดงงานทั้งหมด filter ได้ตาม status
- [ ] เปลี่ยน status ได้ พร้อม timestamp auto-record
- [ ] เมื่อ status = `done` → ปุ่ม "ออกใบรับประกัน" ปรากฏ (P1)
- [ ] แสดงข้อมูล: เลขงาน, ชื่อลูกค้า, รุ่นสินค้า, วันติดตั้ง, status

---

#### M06 — Authentication & Authorization

| Role | สิทธิ์ |
|------|--------|
| `admin` | Full access (สร้าง/แก้/ลบทุกเอกสาร + จัดการ users) |
| `sales` | สร้าง/แก้ QT, BL — ดู job status |
| `production` | ดู/อัปเดต job status เท่านั้น |
| `owner` | Full access + เห็น landed cost + margin ใน QT |

**Acceptance Criteria:**
- [ ] Login ด้วย email + password (Supabase Auth)
- [ ] แต่ละ role เห็นเฉพาะเมนูที่ตัวเองมีสิทธิ์
- [ ] `production` role ไม่เห็นราคาสินค้า
- [ ] `owner` role เห็น landed cost + margin (%) ในหน้า QT
- [ ] Session expire หลัง idle 8 ชั่วโมง

---

### Nice-to-Have P1

#### N01 — ใบเบิกงวด (Installment Summary Sheet)
- สรุปงวดชำระทั้งหมดของ 1 งาน: งวดที่, จำนวนเงิน, สถานะ, วันชำระ
- Export PDF

#### N02 — ใบตัดประกอบผลิต (Production Sheet)
- สร้างจาก QT หลังวัดจริงและ confirm
- แสดง: position, model, ขนาดวัดจริง, fabric, control system
- Export PDF หรือ Excel แยกรายช่าง

#### N03 — ใบรับประกันผลงาน (Warranty Certificate)
- ออกหลัง job status = `done`
- ข้อมูล: ลูกค้า, รายการสินค้า, วันที่ติดตั้ง, ระยะรับประกัน
- Export PDF
> ⚠️ **OQ2:** ระยะรับประกันกี่ปีต่อรุ่น? → ต้องยืนยันก่อน implement

#### N04 — Quotation สินค้าอื่น (Non-Zip-Screen)
- รองรับสินค้า 40+ รายการ (ประตู, หน้าต่าง, หลังคา, ระแนง ฯลฯ)
- Phase 1: input unit_price manual (ไม่มี formula auto-calculate)
- Phase 2: formula calculator สำหรับแต่ละผลิตภัณฑ์

#### N05 — Document Search & History
- ค้นหา QT / BL / INV ด้วยชื่อลูกค้า, เลขที่เอกสาร, ช่วงวันที่
- ดู revision history ของ QT ได้จาก 1 หน้าจอ

---

### Future Considerations P2

| Feature | เหตุผลที่เลื่อน |
|---------|---------------|
| Telegram bot notification | ต้องการ API token + workflow mapping เพิ่มเติม |
| GL / AP / AR module | บัญชีเต็มรูปแบบ — scope ใหญ่กว่า Phase 1 |
| E-payment / PromptPay QR | ต้องการ payment gateway provider |
| Customer portal | ลูกค้าเปิดดูเอกสารเอง — ต้องการ UX design แยก |
| Inventory / Stock tracking | วัสดุอลูมิเนียม — ต้องการ procurement flow |

---

## Document Flow

```
[Customer]
     │
     ▼
[Quotation: QT-YYYYMM####]
     │  ← Revision: Rev01, Rev02 (ไม่ overwrite)
     │  status: draft → sent → approved
     │
     ▼ (approved)
[Billing: BL-YYYYMM####]
     │  ← Installment schedule engine (2–5 งวด ตามมูลค่า)
     │  status: draft → sent → partially_paid → paid
     │
     ├──→ งวดที่ 1 paid ──→ [Job created: status=รอผลิต]
     │                            │
     │                      [ใบตัดประกอบผลิต] (N02)
     │                            │
     │                      status: กำลังผลิต → QC → ติดตั้ง
     │
     ├──→ per installment paid ──→ [Receipt: INV-YYYYMM####]
     │
     └──→ status=เสร็จ ──→ [ใบรับประกันผลงาน] (N03)
                           [ใบเบิกงวด summary] (N01)
```

---

## Data Model

```sql
-- customers
customer_id       UUID PK
name              TEXT NOT NULL
tax_id            TEXT
address           TEXT
phone             TEXT
email             TEXT
customer_type     TEXT CHECK (retail | project)
contact_person    TEXT
created_at        TIMESTAMPTZ

-- quotations
quotation_id      UUID PK
doc_no            TEXT UNIQUE        -- QT202606 0001
revision          INT DEFAULT 0
customer_id       UUID FK customers
job_name          TEXT
issue_date        DATE
valid_until       DATE               -- issue_date + 15
customer_type     TEXT
vat_option        TEXT               -- include_vat | exclude_vat | withholding_tax
discount_pct      DECIMAL
install_by_customer BOOLEAN DEFAULT false
scaffold_surcharge DECIMAL DEFAULT 0
status            TEXT               -- draft | sent | approved | cancelled
grand_total       DECIMAL
created_at        TIMESTAMPTZ
updated_at        TIMESTAMPTZ

-- quotation_lines
line_id           UUID PK
quotation_id      UUID FK quotations
line_no           INT
position_name     TEXT
product_model     TEXT               -- Z100 | Z120 | Z145D | Z120W | other
width_m           DECIMAL
height_m          DECIMAL
fabric_type       TEXT
control_system    TEXT               -- manual | aok220 | dooya | aok50n
area_sqm          DECIMAL            -- computed
unit_price        DECIMAL
line_total        DECIMAL
landed_cost       DECIMAL            -- hidden, owner only

-- billings
billing_id        UUID PK
doc_no            TEXT UNIQUE        -- BL202606 0001
quotation_id      UUID FK quotations
customer_id       UUID FK customers
vat_option        TEXT
status            TEXT               -- draft | sent | partially_paid | paid
grand_total       DECIMAL
created_at        TIMESTAMPTZ

-- billing_installments
installment_id    UUID PK
billing_id        UUID FK billings
installment_no    INT
percent           DECIMAL
amount            DECIMAL
due_date          DATE
paid_at           TIMESTAMPTZ
payment_method    TEXT               -- transfer | cash | cheque
status            TEXT               -- pending | paid

-- receipts
receipt_id        UUID PK
doc_no            TEXT UNIQUE        -- INV202606 0001
installment_id    UUID FK billing_installments
customer_id       UUID FK customers
amount            DECIMAL
payment_method    TEXT
issued_at         TIMESTAMPTZ

-- jobs
job_id            UUID PK
quotation_id      UUID FK quotations
status            TEXT               -- waiting | producing | qc | installing | done
assigned_installer UUID FK users
scheduled_measure_date DATE
scheduled_install_date DATE
notes             TEXT
status_updated_at TIMESTAMPTZ
created_at        TIMESTAMPTZ
```

---

## Success Metrics

| Metric | Target | วัดโดย |
|--------|--------|--------|
| เวลาสร้าง QT | ≤ 10 นาที (จากเดิม ~30 นาที) | user observation |
| เอกสารตัวเลขผิดพลาด | 0 ครั้ง/เดือน | support log |
| Revision conflict | 0 ครั้ง/เดือน | audit log |
| ทีมใช้ระบบ daily | ≥ 80% DAU | login log |
| PDF ออกได้ทุกชุด | 100% document types | QA checklist |

---

## Open Questions

| # | คำถาม | Owner | Blocking |
|---|-------|-------|---------|
| OQ1 | งวดที่ 1 = "มัดจำ" และ trigger สร้าง Job เสมอหรือไม่? | เจ้าของโปรเจกต์ | ✅ Sprint 3 |
| OQ2 | ระยะรับประกันสินค้าแต่ละรุ่นกี่ปี? | เจ้าของโปรเจกต์ | N03 |
| OQ3 | Server: Windows หรือ Linux? มี Node.js ติดตั้งไหม? ใช้ domain หรือ internal IP? | IT/Dev | ✅ Sprint 6 |
| OQ4 | สินค้า 40+ รายการ (ประตู/หน้าต่าง ฯลฯ) มี formula คิดราคา หรือ manual input? | เจ้าของโปรเจกต์ | N04 scope |
| OQ5 | Withholding tax rate เท่าไหร่? (1%? 3%? ขึ้นกับประเภท service?) | เจ้าของโปรเจกต์/บัญชี | M03 |
| OQ6 | User list: แต่ละ role มีใครบ้าง? (สำหรับ setup initial accounts) | เจ้าของโปรเจกต์ | M06 |

---

## Timeline & Phasing

### Phase 1 — Core ERP (MVP) | ประมาณ 6–8 สัปดาห์

| Sprint | Deliverable | Dependencies |
|--------|-------------|-------------|
| Sprint 1 | Customer Management + Auth (M01, M06) | Supabase project ✅ |
| Sprint 2 | Quotation + migrate price formula จาก HTML (M02) | JR_คิดราคา.html ✅ |
| Sprint 3 | Billing + Installment Engine (M03) | OQ1 ต้องตอบก่อน |
| Sprint 4 | Receipt + Job Status Dashboard (M04, M05) | Sprint 3 done |
| Sprint 5 | PDF Export ทุกเอกสาร + UAT | Sprint 4 done |
| Sprint 6 | Bug fix + Deploy บน server | OQ3 ต้องตอบก่อน |

### Phase 2 — Extended Documents | หลัง Phase 1 stable

- N01 ใบเบิกงวด
- N02 ใบตัดประกอบผลิต
- N03 ใบรับประกัน (ต้องการ OQ2)
- N04 สินค้าอื่น (ต้องการ OQ4)
- Telegram bot integration

---

## Existing Assets

| Asset | สถานะ | ใช้ใน |
|-------|--------|-------|
| `Source/JR_คิดราคา.html` | ✅ พร้อม migrate | Sprint 2 — port JS formula to backend |
| Supabase project `ndmveuvkdukczdbjflth` | ✅ มีอยู่แล้ว | Sprint 1 — Auth + DB |
| `Source/flow ทำงาน office.pdf` | ✅ อ่านแล้ว | Ref: role + SLA |
| `Source/การทำใบเสนอราคา เอกสารต่างๆ.pdf` | ✅ อ่านแล้ว | Ref: doc numbering + billing schedule |
