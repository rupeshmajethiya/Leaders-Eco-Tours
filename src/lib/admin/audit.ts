import { revalidatePath, updateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const CONTENT_TAGS = {
  settings: "site-settings",
  destinations: "destinations",
  programmes: "programmes",
  media: "media",
  pages: "pages"
} as const;

export async function logAudit(params: {
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.from("audit_log").insert({
    actor_email: params.actorEmail,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? {}
  });
}

/**
 * Immediately expires cached tags (read-your-own-writes in Next.js 16 Server Actions)
 * and revalidates affected public + admin paths so saves appear live right away.
 */
export function revalidatePublicContent(slug?: string) {
  updateTag(CONTENT_TAGS.settings);
  updateTag(CONTENT_TAGS.destinations);
  updateTag(CONTENT_TAGS.programmes);
  updateTag(CONTENT_TAGS.media);
  revalidatePath("/", "layout");
  revalidatePath("/destinations");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/destinations");
  revalidatePath("/admin/programmes");
  revalidatePath("/admin/media");
  if (slug) revalidatePath(`/destinations/${slug}`);
}
