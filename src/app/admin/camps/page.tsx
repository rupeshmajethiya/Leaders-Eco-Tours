import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { CampsList, type CampListRow } from "@/components/admin/camps-list";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminCampsPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const [{ data: campRows }, { data: catRows }, { data: linkRows }] = supabase
    ? await Promise.all([
        supabase
          .from("camps")
          .select("id, name, slug, location, price_paise, status, is_placeholder, itinerary_pdf_path, canonical_category_id")
          .is("deleted_at", null)
          .order("updated_at", { ascending: false }),
        supabase
          .from("camp_categories")
          .select("id, name, slug, visible, sort_order")
          .is("deleted_at", null)
          .order("sort_order", { ascending: true }),
        supabase.from("camp_category_links").select("camp_id, category_id")
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const catMap = new Map(
    (catRows ?? []).map((c) => [
      c.id as string,
      {
        id: c.id as string,
        name: c.name as string,
        slug: c.slug as string,
        visible: Boolean(c.visible)
      }
    ])
  );

  const catsByCamp = new Map<string, Array<{ id: string; name: string; slug: string; visible: boolean }>>();
  for (const l of linkRows ?? []) {
    const cat = catMap.get(l.category_id as string);
    if (!cat) continue;
    const arr = catsByCamp.get(l.camp_id as string) ?? [];
    arr.push(cat);
    catsByCamp.set(l.camp_id as string, arr);
  }

  const camps: CampListRow[] = (campRows ?? []).map((row) => {
    const linked = catsByCamp.get(row.id as string) ?? [];
    const canonCat =
      (row.canonical_category_id && catMap.get(row.canonical_category_id as string)) ||
      linked.find((c) => c.visible) ||
      linked[0] ||
      null;
    return {
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      location: (row.location as string) ?? "",
      pricePaise:
        row.price_paise === null || row.price_paise === undefined
          ? null
          : Number(row.price_paise),
      status: row.status as CampListRow["status"],
      isPlaceholder: Boolean(row.is_placeholder),
      hasPdf: Boolean(row.itinerary_pdf_path),
      categories: linked,
      canonicalCategorySlug: canonCat?.slug ?? null
    };
  });

  return (
    <AdminShell session={session} active="camps" title="Camps">
      <CampsList
        camps={camps}
        allCategories={(catRows ?? []).map((c) => ({
          id: c.id as string,
          name: c.name as string
        }))}
      />
    </AdminShell>
  );
}
