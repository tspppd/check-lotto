import { revalidateTag } from "next/cache";
import { after, connection } from "next/server";
import { isComplete } from "@/lib/lotto/check";
import { bangkokToday } from "@/lib/lotto/live";
import { getLiveResult } from "@/lib/lotto/repo";
import { notifyDraw } from "@/lib/push";

const noStore = { "Cache-Control": "no-store" };

// หน้าจอเรียกทุก ~20 วินาทีระหว่างถ่ายทอดสด
export async function GET(req: Request) {
  await connection(); // ผลสดต้องดึงตอนมีคนเรียกเสมอ ไม่ prerender ตอน build
  if (process.env.NODE_ENV !== "production" && new URL(req.url).searchParams.has("mock")) {
    const { mockLiveResult } = await import("@/lib/lotto/mock-live");
    return Response.json(mockLiveResult(), { headers: noStore });
  }

  try {
    const result = await getLiveResult();
    if (!result) return Response.json({ result: null, complete: false }, { headers: noStore });
    const complete = isComplete(result);
    // ผลงวดวันนี้ออกครบแล้ว → ให้หน้าแรกและรายการงวดอัปเดตตาม
    if (complete && result.date === bangkokToday()) {
      revalidateTag("latest", "max");
      revalidateTag("draws", "max");
      // แจ้งเตือนหลังตอบกลับไปแล้ว ไม่ให้ผู้ใช้รอ (notifyDraw ส่งครั้งเดียวต่องวด)
      after(() => notifyDraw(result).catch((e) => console.error("notify failed", e)));
    }
    return Response.json({ result, complete }, { headers: noStore });
  } catch (e) {
    console.error("live fetch failed", e);
    return Response.json({ error: "ดึงผลจากกองสลากไม่สำเร็จ" }, { status: 502, headers: noStore });
  }
}
