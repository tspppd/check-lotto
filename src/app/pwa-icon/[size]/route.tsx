import { ImageResponse } from "next/og";

const SIZES = ["180", "192", "512", "maskable-512"] as const;

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

// ไอคอนแอป: พื้นน้ำเงินเข้ม + วงกลมสีทองพร้อมเครื่องหมายถูก (ไม่ใช้โลโก้กองสลาก)
export async function GET(_req: Request, ctx: RouteContext<"/pwa-icon/[size]">) {
  const { size: param } = await ctx.params;
  if (!SIZES.includes(param as (typeof SIZES)[number])) return new Response("Not found", { status: 404 });
  const maskable = param.startsWith("maskable");
  const size = Number(param.replace("maskable-", ""));
  const circle = Math.round(size * (maskable ? 0.5 : 0.66));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1a2b4c",
          borderRadius: maskable || size === 180 ? 0 : size * 0.22,
        }}
      >
        <div
          style={{
            width: circle,
            height: circle,
            borderRadius: circle,
            background: "#ffd54f",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width={circle * 0.62} height={circle * 0.62} viewBox="0 0 24 24" fill="none" stroke="#1a2b4c" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
