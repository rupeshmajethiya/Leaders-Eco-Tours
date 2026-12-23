/**
 * Idempotent seed for the admin-editable camp system:
 * - 4 visible categories (Junior, Senior, Trekking, Special Camps)
 * - 3 clearly marked DRAFT placeholder camps (NO real prices or destinations!)
 *   with one placeholder assigned to BOTH Senior Camps and Trekking Camps.
 *
 * Run with:
 *   node --env-file=.env.local --experimental-strip-types scripts/seed-camps.ts
 */
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_CAMP_SETTINGS } from "../src/lib/camps/defaults.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const SEED_CATEGORIES = [
  {
    slug: "junior-camps",
    name: "Junior Camps",
    intro: "Outdoor discovery and confidence-building camps designed for younger explorers.",
    sort_order: 0,
    visible: true
  },
  {
    slug: "senior-camps",
    name: "Senior Camps",
    intro: "Experiential learning, teamwork, and leadership programmes for older students.",
    sort_order: 1,
    visible: true
  },
  {
    slug: "trekking-camps",
    name: "Trekking Camps",
    intro: "Guided mountain and trail journeys across real Indian terrain.",
    sort_order: 2,
    visible: true
  },
  {
    slug: "special-camps",
    name: "Special Camps",
    intro: "Custom seasonal, wildlife, and school group educational programmes.",
    sort_order: 3,
    visible: true
  }
];

async function main() {
  // 1. Seed camp_settings on site_settings if currently empty
  const { data: settingsRow } = await supabase
    .from("site_settings")
    .select("camp_settings")
    .eq("id", 1)
    .maybeSingle();

  const existingSettings = (settingsRow?.camp_settings as Record<string, unknown> | null) ?? {};
  if (Object.keys(existingSettings).length === 0) {
    const { error } = await supabase
      .from("site_settings")
      .update({ camp_settings: DEFAULT_CAMP_SETTINGS, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) throw error;
    console.log("Seeded default camp_settings on site_settings.");
  }

  // 2. Seed 4 categories idempotently
  const catIds = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const { data, error } = await supabase
      .from("camp_categories")
      .upsert(cat, { onConflict: "slug" })
      .select("id, slug")
      .single();
    if (error || !data) throw error ?? new Error(`Failed to upsert ${cat.slug}`);
    catIds.set(data.slug as string, data.id as string);
  }
  console.log(`Seeded ${catIds.size} categories.`);

  // 3. Seed 3 clearly marked DRAFT placeholder camps (never shown on live site!)
  const placeholderCamps = [
    {
      slug: "placeholder-junior-sample",
      name: "Placeholder Camp 1 — Edit or Delete",
      location: "Location to be added",
      short_summary: "Sample draft camp. Replace with real camp details before publishing.",
      overview: "This is a placeholder draft camp created during setup. **Edit every field** and replace with approved camp information before publishing.",
      duration: "",
      dates: "",
      age_group: "",
      difficulty: "",
      highlights: [],
      inclusions: [],
      exclusions: [],
      things_to_carry: [],
      price_paise: null,
      price_note: "",
      canonical_category_id: catIds.get("junior-camps") ?? null,
      is_placeholder: true,
      status: "draft",
      categorySlugs: ["junior-camps"]
    },
    {
      slug: "placeholder-senior-trekking-sample",
      name: "Placeholder Camp 2 — Senior & Trekking Sample",
      location: "Location to be added",
      short_summary: "Sample draft camp linked to BOTH Senior Camps and Trekking Camps.",
      overview: "Demonstrates a single camp shared across **multiple categories**. Edit once to update everywhere.",
      duration: "",
      dates: "",
      age_group: "",
      difficulty: "",
      highlights: [],
      inclusions: [],
      exclusions: [],
      things_to_carry: [],
      price_paise: null,
      price_note: "",
      canonical_category_id: catIds.get("senior-camps") ?? null,
      is_placeholder: true,
      status: "draft",
      categorySlugs: ["senior-camps", "trekking-camps"]
    },
    {
      slug: "placeholder-special-sample",
      name: "Placeholder Camp 3 — Special Camp Sample",
      location: "Location to be added",
      short_summary: "Sample draft special camp. No price or real destination is set.",
      overview: "Placeholder draft camp ready for the owner to customise or remove.",
      duration: "",
      dates: "",
      age_group: "",
      difficulty: "",
      highlights: [],
      inclusions: [],
      exclusions: [],
      things_to_carry: [],
      price_paise: null,
      price_note: "",
      canonical_category_id: catIds.get("special-camps") ?? null,
      is_placeholder: true,
      status: "draft",
      categorySlugs: ["special-camps"]
    }
  ];

  for (const camp of placeholderCamps) {
    const { categorySlugs, ...fields } = camp;
    const { data: saved, error } = await supabase
      .from("camps")
      .upsert(fields, { onConflict: "slug" })
      .select("id")
      .single();
    if (error || !saved) throw error ?? new Error(`Failed to upsert ${camp.slug}`);

    for (let i = 0; i < categorySlugs.length; i++) {
      const catId = catIds.get(categorySlugs[i]);
      if (!catId) continue;
      const { error: linkErr } = await supabase
        .from("camp_category_links")
        .upsert(
          { camp_id: saved.id, category_id: catId, sort_order: i },
          { onConflict: "camp_id,category_id" }
        );
      if (linkErr) throw linkErr;
    }
  }
  console.log("Seeded 3 DRAFT placeholder camps (including 1 in Senior + Trekking).");
}

main().catch((err) => {
  console.error("Camp seed failed:", err);
  process.exit(1);
});
