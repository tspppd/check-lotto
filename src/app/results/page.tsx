import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getDrawDates } from "@/lib/lotto/repo";
import { thaiDate, thaiYear } from "@/lib/thai-date";

export const metadata: Metadata = { title: "ผลย้อนหลัง" };

export default async function ResultsPage() {
  const dates = await getDrawDates();
  const byYear = Map.groupBy(dates, thaiYear);

  return (
    <>
      <PageHeader title="ผลย้อนหลัง" subtitle="เลือกงวดที่ต้องการตรวจ" />
      <main className="flex flex-col gap-6 p-5">
        <Link
          href="/history"
          className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-primary bg-secondary px-4 text-xl font-bold text-primary"
        >
          <Search className="size-7 shrink-0" aria-hidden />
          เลขนี้เคยออกไหม? ค้นหาเลข
          <ChevronRight className="ml-auto size-7 shrink-0" aria-hidden />
        </Link>
        {[...byYear].map(([year, list]) => (
          <section key={year} aria-labelledby={`y${year}`} className="flex flex-col gap-2">
            <h2 id={`y${year}`} className="text-2xl font-extrabold">
              ปี {year}
            </h2>
            <ul className="flex flex-col overflow-hidden rounded-2xl border-2 border-border bg-card">
              {list.map((date, i) => (
                <li key={date} className={i > 0 ? "border-t-2 border-border" : ""}>
                  <Link
                    href={`/results/${date}`}
                    className="flex min-h-16 items-center justify-between gap-3 px-4 text-xl font-semibold hover:bg-muted"
                  >
                    งวด {thaiDate(date)}
                    <ChevronRight className="size-7 shrink-0 text-primary" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {dates.length === 0 && <p className="text-xl">ยังโหลดรายการงวดไม่ได้ โปรดลองใหม่อีกครั้ง</p>}
      </main>
    </>
  );
}
