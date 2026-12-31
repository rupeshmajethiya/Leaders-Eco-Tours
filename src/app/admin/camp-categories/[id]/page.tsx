import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveMediaUrlsBatch } from "@/lib/content/media-url";
import { AdminShell } from "@/components/admin-shell";
import {
  CategoryEditor,
  type CampRefItem,
  type CategoryEditorInitial
} from "@/components/admin/category-editor";
import type { AdminMediaItem } from "@/components/admin/inline-image-upload";
import "../../admin.css";

export const dynamic = "force-dynamic";

const EMPTY_CATEGORY: CategoryEditorInitial = {
  name: "",
  slug: "",
  intro: "",
  card_media_id: "",
  banner_media_id: "",
  sort_order: 0,
  visible: true,
  seo_title: "",
  seo_description: ""
};

export default async function AdminCampCategoryEditPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  const isNew = id === "new";

  const [{ data: campRows }, { data: mediaRows }] = supabase
    ? await Promise.all([
        supabase
          .from("camps")
          .select("id, name, slug, status")
          .is("deleted_at", null)
          .order("name", { ascending: true }),
        supabase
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

  let initial = EMPTY_CATEGORY;
  let orderedCampIds: string[] = [];

  if (!isNew && supabase) {
    const [{ data: row }, { data: links }] = await Promise.all([
      supabase
        .from("camp_categories")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("camp_category_links")
        .select("camp_id, sort_order")
        .eq("category_id", id)
        .order("sort_order", { ascending: true })
    ]);
    if (!row) notFound();

    initial = {
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      intro: (row.intro as string) ?? "",
      card_media_id: (row.card_media_id as string) ?? "",
      banner_media_id: (row.banner_media_id as string) ?? "",
      sort_order: Number(row.sort_order ?? 0),
      visible: Boolean(row.visible),
      seo_title: (row.seo_title as string) ?? "",
      seo_description: (row.seo_description as string) ?? ""
    };
    orderedCampIds = (links ?? []).map((l) => l.camp_id as string);
  }

  return (
    <AdminShell
      session={session}
      active="camp-categories"
      title={isNew ? "New category" : `Edit: ${initial.name}`}
    >
      <CategoryEditor
        initial={initial}
        allCamps={(campRows ?? []) as CampRefItem[]}
        initialOrderedCampIds={orderedCampIds}
        initialMedia={mediaWithUrls}
      />
    </AdminShell>
  );
}
