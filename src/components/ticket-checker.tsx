"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Camera, ImageUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ResultActions, ResultCard, resultMessage } from "@/components/result-card";
import { setPendingImage } from "@/lib/client/pending-image";
import { checkTicket, isComplete } from "@/lib/lotto/check";
import type { LotteryResult } from "@/lib/lotto/types";
import { baht } from "@/lib/thai-date";

export function TicketChecker({ result }: { result: LotteryResult }) {
  const [value, setValue] = useState("");
  // เก็บแค่เลขที่ตรวจ แล้วคำนวณผลใหม่ทุกครั้งที่ผลรางวัลอัปเดต (ระหว่างถ่ายทอดสด)
  const [tickets, setTickets] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const scanHref = `/scan?date=${result.date}`;
  const complete = isComplete(result);

  const history = useMemo(() => tickets.map((t) => checkTicket(t, result)), [tickets, result]);
  const current = history[0]?.ticket === value ? history[0] : null;

  // สั่นเมื่อเลขที่กำลังดูถูกรางวัลเพิ่ม (ทั้งตอนกดตรวจ และตอนผลสดออกมาตรงกัน)
  const hitCount = current?.hits.length ?? 0;
  const prevHits = useRef(0);
  useEffect(() => {
    if (hitCount > prevHits.current) navigator.vibrate?.([200, 100, 200]);
    prevHits.current = hitCount;
  }, [hitCount]);

  function check(ticket: string) {
    if (ticket.length !== 6) return;
    prevHits.current = 0;
    setTickets((t) => [ticket, ...t.filter((x) => x !== ticket)].slice(0, 20));
  }

  function next() {
    setValue("");
    inputRef.current?.focus();
  }

  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5">
      <label htmlFor="ticket" className="text-[1.375rem] font-bold">
        กรอกเลขสลาก 6 หลัก
      </label>
      <InputOTP
        id="ticket"
        ref={inputRef}
        maxLength={6}
        value={value}
        onChange={setValue}
        onComplete={check}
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
              className="lotto-num h-16 w-full rounded-lg border-2 border-primary/60 bg-card text-4xl font-extrabold first:rounded-lg first:border-l-2 last:rounded-lg data-[active=true]:border-primary data-[active=true]:bg-secondary data-[active=true]:ring-primary/30"
            />
          ))}
        </InputOTPGroup>
      </InputOTP>

      {!current && (
        <div className="grid grid-cols-2 gap-3">
          <Link
            href={scanHref}
            className="flex h-16 items-center justify-center gap-2 rounded-lg border-2 border-primary bg-secondary text-xl font-bold text-primary"
          >
            <Camera className="size-7" aria-hidden />
            ถ่ายรูป
          </Link>
          <label className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary bg-secondary text-xl font-bold text-primary focus-within:ring-3 focus-within:ring-primary/40">
            <ImageUp className="size-7" aria-hidden />
            เลือกรูป
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setPendingImage(file);
                router.push(`${scanHref}&from=upload`);
              }}
            />
          </label>
        </div>
      )}

      {current ? (
        <>
          <ResultCard result={current} complete={complete} />
          <ResultActions result={current} complete={complete} drawDate={result.date} />
          <Button size="xl" onClick={next}>
            ตรวจใบต่อไป
          </Button>
        </>
      ) : (
        <Button size="xl" onClick={() => check(value)} disabled={value.length !== 6}>
          ตรวจรางวัล
        </Button>
      )}

      {/* ประกาศผลให้โปรแกรมอ่านหน้าจอ */}
      <p className="sr-only" aria-live="polite">
        {current ? resultMessage(current, complete) : ""}
      </p>

      {history.length > 1 && (
        <div className="flex flex-col gap-2 border-t-2 border-border pt-4">
          <h3 className="text-lg font-bold text-muted-foreground">ตรวจไปแล้ว</h3>
          <ul className="flex flex-col gap-1">
            {history.slice(1).map((h) => (
              <li key={h.ticket} className="flex items-center justify-between gap-3 text-lg">
                <span className="lotto-num text-xl font-bold">{h.ticket}</span>
                {h.hits.length ? (
                  <span className="font-bold text-success">ถูก {baht(h.total)}</span>
                ) : (
                  <span className="text-muted-foreground">{complete ? "ไม่ถูกรางวัล" : "ยังไม่ถูก · รอผล"}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
