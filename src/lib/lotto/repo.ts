// ชั้นข้อมูลฝั่ง server: อ่านจาก Neon ก่อน ถ้าไม่มีค่อยดึงจากกองสลากแล้วบันทึกเก็บไว้
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { isComplete } from "./check";
import { fetchByDate, fetchDrawDates, fetchLatest, type FetchedResult } from "./glo";
import { historyConditions } from "./history-query";
import { PRIZE_TYPES, type LotteryResult, type PrizeGroup, type PrizeType } from "./types";

const toDbDate = (date: string) => new Date(`${date}T00:00:00Z`);
const fromDbDate = (d: Date) => d.toISOString().slice(0, 10);

const drawInclude = { prizes: true } satisfies Prisma.DrawInclude;
type DrawRow = Prisma.DrawGetPayload<{ include: typeof drawInclude }>;

function rowToResult(row: DrawRow): LotteryResult {
  const prizes = Object.fromEntries(
    PRIZE_TYPES.map((type): [PrizeType, PrizeGroup] => {
      const rows = row.prizes.filter((p) => p.type === type);
      return [type, { type, amount: rows[0]?.amount ?? 0, numbers: rows.map((p) => p.number).sort() }];
    }),
  ) as Record<PrizeType, PrizeGroup>;
  return { date: fromDbDate(row.drawDate), pdfUrl: row.pdfUrl, youtubeUrl: row.youtubeUrl, prizes };
}

/** บันทึกผลลง DB (เฉพาะผลที่ครบทุกรางวัลแล้ว) คืน true ถ้าบันทึก */
export async function saveDraw({ result, raw }: FetchedResult): Promise<boolean> {
  if (!prisma || !isComplete(result)) return false;
  const drawDate = toDbDate(result.date);
  const data = {
    pdfUrl: result.pdfUrl,
    youtubeUrl: result.youtubeUrl,
    raw: raw as Prisma.InputJsonValue,
  };
  await prisma.$transaction(async (tx) => {
    const draw = await tx.draw.upsert({
      where: { drawDate },
      create: { drawDate, ...data },
      update: data,
    });
    await tx.prizeNumber.deleteMany({ where: { drawId: draw.id } });
    await tx.prizeNumber.createMany({
      data: PRIZE_TYPES.flatMap((type) =>
        result.prizes[type].numbers.map((number) => ({
          drawId: draw.id,
          type,
          number,
          amount: result.prizes[type].amount,
        })),
      ),
    });
  });
  return true;
}

async function findDraw(date: string): Promise<LotteryResult | null> {
  if (!prisma) return null;
  const row = await prisma.draw.findUnique({ where: { drawDate: toDbDate(date) }, include: drawInclude });
  return row ? rowToResult(row) : null;
}

export async function hasDraw(date: string): Promise<boolean> {
  if (!prisma) return false;
  return (await prisma.draw.count({ where: { drawDate: toDbDate(date) } })) > 0;
}

/** ผลงวดล่าสุด (เช็กกับกองสลากทุก ~10 นาที เพื่อให้ได้ผลใหม่ในวันออกรางวัล) */
export async function getLatestResult(): Promise<LotteryResult | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  cacheTag("latest");

  try {
    const fetched = await fetchLatest();
    if (fetched) {
      await saveDraw(fetched).catch((e) => console.error("saveDraw failed", e));
      return fetched.result;
    }
  } catch (e) {
    console.error("fetchLatest failed, falling back to DB", e);
  }
  if (!prisma) return null;
  const row = await prisma.draw.findFirst({ orderBy: { drawDate: "desc" }, include: drawInclude });
  return row ? rowToResult(row) : null;
}

/** ผลรายงวด (date = YYYY-MM-DD) */
export async function getResultByDate(date: string): Promise<LotteryResult | null> {
  "use cache";
  cacheLife("max");
  cacheTag(`draw-${date}`);

  const stored = await findDraw(date);
  if (stored) return stored;

  const fetched = await fetchByDate(date);
  if (!fetched) {
    cacheLife("hours"); // วันนี้อาจยังไม่ออก ลองใหม่ภายหลัง
    return null;
  }
  if (!isComplete(fetched.result)) cacheLife("minutes");
  await saveDraw(fetched).catch((e) => console.error("saveDraw failed", e));
  return fetched.result;
}

/** รายการวันออกรางวัล ใหม่ → เก่า */
export async function getDrawDates(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("draws");

  const year = Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Bangkok", year: "numeric" }));
  const [fromGlo, fromDb] = await Promise.all([
    Promise.all([fetchDrawDates(year), fetchDrawDates(year - 1)])
      .then((r) => r.flat())
      .catch(() => [] as string[]),
    prisma
      ? prisma.draw
          .findMany({ select: { drawDate: true }, orderBy: { drawDate: "desc" } })
          .then((rows) => rows.map((r) => fromDbDate(r.drawDate)))
      : Promise.resolve([] as string[]),
  ]);
  return [...new Set([...fromGlo, ...fromDb])].sort().reverse();
}

/**
 * ผลล่าสุดแบบสด สำหรับช่วงถ่ายทอดสด: cache สั้นมาก (~15 วินาที) เพื่อให้ผู้ใช้หลายคน
 * ที่ดึงพร้อมกันยิง API กองสลากแค่ครั้งเดียวต่อรอบ
 */
export async function getLiveResult(): Promise<LotteryResult | null> {
  "use cache";
  cacheLife({ stale: 10, revalidate: 15, expire: 60 });
  cacheTag("live");

  const fetched = await fetchLatest();
  if (!fetched) return null;
  if (isComplete(fetched.result)) {
    await saveDraw(fetched).catch((e) => console.error("saveDraw failed", e));
  }
  return fetched.result;
}

export interface HistoryHit {
  date: string;
  type: PrizeType;
  number: string;
  amount: number;
}

export interface HistoryResult {
  hits: HistoryHit[];
  /** จำนวนงวดที่มีในฐานข้อมูล และงวดแรกสุด (บอกผู้ใช้ว่าค้นย้อนไปถึงไหน) */
  draws: number;
  since: string | null;
}

/** เลขนี้เคยออกงวดไหนบ้าง (ค้นจากงวดที่เก็บใน DB) */
export async function searchHistory(input: string): Promise<HistoryResult | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("draws");

  const conditions = historyConditions(input);
  if (!conditions || !prisma) return null;
  const [rows, draws, first] = await Promise.all([
    prisma.prizeNumber.findMany({
      where: { OR: conditions.map((c) => ({ number: c.number, type: { in: c.types } })) },
      select: { type: true, number: true, amount: true, draw: { select: { drawDate: true } } },
      orderBy: { draw: { drawDate: "desc" } },
      take: 300,
    }),
    prisma.draw.count(),
    prisma.draw.findFirst({ orderBy: { drawDate: "asc" }, select: { drawDate: true } }),
  ]);
  return {
    hits: rows.map((r) => ({ date: fromDbDate(r.draw.drawDate), type: r.type, number: r.number, amount: r.amount })),
    draws,
    since: first ? fromDbDate(first.drawDate) : null,
  };
}
