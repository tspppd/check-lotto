import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Scanner } from "@/components/scanner";
import { getDrawDates } from "@/lib/lotto/repo";

export const metadata: Metadata = { title: "ถ่ายรูปตรวจสลาก" };

async function ScannerLoader() {
  const dates = await getDrawDates();
  return <Scanner dates={dates} />;
}

export default function ScanPage() {
  return (
    <>
      <PageHeader title="ถ่ายรูปตรวจ" subtitle="อ่านเลขในเครื่อง ไม่ส่งรูปขึ้นอินเทอร์เน็ต" backHref="/" />
      <Suspense fallback={<p className="p-8 text-center text-2xl">กำลังเตรียมกล้อง…</p>}>
        <ScannerLoader />
      </Suspense>
    </>
  );
}
