"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, CircleCheckBig } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "ตรวจสลาก", icon: CircleCheckBig, match: (p: string) => p === "/" },
  { href: "/results", label: "ผลย้อนหลัง", icon: CalendarClock, match: (p: string) => p.startsWith("/results") },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-2">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[4.5rem] flex-col items-center justify-center gap-0.5 text-lg",
                  active ? "font-extrabold text-primary" : "font-semibold text-muted-foreground",
                )}
              >
                <Icon className="size-7" strokeWidth={active ? 2.6 : 2} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
