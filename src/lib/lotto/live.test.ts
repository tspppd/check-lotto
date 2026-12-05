import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/glo-2026-12-01.json";
import { gloResultSchema, toLotteryResult } from "./glo";
import { bangkokToday, isLiveWindow, pendingCount, progress } from "./live";

// เวลาไทย = UTC+7
const bkk = (iso: string) => new Date(`${iso}+07:00`);

describe("isLiveWindow", () => {
  it.each([
    ["2026-12-16T14:30:00", true],
    ["2026-12-16T13:59:00", false],
    ["2026-12-16T16:59:00", true],
    ["2026-12-16T17:00:00", false],
    ["2026-12-01T15:00:00", true],
    ["2026-01-17T15:00:00", true], // งวดที่เลื่อน
    ["2026-12-30T15:00:00", true], // งวดต้น ม.ค. ที่มักออกปลาย ธ.ค.
    ["2026-12-10T15:00:00", false],
  ])("%s → %s", (time, expected) => {
    expect(isLiveWindow(bkk(time))).toBe(expected);
  });
});

describe("bangkokToday", () => {
  it("ใช้วันที่ตามเวลาไทย ไม่ใช่ UTC", () => {
    expect(bangkokToday(new Date("2026-12-15T18:30:00Z"))).toBe("2026-12-16"); // 01:30 น. ของวันที่ 16
  });
});

describe("progress / pendingCount", () => {
  const full = toLotteryResult(gloResultSchema.parse(fixture.response));

  it("ผลครบ", () => {
    expect(progress(full)).toEqual({ drawn: 173, total: 173 });
    expect(pendingCount(full, "FIFTH")).toBe(0);
  });

  it("ผลออกไม่ครบระหว่างถ่ายทอดสด", () => {
    const partial = structuredClone(full);
    partial.prizes.FIRST.numbers = [];
    partial.prizes.FIFTH.numbers = partial.prizes.FIFTH.numbers.slice(0, 30);
    expect(pendingCount(partial, "FIRST")).toBe(1);
    expect(pendingCount(partial, "FIFTH")).toBe(70);
    expect(progress(partial)).toEqual({ drawn: 102, total: 173 });
  });
});
