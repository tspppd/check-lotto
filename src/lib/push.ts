// ส่ง Web Push แจ้งผลรางวัล (ฝั่ง server เท่านั้น)
import webpush from "web-push";
import { prisma } from "@/lib/db";
import type { LotteryResult } from "@/lib/lotto/types";
import { thaiDate } from "@/lib/thai-date";

const DAY = 86_400_000;

let configured: boolean | null = null;

/** ตั้งค่า VAPID ครั้งเดียว คืน false ถ้ายังไม่ได้ใส่ env (ระบบแจ้งเตือนจะปิดอยู่เฉย ๆ) */
export function pushConfigured(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (configured = false);
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", pub, priv);
  } catch (e) {
    // ค่าผิดรูปแบบ (เช่น VAPID_SUBJECT ไม่มี mailto:) ปิดระบบแจ้งเตือนแทนที่จะทำให้ API พัง
    console.error("VAPID config invalid, push disabled:", (e as Error).message);
    return (configured = false);
  }
  return (configured = true);
}

export function drawMessage(result: LotteryResult) {
  const first = result.prizes.FIRST.numbers[0];
  const last2 = result.prizes.LAST2.numbers[0];
  return {
    title: `ผลสลากงวด ${thaiDate(result.date)} ออกแล้ว`,
    body: `รางวัลที่ 1: ${first} · เลขท้าย 2 ตัว: ${last2}\nแตะเพื่อตรวจสลากของคุณ`,
    url: "/my-tickets",
    tag: `draw-${result.date}`,
  };
}

/**
 * แจ้งทุกเครื่องว่าผลงวดนี้ออกครบแล้ว ส่งครั้งเดียวต่องวด
 * (จองสิทธิ์ส่งด้วย updateMany ... notifiedAt: null ถ้าถูกเรียกพร้อมกันหลายที่ จะมีแค่ที่เดียวที่ได้ส่ง)
 */
export async function notifyDraw(result: LotteryResult): Promise<{ sent: number; removed: number } | null> {
  if (!prisma || !pushConfigured()) return null;
  // ส่งเฉพาะงวดล่าสุดจริง ๆ ไม่ส่งงวดเก่าที่เพิ่งถูกบันทึกย้อนหลัง
  if (Date.now() - Date.parse(`${result.date}T00:00:00+07:00`) > 2 * DAY) return null;

  const claimed = await prisma.draw.updateMany({
    where: { drawDate: new Date(`${result.date}T00:00:00Z`), notifiedAt: null },
    data: { notifiedAt: new Date() },
  });
  if (claimed.count === 0) return null;

  const payload = JSON.stringify(drawMessage(result));
  const subs = await prisma.pushSubscription.findMany({ select: { id: true, endpoint: true, keys: true } });
  const gone: string[] = [];
  let sent = 0;

  // ส่งทีละ 50 เครื่อง
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(
      subs.slice(i, i + 50).map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: s.keys as { p256dh: string; auth: string } },
            payload,
            { TTL: 6 * 3600, urgency: "high" },
          );
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          // 404/410 = ผู้ใช้ยกเลิกหรือถอนแอปแล้ว ลบทิ้ง
          if (status === 404 || status === 410) gone.push(s.id);
          else console.error("push failed", status, s.endpoint.slice(0, 60));
        }
      }),
    );
  }
  if (gone.length) await prisma.pushSubscription.deleteMany({ where: { id: { in: gone } } });
  return { sent, removed: gone.length };
}
