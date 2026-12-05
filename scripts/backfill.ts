// ดึงผลย้อนหลังจากกองสลากมาเก็บใน Neon
// ใช้: npm run db:backfill -- 2015 2026   (ปี ค.ศ. เริ่ม–สิ้นสุด, ค่าเริ่มต้น = ปีนี้)
import "dotenv/config";
import { prisma } from "@/lib/db";
import { candidateDrawDates, fetchByDate, fetchDrawDates, type FetchedResult } from "@/lib/lotto/glo";
import { hasDraw, saveDraw } from "@/lib/lotto/repo";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DELAY = 800; // ไม่ยิง API กองสลากถี่เกินไป

let saved = 0;
let skipped = 0;

async function store(date: string, fetched: FetchedResult | null) {
  if (fetched && (await saveDraw(fetched))) {
    saved++;
    console.log(`  ✓ ${date}`);
  } else {
    console.warn(`  ✗ ${date} (ไม่มีข้อมูลหรือผลไม่ครบ)`);
  }
}

async function main() {
  if (!prisma) throw new Error("ยังไม่ได้ตั้ง DATABASE_URL ใน .env");
  const thisYear = new Date().getFullYear();
  const from = Number(process.argv[2] ?? thisYear);
  const to = Number(process.argv[3] ?? thisYear);

  for (let year = to; year >= from; year--) {
    const dates = await fetchDrawDates(year);
    if (dates.length >= 20) {
      console.log(`ปี ${year}: ${dates.length} งวด`);
      for (const date of dates) {
        if (await hasDraw(date)) {
          skipped++;
          continue;
        }
        await store(date, await fetchByDate(date));
        await sleep(DELAY);
      }
      continue;
    }

    // ปีเก่า: ไม่มีรายการวันออกรางวัล ต้องลองทีละวันที่น่าจะออก
    console.log(`ปี ${year}: ไม่มีรายการงวด → ไล่ลองวันที่ 1/16 และวันที่เลื่อน`);
    for (const group of candidateDrawDates(year)) {
      for (const date of group) {
        if (await hasDraw(date)) {
          skipped++;
          break;
        }
        const fetched = await fetchByDate(date);
        await sleep(DELAY);
        if (fetched) {
          await store(date, fetched);
          break;
        }
      }
    }
  }
  console.log(`เสร็จ: บันทึก ${saved} งวด, มีอยู่แล้ว ${skipped} งวด`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma?.$disconnect());
