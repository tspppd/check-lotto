"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { promptInstall, useInstallMode } from "@/lib/client/install";

const KEY = "install-dismissed";
const HIDE_DAYS = 14;
const noop = () => () => {};

function dismissedRecently() {
  try {
    return Date.now() - Number(localStorage.getItem(KEY) ?? 0) < HIDE_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

/**
 * การ์ดชวนติดตั้งแอปไว้ที่หน้าจอโฮม (เปิดเร็ว ใช้ได้แม้ไม่มีเน็ต และ iPhone ต้องติดตั้งก่อนถึงจะรับแจ้งเตือนได้)
 * compact = ไม่มีปุ่มปิด ใช้ในหน้าที่ผู้ใช้ตั้งใจเปิดมาเอง
 */
export function InstallApp({ compact = false }: { compact?: boolean }) {
  const mode = useInstallMode();
  const hidden = useSyncExternalStore(noop, dismissedRecently, () => true);
  const [closed, setClosed] = useState(false);

  if (mode === "none" || mode === "installed" || closed || (!compact && hidden)) return null;

  function close() {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {}
    setClosed(true);
  }

  return (
    <section className="relative flex flex-col gap-3 rounded-3xl border-2 border-primary bg-secondary p-5">
      {!compact && (
        <button
          type="button"
          onClick={close}
          aria-label="ไว้ทีหลัง"
          className="absolute top-2 right-2 flex size-12 items-center justify-center rounded-full text-muted-foreground hover:bg-white"
        >
          <X className="size-6" aria-hidden />
        </button>
      )}
      <p className="pr-10 text-[1.375rem] leading-tight font-extrabold text-primary">ติดตั้งแอปไว้ที่หน้าจอ</p>
      <p className="text-lg">เปิดได้ทันทีเหมือนแอปทั่วไป ใช้ได้แม้ไม่มีอินเทอร์เน็ต และรับแจ้งเตือนเมื่อผลออก</p>
      {mode === "prompt" ? (
        <Button size="xl" onClick={() => promptInstall().then((ok) => ok && setClosed(true))}>
          <Download className="size-7" aria-hidden />
          ติดตั้งแอป
        </Button>
      ) : (
        <ol className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-lg">
          <li className="flex items-center gap-2">
            <span className="font-bold">1.</span> แตะปุ่มแชร์
            <Share className="size-6 shrink-0 text-primary" aria-label="(รูปกล่องมีลูกศรชี้ขึ้น)" />
            ใน Safari
          </li>
          <li className="flex items-center gap-2">
            <span className="font-bold">2.</span> เลือก
            <SquarePlus className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="font-bold">&quot;เพิ่มไปยังหน้าจอโฮม&quot;</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="font-bold">3.</span> กด <span className="font-bold">&quot;เพิ่ม&quot;</span> มุมขวาบน
          </li>
        </ol>
      )}
    </section>
  );
}
