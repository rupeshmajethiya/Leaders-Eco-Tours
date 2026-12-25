import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getSiteSettings } from "@/lib/content";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function ShareImage() {
  const site = await getSiteSettings();
  const logo = await readFile(join(process.cwd(), "public", "images", "lets-logo.svg"));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#1B4535", padding: 55, color: "white" }}>
      <div style={{ display: "flex", background: "white", width: 220, height: 110, alignItems: "center", justifyContent: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={"data:image/svg+xml;base64," + logo.toString("base64")} width={190} height={93} alt="" />
      </div>
      <svg width="1090" height="220" viewBox="0 0 1090 220">
        <path d="M0 190 L100 145 165 160 290 65 370 125 460 90 550 135 690 35 760 100 860 55 990 140 1090 95 V220 H0Z" fill="#548982" />
        <path d="M0 205 L135 165 240 180 390 115 490 160 610 120 730 150 860 90 950 150 1090 125 V220 H0Z" fill="#31685b" />
        <path d="M0 215 Q220 165 430 200 T800 165 T1090 165 V220 H0Z" fill="#DD633C" />
      </svg>
      <div style={{ fontSize: 66, fontWeight: 800, display: "flex" }}>{site.name}</div>
      <div style={{ fontSize: 34, display: "flex" }}>{site.tagline}</div>
    </div>, size
  );
}

