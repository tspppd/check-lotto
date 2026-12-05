// บันทึก response ของกองสลากระหว่างถ่ายทอดสด เพื่อดูว่าผลออกทีละรางวัลหรือออกครั้งเดียว
// ใช้: npm run live:record   (เปิดทิ้งไว้ตั้งแต่ ~14:00 น. ของวันออกรางวัล หยุดเองเมื่อผลครบหรือ 17:30 น.)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isComplete } from "@/lib/lotto/check";
import { gloResultSchema, toLotteryResult } from "@/lib/lotto/glo";
import { bangkokToday, progress } from "@/lib/lotto/live";

const INTERVAL = 15_000;
const dir = join("recordings", bangkokToday());
mkdirSync(dir, { recursive: true });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clock = () =>
  new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hourCycle: "h23" }).replaceAll(":", "");

async function main() {
  let last = "";
  for (;;) {
    const time = clock();
    if (time > "173000") {
      console.log("เลย 17:30 น. แล้ว หยุดบันทึก");
      break;
    }
    try {
      const res = await fetch("https://www.glo.or.th/api/lottery/getLatestLottery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        signal: AbortSignal.timeout(15_000),
      });
      const text = await res.text();
      if (text !== last) {
        last = text;
        writeFileSync(join(dir, `${time}.json`), text);
        const parsed = gloResultSchema.safeParse(JSON.parse(text).response);
        if (parsed.success) {
          const r = toLotteryResult(parsed.data);
          const { drawn, total } = progress(r);
          console.log(`${time} เปลี่ยน: งวด ${r.date} ออกแล้ว ${drawn}/${total}`);
          if (r.date === bangkokToday() && isComplete(r)) {
            console.log("ผลงวดวันนี้ครบแล้ว หยุดบันทึก");
            break;
          }
        } else {
          console.log(`${time} เปลี่ยน: รูปแบบไม่ตรง schema (บันทึกไฟล์ไว้แล้ว)`);
        }
      }
    } catch (e) {
      console.warn(`${time} ดึงไม่สำเร็จ:`, (e as Error).message);
    }
    await sleep(INTERVAL);
  }
  console.log(`ไฟล์อยู่ที่ ${dir}`);
}

main();
