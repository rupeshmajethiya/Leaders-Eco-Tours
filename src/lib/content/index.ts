
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { sections } from "@/content/sections";
import { site as staticSite } from "@/content/site";
import { programmes as staticProgrammes } from "@/content/programmes";
import { destinations as staticDestinations } from "@/content/destinations";
import { safety as staticSafety } from "@/content/safety";
import { destinationPageCopy } from "@/content/destination-page";
import { adminCopy } from "@/content/admin";
import {
  destinationImage,
  heroImage,
  contactImage,
  programmeImage
} from "@/content/imagery";
import { imageCredits, imageCreditsCopy } from "@/content/credits";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrl, resolveMediaUrlsBatch } from "@/lib/content/media-url";
import {
  extractErrorCode,
  isTransientError,
  retryOnce,
  sanitizeErrorMessage
} from "@/lib/content/retry";
import { CONTENT_TAGS } from "@/lib/admin/audit";
import { mergeCampSettings } from "@/lib/camps/defaults";
import {
  DEFAULT_NAVIGATION_ITEMS,
  mergeNavigationItems
} from "@/lib/content/navigation";
import { mergeWhyChoose } from "@/lib/content/why-choose";
import { getIntroSections, mergeIntroSettings, splitIntroParagraphs } from "@/lib/content/intro";
import { mergeHomepageContentSettings } from "@/lib/content/homepage-content";
import { mergeFooterBackgroundSettings } from "@/lib/content/footer-settings";
import { mergeFooterBuilder } from "@/lib/content/footer-builder";
import { mergeHeroCarouselSlides } from "@/lib/content/hero-carousel";
import type { Destination, ItineraryDay, Programme, SafetyItem } from "@/types/content";

type DbMediaRow = {
  id: string;
  path: string;
  alt: string;
  credit: string;
  author: string;
  license: string;
  license_url: string;
  source_url: string;
  illustrative: boolean;
  consent_confirmed: boolean;
};

type DbSettingsRow = {
  name: string;
  tagline: string;
  hero_line: string;
  phone: string;
  phone_href: string;
  whatsapp: string;
  email: string;
  address: string;
  social_links: Record<string, string> | null;
  safety_points: SafetyItem[] | null;
  camp_settings: unknown;
  navigation_labels?: unknown;
  hero_settings?: {
    mediaId?: string | null;
    slides?: unknown;
  } | null;
  why_choose_settings?: unknown;
  intro_settings?: unknown;
  homepage_content_settings?: unknown;
  footer_settings?: unknown;
};

type DbProgrammeRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cover_media_id: string | null;
  sort_order: number;
  status: string;
  draft: boolean;
};

type DbDestinationRow = {
  id: string;
  slug: string;
  name: string;
  state: string;
  region: string;
  summary: string;
  duration: string;
  best_season: string;
  highlights: string[] | null;
  inclusions: string[] | null;
  exclusions: string[] | null;
  programme_ids: string[] | null;
  seo_title: string;
  seo_description: string;
  cover_media_id: string | null;
  sort_order: number;
  status: string;
  draft: boolean;
  updated_at: string;
};

type DbItineraryDayRow = {
  day_number: number;
  title: string;
  summary: string;
  activities: string[] | null;
};

async function fetchPublishedMediaMap(
  neededIds?: string[]
): Promise<Map<string, DbMediaRow & { url: string }>> {
  const map = new Map<string, DbMediaRow & { url: string }>();
  const uniqueIds = neededIds
    ? Array.from(new Set(neededIds.filter(Boolean)))
    : null;
  if (uniqueIds && uniqueIds.length === 0) return map;

  const db = createSupabaseAdminClient();
  if (!db) return map;
  let query = db
    .from("media")
    .select("id, path, alt, credit, author, license, license_url, source_url, illustrative, consent_confirmed")
    .is("deleted_at", null)
    .eq("consent_confirmed", true);
  if (uniqueIds) {
    query = query.in("id", uniqueIds);
  }
  const { data } = await query;

  if (!data || data.length === 0) return map;
  const rows = data as DbMediaRow[];
  const { urls } = await resolveMediaUrlsBatch(rows.map((r) => r.path));
  for (const row of rows) {
    const url = urls.get(row.path);
    if (url) map.set(row.id, { ...row, url });
  }
  return map;
}

