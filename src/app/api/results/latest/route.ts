import { getLatestResult } from "@/lib/lotto/repo";

export async function GET() {
  const result = await getLatestResult();
  if (!result) return Response.json({ error: "ไม่พบผลรางวัล" }, { status: 404 });
  return Response.json(result);
}
