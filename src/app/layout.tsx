import type { Metadata } from "next";
import { Anek_Latin, Mukta } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import { getFooterSettings, getLaunchCopy, getSiteSettings } from "@/lib/content";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { MobileActions } from "@/components/mobile-actions";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import "./globals.css";

export const dynamic = "force-dynamic";

const display = Anek_Latin({ subsets: ["latin"], weight: "variable", axes: ["wdth"], variable: "--font-display", display: "swap" });
const body = Mukta({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-body", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings();
  const { seo } = await getLaunchCopy(); return { metadataBase: siteUrl(), title: { default: seo.title, template: "%s | " + site.name }, description: seo.description, icons: { icon: "/images/lets-logo-mark.svg" }, openGraph: { title: seo.title, description: seo.description, type: "website", locale: "en_IN" }, twitter: { card: "summary_large_image" } };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [site, footerSettings] = await Promise.all([
    getSiteSettings(),
    getFooterSettings()
  ]);
  return <html lang="en-IN" className={display.variable + " " + body.variable}>
    <body>
      <a className="skip-link" href="#main">{site.skip}</a>
      <Header site={site} />
      {children}
      <Footer site={site} settings={footerSettings} />
      <MobileActions site={site} />
      <AnalyticsTracker />
    </body>
  </html>;
}

