"use client";
// "สลากของฉัน" เก็บในเครื่อง (localStorage) ไม่ต้องสมัครสมาชิก
import { useSyncExternalStore } from "react";

export interface SavedTicket {
  id: string;
  number: string;
  /** งวดที่ตั้งใจตรวจ YYYY-MM-DD (งวดจริงอาจเลื่อน ±3 วัน ดู matchDraw) */
  drawDate: string;
  addedAt: number;
}

const KEY = "my-tickets";
const EMPTY: SavedTicket[] = [];
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cacheValue: SavedTicket[] = EMPTY;

function read(): SavedTicket[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      const parsed = raw ? JSON.parse(raw) : [];
      cacheValue = Array.isArray(parsed) ? parsed : EMPTY;
    } catch {
      cacheValue = EMPTY;
    }
  }
  return cacheValue;
}

function write(list: SavedTicket[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // เปิดหลายแท็บพร้อมกัน
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useMyTickets(): SavedTicket[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function hasTicket(number: string, drawDate: string) {
  return read().some((t) => t.number === number && t.drawDate === drawDate);
}

export function addTicket(number: string, drawDate: string) {
  if (hasTicket(number, drawDate)) return;
  const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now() + Math.random());
  write([{ id, number, drawDate, addedAt: Date.now() }, ...read()]);
}

export function removeTicket(id: string) {
  write(read().filter((t) => t.id !== id));
}
