"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Camera, Flashlight, ImageUp, LoaderCircle, RotateCcw, TriangleAlert } from "lucide-react";
import { ResultActions, ResultCard } from "@/components/result-card";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { takePendingImage } from "@/lib/client/pending-image";
import { checkTicket, isComplete, type CheckResult } from "@/lib/lotto/check";
import type { LotteryResult } from "@/lib/lotto/types";
import { LOW_CONFIDENCE, type TicketCandidate } from "@/lib/ocr/candidates";
import type { Crop } from "@/lib/ocr/read-ticket";
import { cn } from "@/lib/utils";
import { thaiDate } from "@/lib/thai-date";

type Step =
  | { kind: "camera" }
  | { kind: "no-camera"; reason: string }
  | { kind: "processing"; preview: string }
  | { kind: "confirm"; preview: string; candidates: TicketCandidate[] }
  | { kind: "result"; check: CheckResult; complete: boolean; date: string };

// กรอบเล็งบนจอ (สัดส่วนของภาพจากกล้อง) เลขสลากอยู่แถบบนของใบ ให้ผู้ใช้เล็งเฉพาะแถบนั้น
const GUIDE: Crop = { x: 0.06, y: 0.3, width: 0.88, height: 0.4 };

const ocr = () => import("@/lib/ocr/read-ticket");

