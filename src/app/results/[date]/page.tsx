import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DrawView } from "@/components/draw-view";
import { PageHeader } from "@/components/page-header";
import { getDrawDates, getResultByDate } from "@/lib/lotto/repo";
import { thaiDate } from "@/lib/thai-date";

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// สร้างหน้า 6 งวดล่าสุดไว้ตอน build ที่เหลือสร้างเมื่อมีคนเปิด
export async function generateStaticParams() {
  const dates = await getDrawDates();
  return dates.slice(0, 6).map((date) => ({ date }));
}

export async function generateMetadata({ params }: PageProps<"/results/[date]">): Promise<Metadata> {
  const { date } = await params;
  return { title: isDate(date) ? `งวด ${thaiDate(date)}` : "ไม่พบงวด" };
}

async function Draw({ params }: { params: PageProps<"/results/[date]">["params"] }) {
  const { date } = await params;
  if (!isDate(date)) notFound();
  const result = await getResultByDate(date);
  if (!result) notFound();
  return <DrawView result={result} backHref="/results" />;
}

export default function DrawPage({ params }: PageProps<"/results/[date]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="ตรวจสลาก" subtitle="กำลังโหลดผลรางวัล…" backHref="/results" />
          <p className="p-8 text-center text-2xl">กำลังโหลด…</p>
        </>
      }
    >
      <Draw params={params} />
    </Suspense>
  );
}
