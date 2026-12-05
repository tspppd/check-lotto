import { describe, expect, it } from "vitest";
import { pickCandidates, type OcrLine, type OcrWord } from "./candidates";

const word = (text: string, height: number, conf = 90, x = 0): OcrWord => ({
  text,
  bbox: { x0: x, y0: 0, x1: x + text.length * height * 0.6, y1: height },
  symbols: [...text].map((c) => ({ text: c, confidence: conf })),
});

describe("pickCandidates", () => {
  it("เลือกเลข 6 หลักที่ตัวใหญ่ที่สุด (เลขสลาก) ก่อนเลขอื่นบนใบ", () => {
    const lines: OcrLine[] = [
      { words: [word("45", 20), word("01", 20)] }, // งวดที่/ชุดที่
      { words: [word("272375", 80)] }, // เลขสลาก
      { words: [word("123456", 18)] }, // เลขเล็ก (ถูกตัดทิ้ง)
      { words: [word("654321", 60)] }, // ใหญ่พอ ให้เป็นตัวเลือกสำรอง
    ];
    const r = pickCandidates(lines);
    expect(r.map((c) => c.number)).toEqual(["272375", "654321"]);
    expect(r[0].height).toBe(80);
  });

  it("ถ้ามีแต่เลขตัวเล็ก ยังคืนเลขนั้น", () => {
    expect(pickCandidates([{ words: [word("123456", 18)] }]).map((c) => c.number)).toEqual(["123456"]);
  });

  it("ต่อเลขที่ OCR แยกเป็นหลายคำ", () => {
    const r = pickCandidates([{ words: [word("272", 80), word("375", 78, 90, 200)] }]);
    expect(r[0].number).toBe("272375");
  });

  it("ไม่ต่อคำที่ขนาดตัวอักษรต่างกันมาก", () => {
    const r = pickCandidates([{ words: [word("272", 80), word("375", 20, 90, 200)] }]);
    expect(r).toEqual([]);
  });

  it("ข้ามเลขที่ยาวเกิน 6 หลัก (เช่น บาร์โค้ด)", () => {
    expect(pickCandidates([{ words: [word("375000000177", 30)] }])).toEqual([]);
  });

  it("เก็บความมั่นใจรายหลักไว้แสดงช่องที่ต้องตรวจ", () => {
    const w = word("518034", 60);
    w.symbols[3].confidence = 40;
    const [c] = pickCandidates([{ words: [w] }]);
    expect(c.digits.map((d) => d.confidence)).toEqual([90, 90, 90, 40, 90, 90]);
    expect(Math.round(c.confidence)).toBe(82);
  });

  it("รองรับเลขไทย", () => {
    expect(pickCandidates([{ words: [word("๒๗๒๓๗๕", 60)] }])[0].number).toBe("272375");
  });
});
