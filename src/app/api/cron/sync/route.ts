import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { fetchLatest } from "@/lib/lotto/glo";
import { saveDraw } from "@/lib/lotto/repo";
import { notifyDraw } from "@/lib/push";

// เรียกโดย Vercel Cron (ดู vercel.json) — ดึงงวดล่าสุดมาเก็บใน Neon แล้วล้าง cache
export async function GET(req: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const fetched = await fetchLatest();
  if (!fetched) return Response.json({ saved: false, reason: "no result" });

  const saved = await saveDraw(fetched);
  revalidateTag("latest", "max");
  revalidateTag("draws", "max");
  revalidateTag(`draw-${fetched.result.date}`, "max");
  // สำรองกรณีไม่มีใครเปิดแอปช่วงผลออก (ปกติ /api/live ส่งแจ้งเตือนไปก่อนแล้ว)
  const notified = saved ? await notifyDraw(fetched.result).catch((e) => (console.error("notify failed", e), null)) : null;
  return Response.json({ date: fetched.result.date, saved, notified });
}
