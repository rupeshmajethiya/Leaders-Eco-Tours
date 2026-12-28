"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SiteSettings } from "@/types/site";
import {
  isExternalNavigationHref,
  resolveNavigationHref
} from "@/lib/content/navigation";
import {
  extractHomeHashTarget,
  navigateToHomeAnchor,
  parseHashTargetId,
  scheduleAnchorScroll,
  scrollToPageTop
} from "@/lib/navigation-scroll";

export function Header({ site }: { site: SiteSettings }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pendingHashTargetRef = useRef<string | null>(null);
  const prevPathnameRef = useRef<string | null>(null);
  const isCrossRoutePopstateRef = useRef(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => {
          menuButtonRef.current?.focus({ preventScroll: true });
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname !== "/") return;
      if (prevPathnameRef.current !== "/") {
        // Returning from another route via browser Back/Forward: preserve browser scroll restoration.
        isCrossRoutePopstateRef.current = true;
        return;
      }

      // Same-page Back/Forward hash navigation on the homepage.
      const hashTarget = parseHashTargetId(window.location.hash);
      if (hashTarget) {
        scheduleAnchorScroll(hashTarget, { focusTarget: true });
      } else {
        scrollToPageTop();
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const wasInitialLoad = prevPathnameRef.current === null;
    const wasCrossRoutePopstate = isCrossRoutePopstateRef.current;
    isCrossRoutePopstateRef.current = false;
    prevPathnameRef.current = pathname;

    const pendingTarget = pendingHashTargetRef.current;
    pendingHashTargetRef.current = null;

    if (pathname !== "/") return;
    if (wasCrossRoutePopstate && !pendingTarget) return;

    const hashTarget = parseHashTargetId(window.location.hash);
    const targetId = pendingTarget ?? hashTarget;
    if (!targetId) return;

    return scheduleAnchorScroll(targetId, {
      focusTarget: Boolean(pendingTarget) || (!wasInitialLoad && Boolean(hashTarget))
    });
  }, [pathname]);

  const cls = [
    "site-header",
    scrolled || open ? "is-scrolled" : "",
    open ? "has-open-menu" : ""
  ].filter(Boolean).join(" ");

  const handleHomeTopClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const wasOpen = open;
    const activatedInsideMenu = Boolean(e.currentTarget.closest("#primary-nav"));
    setOpen(false);
    pendingHashTargetRef.current = null;
    if (pathname === "/") {
      e.preventDefault();
      if (window.location.hash) {
        window.history.pushState(window.history.state, "", "/");
      }
      scrollToPageTop();
      if (wasOpen && activatedInsideMenu) {
        requestAnimationFrame(() => {
          menuButtonRef.current?.focus({ preventScroll: true });
        });
      }
    }
  };

  return (
    <header className={cls}>
      <div className="container header-inner">
        <Link
          href="/"
          className="brand"
          aria-label={site.logoAlt}
          onClick={handleHomeTopClick}
        >
          <Image
            src="/images/lets-logo-mark.svg"
            alt=""
            width={500}
            height={200}
            className="brand-mark"
            priority
          />
        </Link>

        <button
          ref={menuButtonRef}
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="primary-nav"
          aria-label={open ? site.closeMenu : site.menu}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            {open ? (
              <>
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </>
            )}
          </svg>
          <span>{open ? site.closeMenu : site.menu}</span>
        </button>

        <nav id="primary-nav" className={open ? "primary-nav is-open" : "primary-nav"} aria-label="Primary">
          {site.navigation.map((item) => {
            const href = resolveNavigationHref(item.href);
            const className = item.style === "button" ? "button button-header" : undefined;
            if (isExternalNavigationHref(href)) {
              return (
                <a
                  key={item.id}
                  href={href}
                  className={className}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </a>
              );
            }

            const hashTarget = extractHomeHashTarget(href);
            if (hashTarget) {
              return (
                <Link
                  key={item.id}
                  href={href}
                  scroll={false}
                  className={className}
                  onClick={(e) => {
                    setOpen(false);
                    if (pathname === "/") {
                      e.preventDefault();
                      navigateToHomeAnchor(hashTarget);
                      return;
                    }
                    pendingHashTargetRef.current = hashTarget;
                  }}
                >
                  {item.label}
                </Link>
              );
            }

            if (href === "/") {
              return (
                <Link
                  key={item.id}
                  href={href}
                  className={className}
                  onClick={handleHomeTopClick}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <Link
                key={item.id}
                href={href}
                className={className}
                onClick={() => {
                  pendingHashTargetRef.current = null;
                  setOpen(false);
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
