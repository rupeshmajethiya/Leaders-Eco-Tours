import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrl } from "@/lib/content/media-url";
import { CampDetailView } from "@/components/camps/camp-detail-view";
import { getCampUiSettings, type PublicCampDetail, type ResolvedMedia } from "@/lib/camps/queries";
import { getSiteSettings } from "@/lib/content";
import "../../../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminCampPreviewPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("editor");
  const { id } = await params;

  const admin = createSupabaseAdminClient();
  if (!admin) notFound();

  const [{ data: row }, { data: links }, settings, site] = await Promise.all([
    admin.from("camps").select("*").eq("id", id).is("deleted_at", null).maybeSingle(),
    admin
      .from("camp_category_links")
      .select("category_id, camp_categories(id, slug, name, visible, deleted_at)")
      .eq("camp_id", id),
    getCampUiSettings(),
    getSiteSettings()
  ]);

  if (!row) notFound();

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
  const mediaIds = Array.from(
    new Set([...(row.hero_media_id ? [row.hero_media_id as string] : []), ...orderedGalleryIds])
  );

  const mediaMap = new Map<string, ResolvedMedia>();
  if (mediaIds.length > 0) {
    const { data: mediaRows } = await admin
      .from("media")
      .select("id, path, alt")
      .in("id", mediaIds)
      .is("deleted_at", null);
    await Promise.all(
      (mediaRows ?? []).map(async (m) => {
        const url = await resolveMediaUrl(m.path as string);
        if (url) mediaMap.set(m.id as string, { id: m.id as string, url, alt: m.alt as string });
      })
    );
  }

  const linkedCats = (links ?? [])
    .map(
      (l) =>
        l.camp_categories as unknown as {
          id: string;
          slug: string;
          name: string;
          visible: boolean;
          deleted_at: string | null;
        } | null
    )
    .filter((c): c is NonNullable<typeof c> => Boolean(c) && !c!.deleted_at);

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
    difficulty: (row.difficulty as string) ?? "",
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    inclusions: Array.isArray(row.inclusions) ? (row.inclusions as string[]) : [],
    exclusions: Array.isArray(row.exclusions) ? (row.exclusions as string[]) : [],
    thingsToCarry: Array.isArray(row.things_to_carry) ? (row.things_to_carry as string[]) : [],
    pricePaise:
      row.price_paise === null || row.price_paise === undefined
        ? null
        : Number(row.price_paise),
    priceNote: (row.price_note as string) ?? "",
    heroImage: row.hero_media_id ? (mediaMap.get(row.hero_media_id as string) ?? null) : null,
    gallery: orderedGalleryIds
      .map((gid) => {
        const m = mediaMap.get(gid);
        if (!m) return null;
        const caption = typeof rawCaptions[gid] === "string" ? rawCaptions[gid].trim() : "";
        return caption ? { ...m, caption } : m;
      })
      .filter((m): m is ResolvedMedia => Boolean(m)),
    hasPdf: Boolean(row.itinerary_pdf_path),
    itineraryPdfName: (row.itinerary_pdf_name as string) || `${row.slug}-itinerary.pdf`,
    brochureDriveUrl: (row.brochure_drive_url as string) ?? "",
    categories: linkedCats.map((c) => ({ id: c.id, slug: c.slug, name: c.name })),
    canonicalCategoryId: (row.canonical_category_id as string) ?? linkedCats[0]?.id ?? null,
    canonicalCategorySlug: linkedCats[0]?.slug ?? "preview",
    seoTitle: (row.seo_title as string) ?? "",
    seoDescription: (row.seo_description as string) ?? ""
  };

  return (
    <main id="main">
      <div className="admin-preview-banner">
        Preview mode ({String(row.status)}
        {row.is_placeholder ? " · placeholder" : ""}) — only signed-in admins can view this page
        and download draft PDFs. <Link href={`/admin/camps/${camp.id}`}>Back to editor</Link>
      </div>
      <CampDetailView
        camp={camp}
        categoryName={linkedCats[0]?.name ?? "Preview"}
        categorySlug={linkedCats[0]?.slug ?? "preview"}
        settings={settings}
        whatsappHref={site.whatsapp}
        phoneHref={site.phoneHref}
        phoneDisplay={site.phone}
        isPreview
      />
    </main>
  );
}
