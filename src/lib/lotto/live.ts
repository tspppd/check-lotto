// ใช้ได้ทั้ง server และ client: ช่วงเวลาถ่ายทอดสดการออกรางวัล
import { PRIZE_META, PRIZE_TYPES, type LotteryResult } from "./types";

/** หน้าจอดึงผลใหม่ทุกกี่มิลลิวินาทีระหว่างถ่ายทอดสด */
export const LIVE_POLL_MS = 20_000;

/** วันที่ที่อาจมีการออกรางวัล (ปกติ 1 และ 16 แต่เลื่อนได้ เช่น 2, 17, 30 ธ.ค.) */
const DRAW_DAYS = new Set([1, 2, 3, 16, 17, 30]);
/** ถ่ายทอดสดประมาณ 14:30–16:00 น. เผื่อช่วงไว้ 14:00–17:00 น. */
const START_MIN = 14 * 60;
const END_MIN = 17 * 60;

function bangkokParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return { year: get("year"), month: get("month"), day: get("day"), hour: Number(get("hour")), minute: Number(get("minute")) };
}

/** วันนี้ตามเวลาไทย รูปแบบ YYYY-MM-DD */
export function bangkokToday(now = new Date()): string {
  const p = bangkokParts(now);
  return `${p.year}-${p.month}-${p.day}`;
}

/** อยู่ในช่วงที่อาจกำลังถ่ายทอดสดการออกรางวัลหรือไม่ */
export function isLiveWindow(now = new Date()): boolean {
  const p = bangkokParts(now);
  const minutes = p.hour * 60 + p.minute;
  return DRAW_DAYS.has(Number(p.day)) && minutes >= START_MIN && minutes < END_MIN;
}

/** จำนวนเลขที่ยังไม่ออกของรางวัลนั้น (ใช้แสดง "รอผล") */
export function pendingCount(result: LotteryResult, type: (typeof PRIZE_TYPES)[number]): number {
  return Math.max(0, PRIZE_META[type].count - result.prizes[type].numbers.length);
}

/** ออกไปแล้วกี่ตัวจากทั้งหมด */
export function progress(result: LotteryResult): { drawn: number; total: number } {
  let drawn = 0;
  let total = 0;
  for (const t of PRIZE_TYPES) {
    total += PRIZE_META[t].count;
    drawn += Math.min(PRIZE_META[t].count, result.prizes[t].numbers.length);
  }
  return { drawn, total };
}
