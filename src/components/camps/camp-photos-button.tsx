"use client";
import { useEffect, useState } from "react";
import type { ResolvedMedia } from "@/lib/camps/queries";

export function CampPhotosButton({
  campName,
  images
}: {
  campName: string;
  images: ResolvedMedia[];
}) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!galleryOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (activeIndex !== null) {
          setActiveIndex(null);
        } else {
          setGalleryOpen(false);
        }
      } else if (activeIndex !== null && e.key === "ArrowRight") {
        setActiveIndex((i) => (i === null ? 0 : (i + 1) % images.length));
      } else if (activeIndex !== null && e.key === "ArrowLeft") {
        setActiveIndex((i) =>
          i === null ? 0 : (i - 1 + images.length) % images.length
        );
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [galleryOpen, activeIndex, images.length]);

  if (images.length === 0) return null;

  const active = activeIndex !== null ? images[activeIndex] : null;

  return (
    <>
      <button
        type="button"
        className="camp-pdf-btn"
        onClick={() => {
          setActiveIndex(null);
          setGalleryOpen(true);
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
        Camp Photos
      </button>

      {galleryOpen && (
        <div
          className="camp-gallery-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camp-photos-modal-title"
          onClick={() => {
            setActiveIndex(null);
            setGalleryOpen(false);
          }}
        >
          <div
            className="camp-gallery-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="camp-gallery-modal-head">
              <div>
                <h2 id="camp-photos-modal-title">{campName}</h2>
                <p className="camp-gallery-modal-count">
                  {images.length} {images.length === 1 ? "photo" : "photos"}
                </p>
              </div>
              <button
                type="button"
                className="camp-gallery-modal-close"
                onClick={() => {
                  setActiveIndex(null);
                  setGalleryOpen(false);
                }}
                aria-label="Close photo gallery"
              >
                ×
              </button>
            </div>

            <div className="camp-gallery-modal-body">
              <div className="camp-gallery-modal-grid">
                {images.map((img, idx) => (
                  <button
                    key={`${img.id}-${idx}`}
                    type="button"
                    className="camp-gallery-modal-thumb"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View photo ${idx + 1}: ${img.caption || img.alt}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.caption || img.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {galleryOpen && active && activeIndex !== null && (
        <div
          className="camp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.caption || active.alt}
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
              aria-label="Close enlarged photo"
            >
              ×
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.url} alt={active.caption || active.alt} />
            <div className="camp-lightbox-bar">
              <span>{active.caption || active.alt}</span>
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
    </>
  );
}
