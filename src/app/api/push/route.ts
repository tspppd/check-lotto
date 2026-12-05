import { z } from "zod";
import { prisma } from "@/lib/db";
import { pushConfigured } from "@/lib/push";

const subscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

async function parse(req: Request) {
  try {
    return subscriptionSchema.safeParse(await req.json());
  } catch {
    return null;
  }
}

/** ขอรับแจ้งเตือน */
export async function POST(req: Request) {
  if (!prisma || !pushConfigured()) return Response.json({ error: "ยังไม่เปิดระบบแจ้งเตือน" }, { status: 503 });
  const parsed = await parse(req);
  if (!parsed?.success) return Response.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const { endpoint, keys } = parsed.data;
  await prisma.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, keys }, update: { keys } });
  return Response.json({ ok: true });
}

/** ยกเลิกแจ้งเตือน */
export async function DELETE(req: Request) {
  if (!prisma) return Response.json({ ok: true });
  const parsed = await parse(req);
  const endpoint = parsed?.success ? parsed.data.endpoint : null;
  if (endpoint) await prisma.pushSubscription.deleteMany({ where: { endpoint } });
  return Response.json({ ok: true });
}
