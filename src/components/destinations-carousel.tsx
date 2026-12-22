"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Destination } from "@/types/content";
import type { SiteSettings } from "@/types/site";
import { Terrain } from "@/components/terrain";

type DestinationWithImage = Destination & {
  image: { src: string; alt: string; subject: string; illustrative?: boolean };
};

export function DestinationsCarousel({
  destinations,
  site,
  variant = "home"
}: {
  destinations: DestinationWithImage[];
  site: SiteSettings;
  variant?: "home" | "page";
}) {
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [active, setActive] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const pointerStartX = useRef<number | null>(null);
  const draggingRef = useRef(false);

  const regions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const d of destinations) {
      if (!seen.has(d.region)) {
        seen.add(d.region);
        list.push(d.region);
      }
    }
    return list;
  }, [destinations]);

  const visible = useMemo(() => {
    if (variant !== "page" || regionFilter === "all") return destinations;
    return destinations.filter((d) => d.region === regionFilter);
  }, [destinations, regionFilter, variant]);

  const count = visible.length;
  const safeActive = count > 0 ? Math.min(active, count - 1) : 0;
  const current = visible[safeActive];

  const goTo = useCallback(
    (index: number) => {
      if (count <= 0) return;
      const wrapped = ((index % count) + count) % count;
      setActive(wrapped);
    },
    [count]
  );

  const handleRegionChange = (region: string) => {
    setRegionFilter(region);
    setActive(0);
  };

  // Keyboard navigation
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(safeActive - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(safeActive + 1);
    }
  };

  // Smooth touch / pointer drag gesture
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    pointerStartX.current = e.clientX;
    draggingRef.current = false;
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    if (Math.abs(dx) > 6) draggingRef.current = true;
    setDragOffset(Math.max(-140, Math.min(140, dx)));
  };

  const onPointerUp = () => {
    if (pointerStartX.current === null) return;
    if (dragOffset <= -55) goTo(safeActive + 1);
    else if (dragOffset >= 55) goTo(safeActive - 1);
    pointerStartX.current = null;
    setDragOffset(0);
    window.setTimeout(() => {
      draggingRef.current = false;
    }, 50);
  };

  // Reset drag safely on window blur
  useEffect(() => {
    const clear = () => {
      pointerStartX.current = null;
      setDragOffset(0);
    };
    window.addEventListener("blur", clear);
    return () => window.removeEventListener("blur", clear);
  }, []);

  if (!current) return null;

  const progress = count > 1 ? ((safeActive + 1) / count) * 100 : 100;

  // Shortest circular offset so cards smoothly wrap around endlessly
  const getRelativeOffset = (index: number) => {
    let diff = index - safeActive;
    if (count > 2) {
      const half = count / 2;
      if (diff > half) diff -= count;
      if (diff < -half) diff += count;
    }
    return diff;
  };

  return (
    <div
      className={variant === "page" ? "dc-wrap dc-wrap-page" : "dc-wrap dc-wrap-home"}
      aria-roledescription="carousel"
      aria-label={site.destinationCopy.carouselLabel}
      onKeyDown={onKeyDown}
    >
      {/* Top toolbar: region filter (dedicated page) + live counter + arrows */}
      <div className="container dc-toolbar">
        {variant === "page" ? (
          <div className="dc-filters" role="tablist" aria-label={site.destinationCopy.directionLabel}>
            <button
              type="button"
              role="tab"
              aria-selected={regionFilter === "all"}
              className={regionFilter === "all" ? "dc-filter is-active" : "dc-filter"}
              onClick={() => handleRegionChange("all")}
            >
              {site.destinationCopy.allRegions}
              <span className="dc-filter-count">{destinations.length}</span>
            </button>
            {regions.map((region) => {
              const rCount = destinations.filter((d) => d.region === region).length;
              return (
                <button
                  key={region}
                  type="button"
                  role="tab"
                  aria-selected={regionFilter === region}
                  className={regionFilter === region ? "dc-filter is-active" : "dc-filter"}
                  onClick={() => handleRegionChange(region)}
                >
                  {region}
                  <span className="dc-filter-count">{rCount}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="dc-home-region" aria-hidden="true">
            <span className="trail-dir-dot" />
            {site.destinationCopy.directionLabel}
          </p>
        )}

        <div className="dc-controls">
          <p className="dc-counter" aria-live="polite">
            <span className="dc-counter-now">{String(safeActive + 1).padStart(2, "0")}</span>
            <span className="dc-counter-total"> / {String(count).padStart(2, "0")}</span>
            <span className="dc-counter-reg"> · {current.region}</span>
          </p>
          <div className="dc-arrows">
            <button
              type="button"
              className="dc-arrow"
              onClick={() => goTo(safeActive - 1)}
              aria-label={site.destinationCopy.previousStop}
              disabled={count <= 1}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="dc-arrow"
              onClick={() => goTo(safeActive + 1)}
              aria-label={site.destinationCopy.nextStop}
              disabled={count <= 1}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Panoramic animated depth carousel stage */}
      <div
        className={dragOffset !== 0 ? "dc-stage is-dragging" : "dc-stage"}
        style={{ ["--drag-x" as string]: `${dragOffset}px` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div className="dc-viewport">
          {visible.map((dest, index) => {
            const rel = getRelativeOffset(index);
            const abs = Math.abs(rel);
            const isActive = rel === 0;
            const isVisible = abs <= 2;
            const globalIndex = destinations.findIndex((d) => d.id === dest.id);

            const posClass = isActive
              ? "dc-slide is-active"
              : rel === -1
              ? "dc-slide is-prev"
              : rel === 1
              ? "dc-slide is-next"
              : rel < -1
              ? "dc-slide is-far-prev"
              : "dc-slide is-far-next";

            return (
              <article
                key={dest.id}
                className={posClass}
                aria-hidden={!isVisible || !isActive}
                onClick={() => {
                  if (!isActive && !draggingRef.current) goTo(index);
                }}
              >
                <div className="dc-card">
                  <div className="dc-card-media">
                    {dest.image.src ? (
                      <Image
                        src={dest.image.src}
                        alt={dest.image.alt}
                        fill
                        sizes="(max-width: 680px) 88vw, (max-width: 1100px) 68vw, 720px"
                        className="dc-card-img"
                        draggable={false}
                      />
                    ) : (
                      <Terrain variant={globalIndex >= 0 ? globalIndex : index} label={dest.image.alt} />
                    )}
                    <div className="dc-card-scrim" aria-hidden="true" />
                  </div>

                  <div className="dc-card-top">
                    <span className="dc-card-badge">{dest.region}</span>
                    <span className="dc-card-index">
                      {String(globalIndex >= 0 ? globalIndex + 1 : index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="dc-card-bottom">
                    <div className="dc-card-titles">
                      <p className="dc-card-state">{dest.state}</p>
                      <h3 className="dc-card-name">{dest.name}</h3>
                    </div>
                    {isActive && (
                      <Link
                        href={`/destinations/${dest.slug}`}
                        className="dc-card-cta"
                      >
                        {site.destinationCopy.askLabel}
                        <span aria-hidden="true"> →</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Animated north-to-south route rail & quick jump stops */}
      <div className="container dc-rail-wrap">
        <div className="dc-rail-track" aria-hidden="true">
          <div className="dc-rail-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="dc-stops" role="tablist" aria-label={site.sectionHeadings.destinations}>
          {visible.map((dest, index) => {
            const isCurr = index === safeActive;
            const isPast = index < safeActive;
            return (
              <button
                key={dest.id}
                type="button"
                role="tab"
                aria-selected={isCurr}
                className={[
                  "dc-stop",
                  isCurr ? "is-active" : "",
                  isPast ? "is-past" : ""
                ].filter(Boolean).join(" ")}
                onClick={() => goTo(index)}
              >
                <span className="dc-stop-dot" aria-hidden="true" />
                <span className="dc-stop-label">{dest.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
