const at = (date: string) => new Date(`${date}T00:00:00Z`);

/** "2026-12-01" → "1 ธันวาคม 2569" */
export function thaiDate(date: string): string {
  return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(at(date));
}

/** "2026-12-01" → "1 ธ.ค. 69" */
export function thaiDateShort(date: string): string {
  return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" }).format(at(date));
}

/** ปี พ.ศ. */
export function thaiYear(date: string): number {
  return at(date).getUTCFullYear() + 543;
}

export const baht = (n: number) => `${n.toLocaleString("th-TH")} บาท`;
