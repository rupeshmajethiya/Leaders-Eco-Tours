import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  extractErrorCode,
  isTransientError,
  retryOnce,
  sanitizeErrorMessage
} from "@/lib/content/retry";

export type ResolvedMediaResult = {
  url: string;
  transientFailure: boolean;
};

/**
 * Resolves a media row's path to a renderable URL along with whether any
 * failure was transient (so callers can decide whether to cache the result).
 */
export async function resolveMediaUrlDetailed(
  path: string | null | undefined
): Promise<ResolvedMediaResult> {
  if (!path) return { url: "", transientFailure: false };
  if (path.startsWith("/") || path.startsWith("http://") || path.startsWith("https://")) {
    return { url: path, transientFailure: false };
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return { url: "", transientFailure: true };

  try {
    const outcome = await retryOnce(
      `sign:${path}`,
      async () => {
        const { data, error } = await admin.storage
          .from("camp-media")
          .createSignedUrl(path, 60 * 60 * 6); // 6 hours
        if (error) {
          console.warn("[media] signed URL error", {
            path,
            code: extractErrorCode(error) ?? "storage_error",
            reason: sanitizeErrorMessage(error)
          });
          return { url: "", error };
        }
        return { url: data?.signedUrl ?? "", error: null };
      },
      {
        // Retry once on transient errors OR empty/missing signed URLs with no error.
        shouldRetryValue: (val) =>
          (!val.url && !val.error) || Boolean(val.error && isTransientError(val.error))
      }
    );

    if (outcome.url) {
      return { url: outcome.url, transientFailure: false };
    }
    return {
      url: "",
      // Empty/missing signed URL without a permanent Storage error is treated as transient.
      transientFailure: outcome.error ? isTransientError(outcome.error) : true
    };
  } catch (err) {
    return { url: "", transientFailure: isTransientError(err) };
  }
}

/**
 * Resolves a media row's path to a renderable URL.
 * Local seeded assets (/photos/...) are returned verbatim.
 * Private Supabase Storage paths get a signed URL with one retry on transient failure.
 */
export async function resolveMediaUrl(path: string | null | undefined): Promise<string> {
  return (await resolveMediaUrlDetailed(path)).url;
}
