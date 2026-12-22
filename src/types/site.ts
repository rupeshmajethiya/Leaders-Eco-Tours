import type { getSiteSettings } from "@/lib/content";
export type SiteSettings = Awaited<ReturnType<typeof getSiteSettings>>;
