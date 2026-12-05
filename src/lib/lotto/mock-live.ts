// ผลจำลองสำหรับทดสอบหน้าจอดูผลสดตอนพัฒนา (/?mock=1) — ห้ามใช้ใน production
import fixture from "./__fixtures__/glo-2026-12-01.json";
import { isComplete } from "./check";
import { gloResultSchema, toLotteryResult } from "./glo";
import { bangkokToday } from "./live";
import type { LotteryResult, PrizeType } from "./types";

// ลำดับการเปิดเผยผลในการจำลอง (ไม่ใช่ลำดับจริงของกองสลาก)
const STEPS: [PrizeType, number][] = [
  ["FIFTH", 25], ["FIFTH", 50], ["FIFTH", 75], ["FIFTH", 100],
  ["FOURTH", 25], ["FOURTH", 50], ["THIRD", 10], ["SECOND", 5],
  ["LAST2", 1], ["LAST3", 2], ["FRONT3", 2], ["FIRST", 1], ["NEAR1", 2],
];

/** ทุก 10 วินาทีเปิดเผยเพิ่ม 1 ขั้น วนรอบใหม่หลังครบ */
export function mockLiveResult(now = Date.now()): { result: LotteryResult; complete: boolean } {
  const full = toLotteryResult(gloResultSchema.parse(fixture.response));
  const step = Math.floor(now / 10_000) % (STEPS.length + 3); // ค้างที่ผลครบ 30 วินาที
  const shown = new Map<PrizeType, number>();
  for (const [type, n] of STEPS.slice(0, step)) shown.set(type, n);

  const result: LotteryResult = { ...full, date: bangkokToday(), prizes: structuredClone(full.prizes) };
  for (const type of Object.keys(result.prizes) as PrizeType[]) {
    result.prizes[type].numbers = full.prizes[type].numbers.slice(0, shown.get(type) ?? 0);
  }
  return { result, complete: isComplete(result) };
}
