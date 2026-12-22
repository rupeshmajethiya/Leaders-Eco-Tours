import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Resolves a media row's path to a renderable URL.
 * Local seeded assets (/photos/...) are returned verbatim.
 * Private Supabase Storage paths (e.g. uploads/...) get a short-lived signed URL.
 */
export async function resolveMediaUrl(path: string | null | undefined): Promise<string> {
  if (!path) return "";
  if (path.startsWith("/") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return "";
  const { data } = await admin.storage
    .from("camp-media")
    .createSignedUrl(path, 60 * 60 * 6); // 6 hours
  return data?.signedUrl ?? "";
}
