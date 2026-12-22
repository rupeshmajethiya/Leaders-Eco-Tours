import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { getDestinationSlugs } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const slugs = await getDestinationSlugs();
  const routes = ["/", "/destinations", "/privacy", ...slugs.map((slug) => `/destinations/${slug}`)];
  return routes.map((path) => ({ url: new URL(path, base).toString() }));
}
