import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveMediaUrlsBatch } from "@/lib/content/media-url";
import { AdminShell } from "@/components/admin-shell";
import {
  CampEditor,
  type CampCategoryOption,
  type CampEditorInitial
} from "@/components/admin/camp-editor";
import type { AdminMediaItem } from "@/components/admin/inline-image-upload";
import { paiseToRupeesInput } from "@/lib/camps/schemas";
import "../../admin.css";

export const dynamic = "force-dynamic";

const EMPTY_CAMP: CampEditorInitial = {
  name: "",
  slug: "",
  location: "",
  short_summary: "",
  overview: "",
  duration: "",
  dates: "",
  age_group: "",
  highlights: [],
  inclusions: [],
  exclusions: [],
  things_to_carry: [],
  faqs: [],
  price_rupees: "",
  price_note: "",
  hero_media_id: "",
  gallery_media_ids: [],
  gallery_captions: {},
  gallery_cover_media_id: "",
  itinerary_pdf_path: "",
  itinerary_pdf_name: "",
  brochure_drive_url: "",
  category_ids: [],
  category_sort_orders: {},
  canonical_category_id: "",
  is_placeholder: false,
  status: "draft",
  seo_title: "",
  seo_description: ""
};

export default async function AdminCampEditPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  const db = createSupabaseAdminClient() ?? supabase;

  const isNew = id === "new";

  const [{ data: catRows }, { data: mediaRows }] = db
    ? await Promise.all([
        db
          .from("camp_categories")
          .select("id, name, slug, visible")
          .is("deleted_at", null)
          .order("sort_order", { ascending: true }),
        db
          .from("media")
          .select("id, alt, path, consent_confirmed")
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      ])
    : [{ data: [] }, { data: [] }];

  const { urls: mediaUrlMap } = await resolveMediaUrlsBatch(
    (mediaRows ?? []).map((m) => (m.path as string) ?? "").filter(Boolean)
  );
  const mediaWithUrls: AdminMediaItem[] = (mediaRows ?? []).map((m) => ({
    id: m.id as string,
    alt: m.alt as string,
    url: mediaUrlMap.get(m.path as string) ?? "",
    consent_confirmed: Boolean(m.consent_confirmed)
  }));

  let initial = EMPTY_CAMP;
  if (!isNew && db) {
    const [{ data: row }, { data: links }] = await Promise.all([
      db
        .from("camps")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .maybeSingle(),
      db
        .from("camp_category_links")
        .select("category_id, sort_order")
        .eq("camp_id", id)
    ]);
    if (!row) notFound();

    initial = {
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      location: (row.location as string) ?? "",
      short_summary: (row.short_summary as string) ?? "",
      overview: (row.overview as string) ?? "",
      duration: (row.duration as string) ?? "",
      dates: (row.dates as string) ?? "",
      age_group: (row.age_group as string) ?? "",
      highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
      inclusions: Array.isArray(row.inclusions) ? (row.inclusions as string[]) : [],
      exclusions: Array.isArray(row.exclusions) ? (row.exclusions as string[]) : [],
      things_to_carry: Array.isArray(row.things_to_carry) ? (row.things_to_carry as string[]) : [],
      faqs: Array.isArray(row.faqs)
        ? (row.faqs as Array<{ question?: unknown; answer?: unknown }>)
            .filter(
              (f) =>
                f &&
                typeof f.question === "string" &&
                typeof f.answer === "string"
            )
            .map((f) => ({ question: String(f.question), answer: String(f.answer) }))
        : [],
      price_rupees: paiseToRupeesInput(
        row.price_paise === null || row.price_paise === undefined
          ? null
          : Number(row.price_paise)
      ),
      price_note: (row.price_note as string) ?? "",
      hero_media_id: (row.hero_media_id as string) ?? "",
      gallery_media_ids: Array.isArray(row.gallery_media_ids)
        ? (row.gallery_media_ids as string[])
        : [],
      gallery_captions:
        row.gallery_captions && typeof row.gallery_captions === "object"
          ? (row.gallery_captions as Record<string, string>)
          : {},
      gallery_cover_media_id: (row.gallery_cover_media_id as string) ?? "",
      itinerary_pdf_path: (row.itinerary_pdf_path as string) ?? "",
      itinerary_pdf_name: (row.itinerary_pdf_name as string) ?? "",
      brochure_drive_url: (row.brochure_drive_url as string) ?? "",
      category_ids: (links ?? []).map((l) => l.category_id as string),
      category_sort_orders: Object.fromEntries(
        (links ?? []).map((l) => [
          l.category_id as string,
          Math.max(1, Number(l.sort_order ?? 1))
        ])
      ),
      canonical_category_id: (row.canonical_category_id as string) ?? "",
      is_placeholder: Boolean(row.is_placeholder),
      status: row.status as CampEditorInitial["status"],
      seo_title: (row.seo_title as string) ?? "",
      seo_description: (row.seo_description as string) ?? ""
    };
  }

  return (
    <AdminShell
      session={session}
      active="camps"
      title={isNew ? "New camp" : `Edit: ${initial.name}`}
    >
      <CampEditor
        initial={initial}
        categories={(catRows ?? []) as CampCategoryOption[]}
        initialMedia={mediaWithUrls}
      />
    </AdminShell>
  );
}
