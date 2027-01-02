
"use client";

import { useEffect, useRef, useState } from "react";

export type CampNavItem = {
  id: string;
  label: string;
  href?: string;
};

export function CampSectionNav({ items }: { items: CampNavItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (items.length === 0) return;

    const elements = items
      .filter((item) => !item.href)
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top
          );

        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-140px 0px -55% 0px",
        threshold: [0, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    const activeBtn = btnRefs.current[activeId];

    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeId]);

  function handleClick(id: string) {
    setActiveId(id);

    const el = document.getElementById(id);

    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }

  if (items.length === 0) return null;

  return (
    <nav className="camp-section-nav" aria-label="Camp sections">
      <div className="container camp-section-nav-inner">
        {items.map((item, index) => {
          const isActive = item.id === activeId;

          return (
            <span className="camp-section-nav-group" key={item.id}>
              {item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="camp-section-nav-item"
                >
                  {item.label}
                </a>
              ) : (
                <button
                  ref={(el) => {
                    btnRefs.current[item.id] = el;
                  }}
                  type="button"
                  className={`camp-section-nav-item${
                    isActive ? " is-active" : ""
                  }`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => handleClick(item.id)}
                >
                  {item.label}
                </button>
              )}

              {index < items.length - 1 && (
                <span
                  className="camp-section-nav-separator"
                  aria-hidden="true"
                >
                  &gt;
                </span>
              )}
            </span>
          );
        })}
      </div>
    </nav>
  );
}
