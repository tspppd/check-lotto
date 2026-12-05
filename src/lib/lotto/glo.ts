// ตัวเชื่อมต่อ API ของกองสลาก (ไม่มีเอกสารทางการ จึง validate ทุก response ด้วย zod)
import { z } from "zod";
import { PRIZE_META, PRIZE_TYPES, type LotteryResult, type PrizeGroup, type PrizeType } from "./types";

const BASE = "https://www.glo.or.th/api";

const groupSchema = z.object({
  price: z.union([z.string(), z.number()]),
  number: z.array(z.object({ value: z.string() })),
});

const emptyGroup = { price: "0", number: [] };

export const gloResultSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pdf_url: z.string().nullish(),
  youtube_url: z.string().nullish(),
  data: z.object(
    Object.fromEntries(
      PRIZE_TYPES.map((t) => [PRIZE_META[t].gloKey, groupSchema.default(emptyGroup)]),
    ) as Record<string, z.ZodDefault<typeof groupSchema>>,
  ),
});


const periodsSchema = z.object({
  // ปีเก่า (ก่อน ~2017) API คืน null
  result: z.array(z.object({ date: z.string(), no: z.number().optional() })).nullable(),
});

export class GloError extends Error {}

async function post<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T | null> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok) throw new GloError(`GLO ${path} HTTP ${res.status}`);
  const envelope = z.object({ status: z.boolean(), response: schema.nullable() });
  const parsed = envelope.safeParse(await res.json());
  if (!parsed.success) throw new GloError(`GLO ${path} รูปแบบข้อมูลเปลี่ยน: ${parsed.error.message}`);
  return parsed.data.response as T | null;
}

export function toLotteryResult(raw: z.infer<typeof gloResultSchema>): LotteryResult {
  const prizes = Object.fromEntries(
    PRIZE_TYPES.map((type): [PrizeType, PrizeGroup] => {
      const g = raw.data[PRIZE_META[type].gloKey];
      return [
        type,
        {
          type,
          amount: Math.round(Number(g.price)),
          numbers: g.number.map((n) => n.value.trim()).sort(),
        },
      ];
    }),
  ) as Record<PrizeType, PrizeGroup>;
  return { date: raw.date, pdfUrl: raw.pdf_url ?? null, youtubeUrl: raw.youtube_url ?? null, prizes };
}

export interface FetchedResult {
  result: LotteryResult;
  raw: unknown;
}

export async function fetchLatest(): Promise<FetchedResult | null> {
  const raw = await post("/lottery/getLatestLottery", {}, gloResultSchema);
  return raw ? { result: toLotteryResult(raw), raw } : null;
}

/** date = YYYY-MM-DD; คืน null ถ้าวันนั้นไม่มีการออกรางวัล */
export async function fetchByDate(date: string): Promise<FetchedResult | null> {
  const [year, month, day] = date.split("-");
  const raw = await post("/lottery/getLotteryResult", { date: day, month, year }, gloResultSchema);
  return raw ? { result: toLotteryResult(raw), raw } : null;
}

/** วันออกรางวัลทั้งหมดของปี (ค.ศ.) เรียงจากใหม่ไปเก่า */
export async function fetchDrawDates(year: number): Promise<string[]> {
  const res = await post("/lottery/getPeriodsByYear", { year: String(year), type: "CHECKED" }, periodsSchema);
  const dates = new Set((res?.result ?? []).map((r) => r.date));
  return [...dates].sort().reverse();
}

/**
 * วันที่ที่อาจมีการออกรางวัลในปีนั้น (ใช้กับปีเก่าที่ getPeriodsByYear ไม่มีข้อมูล)
 * ปกติออกวันที่ 1 และ 16 แต่ถ้าตรงวันหยุดจะเลื่อน เช่น 30 ธ.ค., 2 พ.ค., 17 ม.ค.
 * คืนเป็นกลุ่ม แต่ละกลุ่ม = 1 งวด เรียงตามลำดับที่ควรลองก่อน
 */
export function candidateDrawDates(year: number): string[][] {
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = (y: number, m: number, day: number) => `${y}-${pad(m)}-${pad(day)}`;
  const groups: string[][] = [];
  for (let m = 1; m <= 12; m++) {
    groups.push(m === 1 ? [d(year, 1, 1), d(year, 1, 2), d(year, 1, 3)] : [d(year, m, 1), d(year, m, 2), d(year, m, 3), d(year, m - 1, 28), d(year, m - 1, 29), d(year, m - 1, 30)]);
    groups.push([d(year, m, 16), d(year, m, 17), d(year, m, 15)]);
  }
  // งวดต้นเดือน ม.ค. ของปีถัดไปที่เลื่อนมาออกปลาย ธ.ค.
  groups.push([d(year, 12, 30), d(year, 12, 31)]);
  return groups;
}
