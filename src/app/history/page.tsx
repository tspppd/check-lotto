import type { Metadata } from "next";
import { NumberHistory } from "@/components/number-history";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "เลขนี้เคยออกไหม" };

export default function HistoryPage() {
  return (
    <>
      <PageHeader title="ค้นหาเลข" subtitle="เลขนี้เคยออกไหม ค้นจากผลย้อนหลัง" backHref="/results" />
      <NumberHistory />
    </>
  );
}
