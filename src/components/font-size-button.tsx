"use client";

import { useSyncExternalStore } from "react";
import { FONT_KEY, FONT_LABELS, FONT_SCALES } from "@/lib/client/font-size";

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const current = () =>
  Math.max(0, FONT_SCALES.indexOf(Number(localStorage.getItem(FONT_KEY)) as (typeof FONT_SCALES)[number]));

export function FontSizeButton() {
  const level = useSyncExternalStore(subscribe, current, () => 0);
  const next = (level + 1) % FONT_SCALES.length;

  function cycle() {
    const scale = FONT_SCALES[next];
    localStorage.setItem(FONT_KEY, String(scale));
    document.documentElement.style.fontSize = scale === 100 ? "" : `${scale}%`;
    listeners.forEach((l) => l());
  }

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`ขนาดตัวอักษร: ${FONT_LABELS[level]} แตะเพื่อเปลี่ยนเป็น ${FONT_LABELS[next]}`}
      className="-mr-2 ml-auto flex h-12 shrink-0 items-center rounded-full border-2 border-white/40 px-3 font-extrabold hover:bg-white/10"
    >
      <span aria-hidden className="flex items-baseline leading-none">
        <span className="text-sm">ก</span>
        <span className="text-2xl">ก</span>
      </span>
      {/* จุดบอกระดับ ●○○ */}
      <span aria-hidden className="ml-1 flex gap-0.5">
        {FONT_SCALES.map((_, i) => (
          <span key={i} className={`size-1.5 rounded-full ${i <= level ? "bg-white" : "bg-white/35"}`} />
        ))}
      </span>
    </button>
  );
}
