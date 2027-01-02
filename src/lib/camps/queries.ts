import { unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrlsBatch } from "@/lib/content/media-url";
import {
  extractErrorCode,
  isTransientError,
  retryOnce,
  sanitizeErrorMessage,
  shouldCacheCategoryResult
} from "@/lib/content/retry";
import { CONTENT_TAGS } from "@/lib/admin/audit";
import {
  DEFAULT_CAMP_SETTINGS,
  mergeCampSettings,
  type CampUiSettings
} from "@/lib/camps/defaults";
import { resolveRedirectChain } from "@/lib/camps/redirects";

export type ResolvedMedia = { id: string; url: string; alt: string; caption?: string };

export type PublicCampCategory = {
  id: string;
  slug: string;
  name: string;
  intro: string;
  sortOrder: number;
  cardImage: ResolvedMedia | null;
  bannerImage: ResolvedMedia | null;
  seoTitle: string;
  seoDescription: string;
  campCount: number;
};

export type PublicCampSummary = {
  id: string;
  slug: string;
  name: string;
  location: string;
  shortSummary: string;
  duration: string;
  ageGroup: string;
  pricePaise: number | null;
  priceNote: string;
  heroImage: ResolvedMedia | null;
  canonicalCategorySlug: string;
};

export type PublicCampDetail = PublicCampSummary & {
  overview: string;
  dates: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  thingsToCarry: string[];
  faqs?: Array<{ question: string; answer: string }>;
  gallery: ResolvedMedia[];
  hasPdf: boolean;
  itineraryPdfName: string;
  brochureDriveUrl: string;
  categories: Array<{ id: string; slug: string; name: string }>;
  canonicalCategoryId: string | null;
  seoTitle: string;
  seoDescription: string;
};

async function fetchMediaMapDetailed(
  ids: string[]
): Promise<{ map: Map<string, ResolvedMedia>; transientFailure: boolean }> {
  const map = new Map<string, ResolvedMedia>();
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length === 0) return { map, transientFailure: false };
  const db = createSupabaseAdminClient();
  if (!db) return { map, transientFailure: true };

  let transientFailure = false;
  const queryOutcome = await retryOnce(
    "camps:media_rows",
    async () => {
      const { data: rows, error } = await db
        .from("media")
        .select("id, path, alt")
        .in("id", unique)
        .is("deleted_at", null)
        .eq("consent_confirmed", true);
      if (error) {
        console.warn("[camps] media query error", {
          count: String(unique.length),
          code: extractErrorCode(error) ?? "query_error",
          reason: sanitizeErrorMessage(error)
        });
        return { rows: [] as Array<{ id: string; path: string; alt: string }>, error };
      }
      return { rows: (rows ?? []) as Array<{ id: string; path: string; alt: string }>, error: null };
    },
    {
      // Only retry when Supabase returned a transient error; missing/deleted/unconsented rows are permanent.
      shouldRetryValue: (res) => Boolean(res.error && isTransientError(res.error))
    }
  ).catch((err) => {
    transientFailure = isTransientError(err);
    return { rows: [] as Array<{ id: string; path: string; alt: string }>, error: err };
  });

  if (queryOutcome.error && isTransientError(queryOutcome.error)) {
    transientFailure = true;
  }

  const batchResult = await resolveMediaUrlsBatch(queryOutcome.rows.map((r) => r.path));
  if (batchResult.transientFailure) {
    transientFailure = true;
  }
  for (const row of queryOutcome.rows) {
    const url = batchResult.urls.get(row.path);
    if (url) {
      map.set(row.id, { id: row.id, url, alt: row.alt });
    }
  }
  return { map, transientFailure };
}

async function fetchMediaMap(ids: string[]): Promise<Map<string, ResolvedMedia>> {
  return (await fetchMediaMapDetailed(ids)).map;
}

