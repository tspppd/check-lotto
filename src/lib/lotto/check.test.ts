import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/glo-2026-12-01.json";
import { checkTicket, isComplete, normalizeTicket } from "./check";
import { gloResultSchema, toLotteryResult } from "./glo";

// ผลจริงงวด 1 ธ.ค. 2569: รางวัลที่ 1 = 272375, ข้างเคียง = 272374/272376,
// หน้า 3 ตัว = 276/866, ท้าย 3 ตัว = 417/792, ท้าย 2 ตัว = 83
const result = toLotteryResult(gloResultSchema.parse(fixture.response));

describe("toLotteryResult", () => {
  it("แปลงข้อมูลกองสลากครบ 9 กลุ่มรางวัล", () => {
    expect(result.date).toBe("2026-12-01");
    expect(result.prizes.FIRST).toEqual({ type: "FIRST", amount: 6_000_000, numbers: ["272375"] });
    expect(result.prizes.FIFTH.numbers).toHaveLength(100);
    expect(result.prizes.FRONT3.numbers).toEqual(["276", "866"]);
    expect(isComplete(result)).toBe(true);
  });
});

describe("normalizeTicket", () => {
  it.each([
    ["272375", "272375"],
    [" 27 23 75 ", "272375"],
    ["๒๗๒๓๗๕", "272375"],
    ["27237", null],
    ["2723755", null],
    ["", null],
  ])("%j → %j", (input, expected) => {
    expect(normalizeTicket(input)).toBe(expected);
  });
});

describe("checkTicket", () => {
  const amounts = (t: string) => checkTicket(t, result).hits.map((h) => [h.type, h.amount]);

  it("รางวัลที่ 1 (ไม่ถูกเลขท้าย 3/2 ตัวด้วย เพราะ 375/75 ไม่ออก)", () => {
    const r = checkTicket("272375", result);
    expect(r.hits.map((h) => h.type)).toEqual(["FIRST"]);
    expect(r.total).toBe(6_000_000);
  });

  it("ข้างเคียงรางวัลที่ 1", () => {
    expect(amounts("272374")).toEqual([["NEAR1", 100_000]]);
    expect(amounts("272376")).toEqual([["NEAR1", 100_000]]);
  });

  it("รางวัลที่ 2–5", () => {
    expect(amounts("051308")).toEqual([["SECOND", 200_000]]);
    expect(amounts("029277")).toEqual([["THIRD", 80_000]]);
    expect(amounts("001345")).toEqual([["FOURTH", 40_000]]);
    expect(amounts("023398")).toEqual([["FIFTH", 20_000]]);
  });

  it("เลขหน้า 3 ตัว / ท้าย 3 ตัว / ท้าย 2 ตัว", () => {
    expect(amounts("276000")).toEqual([["FRONT3", 4_000]]);
    expect(amounts("000417")).toEqual([["LAST3", 4_000]]);
    expect(amounts("000083")).toEqual([["LAST2", 2_000]]);
  });

  it("ถูกหลายรางวัลในใบเดียว รวมเงินถูกต้อง", () => {
    const r = checkTicket("866792", result); // หน้า 3 ตัว 866 + ท้าย 3 ตัว 792
    expect(r.hits.map((h) => h.type)).toEqual(["FRONT3", "LAST3"]);
    expect(r.total).toBe(8_000);
  });

  it("ไม่ถูกรางวัล", () => {
    const r = checkTicket("518034", result);
    expect(r.hits).toEqual([]);
    expect(r.total).toBe(0);
  });
});

describe("isComplete (รูปแบบรางวัลเก่า)", () => {
  it("ยอมรับงวดที่ไม่มีเลขหน้า 3 ตัว แต่มีเลขท้าย 3 ตัว 4 รางวัล", () => {
    const old = structuredClone(result);
    old.prizes.FRONT3.numbers = [];
    old.prizes.LAST3.numbers = ["068", "398", "595", "877"];
    expect(isComplete(old)).toBe(true);
    expect(checkTicket("000877", old).hits.map((h) => h.type)).toEqual(["LAST3"]);
  });

  it("ไม่ยอมรับผลที่ยังออกไม่ครบ", () => {
    const partial = structuredClone(result);
    partial.prizes.FIFTH.numbers = partial.prizes.FIFTH.numbers.slice(0, 40);
    expect(isComplete(partial)).toBe(false);
  });
});

describe("เลขออกซ้ำในรางวัลเดียวกัน (เช่น งวด 1 ส.ค. 2562)", () => {
  it("ได้รางวัลตามจำนวนครั้งที่ออก", () => {
    const dup = structuredClone(result);
    dup.prizes.FIFTH.numbers = [...dup.prizes.FIFTH.numbers.slice(0, 98), "354809", "354809"];
    expect(isComplete(dup)).toBe(true);
    const r = checkTicket("354809", dup);
    expect(r.hits).toEqual([{ type: "FIFTH", label: "รางวัลที่ 5", amount: 20_000, matched: "354809", count: 2 }]);
    expect(r.total).toBe(40_000);
  });

  it("เลขหน้า 3 ตัวออกซ้ำกันทั้ง 2 รางวัล", () => {
    const dup = structuredClone(result);
    dup.prizes.FRONT3.numbers = ["276", "276"];
    expect(checkTicket("276000", dup).total).toBe(8_000);
  });
});
