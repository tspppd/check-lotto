"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { CircleCheckBig, Clock, Plus, Trash2, Volume2 } from "lucide-react";
import { PushToggle } from "@/components/push-toggle";
import { resultMessage } from "@/components/result-card";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { addTicket, removeTicket, useMyTickets, type SavedTicket } from "@/lib/client/my-tickets";
import { speak, useSpeechSupported } from "@/lib/client/speech";
import { checkTicket, isComplete, type CheckResult } from "@/lib/lotto/check";
import { matchDraw, nearDate, nextDrawDate } from "@/lib/lotto/draw-dates";
import { bangkokToday } from "@/lib/lotto/live";
import type { LotteryResult } from "@/lib/lotto/types";
import { baht, thaiDate } from "@/lib/thai-date";

const noop = () => () => {};

type Results = Record<string, LotteryResult | null>;

interface Row {
  ticket: SavedTicket;
  /** งวดจริงที่ใช้ตรวจ (null = ยังไม่ออก) */
  draw: string | null;
  check: CheckResult | null;
  complete: boolean;
}

/** ดึงรายการงวด และผลของงวดที่สลากในเครื่องต้องใช้ */
function useResults(tickets: SavedTicket[]) {
  const [draws, setDraws] = useState<string[] | null>(null);
  const [results, setResults] = useState<Results>({});
  const [live, setLive] = useState<LotteryResult | null>(null);
  const [failed, setFailed] = useState(false);

  const wanted = useMemo(() => [...new Set(tickets.map((t) => t.drawDate))].sort(), [tickets]);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const { dates }: { dates: string[] } = await fetch("/api/draws").then((r) => r.json());
        setDraws(dates);
        const today = bangkokToday();
        const need = [
          ...new Set(wanted.map((w) => matchDraw(w, dates)).filter((d): d is string => !!d && d !== today)),
        ];
        const loaded = await Promise.all(
          need.map(async (d): Promise<[string, LotteryResult | null]> => {
            const r = await fetch(`/api/results/${d}`);
            return [d, r.ok ? await r.json() : null];
          }),
        );
        setResults((prev) => ({ ...prev, ...Object.fromEntries(loaded) }));
        // งวดวันนี้ (หรืองวดที่ใกล้วันนี้) ใช้ผลสด เพื่อให้เห็นผลระหว่างถ่ายทอดสด
        if (wanted.some((w) => nearDate(w, today))) {
          const r = await fetch("/api/live", { cache: "no-store" });
          if (r.ok) setLive(((await r.json()) as { result: LotteryResult | null }).result);
        }
        setFailed(false);
      } catch {
        if (!stopped) setFailed(true);
      }
    }
    const first = setTimeout(load, 0);
    const onVisible = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [wanted]);

  return { draws, results, live, failed };
}

function resolve(ticket: SavedTicket, draws: string[], results: Results, live: LotteryResult | null): Row {
  const liveMatch = live && nearDate(live.date, ticket.drawDate) ? live : null;
  const draw = matchDraw(ticket.drawDate, draws) ?? liveMatch?.date ?? null;
  const result = draw ? (liveMatch?.date === draw ? liveMatch : results[draw]) : null;
  if (!draw || !result) return { ticket, draw, check: null, complete: false };
  return {
    ticket,
    draw,
    check: checkTicket(ticket.number, result),
    complete: isComplete(result),
  };
}

