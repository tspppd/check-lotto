// ใช้ได้ทั้ง server และ client: หางวดที่สลากใบหนึ่งจะใช้ตรวจ
import { bangkokToday } from "./live";

const DAY = 86_400_000;
const ms = (date: string) => Date.parse(`${date}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** งวดถัดไปตามปกติ (วันที่ 1 หรือ 16) นับวันนี้ด้วย */
export function nextDrawDate(today = bangkokToday()): string {
  const [y, m, d] = today.split("-").map(Number);
  if (d <= 1) return `${today.slice(0, 8)}01`;
  if (d <= 16) return `${today.slice(0, 8)}16`;
  return iso(Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 1));
}

/** กองสลากเลื่อนวันออกได้ (เช่น 16 ม.ค. → 17 ม.ค., 1 ม.ค. → 30 ธ.ค.) จึงจับคู่งวดที่ใกล้ที่สุดภายใน ±3 วัน */
export function matchDraw(date: string, drawDates: readonly string[]): string | null {
  let best: string | null = null;
  let bestDiff = 3 * DAY + 1;
  for (const d of drawDates) {
    const diff = Math.abs(ms(d) - ms(date));
    if (diff < bestDiff) {
      best = d;
      bestDiff = diff;
    }
  }
  return best;
}

/** วันที่อยู่ห่างกันไม่เกิน 3 วัน */
export const nearDate = (a: string, b: string) => Math.abs(ms(a) - ms(b)) <= 3 * DAY;
