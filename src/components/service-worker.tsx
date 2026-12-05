"use client";

import { useEffect } from "react";

/** ลงทะเบียน service worker (เฉพาะ production เพื่อไม่ให้ cache กวนตอนพัฒนา) */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(console.error);
  }, []);
  return null;
}
