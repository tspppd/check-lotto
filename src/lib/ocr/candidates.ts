// เลือกเลขสลาก 6 หลักจากผล OCR (pure function ทดสอบได้โดยไม่ต้องใช้ tesseract)
// บนสลากมีตัวเลขหลายชุด (งวดที่ ชุดที่ บาร์โค้ด) แต่เลขสลากพิมพ์ใหญ่ที่สุด จึงเรียงตามความสูงตัวอักษร

export interface OcrBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface OcrSymbol {
  text: string;
  confidence: number;
}
export interface OcrWord {
  text: string;
  bbox: OcrBox;
  symbols: OcrSymbol[];
}
export interface OcrLine {
  words: OcrWord[];
}

export interface DigitRead {
  char: string;
  /** 0–100 */
  confidence: number;
}

export interface TicketCandidate {
  number: string;
  digits: DigitRead[];
  /** ความสูงของตัวอักษร (px) ใช้จัดอันดับ */
  height: number;
  /** ค่าเฉลี่ยความมั่นใจ 0–100 */
  confidence: number;
}

/** หลักที่ความมั่นใจต่ำกว่านี้ให้ผู้ใช้ตรวจ (แสดงเป็นช่องสีเหลือง) */
export const LOW_CONFIDENCE = 75;

const toDigit = (c: string) => c.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));

function digitsOf(word: OcrWord): DigitRead[] {
  const fromSymbols = word.symbols
    .map((s) => ({ char: toDigit(s.text), confidence: s.confidence }))
    .filter((s) => /^\d$/.test(s.char));
  if (fromSymbols.length > 0) return fromSymbols;
  // บางครั้งไม่มีข้อมูลรายตัวอักษร ใช้ข้อความทั้งคำแทน
  return [...toDigit(word.text)].filter((c) => /\d/.test(c)).map((char) => ({ char, confidence: 50 }));
}

/** ตัวเลือกที่สูงไม่ถึงสัดส่วนนี้ของตัวที่ใหญ่สุดจะถูกตัดทิ้ง */
const MIN_HEIGHT_RATIO = 0.5;

const heightOf = (b: OcrBox) => b.y1 - b.y0;

export function pickCandidates(lines: OcrLine[], max = 3): TicketCandidate[] {
  const found = new Map<string, TicketCandidate>();

  for (const line of lines) {
    const words = line.words.filter((w) => digitsOf(w).length > 0);
    // OCR อาจแยก "272 375" เป็นหลายคำ จึงลองต่อคำที่อยู่ติดกันได้สูงสุด 3 คำ
    for (let i = 0; i < words.length; i++) {
      let digits: DigitRead[] = [];
      let minH = Infinity;
      let maxH = 0;
      for (let j = i; j < Math.min(i + 3, words.length); j++) {
        const h = heightOf(words[j].bbox);
        minH = Math.min(minH, h);
        maxH = Math.max(maxH, h);
        if (maxH > minH * 1.4) break; // ขนาดตัวอักษรต่างกันมาก ไม่ใช่เลขชุดเดียวกัน
        digits = digits.concat(digitsOf(words[j]));
        if (digits.length > 6) break;
        if (digits.length === 6) {
          const number = digits.map((d) => d.char).join("");
          const confidence = digits.reduce((s, d) => s + d.confidence, 0) / 6;
          const prev = found.get(number);
          if (!prev || prev.height < maxH) found.set(number, { number, digits, height: maxH, confidence });
          break;
        }
      }
    }
  }

  const sorted = [...found.values()].sort((a, b) => b.height - a.height || b.confidence - a.confidence);
  // ตัดเลขที่ตัวเล็กกว่าตัวใหญ่สุดมาก (มักเป็นวันที่/ข้อความเล็กที่ OCR อ่านเพี้ยนเป็นตัวเลข)
  const minHeight = (sorted[0]?.height ?? 0) * MIN_HEIGHT_RATIO;
  return sorted.filter((c) => c.height >= minHeight).slice(0, max);
}
