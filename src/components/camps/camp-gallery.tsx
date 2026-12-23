"use client";
import { useEffect, useState } from "react";
import type { ResolvedMedia } from "@/lib/camps/queries";

export function CampGallery({
  images,
  heading
}: {
  images: ResolvedMedia[];
  heading: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((i) => (i === null ? 0 : (i + 1) % images.length));
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((i) =>
          i === null ? 0 : (i - 1 + images.length) % images.length
        );
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, images.length]);

  if (images.length === 0) return null;

  const active = activeIndex !== null ? images[activeIndex] : null;

  return (
    <section className="camp-detail-block" aria-labelledby="camp-gallery-heading">
      <h2 id="camp-gallery-heading" className="camp-detail-h2">
        {heading}
      </h2>
      <div className="camp-gallery-grid">
        {images.map((img, idx) => (
          <button
            key={`${img.id}-${idx}`}
            type="button"
            className="camp-gallery-thumb"
            onClick={() => setActiveIndex(idx)}
            aria-label={`View photo ${idx + 1}: ${img.alt}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={img.alt} loading="lazy" />
          </button>
        ))}
      </div>

      {active && activeIndex !== null && (
        <div
          className="camp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.alt}
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="camp-lightbox-inner"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="camp-lightbox-close"
              onClick={() => setActiveIndex(null)}
              aria-label="Close photo preview"
            >
              ×
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.url} alt={active.alt} />
            <div className="camp-lightbox-bar">
              <span>{active.alt}</span>
              {images.length > 1 && (
                <div className="camp-lightbox-nav">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + images.length) % images.length)
                    }
                    aria-label="Previous photo"
                  >
                    ← Prev
                  </button>
                  <span>
                    {activeIndex + 1} / {images.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % images.length)}
                    aria-label="Next photo"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
