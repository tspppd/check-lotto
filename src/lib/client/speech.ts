"use client";
// อ่านออกเสียงภาษาไทยด้วย Web Speech API (มีในมือถือเกือบทุกรุ่น ไม่ต้องใช้เน็ต)
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** true เมื่อเครื่องรองรับการอ่านออกเสียง (ฝั่ง server ถือว่าไม่รองรับ เพื่อไม่ให้ hydration ไม่ตรงกัน) */
export function useSpeechSupported() {
  return useSyncExternalStore(
    noop,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false,
  );
}

/** "272375" → "2 7 2 3 7 5" ให้อ่านทีละตัว ไม่ใช่ "สองแสนเจ็ดหมื่น…" */
export const spellDigits = (n: string) => n.split("").join(" ");

export function speak(text: string) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "th-TH";
  u.rate = 0.85; // ช้าลงเล็กน้อยให้ฟังทัน
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("th"));
  if (voice) u.voice = voice;
  synth.speak(u);
}
