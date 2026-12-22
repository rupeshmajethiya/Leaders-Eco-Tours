import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin-shell";
import { PageEditor, type PageEditModel } from "@/components/admin/page-editor";
import type { MediaOption } from "@/components/admin/destination-editor";
import type { PageBlock } from "@/lib/admin/page-blocks";
import "../../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminPageEditRoute({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: mediaRows } = await supabase
    .from("media")
    .select("id, alt, path, consent_confirmed")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  const media = (mediaRows ?? []) as MediaOption[];

  if (id === "new") {
    return (
      <AdminShell session={session} active="pages" title="New page">
        <PageEditor
          initial={{ slug: "", title: "", seo_title: "", seo_description: "", status: "draft", blocks: [] }}
          media={media}
        />
      </AdminShell>
    );
  }

  const { data: row } = await supabase
    .from("pages")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!row) notFound();

  const initial: PageEditModel = {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    seo_title: (row.seo_title as string) ?? "",
    seo_description: (row.seo_description as string) ?? "",
    status: (row.status as "draft" | "published" | "archived") ?? "draft",
    blocks: Array.isArray(row.blocks) ? (row.blocks as PageBlock[]) : []
  };

  return (
    <AdminShell session={session} active="pages" title={initial.title}>
      <PageEditor initial={initial} media={media} />
    </AdminShell>
  );
}