export const getCampUiSettings = unstable_cache(
  async (): Promise<CampUiSettings> => {
    const db = createSupabaseAdminClient();
    if (!db) return DEFAULT_CAMP_SETTINGS;
    const { data } = await db
      .from("site_settings")
      .select("camp_settings")
      .eq("id", 1)
      .maybeSingle();
    return mergeCampSettings(data?.camp_settings);
  },
  ["camp-ui-settings-v1"],
  { tags: [CONTENT_TAGS.settings, CONTENT_TAGS.camps], revalidate: 3600 }
);

class IncompleteCategoryMediaError extends Error {
  constructor(public readonly categories: PublicCampCategory[]) {
    super("Incomplete category media");
    this.name = "IncompleteCategoryMediaError";
  }
}

async function fetchVisibleCategoriesRaw(): Promise<{
  categories: PublicCampCategory[];
  transientFailure: boolean;
}> {
  const db = createSupabaseAdminClient();
  if (!db) return { categories: [], transientFailure: true };

  const catsOutcome = await retryOnce(
    "camps:categories",
    async () => {
      const { data: cats, error } = await db
        .from("camp_categories")
        .select("id, slug, name, intro, card_media_id, banner_media_id, sort_order, seo_title, seo_description")
        .eq("visible", true)
        .is("deleted_at", null)
        .order("sort_order", { ascending: true });
      if (error) {
        console.warn("[camps] categories query error", {
          code: extractErrorCode(error) ?? "query_error",
          reason: sanitizeErrorMessage(error)
        });
        return { cats: [], error };
      }
      return { cats: cats ?? [], error: null };
    },
    {
      shouldRetryValue: (res) => Boolean(res.error && isTransientError(res.error))
    }
  ).catch((err) => ({ cats: [], error: err }));

  if (catsOutcome.error) {
    return { categories: [], transientFailure: isTransientError(catsOutcome.error) };
  }

  const cats = catsOutcome.cats;
  if (cats.length === 0) {
    return { categories: [], transientFailure: false };
  }

  const mediaIds = cats.flatMap((c) => [c.card_media_id, c.banner_media_id].filter(Boolean) as string[]);
  const [{ data: links }, mediaResult] = await Promise.all([
    db
      .from("camp_category_links")
      .select("category_id, camps!inner(status, deleted_at)")
      .in("category_id", cats.map((c) => c.id)),
    fetchMediaMapDetailed(mediaIds)
  ]);

  const counts = new Map<string, number>();
  for (const l of links ?? []) {
    const camp = l.camps as unknown as { status: string; deleted_at: string | null } | null;
    if (camp && camp.status === "published" && !camp.deleted_at) {
      counts.set(l.category_id as string, (counts.get(l.category_id as string) ?? 0) + 1);
    }
  }

  const categories: PublicCampCategory[] = cats.map((c) => ({
    id: c.id as string,
    slug: c.slug as string,
    name: c.name as string,
    intro: (c.intro as string) ?? "",
    sortOrder: (c.sort_order as number) ?? 0,
    cardImage: c.card_media_id ? (mediaResult.map.get(c.card_media_id as string) ?? null) : null,
    bannerImage: c.banner_media_id ? (mediaResult.map.get(c.banner_media_id as string) ?? null) : null,
    seoTitle: (c.seo_title as string) ?? "",
    seoDescription: (c.seo_description as string) ?? "",
    campCount: counts.get(c.id as string) ?? 0
  }));

  return { categories, transientFailure: mediaResult.transientFailure };
}

const getCachedVisibleCategories = unstable_cache(
  async (): Promise<PublicCampCategory[]> => {
    const result = await fetchVisibleCategoriesRaw();
    // Only skip caching on transient failures; permanently missing/unconsented media may cache with placeholders.
    if (!shouldCacheCategoryResult({ transientFailure: result.transientFailure })) {
      throw new IncompleteCategoryMediaError(result.categories);
    }
    return result.categories;
  },
  ["visible-camp-categories-v1"],
  { tags: [CONTENT_TAGS.campCategories, CONTENT_TAGS.camps, CONTENT_TAGS.media], revalidate: 60 }
);

