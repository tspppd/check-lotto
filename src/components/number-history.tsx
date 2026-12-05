"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HistoryResult } from "@/lib/lotto/repo";
import { PRIZE_META } from "@/lib/lotto/types";
import { baht, thaiDate, thaiYear } from "@/lib/thai-date";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; query: string; data: HistoryResult };

const valid = (s: string) => /^(\d{2}|\d{3}|\d{6})$/.test(s);

export function NumberHistory() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!valid(value)) return;
    setState({ kind: "loading" });
    try {
      const res = await fetch(`/api/history/${value}`);
      if (!res.ok) throw new Error(String(res.status));
      setState({ kind: "done", query: value, data: await res.json() });
    } catch {
      setState({ kind: "error", message: "ค้นหาไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่" });
    }
  }

  return (
    <main className="flex flex-col gap-5 p-5">
      <form onSubmit={search} className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5">
        <label htmlFor="history-number" className="text-[1.375rem] font-bold">
          กรอกเลข 2, 3 หรือ 6 หลัก
        </label>
        <input
          id="history-number"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="เช่น 75 หรือ 375"
          className="lotto-num h-16 rounded-lg border-2 border-primary/60 bg-card px-4 text-center text-4xl font-extrabold tracking-[0.2em] placeholder:text-xl placeholder:font-normal placeholder:tracking-normal focus:border-primary focus:outline-none"
        />
        <p className="text-lg text-muted-foreground">
          2 หลัก = เลขท้าย 2 ตัว · 3 หลัก = เลขหน้า/ท้าย 3 ตัว · 6 หลัก = ทุกรางวัล
        </p>
        <Button size="xl" type="submit" disabled={!valid(value) || state.kind === "loading"}>
          <Search className="size-7" aria-hidden />
          {state.kind === "loading" ? "กำลังค้นหา…" : "ค้นหา"}
        </Button>
      </form>

      {state.kind === "error" && (
        <p role="alert" className="rounded-2xl bg-[#fdecea] p-4 text-lg font-bold text-[#7a1f1a]">
          {state.message}
        </p>
      )}
      {state.kind === "done" && <Results query={state.query} data={state.data} />}
    </main>
  );
}

function Results({ query, data }: { query: string; data: HistoryResult }) {
  const range = data.since ? `จาก ${data.draws} งวด ตั้งแต่ปี ${thaiYear(data.since)}` : "";
  return (
    <section aria-live="polite" className="flex flex-col gap-3 rounded-3xl border-2 border-border bg-card p-5">
      <h2 className="text-2xl font-extrabold">
        เลข <span className="lotto-num">{query}</span>{" "}
        {data.hits.length ? `เคยออก ${data.hits.length} ครั้ง` : "ยังไม่เคยออก"}
      </h2>
      {range && <p className="text-lg text-muted-foreground">ค้น{range}</p>}
      {data.hits.length > 0 && (
        <ul className="flex flex-col divide-y-2 divide-border">
          {data.hits.map((h, i) => (
            <li key={i}>
              <Link href={`/results/${h.date}`} className="flex min-h-16 items-center gap-3 py-2 hover:bg-muted">
                <span className="flex flex-1 flex-col">
                  <span className="text-xl font-bold">{thaiDate(h.date)}</span>
                  <span className="text-lg text-muted-foreground">
                    {PRIZE_META[h.type].label} <span className="lotto-num font-bold text-foreground">{h.number}</span> ·{" "}
                    {baht(h.amount)}
                  </span>
                </span>
                <ChevronRight className="size-7 shrink-0 text-primary" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="text-base text-muted-foreground">สถิติย้อนหลังใช้ดูเล่นเท่านั้น ไม่ได้ช่วยให้ถูกรางวัลง่ายขึ้น</p>
    </section>
  );
}
