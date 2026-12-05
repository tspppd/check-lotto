import { FontSizeButton } from "@/components/font-size-button";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function PageHeader({
  title,
  subtitle,
  backHref,
  action,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="bg-header px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-6 text-white">
      <div className="flex items-center gap-3">
        {backHref && (
          <Link
            href={backHref}
            aria-label="ย้อนกลับ"
            className="-ml-2 flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
          >
            <ChevronLeft className="size-8" aria-hidden />
          </Link>
        )}
        <h1 className="text-[2rem] leading-tight font-extrabold">{title}</h1>
        <FontSizeButton />
      </div>
      {(subtitle || action) && (
        <div className="mt-1 flex items-center justify-between gap-3">
          {subtitle && <p className="text-xl">{subtitle}</p>}
          {action}
        </div>
      )}
    </header>
  );
}