export function MyTickets() {
  const tickets = useMyTickets();
  const { draws, results, live, failed } = useResults(tickets);
  const canSpeak = useSpeechSupported();

  const rows = useMemo(
    () => (draws ? tickets.map((t) => resolve(t, draws, results, live)) : []),
    [tickets, draws, results, live],
  );
  const groups = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const r of rows) {
      const key = r.draw ?? r.ticket.drawDate;
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return [...map.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [rows]);
  const winners = rows.filter((r) => r.check?.hits.length);
  const total = winners.reduce((s, r) => s + (r.check?.total ?? 0), 0);

  return (
    <main className="flex flex-col gap-5 p-5">
      <AddTicket draws={draws ?? []} />
      <PushToggle />

      {winners.length > 0 && (
        <section aria-live="polite" className="flex items-center gap-4 rounded-3xl bg-success p-5 text-white">
          <CircleCheckBig className="size-12 shrink-0" aria-hidden />
          <div>
            <p className="text-[1.625rem] leading-tight font-extrabold">ถูกรางวัล {winners.length} ใบ</p>
            <p className="text-xl font-bold">รวม {baht(total)}</p>
          </div>
        </section>
      )}

      {failed && (
        <p role="alert" className="rounded-2xl bg-[#fdecea] p-4 text-lg font-bold text-[#7a1f1a]">
          โหลดผลรางวัลไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วเปิดหน้านี้ใหม่
        </p>
      )}

      {tickets.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-border p-6 text-center text-xl text-muted-foreground">
          ยังไม่มีสลากที่บันทึกไว้
          <br />
          เพิ่มเลขด้านบน หรือกด &quot;บันทึกสลาก&quot; หลังตรวจ
          <br />
          แอปจะตรวจให้เองเมื่อผลออก
        </p>
      ) : !draws ? (
        <p className="p-6 text-center text-xl">กำลังตรวจผล…</p>
      ) : (
        groups.map(([date, list]) => (
          <section key={date} className="flex flex-col gap-3 rounded-3xl border-2 border-border bg-card p-5">
            <h2 className="text-xl font-extrabold">
              งวดวันที่ {thaiDate(date)}
              {date !== list[0].ticket.drawDate && list[0].draw && (
                <span className="block text-base font-normal text-muted-foreground">
                  (เลื่อนจากวันที่ {thaiDate(list[0].ticket.drawDate)})
                </span>
              )}
            </h2>
            <ul className="flex flex-col divide-y-2 divide-border">
              {list.map((r) => (
                <TicketRow key={r.ticket.id} row={r} canSpeak={canSpeak} />
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}

function Status({ row }: { row: Row }) {
  const { check, complete } = row;
  if (check?.hits.length) {
    return (
      <span className="text-lg font-bold text-success">
        ถูก {baht(check.total)} · {check.hits.map((h) => h.label).join(", ")}
      </span>
    );
  }
  if (check && complete) return <span className="text-lg text-muted-foreground">ไม่ถูกรางวัล</span>;
  return (
    <span className="flex items-center gap-1 text-lg font-bold text-accent-foreground">
      <Clock className="size-5" aria-hidden />
      {check ? "กำลังออกรางวัล" : "รอผล"}
    </span>
  );
}

function TicketRow({ row, canSpeak }: { row: Row; canSpeak: boolean }) {
  return (
    <li className="flex flex-col py-3">
      <div className="flex items-center gap-1">
        <span className="lotto-num mr-auto text-[1.75rem] leading-tight font-extrabold">{row.ticket.number}</span>
        {canSpeak && row.check && (
          <button
            type="button"
            onClick={() => speak(resultMessage(row.check!, row.complete, true))}
            aria-label={`ฟังผลเลข ${row.ticket.number}`}
            className="flex size-12 shrink-0 items-center justify-center rounded-full text-primary hover:bg-secondary"
          >
            <Volume2 className="size-6" aria-hidden />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (confirm(`ลบเลข ${row.ticket.number} ออกจากสลากของฉัน?`)) removeTicket(row.ticket.id);
          }}
          aria-label={`ลบเลข ${row.ticket.number}`}
          className="flex size-12 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <Trash2 className="size-6" aria-hidden />
        </button>
      </div>
      <Status row={row} />
    </li>
  );
}

function AddTicket({ draws }: { draws: string[] }) {
  const [value, setValue] = useState("");
  // คำนวณบนเครื่องผู้ใช้เท่านั้น (หน้านี้ถูกสร้างล่วงหน้าตอน build วันที่อาจไม่ตรง)
  const next = useSyncExternalStore(
    noop,
    () => nextDrawDate(),
    () => "",
  );
  // งวดหน้า + งวดที่ออกแล้ว 6 งวดล่าสุด (เผื่อเพิ่งนึกได้ว่าซื้อไว้)
  const options = [...new Set([next, ...draws.slice(0, 6)])].filter(Boolean).sort().reverse();
  const [picked, setDate] = useState("");
  const date = picked || next;

  function add() {
    if (value.length !== 6 || !date) return;
    addTicket(value, date);
    setValue("");
  }

  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5">
      <label htmlFor="add-ticket" className="text-[1.375rem] font-bold">
        เพิ่มเลขสลากของฉัน
      </label>
      <InputOTP
        id="add-ticket"
        maxLength={6}
        value={value}
        onChange={setValue}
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
      <label className="flex flex-col gap-1">
        <span className="text-lg font-bold">งวดวันที่</span>
        <select
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-14 rounded-lg border-2 border-border bg-card px-3 text-xl font-bold"
        >
          {options.map((d) => (
            <option key={d} value={d}>
              {thaiDate(d)}
              {d === next && !draws.includes(d) ? " (งวดหน้า)" : ""}
            </option>
          ))}
        </select>
      </label>
      <Button size="xl" onClick={add} disabled={value.length !== 6}>
        <Plus className="size-7" aria-hidden />
        เพิ่มสลาก
      </Button>
    </section>
  );
}
