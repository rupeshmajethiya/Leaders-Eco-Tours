import Image from "next/image";
import Link from "next/link";
import type { PageBlock } from "@/lib/admin/page-blocks";

export type ResolvedMediaMap = Record<string, { url: string; alt: string }>;

/**
 * Renders structured page blocks safely as plain React elements (zero raw HTML).
 */
export function PageBlocksRenderer({
  blocks,
  mediaMap
}: {
  blocks: PageBlock[];
  mediaMap: ResolvedMediaMap;
}) {
  return (
    <div className="cms-blocks">
      {blocks.map((block) => {
        switch (block.type) {
          case "heading":
            return (
              <section key={block.id} className="cms-block cms-block-heading">
                <div className="container">
                  {block.level === "h3" ? (
                    <h3>{block.text}</h3>
                  ) : (
                    <h2 className="display-h2">{block.text}</h2>
                  )}
                  {block.subtitle && <p className="cms-subtitle">{block.subtitle}</p>}
                </div>
              </section>
            );

          case "text":
            return (
              <section key={block.id} className="cms-block cms-block-text">
                <div className="container cms-prose">
                  {block.body
                    .split(/\n{2,}/)
                    .map((p) => p.trim())
                    .filter(Boolean)
                    .map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                </div>
              </section>
            );

          case "photo": {
            const media = block.mediaId ? mediaMap[block.mediaId] : undefined;
            if (!media?.url) return null;
            return (
              <section key={block.id} className="cms-block">
                <div className="container">
                  <figure className="cms-figure">
                    <div className="cms-figure-frame">
                      <Image src={media.url} alt={media.alt} fill sizes="(max-width: 850px) 92vw, 1100px" />
                    </div>
                    {block.caption && <figcaption>{block.caption}</figcaption>}
                  </figure>
                </div>
              </section>
            );
          }

          case "gallery": {
            const items = block.mediaIds
              .map((id) => ({ id, media: mediaMap[id] }))
              .filter((x) => x.media?.url);
            if (items.length === 0) return null;
            return (
              <section key={block.id} className="cms-block">
                <div className="container cms-gallery">
                  {items.map(({ id, media }) => (
                    <div key={id} className="cms-gallery-item">
                      <Image src={media.url} alt={media.alt} fill sizes="(max-width: 680px) 92vw, 31vw" />
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          case "itinerary":
            return (
              <section key={block.id} className="cms-block cms-block-mist">
                <div className="container">
                  {block.heading && <h2 className="display-h2">{block.heading}</h2>}
                  <ol className="itinerary-timeline">
                    {block.items.map((item, i) => (
                      <li key={i} className="itinerary-day">
                        <div className="itinerary-marker" aria-hidden="true">
                          <span>Day {item.day}</span>
                        </div>
                        <div className="itinerary-card">
                          <h3>{item.title}</h3>
                          {item.text && <p>{item.text}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            );

          case "faq":
            return (
              <section key={block.id} className="cms-block">
                <div className="container cms-faq-list">
                  {block.heading && <h2 className="display-h2">{block.heading}</h2>}
                  {block.items.map((item, i) => (
                    <details key={i} className="cms-faq-item">
                      <summary>{item.question}</summary>
                      <p>{item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            );

          case "cards": {
            const validItems = block.items.filter((item) => item.title.trim().length > 0);
            if (validItems.length === 0) return null;
            const gridClass =
              block.columns === "2" ? "cms-cards-grid is-two" : "cms-cards-grid is-three";
            return (
              <section key={block.id} className="cms-block cms-block-cards">
                <div className="container">
                  {block.heading && <h2 className="display-h2">{block.heading}</h2>}
                  {block.subtitle && <p className="cms-subtitle">{block.subtitle}</p>}
                  <div className={gridClass}>
                    {validItems.map((item, i) => (
                      <article key={i} className="cms-card-item">
                        <h3>{item.title}</h3>
                        {item.text && <p>{item.text}</p>}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "cta":
            return (
              <section key={block.id} className="cms-block cms-block-forest">
                <div className="container cms-cta-inner">
                  <div>
                    <h2>{block.heading}</h2>
                    {block.text && <p>{block.text}</p>}
                  </div>
                  <Link href={block.buttonHref} className="button">
                    {block.buttonLabel}
                  </Link>
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