export async function getVisibleCategories(): Promise<PublicCampCategory[]> {
  try {
    return await getCachedVisibleCategories();
  } catch (err) {
    if (err instanceof IncompleteCategoryMediaError) {
      console.warn("[camps] skipping 60s cache after transient category media failure", {
        categories: String(err.categories.length)
      });
      return err.categories;
    }
    console.warn("[camps] unexpected error loading visible categories", {
      reason: sanitizeErrorMessage(err)
    });
    return [];
  }
}

export async function resolveCategorySlug(
  requestedSlug: string
): Promise<{ type: "found"; category: PublicCampCategory } | { type: "redirect"; toSlug: string } | { type: "not_found" }> {
  const categories = await getVisibleCategories();
  const direct = categories.find((c) => c.slug === requestedSlug);
  if (direct) return { type: "found", category: direct };

  const db = createSupabaseAdminClient();
  if (!db) return { type: "not_found" };

  const { data: edges } = await db
    .from("slug_redirects")
    .select("old_slug, new_slug")
    .eq("entity_type", "category");

  const target = resolveRedirectChain(
    requestedSlug,
    (edges ?? []).map((e) => ({ oldSlug: e.old_slug as string, newSlug: e.new_slug as string })),
    new Set(categories.map((c) => c.slug))
  );
  return target ? { type: "redirect", toSlug: target } : { type: "not_found" };
}

export async function getCampsInCategory(categoryId: string): Promise<PublicCampSummary[]> {
  const db = createSupabaseAdminClient();
  if (!db) return [];

  const [{ data: links }, allCats] = await Promise.all([
    db
      .from("camp_category_links")
      .select("sort_order, camps!inner(id, slug, name, location, short_summary, duration, age_group, price_paise, price_note, hero_media_id, canonical_category_id, status, deleted_at)")
      .eq("category_id", categoryId)
      .order("sort_order", { ascending: true }),
    getVisibleCategories()
  ]);

  const catSlugById = new Map(allCats.map((c) => [c.id, c.slug]));
  const currentCatSlug = catSlugById.get(categoryId) ?? "";
  const camps = (links ?? [])
    .map((l) => ({
      sortOrder: Number(l.sort_order ?? 0),
      camp: l.camps as unknown as Record<string, unknown> | null
    }))
    .filter((entry): entry is { sortOrder: number; camp: Record<string, unknown> } =>
      Boolean(entry.camp) && entry.camp?.status === "published" && !entry.camp?.deleted_at
    )
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return String(a.camp.name ?? "").localeCompare(String(b.camp.name ?? ""));
    })
    .map((entry) => entry.camp);

  if (camps.length === 0) return [];
  const mediaMap = await fetchMediaMap(camps.map((c) => c.hero_media_id as string).filter(Boolean));

  return camps.map((c) => {
    const canonId = c.canonical_category_id as string | null;
    const canonSlug = (canonId && catSlugById.get(canonId)) || currentCatSlug;
    return {
      id: c.id as string,
      slug: c.slug as string,
      name: c.name as string,
      location: (c.location as string) ?? "",
      shortSummary: (c.short_summary as string) ?? "",
      duration: (c.duration as string) ?? "",
      ageGroup: (c.age_group as string) ?? "",
      pricePaise: c.price_paise === null || c.price_paise === undefined ? null : Number(c.price_paise),
      priceNote: (c.price_note as string) ?? "",
      heroImage: c.hero_media_id ? (mediaMap.get(c.hero_media_id as string) ?? null) : null,
      canonicalCategorySlug: canonSlug
    };
  });
}

