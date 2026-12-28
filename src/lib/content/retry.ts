/**
 * Pure, dependency-free retry and safe error-logging helpers.
 * No Supabase or path-alias imports so both Next.js and Node unit tests import them directly.
 */

const PERMANENT_HTTP_STATUSES = new Set([400, 401, 403, 404, 405, 422]);
const PERMANENT_DB_CODES = new Set([
  "PGRST116",
  "PGRST204",
  "PGRST205",
  "42501",
  "42P01",
  "42703"
]);

/**
 * Strips query strings (which may hold signed-URL tokens) and bounds log length
 * so API keys, tokens, and signed URLs are never written to logs.
 */
export function sanitizeErrorMessage(err: unknown): string {
  if (!err) return "unknown_error";
  const raw =
    typeof err === "string"
      ? err
      : typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string"
        ? (err as { message: string }).message
        : String(err);
  return raw.replace(/\?[^\s"'<>)]*/g, "?[redacted]").slice(0, 200);
}

export function extractErrorCode(err: unknown): string | undefined {
  if (err && typeof err === "object") {
    const obj = err as { code?: unknown; status?: unknown; statusCode?: unknown };
    if (typeof obj.code === "string" || typeof obj.code === "number") return String(obj.code);
    if (typeof obj.status === "string" || typeof obj.status === "number") return String(obj.status);
    if (typeof obj.statusCode === "string" || typeof obj.statusCode === "number") return String(obj.statusCode);
  }
  return undefined;
}

/**
 * Returns true only for likely-transient failures (timeouts, network errors,
 * rate limits, 5xx errors). Returns false for permanent 4xx / PostgREST errors.
 */
export function isTransientError(err: unknown): boolean {
  if (!err) return false;

  if (typeof err === "object") {
    const obj = err as {
      name?: unknown;
      code?: unknown;
      status?: unknown;
      statusCode?: unknown;
      message?: unknown;
    };
    const statusNum = Number(obj.status ?? obj.statusCode);
    if (Number.isFinite(statusNum)) {
      if (PERMANENT_HTTP_STATUSES.has(statusNum)) return false;
      if (statusNum === 429 || statusNum >= 500) return true;
    }
    if (typeof obj.code === "string" && PERMANENT_DB_CODES.has(obj.code)) {
      return false;
    }
    if (obj.name === "AbortError" || obj.name === "TimeoutError") {
      return true;
    }
  }

  const msg = sanitizeErrorMessage(err).toLowerCase();
  if (
    msg.includes("too many subrequests") ||
    msg.includes("object not found") ||
    msg.includes("not found") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("invalid jwt") ||
    msg.includes("permission denied")
  ) {
    return false;
  }

  if (
    msg.includes("timeout") ||
    msg.includes("etimedout") ||
    msg.includes("econnreset") ||
    msg.includes("enotfound") ||
    msg.includes("eai_again") ||
    msg.includes("fetch failed") ||
    msg.includes("network") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("502") ||
    msg.includes("503") ||
    msg.includes("504")
  ) {
    return true;
  }

  return true;
}

export type RetryOnceOptions<T> = {
  shouldRetryError?: (err: unknown) => boolean;
  shouldRetryValue?: (value: T) => boolean;
  onLog?: (message: string, meta: Record<string, string>) => void;
};

/**
 * Executes an async operation with at most one retry for transient failures only.
 * Empty or missing records do NOT trigger retries unless `shouldRetryValue` opts in.
 */
export async function retryOnce<T>(
  label: string,
  operation: () => Promise<T>,
  options: RetryOnceOptions<T> = {}
): Promise<T> {
  const shouldRetryError = options.shouldRetryError ?? isTransientError;
  const shouldRetryValue = options.shouldRetryValue ?? (() => false);
  const onLog =
    options.onLog ??
    ((message, meta) => {
      console.warn(message, meta);
    });

  let firstError: unknown = null;
  let hasFirstError = false;

  try {
    const firstValue = await operation();
    if (!shouldRetryValue(firstValue)) return firstValue;
    onLog("[media-retry] transient error result, retrying once", { operation: label });
  } catch (err) {
    if (!shouldRetryError(err)) {
      onLog("[media-retry] permanent error, skipping retry", {
        operation: label,
        ...(extractErrorCode(err) ? { code: extractErrorCode(err)! } : {}),
        reason: sanitizeErrorMessage(err)
      });
      throw err;
    }
    hasFirstError = true;
    firstError = err;
    onLog("[media-retry] transient error, retrying once", {
      operation: label,
      ...(extractErrorCode(err) ? { code: extractErrorCode(err)! } : {}),
      reason: sanitizeErrorMessage(err)
    });
  }

  try {
    const retryValue = await operation();
    if (shouldRetryValue(retryValue)) {
      onLog("[media-retry] repeated transient error result after retry", { operation: label });
    }
    return retryValue;
  } catch (retryErr) {
    onLog("[media-retry] repeated error after retry", {
      operation: label,
      ...(extractErrorCode(retryErr) ? { code: extractErrorCode(retryErr)! } : {}),
      reason: sanitizeErrorMessage(retryErr),
      ...(hasFirstError ? { firstReason: sanitizeErrorMessage(firstError) } : {})
    });
    throw retryErr;
  }
}

/**
 * Permanent missing/deleted/unconsented media may be cached with placeholder fallback.
 * Transient DB or signed-URL failures must NOT be cached so the next request can recover.
 */
export function shouldCacheCategoryResult(stats: { transientFailure: boolean }): boolean {
  return !stats.transientFailure;
}