const fetchSettingsRow = cache(async (): Promise<DbSettingsRow | null> => {
  const db = createSupabaseAdminClient();
  if (!db) return null;
  const { data, error } = await db
    .from("site_settings")
    .select("name, tagline, hero_line, phone, phone_href, whatsapp, email, address, social_links, safety_points, camp_settings, navigation_labels, hero_settings, why_choose_settings, intro_settings, homepage_content_settings, footer_settings")
    .eq("id", 1)
    .maybeSingle<DbSettingsRow>();
  if (error) {
    // Graceful fallback before optional migrations are applied.
    const isMissingColumn =
      error.code === "42703" ||
      error.message.includes("navigation_labels") ||
      error.message.includes("hero_settings") ||
      error.message.includes("why_choose_settings") ||
      error.message.includes("intro_settings") ||
      error.message.includes("homepage_content_settings") ||
      error.message.includes("footer_settings");
    if (!isMissingColumn) return null;
    const fallback = await db
      .from("site_settings")
      .select("name, tagline, hero_line, phone, phone_href, whatsapp, email, address, social_links, safety_points, camp_settings")
      .eq("id", 1)
      .maybeSingle<DbSettingsRow>();
    if (fallback.error || !fallback.data) return null;
    return fallback.data;
  }
  if (!data) return null;
  return data;
});

async function fetchPublishedProgrammes(): Promise<(Programme & { image: { src: string; alt: string; subject: string; illustrative?: boolean } })[] | null> {
  const db = createSupabaseAdminClient();
  if (!db) return null;
  const { data, error } = await db
    .from("programmes")
    .select("id, slug, name, description, cover_media_id, sort_order, status, draft")
    .eq("status", "published")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true });
  if (error || !data || data.length === 0) return null;
  const mediaIds = (data as DbProgrammeRow[])
    .map((row) => row.cover_media_id)
    .filter((id): id is string => Boolean(id));
  const mediaMap = await fetchPublishedMediaMap(mediaIds);
  return (data as DbProgrammeRow[]).map((row): Programme & { image: { src: string; alt: string; subject: string; illustrative?: boolean } } => {
    const media = row.cover_media_id ? mediaMap.get(row.cover_media_id) : undefined;
    const fallback = programmeImage(row.name);
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      order: row.sort_order,
      published: row.status === "published",
      draft: row.draft,
      image: media
        ? { src: media.url, alt: media.alt, subject: row.name, illustrative: media.illustrative }
        : fallback
    };
  });
}

const getCachedDestinations = unstable_cache(
  async () => {
    const db = createSupabaseAdminClient();
    if (!db) return null;
    const { data, error } = await db
      .from("destinations")
      .select("id, slug, name, state, region, summary, duration, best_season, highlights, inclusions, exclusions, programme_ids, seo_title, seo_description, cover_media_id, sort_order, status, draft, updated_at")
      .eq("status", "published")
      .is("deleted_at", null)
      .order("sort_order", { ascending: true });
    if (error || !data || data.length === 0) return null;

    const destMediaIds = (data as DbDestinationRow[])
      .map((row) => row.cover_media_id)
      .filter((id): id is string => Boolean(id));
    const mediaMap = await fetchPublishedMediaMap(destMediaIds);
    const { data: itineraries } = await db
      .from("itineraries")
      .select("id, destination_id")
      .eq("status", "published")
      .is("deleted_at", null);

    const itineraryByDest = new Map<string, string>();
    for (const it of itineraries ?? []) {
      itineraryByDest.set(it.destination_id, it.id);
    }

    const daysByItinerary = new Map<string, ItineraryDay[]>();
    if (itineraryByDest.size > 0) {
      const { data: dayRows } = await db
        .from("itinerary_days")
        .select("itinerary_id, day_number, title, summary, activities")
        .in("itinerary_id", Array.from(itineraryByDest.values()))
        .order("day_number", { ascending: true });

      for (const row of (dayRows ?? []) as (DbItineraryDayRow & { itinerary_id: string })[]) {
        const list = daysByItinerary.get(row.itinerary_id) ?? [];
        list.push({
          dayNumber: row.day_number,
          title: row.title,
          summary: row.summary,
          activities: Array.isArray(row.activities) ? row.activities : []
        });
        daysByItinerary.set(row.itinerary_id, list);
      }
    }

    return (data as DbDestinationRow[]).map((row): Destination & { image: { src: string; alt: string; subject: string; illustrative?: boolean } } => {
      const media = row.cover_media_id ? mediaMap.get(row.cover_media_id) : undefined;
      const fallback = destinationImage(row.name);
      const itId = itineraryByDest.get(row.id);
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        state: row.state,
        region: row.region,
        summary: row.summary,
        duration: row.duration,
        bestSeason: row.best_season,
        highlights: Array.isArray(row.highlights) ? row.highlights : [],
        inclusions: Array.isArray(row.inclusions) ? row.inclusions : [],
        exclusions: Array.isArray(row.exclusions) ? row.exclusions : [],
        programmeIds: Array.isArray(row.programme_ids) ? row.programme_ids : [],
        itinerary: itId ? (daysByItinerary.get(itId) ?? []) : [],
        order: row.sort_order,
        published: row.status === "published",
        draft: row.draft,
        seo: row.seo_title || row.seo_description ? { title: row.seo_title, description: row.seo_description } : undefined,
        updatedAt: row.updated_at,
        image: media ? { src: media.url, alt: media.alt, subject: row.name } : fallback
      };
    });
  },
  ["destinations-v1"],
  { tags: [CONTENT_TAGS.destinations, CONTENT_TAGS.media], revalidate: 3600 }
);

