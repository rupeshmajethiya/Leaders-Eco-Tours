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
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pendingHashTargetRef = useRef<string | null>(null);
  const prevPathnameRef = useRef<string | null>(null);
  const isCrossRoutePopstateRef = useRef(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const dropdownTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const closeTimerRef = useRef<number | null>(null);
  const openedByHoverIdRef = useRef<string | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleDropdownClose = (itemId: string) => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      openedByHoverIdRef.current = null;
      setOpenDropdownId((curr) => (curr === itemId ? null : curr));
    }, 160);
  };

  useEffect(() => clearCloseTimer, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open && !openDropdownId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (openDropdownId) {
          const closingId = openDropdownId;
          clearCloseTimer();
          openedByHoverIdRef.current = null;
          setOpenDropdownId(null);
          requestAnimationFrame(() => {
            dropdownTriggerRefs.current[closingId]?.focus({ preventScroll: true });
          });
          return;
        }
        setOpen(false);
        requestAnimationFrame(() => {
          menuButtonRef.current?.focus({ preventScroll: true });
        });
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (!openDropdownId) return;
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        clearCloseTimer();
        openedByHoverIdRef.current = null;
        setOpenDropdownId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open, openDropdownId]);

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

  const useLightHomeHeader = pathname === "/" && !scrolled && !open;

  const cls = [
    "site-header",
    pathname === "/" ? "is-home" : "",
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
    <header ref={headerRef} className={cls}>
      <div className="container header-inner">
        <Link
          href="/"
          className="brand"
          aria-label={site.logoAlt}
          onClick={handleHomeTopClick}
        >
          <Image
            src={useLightHomeHeader ? "/images/lets-logo-white.svg" : "/images/lets-logo.svg"}
            alt=""
            width={500}
            height={244}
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
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            if (hasChildren) {
              const isDropdownOpen = openDropdownId === item.id;
              const menuId = `nav-submenu-${item.id}`;
              return (
                <div
                  key={item.id}
                  className={isDropdownOpen ? "nav-dropdown is-open" : "nav-dropdown"}
                  onPointerEnter={(e) => {
                    if (open || e.pointerType !== "mouse") return;
                    clearCloseTimer();
                    if (openDropdownId !== item.id) {
                      openedByHoverIdRef.current = item.id;
                      setOpenDropdownId(item.id);
                    }
                  }}
                  onPointerLeave={(e) => {
                    if (open || e.pointerType !== "mouse") return;
                    scheduleDropdownClose(item.id);
                  }}
                  onBlur={(e) => {
                    const next = e.relatedTarget as Node | null;
                    if (
                      openDropdownId === item.id &&
                      next &&
                      !e.currentTarget.contains(next)
                    ) {
                      clearCloseTimer();
                      openedByHoverIdRef.current = null;
                      setOpenDropdownId(null);
                    }
                  }}
                >
                  <button
                    ref={(el) => {
                      dropdownTriggerRefs.current[item.id] = el;
                    }}
                    type="button"
                    className="nav-dropdown-trigger"
                    aria-expanded={isDropdownOpen}
                    aria-haspopup="menu"
                    aria-controls={menuId}
                    onClick={() => {
                      clearCloseTimer();
                      if (!open && openedByHoverIdRef.current === item.id) {
                        // First click right after mouse hover keeps the menu open instead of self-cancelling.
                        openedByHoverIdRef.current = null;
                        setOpenDropdownId(item.id);
                        return;
                      }
                      openedByHoverIdRef.current = null;
                      setOpenDropdownId((curr) => (curr === item.id ? null : item.id));
                    }}
                  >
                    <span>{item.label}</span>
                    <svg
                      className="nav-dropdown-chevron"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  <div id={menuId} className="nav-dropdown-menu" role="menu">
                    {item.children!.map((child) => {
                      const childHref = resolveNavigationHref(child.href);
                      if (isExternalNavigationHref(childHref)) {
                        return (
                          <a
                            key={child.id}
                            href={childHref}
                            role="menuitem"
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              setOpenDropdownId(null);
                              setOpen(false);
                            }}
                          >
                            {child.label}
                          </a>
                        );
                      }
                      return (
                        <Link
                          key={child.id}
                          href={childHref}
                          role="menuitem"
                          onClick={() => {
                            pendingHashTargetRef.current = null;
                            setOpenDropdownId(null);
                            setOpen(false);
                          }}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            }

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
                  onClick={() => {
                    setOpenDropdownId(null);
                    setOpen(false);
                  }}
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
                    setOpenDropdownId(null);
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
                  onClick={(e) => {
                    setOpenDropdownId(null);
                    handleHomeTopClick(e);
                  }}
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
                  setOpenDropdownId(null);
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
