/**
 * Pure, loop-free slug redirect rules shared by server actions and unit tests.
 * Rules:
 * 1. Live slug ALWAYS beats any redirect entry.
 * 2. Renaming back to an old slug removes the old redirect so loops cannot form.
 * 3. Chained redirects (A -> B -> C) resolve cleanly to C with a visited guard.
 */

export type RedirectEdge = { oldSlug: string; newSlug: string };

export function resolveRedirectChain(
  requestedSlug: string,
  edges: RedirectEdge[],
  liveSlugs: Set<string>,
  maxHops = 6
): string | null {
  // Live slug ALWAYS beats a redirect
  if (liveSlugs.has(requestedSlug)) return null;

  const map = new Map<string, string>();
  for (const e of edges) {
    if (e.oldSlug !== e.newSlug) map.set(e.oldSlug, e.newSlug);
  }

  let current = requestedSlug;
  const visited = new Set<string>([requestedSlug]);

  for (let hop = 0; hop < maxHops; hop++) {
    const next = map.get(current);
    if (!next) break;
    if (visited.has(next)) return null; // Cycle safety guard
    visited.add(next);
    current = next;
    if (liveSlugs.has(current)) return current;
  }

  return current !== requestedSlug && liveSlugs.has(current) ? current : null;
}

/** Computes updated redirect edges when renaming oldSlug -> newSlug without loops. */
export function applySlugRename(
  edges: RedirectEdge[],
  oldSlug: string,
  newSlug: string
): RedirectEdge[] {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return edges;
  const next: RedirectEdge[] = [];
  for (const e of edges) {
    // Drop any redirect starting FROM newSlug (prevents A -> B -> A loop)
    if (e.oldSlug === newSlug) continue;
    // Collapse chains pointing to oldSlug directly to newSlug
    if (e.newSlug === oldSlug) {
      if (e.oldSlug !== newSlug) next.push({ oldSlug: e.oldSlug, newSlug });
      continue;
    }
    next.push(e);
  }
  next.push({ oldSlug, newSlug });
  return next;
}
