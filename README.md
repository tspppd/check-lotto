# ตรวจสลาก (check-lotto)

PWA ตรวจสลากกินแบ่งรัฐบาล ออกแบบสำหรับมือถือและผู้สูงอายุ (ตัวใหญ่ ปุ่มใหญ่ ขั้นตอนน้อย)

**Stack:** Next.js 16 (App Router, Cache Components) · Tailwind CSS 4 · shadcn/ui · Prisma 7 + Neon · Vitest

## เริ่มต้น

```bash
npm install
cp .env.example .env      # ใส่ DATABASE_URL / DIRECT_URL จาก Neon
npm run db:migrate        # สร้างตารางใน Neon
npm run db:backfill -- 2015 2026   # ดึงผลย้อนหลังมาเก็บ (ประมาณ 1 วินาทีต่องวด)
npm run dev
```

ถ้ายังไม่ได้ตั้ง `DATABASE_URL` แอปยังใช้งานได้ โดยดึงผลจาก API กองสลากโดยตรง (cache ไว้ในเซิร์ฟเวอร์)

## คำสั่ง

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | dev server |
| `npm test` | unit test ตัวตรวจรางวัล |
| `npm run build` | build production |
| `npm run db:migrate` | สร้าง/แก้ schema (dev) |
| `npm run db:deploy` | apply migration (production) |
| `npm run db:backfill -- <ปีเริ่ม> <ปีสิ้นสุด>` | ดึงผลย้อนหลัง (ปี ค.ศ.) |

## โครงสร้าง

```
src/lib/lotto/
  glo.ts      เรียก API กองสลาก + validate ด้วย zod
  check.ts    ตรวจรางวัล (pure function ใช้ได้ทั้ง server/client/offline)
  repo.ts     อ่าน Neon ก่อน ไม่มีค่อยดึงกองสลากแล้วบันทึก + Next cache
  types.ts    ประเภทรางวัล 9 กลุ่ม
src/app/
  page.tsx                หน้าแรก: งวดล่าสุด + ช่องตรวจ
  results/                รายการงวด / ผลรายงวด
  api/results/latest      JSON งวดล่าสุด
  api/results/[date]      JSON รายงวด (YYYY-MM-DD)
  api/draws               รายการวันออกรางวัล
  api/cron/sync           Vercel Cron ดึงงวดใหม่ (ต้องมี CRON_SECRET)
  manifest.ts, pwa-icon/  PWA manifest + ไอคอน
public/sw.js              service worker (ใช้งาน offline)
scripts/backfill.ts       ดึงผลย้อนหลัง
```

## หมายเหตุเรื่อง API กองสลาก

- ใช้ endpoint สาธารณะของ glo.or.th ซึ่งไม่มีเอกสารทางการ อาจเปลี่ยนได้ ทุก response ผ่าน zod แล้ว และเก็บ `raw` ไว้ใน DB
- วันออกรางวัลไม่ได้เป็นวันที่ 1/16 เสมอ (เช่น 17 ม.ค.) ใช้ `getPeriodsByYear` ซึ่งมีข้อมูลตั้งแต่ประมาณปี 2017 ปีก่อนหน้านั้น backfill จะไล่ลองวันที่น่าจะออกแทน
- ก่อนปี 2558 ไม่มี "เลขหน้า 3 ตัว" แต่มี "เลขท้าย 3 ตัว" 4 รางวัล ระบบรองรับทั้งสองแบบ

แอปนี้ไม่ใช่แอปทางการของสำนักงานสลากกินแบ่งรัฐบาล
