import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ตรวจสลากกินแบ่งรัฐบาล",
    short_name: "ตรวจสลาก",
    description: "ตรวจผลสลากกินแบ่งรัฐบาล ง่าย ตัวใหญ่ อ่านชัด",
    lang: "th",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffbf2",
    theme_color: "#1a2b4c",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
