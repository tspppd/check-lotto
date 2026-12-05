import { describe, expect, it } from "vitest";
import { historyConditions } from "./history-query";

describe("historyConditions", () => {
  it("2 หลัก = เลขท้าย 2 ตัว", () => {
    expect(historyConditions("75")).toEqual([{ types: ["LAST2"], number: "75" }]);
  });
  it("3 หลัก = เลขหน้าและเลขท้าย 3 ตัว", () => {
    expect(historyConditions("375")).toEqual([{ types: ["FRONT3", "LAST3"], number: "375" }]);
  });
  it("6 หลัก ค้นรางวัล 6 หลัก + หน้า 3 + ท้าย 3 + ท้าย 2", () => {
    const c = historyConditions("272375")!;
    expect(c.map((x) => x.number)).toEqual(["272375", "272", "375", "75"]);
    expect(c[1].types).toEqual(["FRONT3"]);
    expect(c[2].types).toEqual(["LAST3"]);
  });
  it("จำนวนหลักอื่นไม่รับ", () => {
    for (const s of ["", "1", "1234", "12345", "1234567", "12a"]) expect(historyConditions(s)).toBeNull();
  });
});
