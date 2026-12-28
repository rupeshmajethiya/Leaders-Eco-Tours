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
        element.style.setProperty("--ridge-shift", `${(y * -0.025).toFixed(1)}px`);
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

      {/* Layer 2: giant wordmark sitting behind the foreground ridge */}
      <div className="hero-wordmark-wrap container">
        <h1 className="hero-name" aria-label={site.name}>
          <span>{lineOne}</span>
          <span className="hero-name-lower">{lineTwo}</span>
        </h1>
      </div>

      {/* Layer 3: crafted multi-layer ridge silhouette overlapping the lower letters */}
      <div className="hero-ridge-stage">
        <svg
          className="hero-ridge-svg"
          viewBox="0 0 1440 220"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          {/* Far atmospheric mountain plane */}
          <path
            d="M0 156 L110 120 L215 138 L350 86 L475 112 L615 58 L735 94 L870 36 L995 78 L1135 28 L1260 66 L1365 44 L1440 62 V220 H0 Z"
            fill="#1f4f40"
            fillOpacity="0.62"
          />
          {/* Mid ridge plane with gentle Sahyadri-to-Himalaya sweep */}
          <path
            d="M0 142 Q125 116 245 136 L385 104 Q515 128 635 88 Q750 118 890 80 L1035 114 Q1165 72 1300 100 L1440 76 V220 H0 Z"
            fill="#1B4535"
          />
          {/* Subtle topographic contour lines */}
          <g fill="none" stroke="#9ec0b2" strokeWidth="1.2" opacity="0.18">
            <path d="M-20 176 Q170 146 340 168 T720 150 T1110 162 T1460 132" />
            <path d="M-20 198 Q190 170 375 190 T770 174 T1145 186 T1460 158" />
          </g>
          {/* Delicate burnt-orange trail trace nodding to the north-south route */}
          <path
            d="M0 172 Q220 150 430 158 T890 116 T1280 122 L1440 108"
            fill="none"
            stroke="#DD633C"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Foreground dark forest anchor ridge */}
          <path
            d="M0 186 Q210 164 430 178 T900 156 T1295 162 L1440 148 V224 H0 Z"
            fill="#133327"
          />
        </svg>

        <div className="hero-base">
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
        </div>
      </div>
    </section>
  );
}
