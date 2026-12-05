// อ่านเลขสลากจากรูป ทำงานบนเครื่องผู้ใช้ทั้งหมด (ไม่อัปโหลดรูปขึ้น server)
// ใช้ได้เฉพาะฝั่ง browser: import แบบ dynamic จาก client component
import type { Worker } from "tesseract.js";
import { pickCandidates, type OcrLine, type TicketCandidate } from "./candidates";

export interface Crop {
  /** สัดส่วน 0–1 ของภาพต้นฉบับ */
  x: number;
  y: number;
  width: number;
  height: number;
}

const TARGET = 1800; // ความยาวด้านยาวหลังปรับขนาด (OCR อ่านตัวเลขเล็กได้ดีขึ้นเมื่อภาพใหญ่พอ)

/** ตัดภาพ (ถ้ามี) ปรับขนาด แปลงเป็นขาวดำ และยืดคอนทราสต์ */
export function prepareImage(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  crop?: Crop,
): HTMLCanvasElement {
  const sx = crop ? crop.x * sourceWidth : 0;
  const sy = crop ? crop.y * sourceHeight : 0;
  const sw = crop ? crop.width * sourceWidth : sourceWidth;
  const sh = crop ? crop.height * sourceHeight : sourceHeight;
  const scale = TARGET / Math.max(sw, sh);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = g;
    hist[g]++;
  }
  // ตัดค่าที่มืด/สว่างสุด 2% ออกก่อนยืดคอนทราสต์ (กันแสงสะท้อนหรือเงา)
  const total = d.length / 4;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]) < total * 0.02; lo++);
  for (let acc = 0; hi > 0 && (acc += hist[hi]) < total * 0.02; hi--);
  const range = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / range));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

let workerPromise: Promise<Worker> | null = null;

/** สร้าง worker ครั้งเดียวแล้วใช้ซ้ำ (ครั้งแรกต้องโหลดข้อมูลภาษา ~ไม่กี่ MB แล้ว cache ไว้ในเครื่อง) */
function getWorker(): Promise<Worker> {
  workerPromise ??= (async () => {
    const { createWorker, PSM } = await import("tesseract.js");
    const worker = await createWorker("eng");
    await worker.setParameters({
      tessedit_char_whitelist: "0123456789",
      tessedit_pageseg_mode: PSM.SPARSE_TEXT,
      user_defined_dpi: "300",
    });
    return worker;
  })().catch((e) => {
    workerPromise = null;
    throw e;
  });
  return workerPromise;
}

/** โหลด OCR ล่วงหน้า (เรียกตอนเปิดหน้ากล้อง เพื่อให้กดถ่ายแล้วได้ผลเร็ว) */
export function warmUpOcr() {
  getWorker().catch(() => {});
}

export async function readTicketNumber(canvas: HTMLCanvasElement): Promise<TicketCandidate[]> {
  const worker = await getWorker();
  const { data } = await worker.recognize(canvas, {}, { blocks: true });
  const lines: OcrLine[] = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
  return pickCandidates(lines);
}

/** โหลดไฟล์รูปเป็น ImageBitmap (หมุนภาพตาม EXIF ให้อัตโนมัติ) */
export async function loadImageFile(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}
