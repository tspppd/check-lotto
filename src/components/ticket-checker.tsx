"use client";

import { useRef, useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { CircleCheckBig, CircleX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { checkTicket, type CheckResult } from "@/lib/lotto/check";
import type { LotteryResult } from "@/lib/lotto/types";
import { baht } from "@/lib/thai-date";

export function TicketChecker({ result }: { result: LotteryResult }) {
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<CheckResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = history[0]?.ticket === value ? history[0] : null;

  function check(ticket: string) {
    if (ticket.length !== 6) return;
    const r = checkTicket(ticket, result);
    setHistory((h) => [r, ...h.filter((x) => x.ticket !== ticket)].slice(0, 20));
    if (r.hits.length > 0) navigator.vibrate?.([200, 100, 200]);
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
          <ResultCard result={current} />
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
            : `เลข ${current.ticket} ไม่ถูกรางวัล`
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
                  <span className="text-muted-foreground">ไม่ถูกรางวัล</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function ResultCard({ result }: { result: CheckResult }) {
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
    <div className="flex flex-col gap-3 rounded-2xl bg-success p-5 text-white">
      <div className="flex items-center gap-3">
        <CircleCheckBig className="size-12 shrink-0" aria-hidden />
        <p className="text-[1.875rem] leading-tight font-extrabold">
          ยินดีด้วย!
          <br />
          ถูกรางวัล
        </p>
      </div>
      <ul className="flex flex-col gap-1 rounded-xl bg-white p-4 text-foreground">
        {result.hits.map((h) => (
          <li key={h.type} className="flex items-center justify-between gap-3 text-xl">
            <span className="font-bold">
              {h.label}
              {h.count > 1 && ` × ${h.count}`}
            </span>
            <span className="font-extrabold text-success">{baht(h.amount * h.count)}</span>
          </li>
        ))}
        {(result.hits.length > 1 || result.hits[0].count > 1) && (
          <li className="mt-1 flex items-center justify-between gap-3 border-t-2 border-border pt-2 text-xl">
            <span className="font-bold">รวม</span>
            <span className="font-extrabold text-success">{baht(result.total)}</span>
          </li>
        )}
      </ul>
      <p className="text-base">โปรดตรวจสอบกับใบตรวจผลของกองสลากอีกครั้งก่อนขึ้นเงินรางวัล</p>
    </div>
  );
}
