import { searchHistory } from "@/lib/lotto/repo";

export async function GET(_req: Request, ctx: RouteContext<"/api/history/[number]">) {
  const { number } = await ctx.params;
  if (!/^(\d{2}|\d{3}|\d{6})$/.test(number)) {
    return Response.json({ error: "กรอกเลข 2, 3 หรือ 6 หลัก" }, { status: 400 });
  }
  const result = await searchHistory(number);
  if (!result) return Response.json({ error: "ค้นหาไม่ได้ชั่วคราว" }, { status: 503 });
  return Response.json(result);
}
