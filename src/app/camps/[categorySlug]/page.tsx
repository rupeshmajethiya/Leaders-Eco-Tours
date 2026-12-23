import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { FormattedText } from "@/components/formatted-text";
import {
  getCampUiSettings,
  getCampsInCategory,
  resolveCategorySlug
} from "@/lib/camps/queries";
import { formatRupees } from "@/lib/camps/schemas";
import { getSiteSettings } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params
}: {
  params: Promise<{ categorySlug: string }>;
}): Promise<Metadata> {
  const { categorySlug } = await params;
  const [resolved, settings] = await Promise.all([
    resolveCategorySlug(categorySlug),
    getCampUiSettings()
  ]);

  if (resolved.type !== "found") {
    return { title: "Category not found", robots: { index: false, follow: false } };
  }
  const { category } = resolved;
  const title =
    category.seoTitle ||
    `${category.name}${settings.categoryTitleSuffix ? ` — ${settings.categoryTitleSuffix}` : ""}`;
  return {
    title,
    description: category.seoDescription || category.intro || undefined,
    alternates: { canonical: `/camps/${category.slug}` }
  };
}

export default async function CampCategoryPage({
  params
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  const { categorySlug } = await params;
  const resolved = await resolveCategorySlug(categorySlug);

  if (resolved.type === "redirect") {
    permanentRedirect(`/camps/${resolved.toSlug}`);
  }
  if (resolved.type === "not_found") {
    notFound();
  }

  const { category } = resolved;
  const [camps, settings, site] = await Promise.all([
    getCampsInCategory(category.id),
    getCampUiSettings(),
    getSiteSettings()
  ]);

  return (
    <main id="main" className="camp-cat-page">
      <header className="camp-cat-hero">
        {category.bannerImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={category.bannerImage.url}
            alt={category.bannerImage.alt || category.name}
            className="camp-cat-hero-img"
          />
        ) : (
          <div className="camp-cat-hero-fallback" aria-hidden="true" />
        )}
        <div className="camp-cat-hero-scrim" aria-hidden="true" />

        <div className="container camp-cat-hero-content">
          <nav className="camp-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/camps">{settings.navLabel}</Link>
          </nav>
          <h1 className="camp-cat-title">{category.name}</h1>
          {category.intro ? (
            <p className="camp-cat-hero-intro">
              <FormattedText text={category.intro} />
            </p>
          ) : null}
        </div>
      </header>

      <section className="section-space">
        <div className="container">
          {camps.length === 0 ? (
            <div className="camp-empty-state">
              <h2>{settings.categoryEmptyHeading}</h2>
              {settings.categoryEmptyText ? <p>{settings.categoryEmptyText}</p> : null}
              <div className="camp-empty-actions">
                <a href={site.whatsapp} target="_blank" rel="noreferrer" className="button">
                  {site.whatsappUs}
                </a>
                <Link href="/camps" className="camp-secondary-link">
                  ← View all {settings.navLabel.toLowerCase()}
                </Link>
              </div>
            </div>
          ) : (
            <div className="camp-grid">
              {camps.map((camp, idx) => (
                <Link
                  key={camp.id}
                  href={`/camps/${category.slug}/${camp.slug}`}
                  className="camp-card"
                >
                  <div className="camp-card-media">
                    {camp.heroImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={camp.heroImage.url}
                        alt={camp.heroImage.alt || camp.name}
                        loading={idx < 3 ? "eager" : "lazy"}
                      />
                    ) : (
                      <div className="camp-cat-placeholder" aria-hidden="true">
                        <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
                          <rect width="320" height="200" fill="#e6eee9" />
                          <path d="M0 148 L72 86 L138 130 L212 66 L278 122 L320 96 V200 H0 Z" fill="#4f837d" fillOpacity="0.35" />
                          <path d="M0 166 Q90 128 176 154 T320 140 V200 H0 Z" fill="#1b4535" fillOpacity="0.82" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="camp-card-body">
                    {camp.location ? (
                      <span className="camp-card-loc">{camp.location}</span>
                    ) : null}
                    <h2>{camp.name}</h2>
                    {camp.shortSummary ? (
                      <p className="camp-card-summary">
                        <FormattedText text={camp.shortSummary} />
                      </p>
                    ) : null}
                    <div className="camp-card-meta">
                      {camp.duration ? <span>{camp.duration}</span> : null}
                      {camp.ageGroup ? <span>{camp.ageGroup}</span> : null}
                    </div>
                    <div className="camp-card-foot">
                      {camp.pricePaise !== null ? (
                        <strong className="camp-card-price">
                          {formatRupees(camp.pricePaise)}
                        </strong>
                      ) : (
                        <span className="camp-card-more">View details</span>
                      )}
                      <span className="camp-cat-arrow" aria-hidden="true">→</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
