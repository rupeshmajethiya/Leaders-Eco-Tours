import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import {
  CategoriesList,
  type CategoryListRow
} from "@/components/admin/categories-list";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminCampCategoriesPage() {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();

  const [{ data: catRows }, { data: linkRows }] = supabase
    ? await Promise.all([
        supabase
          .from("camp_categories")
          .select("id, name, slug, visible, sort_order")
          .is("deleted_at", null)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("camp_category_links")
          .select("category_id, camps!inner(deleted_at)")
      ])
    : [{ data: [] }, { data: [] }];

  const counts = new Map<string, number>();
  for (const l of linkRows ?? []) {
    const camp = l.camps as unknown as { deleted_at: string | null } | null;
    if (camp && !camp.deleted_at) {
      counts.set(
        l.category_id as string,
        (counts.get(l.category_id as string) ?? 0) + 1
      );
    }
  }

  const categories: CategoryListRow[] = (catRows ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    slug: c.slug as string,
    visible: Boolean(c.visible),
    sortOrder: Number(c.sort_order ?? 0),
    campCount: counts.get(c.id as string) ?? 0
  }));

  return (
    <AdminShell session={session} active="camp-categories" title="Camp categories">
      <CategoriesList categories={categories} />
    </AdminShell>
  );
}
