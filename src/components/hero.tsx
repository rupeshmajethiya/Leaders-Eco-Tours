"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import type { SiteSettings } from "@/types/site";
import { Terrain } from "@/components/terrain";

export type HeroSlideView = {
  id: string;
  src: string;
  alt: string;
};

export function Hero({
  site,
  image,
  slides
}: {
  site: SiteSettings;
  image: { src: string; alt: string; subject: string };
  slides?: HeroSlideView[];
}) {
  const ref = useRef<HTMLElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const effectiveSlides: HeroSlideView[] =
    slides && slides.length > 0
      ? slides
      : image.src
        ? [{ id: "default-hero", src: image.src, alt: image.alt }]
        : [];

  const hasCarousel = effectiveSlides.length > 1;
  const safeIndex = effectiveSlides.length > 0 ? activeIndex % effectiveSlides.length : 0;

  useEffect(() => {
    if (!hasCarousel || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % effectiveSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [hasCarousel, paused, effectiveSlides.length]);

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

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + effectiveSlides.length) % effectiveSlides.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % effectiveSlides.length);
  }

  function handleTouchStart(e: TouchEvent<HTMLElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: TouchEvent<HTMLElement>) {
    if (!hasCarousel || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev();
    else goNext();
  }

  const words = site.name.split(" ");
  const lineOne = words[0];
  const lineTwo = words.slice(1).join(" ");

  return (
    <section
      className="hero"
      ref={ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Layer 1: real landscape backdrop / carousel */}
      <div className="hero-media">
        {effectiveSlides.length > 0 ? (
          effectiveSlides.map((slide, idx) => {
            const isExternal =
              slide.src.startsWith("http://") || slide.src.startsWith("https://");
            const isActive = idx === safeIndex;
            return (
              <div
                key={slide.id}
                className={`hero-slide${isActive ? " is-active" : ""}`}
                aria-hidden={!isActive}
              >
                {isExternal ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    className="hero-photo hero-photo-fill"
                    loading={idx === 0 ? "eager" : "lazy"}
                  />
                ) : (
                  <Image
                    src={slide.src}
                    alt={slide.alt}
                    fill
                    priority={idx === 0}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    sizes="100vw"
                    className="hero-photo"
                  />
                )}
              </div>
            );
          })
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

      {/* Layer 3: tagline & description directly over the photograph */}
      <div className="container hero-bottom">
        <p className="hero-tagline">{site.tagline}</p>
        <div className="hero-meta-row">
          <p className="hero-description">{site.heroLine.text}</p>
        </div>
      </div>

      {/* Layer 4: carousel controls when 2+ slides */}
      {hasCarousel && (
        <>
          <button
            type="button"
            className="hero-carousel-arrow is-prev"
            aria-label="Previous slide"
            onClick={goPrev}
          >
            ‹
          </button>
          <button
            type="button"
            className="hero-carousel-arrow is-next"
            aria-label="Next slide"
            onClick={goNext}
          >
            ›
          </button>
          <div className="hero-carousel-dots" role="tablist" aria-label="Carousel slides">
            {effectiveSlides.map((slide, idx) => (
              <button
                key={`dot-${slide.id}`}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Go to slide ${idx + 1}`}
                className={`hero-carousel-dot${idx === safeIndex ? " is-active" : ""}`}
                onClick={() => setActiveIndex(idx)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
