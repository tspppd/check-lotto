import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { PageHeader } from "@/components/page-header";
import { ResultBoard } from "@/components/result-board";
import { TicketChecker } from "@/components/ticket-checker";
import type { LotteryResult } from "@/lib/lotto/types";
import { thaiDate } from "@/lib/thai-date";

export function DrawView({
  result,
  backHref,
  banner,
  live = false,
}: {
  result: LotteryResult;
  backHref?: string;
  /** แถบสถานะใต้หัวข้อ เช่น "กำลังออกรางวัล" */
  banner?: React.ReactNode;
  live?: boolean;
}) {
  return (
    <>
      <PageHeader
        title="ตรวจสลาก"
        subtitle={`งวดวันที่ ${thaiDate(result.date)}`}
        backHref={backHref}
        action={
          <Link href="/results" className="flex min-h-12 shrink-0 items-center text-lg font-bold text-[#ffe7a3] underline-offset-4 hover:underline">
            เปลี่ยนงวด
          </Link>
        }
      />
      <main className="flex flex-col gap-5 p-5">
        {banner}
        {!backHref && <InstallApp />}
        {/* key: ล้างช่องกรอกเมื่อเปลี่ยนงวด */}
        <TicketChecker key={result.date} result={result} />
        <ResultBoard result={result} live={live} />
        <p className="text-center text-base text-muted-foreground">
          แอปนี้ไม่ใช่แอปทางการของสำนักงานสลากกินแบ่งรัฐบาล
          <br />
          ข้อมูลจาก glo.or.th โปรดตรวจสอบกับกองสลากอีกครั้ง
        </p>
      </main>
    </>
  );
}

export function NoResult({ message }: { message: string }) {
  return (
    <>
      <PageHeader title="ตรวจสลาก" />
      <main className="flex flex-col items-center gap-4 p-8 text-center">
        <p className="text-2xl font-bold">{message}</p>
        <Link href="/results" className="text-xl font-bold text-primary underline">
          ดูผลงวดอื่น
        </Link>
      </main>
    </>
  );
}
