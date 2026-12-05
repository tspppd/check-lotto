import type { Metadata } from "next";
import { MyTickets } from "@/components/my-tickets";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "สลากของฉัน" };

export default function MyTicketsPage() {
  return (
    <>
      <PageHeader title="สลากของฉัน" subtitle="บันทึกไว้ในเครื่องนี้ ตรวจให้อัตโนมัติ" />
      <MyTickets />
    </>
  );
}