export function Scanner({ dates }: { dates: string[] }) {
  const params = useSearchParams();
  const want = params.get("date");
  const fromUpload = params.get("from") === "upload";
  const [step, setStep] = useState<Step>({ kind: "camera" });
  const [date, setDate] = useState(want && dates.includes(want) ? want : (dates[0] ?? ""));
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [torch, setTorch] = useState<boolean | null>(null); // null = เครื่องไม่รองรับไฟฉาย
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pendingFile = useRef<File | null | undefined>(undefined);
  const session = useRef(0); // กันกรณีปิดหน้า/กดซ้ำระหว่างรอขออนุญาตกล้อง

  function stopCamera() {
    session.current++;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setTorch(null);
  }

  async function startCamera() {
    setError(null);
    setStep({ kind: "camera" });
    const id = ++session.current;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStep({ kind: "no-camera", reason: "เบราว์เซอร์นี้เปิดกล้องในหน้าเว็บไม่ได้" });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (id !== session.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => {});
      }
      const caps = stream.getVideoTracks()[0].getCapabilities?.() as { torch?: boolean } | undefined;
      if (caps?.torch) setTorch(false);
    } catch (e) {
      if (id !== session.current) return;
      const denied = e instanceof DOMException && e.name === "NotAllowedError";
      setStep({
        kind: "no-camera",
        reason: denied ? "ยังไม่ได้อนุญาตให้ใช้กล้อง" : "เปิดกล้องไม่ได้",
      });
    }
  }

  async function recognize(source: CanvasImageSource, width: number, height: number, crop?: Crop) {
    setError(null);
    const { prepareImage, readTicketNumber } = await ocr();
    const canvas = prepareImage(source, width, height, crop);
    const preview = canvas.toDataURL("image/jpeg", 0.7);
    setStep({ kind: "processing", preview });
    try {
      const candidates = await readTicketNumber(canvas);
      setValue(candidates[0]?.number ?? "");
      setStep({ kind: "confirm", preview, candidates });
    } catch {
      setValue("");
      setError("โหลดตัวอ่านเลขไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่ หรือกรอกเลขเอง");
      setStep({ kind: "confirm", preview, candidates: [] });
    }
  }

  async function recognizeFile(file: File) {
    stopCamera();
    try {
      const { loadImageFile } = await ocr();
      const bitmap = await loadImageFile(file);
      await recognize(bitmap, bitmap.width, bitmap.height);
      bitmap.close();
    } catch {
      setError("เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น");
      setValue("");
      setStep({ kind: "confirm", preview: "", candidates: [] });
    }
  }

  // เริ่มต้น: ถ้าเลือกรูปมาจากหน้าแรกให้อ่านรูปนั้น ไม่งั้นเปิดกล้อง
  // ทำครั้งเดียวตอนเปิดหน้า (เลื่อนไป task ถัดไป เพื่อไม่ setState ระหว่าง effect)
  useEffect(() => {
    // เก็บไว้ใน ref: StrictMode ตอนพัฒนาเรียก effect สองรอบ แต่ takePendingImage ได้ไฟล์แค่ครั้งแรก
    if (pendingFile.current === undefined) pendingFile.current = fromUpload ? takePendingImage() : null;
    const file = pendingFile.current;
    const start = setTimeout(() => (file ? recognizeFile(file) : startCamera()), 0);
    ocr().then((m) => m.warmUpOcr());
    return () => {
      clearTimeout(start);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- เปิดกล้องครั้งเดียวตอนเข้าหน้า
  }, []);

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    // เก็บเผื่อขอบกรอบไว้เล็กน้อย กันเลขโดนตัด
    const pad = 0.04;
    const crop: Crop = {
      x: Math.max(0, GUIDE.x - pad),
      y: Math.max(0, GUIDE.y - pad),
      width: Math.min(1, GUIDE.width + pad * 2),
      height: Math.min(1, GUIDE.height + pad * 2),
    };
    const frame = document.createElement("canvas");
    frame.width = video.videoWidth;
    frame.height = video.videoHeight;
    frame.getContext("2d")!.drawImage(video, 0, 0);
    stopCamera();
    recognize(frame, frame.width, frame.height, crop);
  }

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || torch === null) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setTorch(null);
    }
  }

  async function check() {
    if (value.length !== 6 || !date) return;
    setError(null);
    try {
      const res = await fetch(`/api/results/${date}`);
      if (!res.ok) throw new Error(String(res.status));
      const result: LotteryResult = await res.json();
      setStep({ kind: "result", check: checkTicket(value, result), complete: isComplete(result), date });
    } catch {
      setError("โหลดผลรางวัลไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
    }
  }

  const fileInput = (label: string, primary = false) => (
    <label
      className={cn(
        "flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary text-xl font-bold focus-within:ring-3 focus-within:ring-primary/40",
        primary ? "bg-primary text-primary-foreground" : "bg-card text-primary",
      )}
    >
      <ImageUp className="size-7" aria-hidden />
      {label}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) recognizeFile(file);
        }}
      />
    </label>
  );

  return (
    <main className="flex flex-col gap-5 p-5">
      {step.kind === "camera" && (
        <>
          <div className="relative overflow-hidden rounded-3xl bg-black">
            {/* แสดงภาพตามสัดส่วนจริงของกล้อง กรอบเล็งจึงตรงกับส่วนที่ตัดไปอ่าน */}
            <video
              ref={(v) => {
                videoRef.current = v;
                if (v && streamRef.current && v.srcObject !== streamRef.current) {
                  v.srcObject = streamRef.current;
                  v.play().catch(() => {});
                }
              }}
              playsInline
              muted
              className="block min-h-64 w-full"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute rounded-xl border-4 border-[#ffd34d] shadow-[0_0_0_100vmax_rgba(0,0,0,0.45)]"
              style={{
                left: `${GUIDE.x * 100}%`,
                top: `${GUIDE.y * 100}%`,
                width: `${GUIDE.width * 100}%`,
                height: `${GUIDE.height * 100}%`,
              }}
            />
            {torch !== null && (
              <button
                type="button"
                onClick={toggleTorch}
                aria-pressed={torch}
                aria-label={torch ? "ปิดไฟฉาย" : "เปิดไฟฉาย"}
                className={cn(
                  "absolute top-3 right-3 flex size-14 items-center justify-center rounded-full",
                  torch ? "bg-[#ffd34d] text-black" : "bg-black/60 text-white",
                )}
              >
                <Flashlight className="size-7" aria-hidden />
              </button>
            )}
          </div>
          <p className="text-center text-xl font-bold">วางเลขสลาก 6 หลักให้อยู่ในกรอบสีเหลือง</p>
          <Button size="xl" onClick={capture}>
            <Camera className="size-7" aria-hidden />
            ถ่ายรูป
          </Button>
          {fileInput("เลือกรูปจากเครื่องแทน")}
        </>
      )}

      {step.kind === "no-camera" && (
        <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5">
          <p className="flex items-center gap-3 text-2xl font-extrabold">
            <TriangleAlert className="size-9 shrink-0 text-accent-foreground" aria-hidden />
            {step.reason}
          </p>
          <p className="text-lg">ถ่ายรูปด้วยกล้องของโทรศัพท์ หรือเลือกรูปสลากที่มีอยู่แล้วแทนได้</p>
          {/* capture เปิดแอปกล้องของเครื่องโดยตรง */}
          <label className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-xl font-bold text-primary-foreground">
            <Camera className="size-7" aria-hidden />
            เปิดแอปกล้อง
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) recognizeFile(file);
              }}
            />
          </label>
          {fileInput("เลือกรูปจากเครื่อง")}
          <Button size="lg" variant="ghost" className="h-14 text-lg font-bold" onClick={startCamera}>
            ลองเปิดกล้องอีกครั้ง
          </Button>
        </section>
      )}

      {step.kind === "processing" && (
        <section
          className="flex flex-col items-center gap-4 rounded-3xl border-2 border-border bg-card p-5"
          aria-live="polite"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- รูปจาก canvas ในเครื่อง */}
          <img src={step.preview} alt="รูปสลากที่ถ่าย" className="w-full rounded-xl" />
          <p className="flex items-center gap-3 text-2xl font-bold">
            <LoaderCircle className="size-8 animate-spin" aria-hidden />
            กำลังอ่านเลข…
          </p>
          <p className="text-center text-lg text-muted-foreground">ครั้งแรกอาจใช้เวลาสักครู่</p>
        </section>
      )}

      {step.kind === "confirm" && (
        <Confirm
          preview={step.preview}
          candidates={step.candidates}
          value={value}
          onChange={setValue}
          dates={dates}
          date={date}
          onDate={setDate}
          onCheck={check}
          onRetake={startCamera}
        />
      )}

      {step.kind === "result" && (
        <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5" aria-live="polite">
          <div className="text-center">
            <p className="text-lg text-muted-foreground">งวดวันที่ {thaiDate(step.date)}</p>
            <p className="lotto-num text-[2.75rem] leading-tight font-extrabold">{step.check.ticket}</p>
          </div>
          <ResultCard result={step.check} complete={step.complete} />
          <ResultActions result={step.check} complete={step.complete} drawDate={step.date} />
          <Button size="xl" onClick={startCamera}>
            <Camera className="size-7" aria-hidden />
            ตรวจใบต่อไป
          </Button>
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-[#fdecea] p-4 text-lg font-bold text-[#7a1f1a]">
          {error}
        </p>
      )}
    </main>
  );
}

