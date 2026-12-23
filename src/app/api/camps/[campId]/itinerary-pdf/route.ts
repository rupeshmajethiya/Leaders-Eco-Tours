import { NextResponse } from "next/server";
import { checkAdminSession } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ campId: string }> }
) {
  const { campId } = await context.params;
  if (!UUID_RE.test(campId)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return new NextResponse("Not configured", { status: 500 });
  }

  const { data: camp } = await admin
    .from("camps")
    .select("id, slug, status, deleted_at, itinerary_pdf_path, itinerary_pdf_name")
    .eq("id", campId)
    .maybeSingle();

  if (!camp || camp.deleted_at || !camp.itinerary_pdf_path) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Publicly downloadable only when published AND linked to at least one visible category.
  let isPublic = false;
  if (camp.status === "published") {
    const { data: links } = await admin
      .from("camp_category_links")
      .select("category_id, camp_categories!inner(visible, deleted_at)")
      .eq("camp_id", camp.id);

    isPublic = (links ?? []).some((l) => {
      const cat = l.camp_categories as unknown as { visible: boolean; deleted_at: string | null } | null;
      return cat && cat.visible && !cat.deleted_at;
    });
  }

  // Draft / hidden camps allow signed-in admin preview downloads; everyone else gets 404.
  if (!isPublic) {
    const session = await checkAdminSession("editor");
    if (!session.allowed) {
      return new NextResponse("Not found", { status: 404 });
    }
  }

  const downloadName = (camp.itinerary_pdf_name as string) || `${camp.slug as string}-itinerary.pdf`;
  const { data, error } = await admin.storage
    .from("camp-pdfs")
    .createSignedUrl(camp.itinerary_pdf_path as string, 120, { download: downloadName });

  if (error || !data?.signedUrl) {
    return new NextResponse("PDF unavailable", { status: 404 });
  }

  const res = NextResponse.redirect(data.signedUrl, 302);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