const getCachedCredits = unstable_cache(
  async () => {
    const db = createSupabaseAdminClient();
    if (!db) return null;
    const { data, error } = await db
      .from("media")
      .select("id, alt, author, license, license_url, source_url, illustrative, consent_confirmed")
      .is("deleted_at", null)
      .eq("consent_confirmed", true)
      .neq("source_url", "");
    if (error || !data || data.length === 0) return null;
    return data.map((row) => ({
      id: row.id as string,
      label: row.alt as string,
      author: row.author as string,
      license: row.license as string,
      licenseUrl: row.license_url as string,
      sourceUrl: row.source_url as string,
      illustrative: Boolean(row.illustrative)
    }));
  },
  ["credits-v1"],
  { tags: [CONTENT_TAGS.media], revalidate: 3600 }
);

export async function getSiteSettings() {
  const row = await fetchSettingsRow();
  if (!row) {
    return {
      ...staticSite,
      navigation: DEFAULT_NAVIGATION_ITEMS
    };
  }
  const socials = row.social_links ?? {};
  const campSettings = mergeCampSettings(row.camp_settings);
  const navigation = mergeNavigationItems(row.navigation_labels, campSettings.navLabel);
  const enquireItem = navigation.find((item) => item.id === "enquire" || item.style === "button");
  return {
    ...staticSite,
    name: row.name || staticSite.name,
    tagline: row.tagline || staticSite.tagline,
    heroLine: { ...staticSite.heroLine, text: row.hero_line || staticSite.heroLine.text },
    phone: row.phone || staticSite.phone,
    phoneHref: row.phone_href || staticSite.phoneHref,
    whatsapp: row.whatsapp || staticSite.whatsapp,
    email: row.email || staticSite.email,
    address: row.address ?? staticSite.address,
    navigation,
    enquire: enquireItem?.label ?? staticSite.enquire,
    socialLinks: {
      instagram: socials.instagram ?? "",
      facebook: socials.facebook ?? "",
      youtube: socials.youtube ?? ""
    }
  };
}

export type DropdownOption = { id: string; name: string };

/**
 * Lightweight dropdown loaders for the homepage Enquiry Form.
 * Fetches only `id` and `name` — zero `media` queries and zero Storage signing subrequests.
 */
export async function getProgrammeOptions(): Promise<DropdownOption[]> {
  const db = createSupabaseAdminClient();
  if (db) {
    const { data, error } = await db
      .from("programmes")
      .select("id, name")
      .eq("status", "published")
      .is("deleted_at", null)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((r) => ({ id: r.id as string, name: r.name as string }));
    }
  }
  return staticProgrammes
    .filter((item) => item.published)
    .sort((a, b) => a.order - b.order)
    .map((item) => ({ id: item.id, name: item.name }));
}

export async function getDestinationOptions(): Promise<DropdownOption[]> {
  const db = createSupabaseAdminClient();
  if (db) {
    const { data, error } = await db
      .from("destinations")
      .select("id, name")
      .eq("status", "published")
      .is("deleted_at", null)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((r) => ({ id: r.id as string, name: r.name as string }));
    }
  }
  return staticDestinations
    .filter((item) => item.published)
    .sort((a, b) => a.order - b.order)
    .map((item) => ({ id: item.id, name: item.name }));
}

export async function getProgrammes() {
  const fromDb = await fetchPublishedProgrammes();
  if (fromDb) return fromDb;
  return staticProgrammes
    .filter((item) => item.published)
    .sort((a, b) => a.order - b.order)
    .map((item) => ({ ...item, image: programmeImage(item.name) }));
}

