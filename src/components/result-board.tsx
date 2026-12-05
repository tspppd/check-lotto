import { ChevronDown, FileText } from "lucide-react";
import { PRIZE_META, type LotteryResult, type PrizeGroup } from "@/lib/lotto/types";
import { baht } from "@/lib/thai-date";

// live = ระหว่างถ่ายทอดสด: รางวัลที่ยังออกไม่ครบจะแสดงช่อง "รอผล"
const pending = (group: PrizeGroup, live: boolean) =>
  live ? Math.max(0, PRIZE_META[group.type].count - group.numbers.length) : 0;

function Waiting({ className = "" }: { className?: string }) {
  return <span className={`font-semibold text-muted-foreground/70 ${className}`}>รอผล</span>;
}

function Amount({ group }: { group: PrizeGroup }) {
  return <span className="text-base text-muted-foreground">{baht(group.amount)}</span>;
}

function NumberCard({ group, live, className = "" }: { group: PrizeGroup; live: boolean; className?: string }) {
  const waiting = pending(group, live);
  return (
    <div className={`flex flex-col gap-1 rounded-2xl border-2 border-border p-3 ${className}`}>
      <span className="text-lg text-muted-foreground">{PRIZE_META[group.type].label}</span>
      <span className="lotto-num flex flex-wrap gap-x-3 text-2xl leading-tight font-extrabold">
        {group.numbers.map((n, i) => (
          <span key={i}>{n}</span>
        ))}
        {Array.from({ length: waiting }, (_, i) => (
          <Waiting key={`w${i}`} className="text-xl" />
        ))}
      </span>
      <Amount group={group} />
    </div>
  );
}

function Header({ group, live }: { group: PrizeGroup; live: boolean }) {
  const total = PRIZE_META[group.type].count;
  const waiting = pending(group, live);
  return (
    <div className="flex flex-col">
      <span className="text-lg font-bold">
        {PRIZE_META[group.type].label}
        {total > 1 && ` · ${total} รางวัล`}
      </span>
      <span className="text-base text-muted-foreground">
        {baht(group.amount)}
        {waiting > 0 && ` · ออกแล้ว ${group.numbers.length}/${total}`}
      </span>
    </div>
  );
}

function ListCard({ group, live }: { group: PrizeGroup; live: boolean }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border-2 border-border p-3">
      <Header group={group} live={live} />
      <Numbers group={group} cols={2} live={live} />
    </div>
  );
}

function Numbers({ group, cols, live }: { group: PrizeGroup; cols: 2 | 3; live: boolean }) {
  const waiting = pending(group, live);
  if (group.numbers.length === 0 && waiting > 0) return <Waiting className="text-xl" />;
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
function CollapsibleCard({ group, live }: { group: PrizeGroup; live: boolean }) {
  const waiting = pending(group, live);
  return (
    <details className="group rounded-2xl border-2 border-border">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-2 p-3 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col">
          <span className="text-lg font-bold">
            {PRIZE_META[group.type].label} · {PRIZE_META[group.type].count} รางวัล
          </span>
          <span className="text-base text-muted-foreground">
            {baht(group.amount)} ·{" "}
            {waiting > 0 && `ออกแล้ว ${group.numbers.length}/${PRIZE_META[group.type].count} · `}
            <span className="group-open:hidden">แตะเพื่อดูเลข</span>
            <span className="hidden group-open:inline">แตะเพื่อซ่อน</span>
          </span>
        </span>
        <ChevronDown className="size-7 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-3 pb-3">
        <Numbers group={group} cols={3} live={live} />
      </div>
    </details>
  );
}

export function ResultBoard({ result, live = false }: { result: LotteryResult; live?: boolean }) {
  const p = result.prizes;
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-card p-5" aria-labelledby="board-title">
      <h2 id="board-title" className="text-2xl font-extrabold">
        ผลรางวัล
      </h2>

      <div className="flex flex-col items-center gap-1 rounded-2xl bg-accent p-4">
        <span className="text-xl font-bold text-accent-foreground">รางวัลที่ 1 · {baht(p.FIRST.amount)}</span>
        {p.FIRST.numbers[0] ? (
          <span className="lotto-num text-[3.25rem] leading-tight font-extrabold">{p.FIRST.numbers[0]}</span>
        ) : (
          <Waiting className="text-[2.5rem] leading-tight" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(p.FRONT3.numbers.length > 0 || live) && <NumberCard group={p.FRONT3} live={live} />}
        <NumberCard
          group={p.LAST3}
          live={live}
          className={p.FRONT3.numbers.length === 0 && !live ? "col-span-2" : ""}
        />
      </div>

      <div className="flex items-center justify-between rounded-2xl border-2 border-border p-3">
        <span className="flex flex-col">
          <span className="text-lg text-muted-foreground">{PRIZE_META.LAST2.label}</span>
          <Amount group={p.LAST2} />
        </span>
        {p.LAST2.numbers[0] ? (
          <span className="lotto-num text-[2.25rem] leading-tight font-extrabold">{p.LAST2.numbers[0]}</span>
        ) : (
          <Waiting className="text-2xl" />
        )}
      </div>

      <ListCard group={p.NEAR1} live={live} />
      <ListCard group={p.SECOND} live={live} />
      <ListCard group={p.THIRD} live={live} />
      <CollapsibleCard group={p.FOURTH} live={live} />
      <CollapsibleCard group={p.FIFTH} live={live} />

      {result.pdfUrl && !live && (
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