export async function resolvePublicCampPage(
  categorySlug: string,
  campSlug: string
): Promise<
  | { type: "found"; category: PublicCampCategory; camp: PublicCampDetail }
  | { type: "redirect"; toPath: string }
  | { type: "not_found" }
> {
  const db = createSupabaseAdminClient();
  if (!db) return { type: "not_found" };

  const categories = await getVisibleCategories();
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const catById = new Map(categories.map((c) => [c.id, c]));

  // Resolve category (live slug always wins over redirect!)
  let finalCatSlug = categorySlug;
  let catRedirected = false;
  if (!catBySlug.has(categorySlug)) {
    const { data: catEdges } = await db
      .from("slug_redirects")
      .select("old_slug, new_slug")
      .eq("entity_type", "category");
    const targetCat = resolveRedirectChain(
      categorySlug,
      (catEdges ?? []).map((e) => ({ oldSlug: e.old_slug as string, newSlug: e.new_slug as string })),
      new Set(catBySlug.keys())
    );
    if (!targetCat) return { type: "not_found" };
    finalCatSlug = targetCat;
    catRedirected = true;
  }

  // Fetch all published non-deleted camp slugs for live-first camp resolution
  const { data: liveCampRows } = await db
    .from("camps")
    .select("id, slug")
    .eq("status", "published")
    .is("deleted_at", null);
  const liveCampSlugs = new Set((liveCampRows ?? []).map((r) => r.slug as string));

  let finalCampSlug = campSlug;
  let campRedirected = false;
  if (!liveCampSlugs.has(campSlug)) {
    const { data: campEdges } = await db
      .from("slug_redirects")
      .select("old_slug, new_slug")
      .eq("entity_type", "camp");
    const targetCamp = resolveRedirectChain(
      campSlug,
      (campEdges ?? []).map((e) => ({ oldSlug: e.old_slug as string, newSlug: e.new_slug as string })),
      liveCampSlugs
    );
    if (!targetCamp) return { type: "not_found" };
    finalCampSlug = targetCamp;
    campRedirected = true;
  }

  // If either or both slugs redirected, jump in one clean 308 redirect!
  if (catRedirected || campRedirected) {
    return { type: "redirect", toPath: `/camps/${finalCatSlug}/${finalCampSlug}` };
  }

  const category = catBySlug.get(finalCatSlug)!;
  const { data: row } = await db
    .from("camps")
    .select("*")
    .eq("slug", finalCampSlug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!row) return { type: "not_found" };

  // Fetch linked visible categories
  const { data: linkRows } = await db
    .from("camp_category_links")
    .select("category_id")
    .eq("camp_id", row.id);

  const visibleLinked = (linkRows ?? [])
    .map((l) => catById.get(l.category_id as string))
    .filter((c): c is PublicCampCategory => Boolean(c));

  // Verify this camp actually belongs to the requested category!
  if (!visibleLinked.some((c) => c.id === category.id)) {
    return { type: "not_found" };
  }

  const galleryIds = Array.isArray(row.gallery_media_ids) ? (row.gallery_media_ids as string[]) : [];
  const rawCaptions =
    row.gallery_captions && typeof row.gallery_captions === "object"
      ? (row.gallery_captions as Record<string, string>)
      : {};
  const coverId =
    typeof row.gallery_cover_media_id === "string" && row.gallery_cover_media_id
      ? row.gallery_cover_media_id
      : null;
  const orderedGalleryIds =
    coverId && galleryIds.includes(coverId)
      ? [coverId, ...galleryIds.filter((gid) => gid !== coverId)]
      : galleryIds;
  const mediaMap = await fetchMediaMap([
    ...(row.hero_media_id ? [row.hero_media_id as string] : []),
    ...orderedGalleryIds
  ]);

  const canonId = row.canonical_category_id as string | null;
  const canonicalCat = (canonId && visibleLinked.find((c) => c.id === canonId)) || visibleLinked[0];

  const camp: PublicCampDetail = {
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    location: (row.location as string) ?? "",
    shortSummary: (row.short_summary as string) ?? "",
    overview: (row.overview as string) ?? "",
    duration: (row.duration as string) ?? "",
    dates: (row.dates as string) ?? "",
    ageGroup: (row.age_group as string) ?? "",
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    inclusions: Array.isArray(row.inclusions) ? (row.inclusions as string[]) : [],
    exclusions: Array.isArray(row.exclusions) ? (row.exclusions as string[]) : [],
    thingsToCarry: Array.isArray(row.things_to_carry) ? (row.things_to_carry as string[]) : [],
    faqs: Array.isArray(row.faqs)
      ? (row.faqs as Array<{ question?: unknown; answer?: unknown }>)
          .filter(
            (f) =>
              f &&
              typeof f.question === "string" &&
              f.question.trim().length > 0 &&
              typeof f.answer === "string" &&
              f.answer.trim().length > 0
          )
          .map((f) => ({ question: String(f.question).trim(), answer: String(f.answer).trim() }))
      : [],
    pricePaise: row.price_paise === null || row.price_paise === undefined ? null : Number(row.price_paise),
    priceNote: (row.price_note as string) ?? "",
    heroImage: row.hero_media_id ? (mediaMap.get(row.hero_media_id as string) ?? null) : null,
    gallery: orderedGalleryIds
      .map((id) => {
        const m = mediaMap.get(id);
        if (!m) return null;
        const caption = typeof rawCaptions[id] === "string" ? rawCaptions[id].trim() : "";
        return caption ? { ...m, caption } : m;
      })
      .filter((m): m is ResolvedMedia => Boolean(m)),
    hasPdf: Boolean(row.itinerary_pdf_path),
    itineraryPdfName: (row.itinerary_pdf_name as string) || `${row.slug}-itinerary.pdf`,
    brochureDriveUrl: (row.brochure_drive_url as string) ?? "",
    categories: visibleLinked.map((c) => ({ id: c.id, slug: c.slug, name: c.name })),
    canonicalCategoryId: canonicalCat?.id ?? null,
    canonicalCategorySlug: canonicalCat?.slug ?? finalCatSlug,
    seoTitle: (row.seo_title as string) ?? "",
    seoDescription: (row.seo_description as string) ?? ""
  };

  return { type: "found", category, camp };
}

