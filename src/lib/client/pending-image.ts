"use client";
// ส่งไฟล์รูปที่ผู้ใช้เลือกจากหน้าอื่นไปหน้า /scan โดยไม่ต้องอัปโหลด (อยู่ในหน่วยความจำของแท็บเท่านั้น)
let pending: File | null = null;

export function setPendingImage(file: File) {
  pending = file;
}

export function takePendingImage(): File | null {
  const f = pending;
  pending = null;
  return f;
}