export async function getDestinations() {
  const fromDb = await getCachedDestinations();
  if (fromDb) return fromDb;
  return staticDestinations
    .filter((item) => item.published)
    .sort((a, b) => a.order - b.order)
    .map((item) => ({ ...item, image: destinationImage(item.name) }));
}

export async function getDestinationSlugs() {
  const all = await getDestinations();
  return all.map((item) => item.slug);
}

export async function getDestinationBySlug(slug: string) {
  const published = await getDestinations();
  const index = published.findIndex((item) => item.slug === slug);
  if (index === -1) return null;
  const destination = published[index];
  const prev = index > 0 ? published[index - 1] : null;
  const next = index < published.length - 1 ? published[index + 1] : null;
  return { destination, index, total: published.length, prev, next, all: published };
}

export async function getSafety(): Promise<SafetyItem[]> {
  const row = await fetchSettingsRow();
  if (row && Array.isArray(row.safety_points) && row.safety_points.length > 0) {
    return row.safety_points
      .filter((item) => item.published !== false)
      .sort((a, b) => a.order - b.order);
  }
  return staticSafety.filter((item) => item.published).sort((a, b) => a.order - b.order);
}

export async function getHeroImage() {
  const db = createSupabaseAdminClient();
  const row = db
    ? await retryOnce(
        "hero:site_settings",
        async () => fetchSettingsRow()
      ).catch((err) => {
        console.warn("[hero] site_settings fetch failed after retry; using fallback", {
          code: extractErrorCode(err) ?? "query_error",
          reason: sanitizeErrorMessage(err)
        });
        return null;
      })
    : await fetchSettingsRow();

  const mediaId =
    row?.hero_settings && typeof row.hero_settings.mediaId === "string"
      ? row.hero_settings.mediaId.trim()
      : "";

  if (mediaId && db) {
    try {
      const result = await retryOnce(
        "hero:media_row",
        async () => {
          const { data: mediaRow, error } = await db
            .from("media")
            .select("path, alt")
            .eq("id", mediaId)
            .is("deleted_at", null)
            .maybeSingle();
          if (error) {
            console.warn("[hero] media query error", {
              mediaId,
              code: extractErrorCode(error) ?? "query_error",
              reason: sanitizeErrorMessage(error)
            });
            return { data: null, error };
          }
          return { data: mediaRow, error: null };
        },
        {
          shouldRetryValue: (res) => Boolean(res.error && isTransientError(res.error))
        }
      );

      if (result.data?.path) {
        const url = await resolveMediaUrl(result.data.path as string);
        if (url) {
          return {
            src: url,
            alt: (result.data.alt as string) || heroImage.alt,
            subject: heroImage.subject
          };
        }
        console.warn("[hero] signed URL unavailable; using fallback hero image", {
          mediaId
        });
      } else {
        console.warn("[hero] media row missing; using fallback hero image", {
          mediaId
        });
      }
    } catch (err) {
      console.warn("[hero] unexpected error resolving hero image; using fallback", {
        mediaId,
        reason: sanitizeErrorMessage(err)
      });
    }
  }
  return heroImage;
}

/**
 * Loads enabled homepage carousel slides and resolves their published images.
 * Returns an empty array when no usable slides are configured so the Hero
 * component can continue using the existing single-image fallback.
 */
export async function getHeroSlides(): Promise<
  { id: string; src: string; alt: string }[]
> {
  const row = await fetchSettingsRow();

  const slides = mergeHeroCarouselSlides(row?.hero_settings)
    .filter((slide) => slide.enabled);

  if (slides.length === 0) return [];

  const mediaMap = await fetchPublishedMediaMap(
    slides.map((slide) => slide.mediaId)
  );

  return slides
    .map((slide) => {
      const media = mediaMap.get(slide.mediaId);

      if (!media?.url) return null;

      return {
        id: slide.id,
        src: media.url,
        alt: slide.alt || media.alt || "Leaders Eco Tours adventure"
      };
    })
    .filter(
      (slide): slide is { id: string; src: string; alt: string } =>
        slide !== null
    );
}

