/**
 * Idempotent seed script: migrates current src/content/ data into Supabase.
 * Run with:
 *   node --env-file=.env.local --experimental-strip-types scripts/seed.ts
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 * Optionally accepts INITIAL_OWNER_EMAIL to seed the first owner admin row.
 * Never invents prices, dates, itineraries, testimonials, email, or address.
 */
import { createClient } from "@supabase/supabase-js";
import { site } from "../src/content/site.ts";
import { programmes } from "../src/content/programmes.ts";
import { destinations } from "../src/content/destinations.ts";
import { safety } from "../src/content/safety.ts";
import { imageCredits } from "../src/content/credits.ts";
import {
  contactImage,
  destinationImage,
  heroImage,
  programmeImage
} from "../src/content/imagery.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  // 1. Optional initial owner admin allowlist entry
  const ownerEmail = process.env.INITIAL_OWNER_EMAIL?.trim().toLowerCase();
  if (ownerEmail) {
    const { error } = await supabase
      .from("admin_users")
      .upsert({ email: ownerEmail, role: "owner", active: true }, { onConflict: "email" });
    if (error) throw error;
    console.log(`Seeded owner admin: ${ownerEmail}`);
  } else {
    console.log("INITIAL_OWNER_EMAIL not set — skipping admin_users seed.");
  }

  // 2. Site settings (singleton id = 1)
  const { error: settingsErr } = await supabase.from("site_settings").upsert(
    {
      id: 1,
      name: site.name,
      tagline: site.tagline,
      hero_line: site.heroLine.text,
      phone: site.phone,
      phone_href: site.phoneHref,
      whatsapp: site.whatsapp,
      email: site.email,
      address: site.address,
      social_links: {},
      safety_points: safety.map((item) => ({
        id: item.id,
        slug: item.slug,
        text: item.text,
        placement: item.placement,
        order: item.order,
        published: item.published
      }))
    },
    { onConflict: "id" }
  );
  if (settingsErr) throw settingsErr;
  console.log("Seeded site_settings (1 row).");

  // 3. Landscape media records (no identifiable children; credits preserved)
  const mediaById = new Map<string, { path: string; alt: string; illustrative: boolean }>();
  mediaById.set("hero", { path: heroImage.src, alt: heroImage.alt, illustrative: false });
  mediaById.set("contact", { path: contactImage.src, alt: contactImage.alt, illustrative: false });

  for (const d of destinations) {
    const img = destinationImage(d.name);
    if (img.src) mediaById.set(d.id, { path: img.src, alt: img.alt, illustrative: false });
  }
  for (const p of programmes) {
    const img = programmeImage(p.name);
    if (img.src) {
      mediaById.set(`programme-${p.id}`, {
        path: img.src,
        alt: img.alt,
        illustrative: Boolean(img.illustrative)
      });
    }
  }

  const mediaRows = imageCredits
    .filter((c) => mediaById.has(c.id))
    .map((c) => {
      const m = mediaById.get(c.id)!;
      return {
        id: c.id,
        path: m.path,
        alt: m.alt,
        credit: `${c.author} (${c.license})`,
        author: c.author,
        license: c.license,
        license_url: c.licenseUrl,
        source_url: c.sourceUrl,
        illustrative: Boolean(c.illustrative ?? m.illustrative),
        consent_confirmed: true // Verified landscape-only CC photos; no identifiable children
      };
    });

  if (mediaRows.length > 0) {
    const { error } = await supabase.from("media").upsert(mediaRows, { onConflict: "id" });
    if (error) throw error;
  }
  console.log(`Seeded media (${mediaRows.length} rows).`);

  // 4. Programmes (5 approved programmes)
  const progRows = programmes.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    cover_media_id: mediaById.has(`programme-${p.id}`) ? `programme-${p.id}` : null,
    sort_order: p.order,
    status: p.published ? "published" : "draft",
    draft: p.draft
  }));
  const { error: progErr } = await supabase
    .from("programmes")
    .upsert(progRows, { onConflict: "id" });
  if (progErr) throw progErr;
  console.log(`Seeded programmes (${progRows.length} rows).`);

  // 5. Destinations (strictly the 7 approved destinations; no invented itineraries/prices)
  const destRows = destinations.map((d) => ({
    id: d.id,
    slug: d.slug,
    name: d.name,
    state: d.state,
    region: d.region,
    summary: d.summary,
    duration: d.duration,
    best_season: d.bestSeason,
    highlights: d.highlights,
    inclusions: d.inclusions,
    exclusions: d.exclusions,
    programme_ids: d.programmeIds,
    seo_title: d.seo?.title ?? "",
    seo_description: d.seo?.description ?? "",
    cover_media_id: mediaById.has(d.id) ? d.id : null,
    sort_order: d.order,
    status: d.published ? "published" : "draft",
    draft: d.draft
  }));
  const { error: destErr } = await supabase
    .from("destinations")
    .upsert(destRows, { onConflict: "id" });
  if (destErr) throw destErr;
  console.log(`Seeded destinations (${destRows.length} rows).`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
