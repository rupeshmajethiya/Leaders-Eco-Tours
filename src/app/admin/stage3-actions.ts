"use server";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CONTENT_TAGS, logAudit } from "@/lib/admin/audit";
import { pageInputSchema } from "@/lib/admin/page-blocks";
import { volunteerUpdateSchema } from "@/lib/volunteers/schema";
import type { ActionState } from "./actions";

export async function savePageAction(payload: unknown): Promise<ActionState> {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Supabase not configured." };

  const parsed = pageInputSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check page fields." };
  }
  const p = parsed.data;

  const row = {
    slug: p.slug,
    title: p.title,
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    blocks: p.blocks,
    status: p.status,
    deleted_at: null,
    updated_at: new Date().toISOString()
  };

  let savedId = p.id;
  if (p.id) {
    const { error } = await supabase.from("pages").update(row).eq("id", p.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { data: created, error } = await supabase
      .from("pages")
      .insert(row)
      .select("id")
      .single();
    if (error || !created) return { ok: false, message: error?.message ?? "Failed to create page." };
    savedId = created.id as string;
  }

  await logAudit({
    actorEmail: session.email,
    action: p.id ? "page.update" : "page.create",
    entityType: "page",
    entityId: savedId,
    metadata: { slug: p.slug, status: p.status, blocks: p.blocks.length }
  });
  updateTag(CONTENT_TAGS.pages);
  revalidatePath(`/${p.slug}`);
  revalidatePath("/admin/pages");
  revalidatePath("/sitemap.xml");

  if (!p.id && savedId) {
    redirect(`/admin/pages/${savedId}`);
  }
  return { ok: true, message: `Saved page /${p.slug} (${p.status}).` };
}

export async function archivePageAction(id: string): Promise<ActionState> {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Supabase not configured." };

  const { data: row } = await supabase.from("pages").select("slug").eq("id", id).maybeSingle();
  const { error } = await supabase
    .from("pages")
    .update({ deleted_at: new Date().toISOString(), status: "archived", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logAudit({ actorEmail: session.email, action: "page.archive", entityType: "page", entityId: id });
  updateTag(CONTENT_TAGS.pages);
  if (row?.slug) revalidatePath(`/${row.slug}`);
  revalidatePath("/admin/pages");
  revalidatePath("/sitemap.xml");
  return { ok: true, message: "Page archived." };
}

const enquiryUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "contacted", "closed", "archived"]),
  notes: z.string().trim().max(2000).default("")
});

export async function updateEnquiryAction(payload: unknown): Promise<ActionState> {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Supabase not configured." };

  const parsed = enquiryUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: "Invalid enquiry update." };
  }

  const { id, status, notes } = parsed.data;
  const { error } = await supabase
    .from("enquiries")
    .update({ status, notes, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: "enquiry.update",
    entityType: "enquiry",
    entityId: id,
    metadata: { status }
  });
  revalidatePath("/admin/enquiries");
  return { ok: true, message: "Enquiry updated." };
}

export async function updateVolunteerApplicationAction(payload: unknown): Promise<ActionState> {
  const session = await requireAdmin("editor");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Supabase not configured." };

  const parsed = volunteerUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: "Invalid volunteer application update." };
  }

  const { id, status, notes } = parsed.data;
  const { error } = await supabase
    .from("volunteer_applications")
    .update({ status, notes, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await logAudit({
    actorEmail: session.email,
    action: "volunteer_application.update",
    entityType: "volunteer_application",
    entityId: id,
    metadata: { status }
  });
  revalidatePath("/admin/volunteers");
  return { ok: true, message: "Volunteer application updated." };
}
