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

/**
 * Resolves multiple Storage paths in a single batch `createSignedUrls()` subrequest
 * (instead of N individual calls). Falls back cleanly if batch signing fails.
 */
export async function resolveMediaUrlsBatch(
  paths: string[]
): Promise<{ urls: Map<string, string>; transientFailure: boolean }> {
  const urls = new Map<string, string>();
  const storagePaths: string[] = [];
  const seen = new Set<string>();

  for (const p of paths) {
    if (!p || seen.has(p)) continue;
    seen.add(p);
    if (p.startsWith("/") || p.startsWith("http://") || p.startsWith("https://")) {
      urls.set(p, p);
    } else {
      storagePaths.push(p);
    }
  }

  if (storagePaths.length === 0) {
    return { urls, transientFailure: false };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { urls, transientFailure: true };
  }

  try {
    const batchOutcome = await retryOnce(
      `sign-batch:${storagePaths.length}`,
      async () => {
        const { data, error } = await admin.storage
          .from("camp-media")
          .createSignedUrls(storagePaths, 60 * 60 * 6); // 6 hours
        if (error) {
          console.warn("[media] batch signed URLs error", {
            count: String(storagePaths.length),
            code: extractErrorCode(error) ?? "storage_error",
            reason: sanitizeErrorMessage(error)
          });
          return { items: null, error };
        }
        return { items: data ?? [], error: null };
      },
      {
        shouldRetryValue: (val) =>
          (val.items === null && !val.error) ||
          Boolean(val.error && isTransientError(val.error))
      }
    );

    if (batchOutcome.items) {
      let hasTransientItem = false;
      for (const entry of batchOutcome.items) {
        if (entry?.path && entry.signedUrl) {
          urls.set(entry.path, entry.signedUrl);
        } else if (entry?.path) {
          if (entry.error) {
            if (isTransientError(entry.error)) hasTransientItem = true;
            console.warn("[media] batch item missing signed URL", {
              path: entry.path,
              reason: sanitizeErrorMessage(entry.error)
            });
          } else {
            hasTransientItem = true;
          }
        }
      }
      const unresolved = storagePaths.filter((p) => !urls.has(p));
      if (unresolved.length === 0) {
        return { urls, transientFailure: false };
      }
      // Missing entries without a permanent error count as transient.
      const returnedPaths = new Set(batchOutcome.items.map((e) => e?.path).filter(Boolean));
      const omittedAny = unresolved.some((p) => !returnedPaths.has(p));
      return { urls, transientFailure: hasTransientItem || omittedAny };
    }

    return {
      urls,
      transientFailure: batchOutcome.error ? isTransientError(batchOutcome.error) : true
    };
  } catch (err) {
    return { urls, transientFailure: isTransientError(err) };
  }
}
