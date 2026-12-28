import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { getCanonicalCampSitemapPaths } from "@/lib/camps/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const campPaths = await getCanonicalCampSitemapPaths();
  const routes = [
    "/",
    "/camps",
    ...campPaths,
    "/school-trips-educational-tours",
    "/corporate-programmes",
    "/leadership-team-building",
    "/volunteer-with-us",
    "/about-us",
    "/privacy"
  ];
  return Array.from(new Set(routes)).map((path) => ({
    url: new URL(path, base).toString()
  }));
}
