import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { getDestinationSlugs } from "@/lib/content";
import { getCanonicalCampSitemapPaths } from "@/lib/camps/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [destSlugs, campPaths] = await Promise.all([
    getDestinationSlugs(),
    getCanonicalCampSitemapPaths()
  ]);
  const routes = [
    "/",
    "/camps",
    ...campPaths,
    "/destinations",
    "/privacy",
    ...destSlugs.map((slug) => `/destinations/${slug}`)
  ];
  return Array.from(new Set(routes)).map((path) => ({
    url: new URL(path, base).toString()
  }));
}
