import { DrawView, NoResult } from "@/components/draw-view";
import { getLatestResult } from "@/lib/lotto/repo";

export default async function HomePage() {
  const result = await getLatestResult();
  if (!result) return <NoResult message="ยังดึงผลรางวัลไม่ได้ โปรดลองใหม่อีกครั้ง" />;
  return <DrawView result={result} />;
}
