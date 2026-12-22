"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

function sendEvent(payload: {
  eventType: "page_view" | "destination_view" | "whatsapp_tap" | "call_tap";
  path: string;
  destinationSlug?: string;
}) {
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics", blob);
      return;
    }
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true
    }).catch(() => {});
  } catch {
    // Ignore client beacon errors
  }
}

/**
 * Cookie-free, PII-free analytics tracker for public pages only.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/auth")) return;
    sendEvent({ eventType: "page_view", path: pathname });

    const destMatch = pathname.match(/^\/destinations\/([a-z0-9-]+)$/);
    if (destMatch?.[1]) {
      sendEvent({
        eventType: "destination_view",
        path: pathname,
        destinationSlug: destMatch[1]
      });
    }
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      const path = window.location.pathname || "/";
      if (path.startsWith("/admin")) return;

      if (href.startsWith("https://wa.me/") || href.startsWith("whatsapp:")) {
        sendEvent({ eventType: "whatsapp_tap", path });
      } else if (href.startsWith("tel:")) {
        sendEvent({ eventType: "call_tap", path });
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
