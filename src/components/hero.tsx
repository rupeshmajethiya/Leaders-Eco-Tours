"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { SiteSettings } from "@/types/site";
import { Terrain } from "@/components/terrain";
import { navigateToHomeAnchor } from "@/lib/navigation-scroll";

export function Hero({
  site,
  image
}: {
  site: SiteSettings;
  image: { src: string; alt: string; subject: string };
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 900);
        element.style.setProperty("--sky-shift", `${(y * 0.1).toFixed(1)}px`);
        element.style.setProperty("--word-shift", `${(y * 0.18).toFixed(1)}px`);
        frame = 0;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      cancelAnimationFrame(frame);
    };
  }, []);

  const words = site.name.split(" ");
  const lineOne = words[0];
  const lineTwo = words.slice(1).join(" ");
  const isExternalPhoto = image.src.startsWith("http://") || image.src.startsWith("https://");

  return (
    <section className="hero" ref={ref}>
      {/* Layer 1: real Himalayan landscape backdrop */}
      <div className="hero-media">
        {image.src ? (
          isExternalPhoto ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image.src}
              alt={image.alt}
              className="hero-photo hero-photo-fill"
            />
          ) : (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              className="hero-photo"
            />
          )
        ) : (
          <>
            <Terrain hero className="hero-desktop-art" />
            <Terrain hero mobile className="hero-mobile-art" />
          </>
        )}
        <div className="hero-sky-scrim" aria-hidden="true" />
      </div>

      {/* Layer 2: full-bleed headline */}
      <div className="hero-wordmark-wrap container">
        <h1 className="hero-name" aria-label={site.name}>
          <span>{lineOne}</span>
          <span className="hero-name-lower">{lineTwo}</span>
        </h1>
      </div>

      {/* Layer 3: tagline, description, and actions directly over the photograph */}
      <div className="container hero-bottom">
        <p className="hero-tagline">{site.tagline}</p>
        <div className="hero-meta-row">
          <p className="hero-description">{site.heroLine.text}</p>
          <div className="hero-actions">
            <a
              className="button button-primary"
              href="#enquire-form"
              onClick={(e) => {
                e.preventDefault();
                navigateToHomeAnchor("enquire-form");
              }}
            >
              {site.enquire}
            </a>
            <a className="hero-whatsapp" href={site.whatsapp}>
              {site.whatsappUs}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
