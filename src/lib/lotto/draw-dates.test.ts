import { describe, expect, it } from "vitest";
import { matchDraw, nearDate, nextDrawDate } from "./draw-dates";

describe("nextDrawDate", () => {
  it("วันที่ 1 และ 16 นับเป็นงวดวันนี้", () => {
    expect(nextDrawDate("2026-12-01")).toBe("2026-12-01");
    expect(nextDrawDate("2026-12-16")).toBe("2026-12-16");
  });
  it("ระหว่างเดือนไปงวดถัดไป", () => {
    expect(nextDrawDate("2026-12-05")).toBe("2026-12-16");
    expect(nextDrawDate("2026-11-20")).toBe("2026-12-01");
  });
  it("ข้ามปี", () => {
    expect(nextDrawDate("2026-12-20")).toBe("2027-01-01");
  });
});

describe("matchDraw", () => {
  const draws = ["2027-01-17", "2026-12-30", "2026-12-16", "2026-12-01"];
  it("ตรงวัน", () => expect(matchDraw("2026-12-16", draws)).toBe("2026-12-16"));
  it("งวดที่เลื่อนออกไป", () => expect(matchDraw("2027-01-16", draws)).toBe("2027-01-17"));
  it("งวดที่ออกก่อน (30 ธ.ค. แทน 1 ม.ค.)", () => expect(matchDraw("2027-01-01", draws)).toBe("2026-12-30"));
  it("ยังไม่ออก", () => expect(matchDraw("2027-02-01", draws)).toBeNull());
  it("nearDate", () => {
    expect(nearDate("2027-01-01", "2026-12-30")).toBe(true);
    expect(nearDate("2027-01-01", "2026-12-16")).toBe(false);
  });
});
