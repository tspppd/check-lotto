import { getDrawDates } from "@/lib/lotto/repo";

export async function GET() {
  return Response.json({ dates: await getDrawDates() });
}
