"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { CircleCheckBig, CircleX, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { checkTicket, isComplete, type CheckResult } from "@/lib/lotto/check";
import type { LotteryResult } from "@/lib/lotto/types";
import { baht } from "@/lib/thai-date";

export function TicketChecker({ result }: { result: LotteryResult }) {
  const [value, setValue] = useState("");
  // เก็บแค่เลขที่ตรวจ แล้วคำนวณผลใหม่ทุกครั้งที่ผลรางวัลอัปเดต (ระหว่างถ่ายทอดสด)
  const [tickets, setTickets] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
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

      {current ? (
        <>
          <ResultCard result={current} complete={complete} />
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
        {current
          ? current.hits.length
            ? `เลข ${current.ticket} ถูก ${current.hits.map((h) => h.label).join(" และ ")} รวม ${baht(current.total)}`
            : complete
              ? `เลข ${current.ticket} ไม่ถูกรางวัล`
              : `เลข ${current.ticket} ยังไม่ถูกรางวัลที่ออกแล้ว ผลยังออกไม่ครบ`
          : ""}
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

function ResultCard({ result, complete }: { result: CheckResult; complete: boolean }) {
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
