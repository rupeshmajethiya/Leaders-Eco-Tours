"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { SiteSettings } from "@/types/site";
import {
  isExternalNavigationHref,
  resolveNavigationHref
} from "@/lib/content/navigation";

export function Header({ site }: { site: SiteSettings }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const cls = [
    "site-header",
    scrolled || open ? "is-scrolled" : "",
    open ? "has-open-menu" : ""
  ].filter(Boolean).join(" ");

  return (
    <header className={cls}>
      <div className="container header-inner">
        <Link
          href="/"
          className="brand"
          aria-label={site.logoAlt}
          onClick={() => setOpen(false)}
        >
          <Image
            src="/images/lets-logo.svg"
            alt=""
            width={500}
            height={244}
            className="brand-full-logo"
            priority
          />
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
            return (
              <Link
                key={item.id}
                href={href}
                className={className}
                onClick={() => setOpen(false)}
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
