-- AlterTable
ALTER TABLE "Draw" ADD COLUMN     "notifiedAt" TIMESTAMP(3);

-- งวดที่มีอยู่แล้วถือว่าแจ้งแล้ว กันไม่ให้ส่งแจ้งเตือนย้อนหลังหลัง deploy
UPDATE "Draw" SET "notifiedAt" = NOW();
