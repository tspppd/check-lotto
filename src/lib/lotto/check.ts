import { PRIZE_META, PRIZE_TYPES, type LotteryResult, type PrizeType } from "./types";

export interface PrizeHit {
  type: PrizeType;
  label: string;
  amount: number;
  /** เลขที่ตรงกัน เช่น "83" สำหรับเลขท้าย 2 ตัว */
  matched: string;
  /** จำนวนครั้งที่เลขนี้ออกในรางวัลนี้ (ปกติ 1 แต่บางงวดออกซ้ำ ได้รางวัลทุกครั้ง) */
  count: number;
}

export interface CheckResult {
  ticket: string;
  hits: PrizeHit[];
  total: number;
}

/** รับค่าที่ผู้ใช้พิมพ์/OCR อ่านได้ คืนเลข 6 หลัก หรือ null ถ้าไม่ถูกต้อง */
export function normalizeTicket(input: string): string | null {
  // แปลงเลขไทย ๐-๙ เป็นเลขอารบิก แล้วตัดทุกอย่างที่ไม่ใช่ตัวเลข
  const digits = input
    .replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50))
    .replace(/\D/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/** ส่วนของเลขสลากที่ใช้เทียบกับรางวัลแต่ละประเภท */
function slice(ticket: string, type: PrizeType): string {
  const { digits } = PRIZE_META[type];
  if (digits === 6) return ticket;
  return type === "FRONT3" ? ticket.slice(0, 3) : ticket.slice(-digits);
}

/** ตรวจสลาก 1 ใบ (ถูกได้หลายรางวัลพร้อมกัน เช่น รางวัลที่ 1 + เลขท้าย 2 ตัว) */
export function checkTicket(ticket: string, result: LotteryResult): CheckResult {
  const hits: PrizeHit[] = [];
  for (const type of PRIZE_TYPES) {
    const group = result.prizes[type];
    const part = slice(ticket, type);
    const count = group.numbers.filter((n) => n === part).length;
    if (count > 0) {
      hits.push({ type, label: PRIZE_META[type].label, amount: group.amount, matched: part, count });
    }
  }
  return { ticket, hits, total: hits.reduce((sum, h) => sum + h.amount * h.count, 0) };
}

/** ผลครบทุกรางวัลหรือยัง (ระหว่างถ่ายทอดสดอาจได้ผลไม่ครบ) */
export function isComplete(result: LotteryResult): boolean {
  const n = (t: PrizeType) => result.prizes[t].numbers.length;
  // รูปแบบเก่า (ก่อนปี 2558): ไม่มีเลขหน้า 3 ตัว แต่มีเลขท้าย 3 ตัว 4 รางวัล
  const threeDigitOk = (n("FRONT3") === 2 && n("LAST3") === 2) || (n("FRONT3") === 0 && n("LAST3") === 4);
  return (
    threeDigitOk &&
    PRIZE_TYPES.filter((t) => t !== "FRONT3" && t !== "LAST3").every((t) => n(t) === PRIZE_META[t].count)
  );
}
