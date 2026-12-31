import Link from "next/link";
import { FormattedText } from "@/components/formatted-text";
import type { PublicCampCategory } from "@/lib/camps/queries";

export function CategoryCards({
  categories,
  heading,
  intro,
  description,
  sectionId = "camps"
}: {
  categories: PublicCampCategory[];
  heading?: string;
  intro?: string;
  description?: string;
  sectionId?: string;
}) {
  const count = categories.length;
  const gridMod =
    count === 1
      ? "camp-cat-grid is-one"
      : count === 2
        ? "camp-cat-grid is-two"
        : count === 3
          ? "camp-cat-grid is-three"
          : count === 5
            ? "camp-cat-grid is-five"
            : "camp-cat-grid";

  return (
    <section id={sectionId} className="programmes-section section-space">
      <div className="container">
        {heading || intro ? (
          <div className="programmes-header">
            {heading ? <h2 className="display-h2">{heading}</h2> : null}
            {intro ? (
              <p className="illustrative-note">
                <FormattedText text={intro} />
              </p>
            ) : null}
          </div>
        ) : null}

        {description ? (
          <p>
            <FormattedText text={description} />
          </p>
        ) : null}

        {count === 0 ? (
          <div className="camp-empty-state">
            <p>No camp categories are published right now. Check back soon or reach out to us directly.</p>
          </div>
        ) : (
          <div className={gridMod}>
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/camps/${cat.slug}`}
                className="camp-cat-card"
              >
                <div className="camp-cat-media">
                  {cat.cardImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={cat.cardImage.url}
                      alt={cat.cardImage.alt || cat.name}
                      loading={idx < 2 ? "eager" : "lazy"}
                    />
                  ) : (
                    <div className="camp-cat-placeholder" aria-hidden="true">
                      <svg
                        viewBox="0 0 320 200"
                        preserveAspectRatio="xMidYMid slice"
                        width="100%"
                        height="100%"
                      >
                        <rect width="320" height="200" fill="#e6eee9" />
                        <path
                          d="M0 148 L72 86 L138 130 L212 66 L278 122 L320 96 V200 H0 Z"
                          fill="#4f837d"
                          fillOpacity="0.35"
                        />
                        <path
                          d="M0 166 Q90 128 176 154 T320 140 V200 H0 Z"
                          fill="#1b4535"
                          fillOpacity="0.82"
                        />
                      </svg>
                    </div>
                  )}
                  <span className="camp-cat-num" aria-hidden="true">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="camp-cat-body">
                  <h3>{cat.name}</h3>
                  {cat.intro ? (
                    <p className="camp-cat-intro">
                      <FormattedText text={cat.intro} />
                    </p>
                  ) : null}
                  <div className="camp-cat-foot">
                    <span>
                      {cat.campCount > 0
                        ? `${cat.campCount} ${cat.campCount === 1 ? "camp" : "camps"}`
                        : "Explore"}
                    </span>
                    <span className="camp-cat-arrow" style={{ fontStyle: "italic", fontSize: "0.92rem", whiteSpace: "nowrap" }}>Know More</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