function Confirm({
  preview,
  candidates,
  value,
  onChange,
  dates,
  date,
  onDate,
  onCheck,
  onRetake,
}: {
  preview: string;
  candidates: TicketCandidate[];
  value: string;
  onChange: (v: string) => void;
  dates: string[];
  date: string;
  onDate: (d: string) => void;
  onCheck: () => void;
  onRetake: () => void;
}) {
  const current = candidates.find((c) => c.number === value) ?? candidates[0];
  // ช่องที่อ่านได้ไม่ชัด และผู้ใช้ยังไม่ได้แก้ ให้เป็นสีเหลือง
  const unsure = (i: number) =>
    !!current && value[i] === current.number[i] && current.digits[i].confidence < LOW_CONFIDENCE;
  const anyUnsure = value.length === 6 && Array.from({ length: 6 }, (_, i) => unsure(i)).some(Boolean);

  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5">
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element -- รูปจาก canvas ในเครื่อง
        <img src={preview} alt="รูปสลากที่ถ่าย" className="max-h-48 w-full rounded-xl object-contain" />
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="scan-ticket" className="text-[1.375rem] font-bold">
          {candidates.length ? "เลขที่อ่านได้ ถูกต้องไหม?" : "อ่านเลขไม่ได้ กรุณากรอกเลขเอง"}
        </label>
        {anyUnsure && <p className="text-lg text-accent-foreground">ช่องสีเหลืองอ่านไม่ค่อยชัด โปรดดูให้แน่ใจ แตะเพื่อแก้ไขได้</p>}
      </div>

      <InputOTP
        id="scan-ticket"
        maxLength={6}
        value={value}
        onChange={onChange}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="off"
        aria-label="เลขสลาก 6 หลัก"
        containerClassName="w-full"
      >
        <InputOTPGroup className="grid w-full grid-cols-6 gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <InputOTPSlot
              key={i}
              index={i}
              className={cn(
                "lotto-num h-16 w-full rounded-lg border-2 border-primary/60 bg-card text-4xl font-extrabold first:rounded-lg first:border-l-2 last:rounded-lg data-[active=true]:border-primary data-[active=true]:ring-primary/30",
                unsure(i) ? "border-[#e0a800] bg-[#fff1b8]" : "data-[active=true]:bg-secondary",
              )}
            />
          ))}
        </InputOTPGroup>
      </InputOTP>

      {candidates.length > 1 && (
        <div className="flex flex-col gap-2">
          <p className="text-lg text-muted-foreground">หรือเลือกเลขอื่นที่พบในรูป</p>
          <div className="flex flex-wrap gap-2">
            {candidates.map((c) => (
              <button
                key={c.number}
                type="button"
                onClick={() => onChange(c.number)}
                aria-pressed={c.number === value}
                className={cn(
                  "lotto-num min-h-12 rounded-full border-2 px-4 text-xl font-bold",
                  c.number === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
                )}
              >
                {c.number}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-lg font-bold">ตรวจกับงวด</span>
        <select
          value={date}
          onChange={(e) => onDate(e.target.value)}
          className="h-14 rounded-lg border-2 border-border bg-card px-3 text-xl font-bold"
        >
          {dates.slice(0, 24).map((d, i) => (
            <option key={d} value={d}>
              {thaiDate(d)}
              {i === 0 ? " (ล่าสุด)" : ""}
            </option>
          ))}
        </select>
      </label>

      <Button size="xl" onClick={onCheck} disabled={value.length !== 6}>
        ถูกต้อง ตรวจเลย
      </Button>
      <Button size="lg" variant="outline" className="h-14 border-2 text-lg font-bold" onClick={onRetake}>
        <RotateCcw className="size-6" aria-hidden />
        ถ่ายใหม่
      </Button>
    </section>
  );
}
