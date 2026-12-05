// ใช้ได้ทั้ง server และ client: เลขที่ผู้ใช้กรอกต้องเทียบกับรางวัลไหนบ้าง
import type { PrizeType } from "./types";

const SIX: PrizeType[] = ["FIRST", "NEAR1", "SECOND", "THIRD", "FOURTH", "FIFTH"];

export interface HistoryCondition {
  types: PrizeType[];
  number: string;
}

/** กรอกได้ 2, 3 หรือ 6 หลัก (6 หลักจะค้นเลขหน้า/ท้าย 3 ตัว และท้าย 2 ตัวให้ด้วย) */
export function historyConditions(input: string): HistoryCondition[] | null {
  if (!/^(\d{2}|\d{3}|\d{6})$/.test(input)) return null;
  if (input.length === 2) return [{ types: ["LAST2"], number: input }];
  if (input.length === 3) return [{ types: ["FRONT3", "LAST3"], number: input }];
  return [
    { types: SIX, number: input },
    { types: ["FRONT3"], number: input.slice(0, 3) },
    { types: ["LAST3"], number: input.slice(3) },
    { types: ["LAST2"], number: input.slice(4) },
  ];
}
