"use client";
// สร้างรูปผลตรวจ (1080×1080) บนเครื่องผู้ใช้ด้วย canvas แล้วแชร์ผ่านเมนูแชร์ของโทรศัพท์ (LINE, Facebook ฯลฯ)
import type { CheckResult } from "@/lib/lotto/check";
import { baht, thaiDate } from "@/lib/thai-date";

const SIZE = 1080;
const C = { bg: "#fffbf2", fg: "#1a2433", muted: "#5b6472", header: "#1a2b4c", success: "#0f6b3a", soft: "#fff4d6", border: "#e7dfcc" };

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}

export async function renderResultImage(check: CheckResult, complete: boolean, drawDate: string): Promise<Blob> {
  // ใช้ฟอนต์ Sarabun ที่หน้าเว็บโหลดไว้แล้ว (ชื่อฟอนต์จาก next/font ถูกสุ่ม จึงอ่านจาก CSS)
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all([document.fonts.load(`800 80px ${family}`), document.fonts.load(`400 40px ${family}`)]);
  const font = (weight: number, px: number) => `${weight} ${px}px ${family}`;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";

  g.fillStyle = C.bg;
  g.fillRect(0, 0, SIZE, SIZE);
  g.fillStyle = C.header;
  g.fillRect(0, 0, SIZE, 170);
  g.fillStyle = "#fff";
  g.font = font(800, 72);
  g.fillText("ผลตรวจสลาก", SIZE / 2, 88);

  g.fillStyle = C.muted;
  g.font = font(600, 44);
  g.fillText(`งวดวันที่ ${thaiDate(drawDate)}`, SIZE / 2, 250);

  // เลขสลาก วาดทีละหลักให้ระยะห่างเท่ากันทุกเบราว์เซอร์
  g.fillStyle = C.fg;
  g.font = font(800, 190);
  const step = 135;
  [...check.ticket].forEach((d, i) => g.fillText(d, SIZE / 2 + (i - 2.5) * step, 400));

  // กล่องผล สูงตามจำนวนบรรทัด และจัดกึ่งกลางในพื้นที่ใต้เลขสลาก
  const lines = check.hits.slice(0, 3);
  const showTotal = check.hits.length > 1 || (check.hits[0]?.count ?? 0) > 1;
  const boxH = check.hits.length ? 170 + lines.length * 64 + (showTotal ? 80 : 0) : 300;
  const top = Math.round(735 - boxH / 2);
  if (check.hits.length) {
    roundRect(g, 70, top, SIZE - 140, boxH, 40, C.success);
    g.fillStyle = "#fff";
    g.font = font(800, 76);
    g.fillText("ยินดีด้วย! ถูกรางวัล", SIZE / 2, top + 85);
    lines.forEach((h, i) => {
      g.font = font(600, 46);
      g.fillText(`${h.label}${h.count > 1 ? ` × ${h.count}` : ""}  ${baht(h.amount * h.count)}`, SIZE / 2, top + 175 + i * 64);
    });
    if (showTotal) {
      g.font = font(800, 54);
      g.fillText(`รวม ${baht(check.total)}`, SIZE / 2, top + boxH - 60);
    }
  } else {
    roundRect(g, 70, top, SIZE - 140, boxH, 40, complete ? "#efece4" : C.soft);
    g.fillStyle = complete ? C.fg : "#6b4a00";
    g.font = font(800, 80);
    g.fillText(complete ? "ไม่ถูกรางวัล" : "ยังไม่ถูกรางวัลที่ออกแล้ว", SIZE / 2, top + 110);
    g.font = font(400, 46);
    g.fillText(complete ? "เป็นกำลังใจให้งวดหน้า" : "ผลยังออกไม่ครบ", SIZE / 2, top + 200);
  }

  g.fillStyle = C.muted;
  g.font = font(400, 34);
  g.fillText(`ตรวจด้วยแอปตรวจสลาก · ${location.host}`, SIZE / 2, 990);
  g.font = font(400, 28);
  g.fillText("ไม่ใช่แอปทางการของสำนักงานสลากกินแบ่งรัฐบาล", SIZE / 2, 1040);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

/** แชร์รูปด้วยเมนูแชร์ของเครื่อง ถ้าไม่รองรับให้ดาวน์โหลดรูปแทน คืน "shared" | "downloaded" | "cancelled" */
export async function shareResultImage(check: CheckResult, complete: boolean, drawDate: string) {
  const blob = await renderResultImage(check, complete, drawDate);
  const file = new File([blob], `ผลสลาก-${check.ticket}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "ผลตรวจสลาก" });
      return "shared" as const;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled" as const;
      throw e;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded" as const;
}
