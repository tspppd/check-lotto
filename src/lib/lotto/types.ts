// ใช้ได้ทั้งฝั่ง server และ client (ห้าม import Prisma ในไฟล์นี้)

export const PRIZE_TYPES = [
  "FIRST",
  "NEAR1",
  "SECOND",
  "THIRD",
  "FOURTH",
  "FIFTH",
  "FRONT3",
  "LAST3",
  "LAST2",
] as const;

export type PrizeType = (typeof PRIZE_TYPES)[number];

export interface PrizeMeta {
  label: string;
  /** key ใน response ของกองสลาก */
  gloKey: string;
  /** จำนวนหลักที่ใช้เทียบ */
  digits: 6 | 3 | 2;
  /** จำนวนเลขที่ออกต่องวด (ใช้ตรวจว่าผลครบหรือยัง) */
  count: number;
}

export const PRIZE_META: Record<PrizeType, PrizeMeta> = {
  FIRST: { label: "รางวัลที่ 1", gloKey: "first", digits: 6, count: 1 },
  NEAR1: { label: "ข้างเคียงรางวัลที่ 1", gloKey: "near1", digits: 6, count: 2 },
  SECOND: { label: "รางวัลที่ 2", gloKey: "second", digits: 6, count: 5 },
  THIRD: { label: "รางวัลที่ 3", gloKey: "third", digits: 6, count: 10 },
  FOURTH: { label: "รางวัลที่ 4", gloKey: "fourth", digits: 6, count: 50 },
  FIFTH: { label: "รางวัลที่ 5", gloKey: "fifth", digits: 6, count: 100 },
  FRONT3: { label: "เลขหน้า 3 ตัว", gloKey: "last3f", digits: 3, count: 2 },
  LAST3: { label: "เลขท้าย 3 ตัว", gloKey: "last3b", digits: 3, count: 2 },
  LAST2: { label: "เลขท้าย 2 ตัว", gloKey: "last2", digits: 2, count: 1 },
};

export interface PrizeGroup {
  type: PrizeType;
  amount: number;
  numbers: string[];
}

export interface LotteryResult {
  /** YYYY-MM-DD */
  date: string;
  pdfUrl: string | null;
  youtubeUrl: string | null;
  prizes: Record<PrizeType, PrizeGroup>;
}
