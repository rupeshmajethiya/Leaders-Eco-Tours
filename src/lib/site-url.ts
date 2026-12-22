export function siteUrl(): URL {
  return new URL(process.env.SITE_URL || process.env.URL || "http://localhost:3000");
}
