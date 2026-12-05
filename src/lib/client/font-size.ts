// ขนาดตัวอักษรทั้งแอป: ปรับ font-size ของ <html> แล้วทุกอย่างที่ใช้ rem จะขยายตาม
export const FONT_SCALES = [100, 115, 130] as const;
export const FONT_LABELS = ["ปกติ", "ใหญ่", "ใหญ่มาก"] as const;
export const FONT_KEY = "font-scale";

/** สคริปต์ที่รันก่อนหน้าแสดงผล กันตัวอักษรกระพริบเปลี่ยนขนาด */
export const FONT_INIT_SCRIPT = `try{var v=Number(localStorage.getItem("${FONT_KEY}"));if(${JSON.stringify(FONT_SCALES)}.indexOf(v)>0)document.documentElement.style.fontSize=v+"%"}catch(e){}`;
