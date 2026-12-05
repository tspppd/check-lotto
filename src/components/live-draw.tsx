"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheckBig, Radio, TvMinimalPlay } from "lucide-react";
import { DrawView } from "@/components/draw-view";
import { isComplete } from "@/lib/lotto/check";
import { bangkokToday, isLiveWindow, LIVE_POLL_MS, progress } from "@/lib/lotto/live";
import type { LotteryResult } from "@/lib/lotto/types";

type LiveResponse = { result: LotteryResult | null; complete: boolean };

const timeTh = (d: Date) => d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });

/**
 * หน้าแรก: แสดงงวดล่าสุด และในวันออกรางวัลช่วง 14:00–17:00 น. จะดึงผลใหม่ทุก 20 วินาที
 * ทดสอบตอนพัฒนาได้ที่ /?mock=1 (ผลจำลองที่ค่อย ๆ ออกทีละรางวัล)
 */
export function LiveDraw({ initial }: { initial: LotteryResult }) {
  const [result, setResult] = useState(initial);
  const [polling, setPolling] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [failed, setFailed] = useState(false);
  const [wasLive, setWasLive] = useState(false);
  const latestDate = useRef(initial.date);

  useEffect(() => {
    const mock = new URLSearchParams(window.location.search).has("mock");
    const url = mock ? "/api/live?mock=1" : "/api/live";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const shouldPoll = () => mock || isLiveWindow() || !isComplete(initial);

    async function tick() {
      if (stopped) return;
      if (!shouldPoll()) {
        setPolling(false);
        return;
      }
      setPolling(true);
      if (!document.hidden) {
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) throw new Error(String(res.status));
          const data: LiveResponse = await res.json();
          setFailed(false);
          if (data.result && data.result.date >= latestDate.current) {
            latestDate.current = data.result.date;
            setResult(data.result);
            setUpdatedAt(new Date());
            if (!data.complete) setWasLive(true);
          }
          // งวดวันนี้ออกครบแล้ว หยุดดึง (โหมดจำลองให้วนต่อ)
          if (!mock && data.complete && data.result?.date === bangkokToday()) {
            setPolling(false);
            return;
          }
        } catch {
          setFailed(true);
        }
      }
      timer = setTimeout(tick, LIVE_POLL_MS / (mock ? 4 : 1));
    }

    const onVisible = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [initial]);

  const complete = isComplete(result);
  const live = !complete && (polling || result.date === bangkokToday());

  let banner: React.ReactNode = null;
  if (live) {
    const { drawn, total } = progress(result);
    banner = (
      <section
        aria-live="polite"
        className="flex flex-col gap-3 rounded-3xl border-2 border-[#f2b8b5] bg-[#fdecea] p-5 text-[#7a1f1a]"
      >
        <div className="flex items-center gap-3">
          <span className="relative flex size-4 shrink-0" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#c62828] opacity-60" />
            <span className="relative inline-flex size-4 rounded-full bg-[#c62828]" />
          </span>
          <p className="text-2xl font-extrabold">กำลังออกรางวัล</p>
        </div>
        <p className="text-lg">
          ออกแล้ว {drawn} จาก {total} รางวัล · อัปเดตเองทุก 20 วินาที
          {updatedAt && ` · ล่าสุด ${timeTh(updatedAt)} น.`}
        </p>
        <div className="h-3 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={drawn} aria-valuemin={0} aria-valuemax={total} aria-label="ความคืบหน้าการออกรางวัล">
          <div className="h-full rounded-full bg-[#c62828] transition-[width] duration-700" style={{ width: `${(drawn / total) * 100}%` }} />
        </div>
        {failed && <p className="text-lg font-bold">เชื่อมต่อไม่ได้ชั่วคราว กำลังลองใหม่…</p>}
        {result.youtubeUrl && (
          <a
            href={result.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#c62828] text-xl font-bold text-white"
          >
            <TvMinimalPlay className="size-7" aria-hidden />
            ดูถ่ายทอดสด
          </a>
        )}
      </section>
    );
  } else if (wasLive && complete) {
    banner = (
      <section aria-live="polite" className="flex items-center gap-3 rounded-3xl bg-success-soft p-5 text-success">
        <CircleCheckBig className="size-9 shrink-0" aria-hidden />
        <p className="text-xl font-extrabold">ผลรางวัลงวดนี้ออกครบแล้ว</p>
      </section>
    );
  } else if (polling && failed) {
    banner = (
      <p className="flex items-center gap-2 rounded-2xl bg-muted p-4 text-lg">
        <Radio className="size-6" aria-hidden /> กำลังรอผลรางวัลงวดใหม่…
      </p>
    );
  }

  return <DrawView result={result} banner={banner} live={live} />;
}