/** Canonical sitemap paths for visible categories & published camps (one URL per camp!). */
export async function getCanonicalCampSitemapPaths(): Promise<string[]> {
  const categories = await getVisibleCategories();
  if (categories.length === 0) return [];
  const db = createSupabaseAdminClient();
  if (!db) return categories.map((c) => `/camps/${c.slug}`);

  const catSlugById = new Map(categories.map((c) => [c.id, c.slug]));
  const paths = categories.map((c) => `/camps/${c.slug}`);

  const { data: camps } = await db
    .from("camps")
    .select("id, slug, canonical_category_id")
    .eq("status", "published")
    .is("deleted_at", null);

  const { data: links } = await db
    .from("camp_category_links")
    .select("camp_id, category_id");

  const visibleByCamp = new Map<string, string[]>();
  for (const l of links ?? []) {
    if (!catSlugById.has(l.category_id as string)) continue;
    const arr = visibleByCamp.get(l.camp_id as string) ?? [];
    arr.push(l.category_id as string);
    visibleByCamp.set(l.camp_id as string, arr);
  }

  for (const c of camps ?? []) {
    const linked = visibleByCamp.get(c.id as string) ?? [];
    if (linked.length === 0) continue;
    const canonId = c.canonical_category_id as string | null;
    const chosenCatId = canonId && linked.includes(canonId) ? canonId : linked[0];
    const catSlug = catSlugById.get(chosenCatId);
    if (catSlug) paths.push(`/camps/${catSlug}/${c.slug as string}`);
  }
  return paths;
}
