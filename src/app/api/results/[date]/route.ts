import { getResultByDate } from "@/lib/lotto/repo";

export async function GET(_req: Request, ctx: RouteContext<"/api/results/[date]">) {
  const { date } = await ctx.params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "รูปแบบวันที่ต้องเป็น YYYY-MM-DD" }, { status: 400 });
  }
  const result = await getResultByDate(date);
  if (!result) return Response.json({ error: "ไม่มีการออกรางวัลในวันนี้" }, { status: 404 });
  return Response.json(result);
}
