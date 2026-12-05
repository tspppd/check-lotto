import { ChevronDown, FileText } from "lucide-react";
import { PRIZE_META, type LotteryResult, type PrizeGroup } from "@/lib/lotto/types";
import { baht } from "@/lib/thai-date";

function Amount({ group }: { group: PrizeGroup }) {
  return <span className="text-base text-muted-foreground">{baht(group.amount)}</span>;
}

function NumberCard({ group, className = "" }: { group: PrizeGroup; className?: string }) {
  return (
    <div className={`flex flex-col gap-1 rounded-2xl border-2 border-border p-3 ${className}`}>
      <span className="text-lg text-muted-foreground">{PRIZE_META[group.type].label}</span>
      <span className="lotto-num flex flex-wrap gap-x-3 text-2xl leading-tight font-extrabold">
        {group.numbers.map((n, i) => (
          <span key={i}>{n}</span>
        ))}
      </span>
      <Amount group={group} />
    </div>
  );
}

function ListCard({ group, cols = 2 }: { group: PrizeGroup; cols?: 2 | 3 }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border-2 border-border p-3">
      <div className="flex flex-col">
        <span className="text-lg font-bold">
          {PRIZE_META[group.type].label}
          {group.numbers.length > 1 && ` · ${group.numbers.length} รางวัล`}
        </span>
        <Amount group={group} />
      </div>
      <Numbers group={group} cols={cols} />
    </div>
  );
}

function Numbers({ group, cols }: { group: PrizeGroup; cols: 2 | 3 }) {
  return (
    <ul className={`grid gap-x-3 gap-y-1 ${cols === 2 ? "grid-cols-2 text-[1.375rem]" : "grid-cols-3 text-xl"}`}>
      {group.numbers.map((n, i) => (
        <li key={i} className="lotto-num font-bold">
          {n}
        </li>
      ))}
    </ul>
  );
}

/** รางวัลที่ 4–5 มีเลขเยอะ ซ่อนไว้ก่อน แตะเพื่อดู (ไม่ต้องใช้ JavaScript) */
function CollapsibleCard({ group }: { group: PrizeGroup }) {
  return (
    <details className="group rounded-2xl border-2 border-border">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-2 p-3 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col">
          <span className="text-lg font-bold">
            {PRIZE_META[group.type].label} · {group.numbers.length} รางวัล
          </span>
          <span className="text-base text-muted-foreground">
            {baht(group.amount)} · <span className="group-open:hidden">แตะเพื่อดูเลขทั้งหมด</span>
            <span className="hidden group-open:inline">แตะเพื่อซ่อน</span>
          </span>
        </span>
        <ChevronDown className="size-7 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-3 pb-3">
        <Numbers group={group} cols={3} />
      </div>
    </details>
  );
}

export function ResultBoard({ result }: { result: LotteryResult }) {
  const p = result.prizes;
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5" aria-labelledby="board-title">
      <h2 id="board-title" className="text-2xl font-extrabold">
        ผลรางวัล
      </h2>

      <div className="flex flex-col items-center gap-1 rounded-2xl bg-accent p-4">
        <span className="text-xl font-bold text-accent-foreground">รางวัลที่ 1 · {baht(p.FIRST.amount)}</span>
        <span className="lotto-num text-[3.25rem] leading-tight font-extrabold">{p.FIRST.numbers[0] ?? "-"}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {p.FRONT3.numbers.length > 0 && <NumberCard group={p.FRONT3} />}
        <NumberCard group={p.LAST3} className={p.FRONT3.numbers.length === 0 ? "col-span-2" : ""} />
      </div>

      <div className="flex items-center justify-between rounded-2xl border-2 border-border p-3">
        <span className="flex flex-col">
          <span className="text-lg text-muted-foreground">{PRIZE_META.LAST2.label}</span>
          <Amount group={p.LAST2} />
        </span>
        <span className="lotto-num text-[2.25rem] leading-tight font-extrabold">{p.LAST2.numbers[0] ?? "-"}</span>
      </div>

      <ListCard group={p.NEAR1} />
      <ListCard group={p.SECOND} />
      <ListCard group={p.THIRD} />
      <CollapsibleCard group={p.FOURTH} />
      <CollapsibleCard group={p.FIFTH} />

      {result.pdfUrl && (
        <a
          href={result.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 items-center justify-center gap-2 text-xl font-bold text-primary underline-offset-4 hover:underline"
        >
          <FileText className="size-6" aria-hidden />
          ใบตรวจผลจากกองสลาก (PDF)
        </a>
      )}
    </section>
  );
}
