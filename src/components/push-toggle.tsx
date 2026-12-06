"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { InstallApp } from "@/components/install-app";
import { Button } from "@/components/ui/button";
import { useInstallMode } from "@/lib/client/install";
import { disablePush, enablePush, getPushState, type PushState } from "@/lib/client/push";

/** การ์ดเปิด/ปิดแจ้งเตือนเมื่อผลรางวัลออก */
export function PushToggle() {
  const install = useInstallMode();
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getPushState(install === "ios").then((s) => alive && setState(s));
    return () => {
      alive = false;
    };
  }, [install]);

  if (state === null || state === "unsupported") return null;
  if (state === "needs-install") {
    return (
      <section className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-lg font-bold">
          <Bell className="size-6 shrink-0 text-primary" aria-hidden />
          อยากให้แจ้งเตือนเมื่อผลออก? ติดตั้งแอปก่อน แล้วเปิดจากหน้าจอโฮม
        </p>
        <InstallApp alwaysOpen />
      </section>
    );
  }

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      setState(state === "on" ? await disablePush() : await enablePush());
    } catch {
      setError("เปิดการแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-3xl border-2 border-border bg-card p-5">
      <div className="flex items-center gap-3">
        {state === "on" ? (
          <BellRing className="size-9 shrink-0 text-success" aria-hidden />
        ) : (
          <BellOff className="size-9 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <div>
          <p className="text-xl font-extrabold">{state === "on" ? "เปิดแจ้งเตือนแล้ว" : "แจ้งเตือนเมื่อผลออก"}</p>
          <p className="text-lg text-muted-foreground">
            {state === "denied"
              ? "เครื่องนี้ปิดการแจ้งเตือนของแอปไว้ เปิดได้ที่การตั้งค่าของโทรศัพท์"
              : "ส่งข้อความหาเครื่องนี้ทันทีที่ผลออกครบ"}
          </p>
        </div>
      </div>
      {state !== "denied" && (
        <Button
          size="lg"
          variant={state === "on" ? "outline" : "default"}
          className="h-auto min-h-14 border-2 text-lg font-bold whitespace-normal"
          onClick={toggle}
          disabled={busy}
        >
          {busy ? "กำลังตั้งค่า…" : state === "on" ? "ปิดการแจ้งเตือน" : "เปิดการแจ้งเตือน"}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-lg font-bold text-[#7a1f1a]">
          {error}
        </p>
      )}
    </section>
  );
}
