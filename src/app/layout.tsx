import type { Metadata, Viewport } from "next";
import { Sarabun } from "next/font/google";
import Script from "next/script";
import { BottomNav } from "@/components/bottom-nav";
import { ServiceWorker } from "@/components/service-worker";
import { FONT_INIT_SCRIPT } from "@/lib/client/font-size";
import "./globals.css";

// Sarabun = ฟอนต์มีหัวแบบเอกสารราชการ ผู้สูงอายุคุ้นตาและอ่านง่าย
const sarabun = Sarabun({
  variable: "--font-sans",
  subsets: ["thai", "latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "ตรวจสลาก", template: "%s · ตรวจสลาก" },
  description: "ตรวจผลสลากกินแบ่งรัฐบาล ง่าย ตัวใหญ่ อ่านชัด",
  applicationName: "ตรวจสลาก",
  appleWebApp: { capable: true, title: "ตรวจสลาก", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { apple: "/pwa-icon/180" },
};

export const viewport: Viewport = {
  themeColor: "#1a2b4c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: สคริปต์ด้านล่างตั้ง font-size ตามที่ผู้ใช้เลือกก่อน React โหลด
    <html lang="th" className={`${sarabun.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
          {children}
        </div>
        <BottomNav />
        <ServiceWorker />
        <Script id="font-scale" strategy="beforeInteractive">
          {FONT_INIT_SCRIPT}
        </Script>
      </body>
    </html>
  );
}
