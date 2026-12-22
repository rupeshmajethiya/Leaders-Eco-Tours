import { revalidatePath, revalidateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const CONTENT_TAGS = {
  settings: "site-settings",
  destinations: "destinations",
  programmes: "programmes",
  media: "media"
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

export function revalidatePublicContent(slug?: string) {
  revalidateTag(CONTENT_TAGS.settings, "max");
  revalidateTag(CONTENT_TAGS.destinations, "max");
  revalidateTag(CONTENT_TAGS.programmes, "max");
  revalidateTag(CONTENT_TAGS.media, "max");
  revalidatePath("/");
  revalidatePath("/destinations");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/destinations/${slug}`);
}
