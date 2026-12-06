"use client";

import { useSyncExternalStore } from "react";
import { ChevronDown, ChevronUp, Download, Share, Smartphone, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { promptInstall, useInstallMode } from "@/lib/client/install";

// ผู้ใช้ย่อการ์ดไว้หรือไม่ (จำไว้ในเครื่อง) ย่อแล้วยังเหลือแถบเล็ก ๆ ให้แตะเปิดได้อีก
const KEY = "install-collapsed";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

function readCollapsed() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function setCollapsed(v: boolean) {
  try {
    localStorage.setItem(KEY, v ? "1" : "0");
  } catch {}
  listeners.forEach((l) => l());
}

/**
 * ชวนติดตั้งแอปไว้ที่หน้าจอโฮม
 * - Android/Chrome: ปุ่ม "ติดตั้งแอป" ติดตั้งได้ทันที
 * - iPhone: Apple ไม่ให้เว็บเรียกหน้าติดตั้งเอง จึงแสดงวิธีทำ
 * ย่อ/ขยายได้ และไม่แสดงเลยเมื่อติดตั้งแล้ว
 * alwaysOpen = แสดงเต็มเสมอ (ใช้ในจุดที่ต้องติดตั้งก่อน เช่น เปิดแจ้งเตือนบน iPhone)
 */
export function InstallApp({ alwaysOpen = false }: { alwaysOpen?: boolean }) {
  const mode = useInstallMode();
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false) && !alwaysOpen;

  if (mode === "none" || mode === "installed") return null;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-expanded={false}
        className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-primary/40 bg-secondary px-4 text-lg font-bold text-primary"
      >
        <Smartphone className="size-6 shrink-0" aria-hidden />
        {mode === "prompt" ? "ติดตั้งแอปไว้ที่หน้าจอ" : "วิธีติดตั้งแอปบน iPhone"}
        <ChevronDown className="ml-auto size-6 shrink-0" aria-hidden />
      </button>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-3xl border-2 border-primary bg-secondary p-5">
      <div className="flex items-start gap-2">
        <p className="flex-1 text-[1.375rem] leading-tight font-extrabold text-primary">ติดตั้งแอปไว้ที่หน้าจอ</p>
        {!alwaysOpen && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-expanded
            className="-mt-2 -mr-2 flex min-h-12 shrink-0 items-center gap-1 rounded-full px-3 text-base font-bold text-muted-foreground hover:bg-white"
          >
            ย่อ
            <ChevronUp className="size-5" aria-hidden />
          </button>
        )}
      </div>
      <p className="text-lg">เปิดได้ทันทีเหมือนแอปทั่วไป ใช้ได้แม้ไม่มีอินเทอร์เน็ต และรับแจ้งเตือนเมื่อผลออก</p>
      {mode === "prompt" ? (
        <Button size="xl" onClick={() => promptInstall()}>
          <Download className="size-7" aria-hidden />
          ติดตั้งแอป
        </Button>
      ) : (
        <ol className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-lg">
          <li className="flex flex-wrap items-center gap-x-2">
            <span className="font-bold">1.</span> แตะปุ่มแชร์
            <Share className="size-6 shrink-0 text-primary" aria-label="(รูปกล่องมีลูกศรชี้ขึ้น)" />
            ใน Safari
          </li>
          <li className="flex flex-wrap items-center gap-x-2">
            <span className="font-bold">2.</span> เลือก
            <SquarePlus className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="font-bold">&quot;เพิ่มไปยังหน้าจอโฮม&quot;</span>
          </li>
          <li className="flex flex-wrap items-center gap-x-2">
            <span className="font-bold">3.</span> กด <span className="font-bold">&quot;เพิ่ม&quot;</span> มุมขวาบน
          </li>
        </ol>
      )}
    </section>
  );
}
