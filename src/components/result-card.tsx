"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BookmarkCheck, BookmarkPlus, CircleCheckBig, CircleX, Clock, Share2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addTicket, hasTicket, useMyTickets } from "@/lib/client/my-tickets";
import { shareResultImage } from "@/lib/client/share-image";
import { speak, spellDigits, useSpeechSupported } from "@/lib/client/speech";
import type { CheckResult } from "@/lib/lotto/check";
import { baht } from "@/lib/thai-date";

/** ข้อความสำหรับอ่านออกเสียง/โปรแกรมอ่านหน้าจอ */
export function resultMessage(result: CheckResult, complete: boolean, spell = false) {
  const n = spell ? spellDigits(result.ticket) : result.ticket;
  if (result.hits.length) {
    const parts = result.hits.map((h) => (h.count > 1 ? `${h.label} ${h.count} รางวัล` : h.label));
    return `เลข ${n} ถูก ${parts.join(" และ ")} รวม ${baht(result.total)}`;
  }
  return complete ? `เลข ${n} ไม่ถูกรางวัล` : `เลข ${n} ยังไม่ถูกรางวัลที่ออกแล้ว ผลยังออกไม่ครบ`;
}

export function ResultCard({ result, complete }: { result: CheckResult; complete: boolean }) {
  if (result.hits.length === 0 && !complete) {
    return (
      <div className="flex items-center gap-4 rounded-2xl bg-accent p-5 text-accent-foreground">
        <Clock className="size-12 shrink-0" aria-hidden />
        <div>
          <p className="text-[1.5rem] leading-tight font-extrabold">ยังไม่ถูกรางวัลที่ออกแล้ว</p>
          <p className="text-lg">ผลยังออกไม่ครบ ระบบจะตรวจให้ใหม่อัตโนมัติ</p>
        </div>
      </div>
    );
  }
  if (result.hits.length === 0) {
    return (
      <div className="flex items-center gap-4 rounded-2xl bg-muted p-5">
        <CircleX className="size-12 shrink-0 text-muted-foreground" aria-hidden />
        <div>
          <p className="text-[1.75rem] leading-tight font-extrabold">ไม่ถูกรางวัล</p>
          <p className="text-lg text-muted-foreground">เป็นกำลังใจให้งวดหน้า</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-success p-4 text-white">
      <div className="flex items-center gap-3">
        <CircleCheckBig className="size-12 shrink-0" aria-hidden />
        <p className="text-[1.875rem] leading-tight font-extrabold">
          ยินดีด้วย!
          <br />
          ถูกรางวัล
        </p>
      </div>
      <ul className="flex flex-col gap-1 rounded-xl bg-white p-3 text-foreground">
        {result.hits.map((h) => (
          <li key={h.type} className="flex flex-wrap items-baseline justify-between gap-x-3 text-xl">
            <span className="font-bold whitespace-nowrap">
              {h.label}
              {h.count > 1 && ` × ${h.count}`}
            </span>
            <span className="ml-auto font-extrabold whitespace-nowrap text-success">{baht(h.amount * h.count)}</span>
          </li>
        ))}
        {(result.hits.length > 1 || result.hits[0].count > 1) && (
          <li className="mt-1 flex items-center justify-between gap-3 border-t-2 border-border pt-2 text-xl">
            <span className="font-bold">รวม</span>
            <span className="font-extrabold text-success">{baht(result.total)}</span>
          </li>
        )}
      </ul>
      <p className="text-base">
        {complete
          ? "โปรดตรวจสอบกับใบตรวจผลของกองสลากอีกครั้งก่อนขึ้นเงินรางวัล"
          : "ผลยังออกไม่ครบ อาจถูกรางวัลเพิ่มได้ ระบบจะตรวจให้ใหม่อัตโนมัติ"}
      </p>
    </div>
  );
}

/** ปุ่ม "ฟังผล" "แชร์ผล" และ "บันทึกสลาก" ใต้ผลตรวจ */
export function ResultActions({ result, complete, drawDate }: { result: CheckResult; complete: boolean; drawDate: string }) {
  const canSpeak = useSpeechSupported();
  const [sharing, setSharing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const btn = "h-auto min-h-14 border-2 text-lg font-bold whitespace-normal";

  async function share() {
    setSharing(true);
    setNote(null);
    try {
      const r = await shareResultImage(result, complete, drawDate);
      if (r === "downloaded") setNote("บันทึกรูปผลตรวจลงเครื่องแล้ว");
    } catch {
      setNote("สร้างรูปไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {canSpeak && (
        <Button size="lg" variant="outline" className={btn} onClick={() => speak(resultMessage(result, complete, true))}>
          <Volume2 className="size-6" aria-hidden />
          ฟังผล
        </Button>
      )}
      <Button size="lg" variant="outline" className={btn} onClick={share} disabled={sharing}>
        <Share2 className="size-6" aria-hidden />
        {sharing ? "กำลังสร้างรูป…" : "แชร์ผล"}
      </Button>
      <SaveTicketButton number={result.ticket} drawDate={drawDate} className={canSpeak ? "col-span-2" : ""} />
      {note && (
        <p role="status" className="col-span-2 text-center text-lg font-bold text-success">
          {note}
        </p>
      )}
    </div>
  );
}

const noop = () => () => {};

export function SaveTicketButton({ number, drawDate, className = "" }: { number: string; drawDate: string; className?: string }) {
  useMyTickets(); // render ใหม่เมื่อรายการเปลี่ยน
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const saved = mounted && hasTicket(number, drawDate);
  const [justSaved, setJustSaved] = useState(false);

  if (saved) {
    return (
      <Link
        href="/my-tickets"
        className={`flex min-h-14 items-center justify-center gap-2 rounded-lg border-2 px-2 text-center leading-tight border-success bg-success-soft text-lg font-bold text-success ${className}`}
      >
        <BookmarkCheck className="size-6" aria-hidden />
        {justSaved ? "บันทึกแล้ว" : "อยู่ในสลากของฉัน"}
      </Link>
    );
  }
  return (
    <Button
      size="lg"
      variant="outline"
      className={`h-auto min-h-14 border-2 text-lg font-bold whitespace-normal ${className}`}
      onClick={() => {
        addTicket(number, drawDate);
        setJustSaved(true);
      }}
    >
      <BookmarkPlus className="size-6" aria-hidden />
      บันทึกสลาก
    </Button>
  );
}
