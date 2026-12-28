let activeCancelScroll: (() => void) | null = null;

export interface ScheduleAnchorScrollOptions {
  /** Move keyboard focus to the target element after scrolling completes (default: true). */
  focusTarget?: boolean;
}

/** Extracts the target element ID from a homepage section href such as `#contact` or `/#enquire-form`. */
export function extractHomeHashTarget(href: string): string | null {
  const trimmed = href.trim();
  if (trimmed.startsWith("/#")) {
    const id = trimmed.slice(2).trim();
    return id || null;
  }
  if (trimmed.startsWith("#")) {
    const id = trimmed.slice(1).trim();
    return id || null;
  }
  return null;
}

/** Decodes a location hash string (with or without leading `#`) into a raw element ID, or null if empty. */
export function parseHashTargetId(hash: string): string | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;
  try {
    return decodeURIComponent(raw) || null;
  } catch {
    return raw || null;
  }
}

function getTargetScrollTop(element: HTMLElement): number {
  const margin = Number.parseFloat(
    window.getComputedStyle(element).scrollMarginTop || "0"
  );
  const scrollMarginTop = Number.isFinite(margin) ? margin : 0;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  const rawTop = window.scrollY + element.getBoundingClientRect().top - scrollMarginTop;
  return Math.max(0, Math.min(rawTop, maxScroll));
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Cancels any active anchor scroll tracker and scrolls smoothly to the top of the page. */
export function scrollToPageTop(): void {
  activeCancelScroll?.();
  const reduced = prefersReducedMotion();
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

/** Updates the homepage hash in-place and scrolls smoothly with layout-shift tracking. */
export function navigateToHomeAnchor(targetId: string): () => void {
  const hash = `#${targetId}`;
  const targetUrl = `/${hash}`;
  if (window.location.hash === hash) {
    window.history.replaceState(window.history.state, "", targetUrl);
  } else {
    window.history.pushState(window.history.state, "", targetUrl);
  }
  return scheduleAnchorScroll(targetId, { focusTarget: true });
}

/** Smoothly scrolls to a target element ID, accounting for menu collapse, CSS scroll-margin-top, layout shifts, and focus management. */
export function scheduleAnchorScroll(
  targetId: string,
  options: ScheduleAnchorScrollOptions = {}
): () => void {
  activeCancelScroll?.();

  const shouldFocus = options.focusTarget ?? true;
  let cancelled = false;
  let rafId = 0;
  let observerTimeoutId: number | null = null;
  let mutationObserver: MutationObserver | null = null;
  let resizeObserver: ResizeObserver | null = null;

  const onUserInteract = () => {
    cleanup();
  };

  const onUserKey = (event: KeyboardEvent) => {
    if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "PageUp" ||
      event.key === "PageDown" ||
      event.key === "Home" ||
      event.key === "End" ||
      event.key === " "
    ) {
      cleanup();
    }
  };

  const clearObserverTimeout = () => {
    if (observerTimeoutId !== null) {
      window.clearTimeout(observerTimeoutId);
      observerTimeoutId = null;
    }
  };

  const cleanup = () => {
    if (cancelled) return;
    cancelled = true;
    clearObserverTimeout();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    mutationObserver?.disconnect();
    mutationObserver = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    window.removeEventListener("wheel", onUserInteract);
    window.removeEventListener("touchstart", onUserInteract);
    window.removeEventListener("keydown", onUserKey);
    if (activeCancelScroll === cleanup) {
      activeCancelScroll = null;
    }
  };

  const completeAndFocus = (element: HTMLElement) => {
    if (cancelled) return;
    cleanup();
    if (shouldFocus) {
      element.focus({ preventScroll: true });
    }
  };

  activeCancelScroll = cleanup;

  const beginTracking = (element: HTMLElement) => {
    const reduced = prefersReducedMotion();
    let lastTargetTop = getTargetScrollTop(element);
    let retries = 0;

    window.addEventListener("wheel", onUserInteract, { passive: true, once: true });
    window.addEventListener("touchstart", onUserInteract, { passive: true, once: true });
    window.addEventListener("keydown", onUserKey, { passive: true });

    const issueScroll = (behavior: ScrollBehavior) => {
      lastTargetTop = getTargetScrollTop(element);
      if (Math.abs(window.scrollY - lastTargetTop) > 1) {
        window.scrollTo({ top: lastTargetTop, behavior });
      }
    };

    rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      issueScroll(reduced ? "auto" : "smooth");

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          if (cancelled) return;
          const updatedTop = getTargetScrollTop(element);
          if (Math.abs(updatedTop - lastTargetTop) > 4) {
            issueScroll(reduced ? "auto" : "smooth");
          }
        });
        resizeObserver.observe(document.documentElement);
        resizeObserver.observe(document.body);
      }

      let lastScrollY = window.scrollY;
      let settledFrames = 0;
      let stalledFrames = 0;
      const startedAt = performance.now();

      const monitor = () => {
        if (cancelled) return;
        const currentY = window.scrollY;
        const desiredTop = getTargetScrollTop(element);

        if (Math.abs(currentY - desiredTop) <= 2) {
          settledFrames += 1;
          stalledFrames = 0;
          if (settledFrames >= 6) {
            completeAndFocus(element);
            return;
          }
        } else {
          settledFrames = 0;
          if (Math.abs(currentY - lastScrollY) < 0.5) {
            stalledFrames += 1;
            if (stalledFrames >= 10 && retries < 3) {
              stalledFrames = 0;
              retries += 1;
              issueScroll(reduced ? "auto" : "smooth");
            }
          } else {
            stalledFrames = 0;
          }
        }

        lastScrollY = currentY;

        if (performance.now() - startedAt > 3000) {
          if (Math.abs(window.scrollY - desiredTop) > 4) {
            window.scrollTo({ top: desiredTop, behavior: "auto" });
          }
          completeAndFocus(element);
          return;
        }

        rafId = requestAnimationFrame(monitor);
      };

      rafId = requestAnimationFrame(monitor);
    });
  };

  const immediateTarget = document.getElementById(targetId);
  if (immediateTarget) {
    beginTracking(immediateTarget);
  } else if (typeof MutationObserver !== "undefined") {
    observerTimeoutId = window.setTimeout(() => {
      cleanup();
    }, 3000);
    mutationObserver = new MutationObserver(() => {
      if (cancelled) return;
      const found = document.getElementById(targetId);
      if (found) {
        clearObserverTimeout();
        mutationObserver?.disconnect();
        mutationObserver = null;
        beginTracking(found);
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  return cleanup;
}
