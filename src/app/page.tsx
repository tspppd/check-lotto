import { NoResult } from "@/components/draw-view";
import { LiveDraw } from "@/components/live-draw";
import { getLatestResult } from "@/lib/lotto/repo";

export default async function HomePage() {
  const result = await getLatestResult();
  if (!result) return <NoResult message="ยังดึงผลรางวัลไม่ได้ โปรดลองใหม่อีกครั้ง" />;
  return <LiveDraw initial={result} />;
}