export async function getFooterSettings() {
  const row = await fetchSettingsRow();
  const settings = mergeFooterBackgroundSettings(row?.footer_settings);
  const rawBuilder = mergeFooterBuilder(row?.footer_settings);
  let builder = rawBuilder;
  const db = createSupabaseAdminClient();
  if (rawBuilder && db) {
    const fIds = Array.from(
      new Set(
        [
          rawBuilder.logoMediaId,
          rawBuilder.background?.mediaId,
          rawBuilder.landscapeBand?.mediaId
        ].filter((id): id is string => Boolean(id))
      )
    );
    if (fIds.length > 0) {
      const { data: fRows } = await db
        .from("media")
        .select("id, path")
        .in("id", fIds)
        .is("deleted_at", null);
      const { urls } = await resolveMediaUrlsBatch(
        (fRows ?? []).map((r) => r.path as string).filter(Boolean)
      );
      const fMap = new Map<string, string>();
      for (const r of fRows ?? []) {
        const u = urls.get(r.path as string);
        if (u) fMap.set(r.id as string, u);
      }
      builder = {
        ...rawBuilder,
        logoUrl:
          (rawBuilder.logoMediaId && fMap.get(rawBuilder.logoMediaId)) ||
          (rawBuilder.logoUrl?.startsWith("blob:") ? "" : rawBuilder.logoUrl),
        background: rawBuilder.background
          ? {
              ...rawBuilder.background,
              imageUrl:
                (rawBuilder.background.mediaId && fMap.get(rawBuilder.background.mediaId)) ||
                (rawBuilder.background.imageUrl?.startsWith("blob:")
                  ? ""
                  : rawBuilder.background.imageUrl)
            }
          : undefined,
        landscapeBand: rawBuilder.landscapeBand
          ? {
              ...rawBuilder.landscapeBand,
              imageUrl:
                (rawBuilder.landscapeBand.mediaId && fMap.get(rawBuilder.landscapeBand.mediaId)) ||
                (rawBuilder.landscapeBand.imageUrl?.startsWith("blob:")
                  ? ""
                  : rawBuilder.landscapeBand.imageUrl)
            }
          : undefined
      };
    }
  }
  if (settings.mediaId && db) {
    const { data } = await db
      .from("media")
      .select("path, alt")
      .eq("id", settings.mediaId)
      .is("deleted_at", null)
      .maybeSingle();
    if (data?.path) {
      const url = await resolveMediaUrl(data.path as string);
      if (url) {
        return {
          ...settings,
          builder,
          image: {
            src: url,
            alt: (data.alt as string) || "Footer nature background"
          }
        };
      }
    }
  }
  return { ...settings, builder, image: null };
}

export async function getContactImage() {
  return contactImage;
}

export async function getImageCredits() {
  const fromDb = await getCachedCredits();
  return { copy: imageCreditsCopy, items: fromDb ?? imageCredits };
}

export async function getDestinationPageCopy() {
  return destinationPageCopy;
}

export async function getAdminCopy() {
  return adminCopy;
}

export async function getSections() {
  const row = await fetchSettingsRow();
  const why = mergeWhyChoose(row?.why_choose_settings);
  const introSettings = mergeIntroSettings(row?.intro_settings);
  const homepageContent = mergeHomepageContentSettings(row?.homepage_content_settings);
  const introSectionsList = getIntroSections(introSettings).map((item) => ({
    heading: item.heading,
    paragraphs: splitIntroParagraphs(item.content)
  }));
  const welcomeParagraphs = splitIntroParagraphs(introSettings.welcomeContent);
  const experienceParagraphs = splitIntroParagraphs(introSettings.experienceContent);
  return {
    ...sections,
    programmesHeading: homepageContent.programmesHeading,
    illustrativeNote: homepageContent.illustrativeNote,
    audience: {
      heading: homepageContent.audienceHeading,
      closing: homepageContent.audienceClosing,
      groups: homepageContent.audienceGroups
    },
    safetyHeading: homepageContent.safetyHeading,
    parent: {
      ...sections.parent,
      heading: homepageContent.parentHeading,
      reportLabel: homepageContent.parentReportLabel,
      emergencyLabel: homepageContent.parentEmergencyLabel,
      exampleBadge: homepageContent.parentExampleBadge,
      channelTitle: homepageContent.parentChannelTitle,
      photoLabel: homepageContent.parentPhotoLabel,
      exampleCaption: homepageContent.parentExampleCaption
    },
    intro: {
      heading: introSettings.welcomeHeading,
      paragraphs: welcomeParagraphs,
      closing: ""
    },
    experience: {
      heading: introSettings.experienceHeading,
      paragraphs: experienceParagraphs,
      text: introSettings.experienceContent
    },
    introSections: introSectionsList,
    why
  };
}

export { getEnquiryCopy } from "./enquiry";
export { getLaunchCopy } from "./launch";
