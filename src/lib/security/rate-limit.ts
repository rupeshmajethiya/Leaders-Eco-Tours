/**
 * Lightweight sliding-window rate limiter per key (e.g. IP hash or route+IP).
 * Note: state is per server instance. For multi-region/serverless scale, back
 * this with Redis/Upstash or a Postgres table in a later hardening pass.
 */
const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  limit = 5,
  windowMs = 10 * 60 * 1000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    };
  }

  recent.push(now);
  buckets.set(key, recent);

  // Prevent unbounded growth on long-lived servers
  if (buckets.size > 5000) {
    for (const [k, list] of buckets) {
      if (list.every((ts) => ts <= cutoff)) buckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}
