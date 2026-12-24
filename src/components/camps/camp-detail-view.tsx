import Link from "next/link";
import { FormattedText } from "@/components/formatted-text";
import { CampGallery } from "@/components/camps/camp-gallery";
import { groupItineraryDays } from "@/lib/camps/itinerary";
import { formatRupees, isValidGoogleDriveUrl } from "@/lib/camps/schemas";
import type { CampUiSettings } from "@/lib/camps/defaults";
import type { PublicCampDetail } from "@/lib/camps/queries";

export function CampDetailView({
  camp,
  categoryName,
  categorySlug,
  settings,
  whatsappHref,
  phoneHref,
  phoneDisplay,
  isPreview = false
}: {
  camp: PublicCampDetail;
  categoryName: string;
  categorySlug: string;
  settings: CampUiSettings;
  whatsappHref: string;
  phoneHref: string;
  phoneDisplay: string;
  isPreview?: boolean;
}) {
  const L = settings.detailLabels;

  const facts = [
    camp.location ? { label: L.location, value: camp.location } : null,
    camp.duration ? { label: L.duration, value: camp.duration } : null,
    camp.dates ? { label: L.dates, value: camp.dates } : null,
    camp.ageGroup ? { label: L.ageGroup, value: camp.ageGroup } : null,
    camp.difficulty ? { label: L.difficulty, value: camp.difficulty } : null
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  const whatsappText = encodeURIComponent(
    `Hello Leaders Eco Tours, I would like to enquire about "${camp.name}".`
  );
  const campWhatsapp = whatsappHref.includes("?")
    ? `${whatsappHref}&text=${whatsappText}`
    : `${whatsappHref}?text=${whatsappText}`;

  const pdfHref = `/api/camps/${camp.id}/itinerary-pdf`;

  return (
    <article className="camp-detail-page">
      {/* Hero */}
      <header className="camp-detail-hero">
        {camp.heroImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={camp.heroImage.url}
            alt={camp.heroImage.alt || camp.name}
            className="camp-detail-hero-img"
          />
        ) : (
          <div className="camp-detail-hero-fallback" aria-hidden="true" />
        )}
        <div className="camp-detail-hero-scrim" aria-hidden="true" />

        <div className="container camp-detail-hero-content">
          {!isPreview && (
            <nav className="camp-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">{settings.navLabel}</Link>
              <span aria-hidden="true">/</span>
              <Link href={`/camps/${categorySlug}`}>{categoryName}</Link>
            </nav>
          )}

          {camp.categories.length > 0 && (
            <div className="camp-badge-row">
              {camp.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/camps/${cat.slug}`}
                  className="camp-cat-pill"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <h1 className="camp-detail-title">{camp.name}</h1>

          {camp.location ? (
            <p className="camp-detail-loc">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {camp.location}
            </p>
          ) : null}

          {camp.shortSummary ? (
            <p className="camp-detail-lead">
              <FormattedText text={camp.shortSummary} />
            </p>
          ) : null}
        </div>
      </header>

      <div className="container camp-detail-layout">
        {/* Main content column */}
        <div className="camp-detail-main">
          {/* Quick facts strip (only non-empty fields!) */}
          {facts.length > 0 && (
            <dl className="camp-facts-strip">
              {facts.map((fact) => (
                <div key={fact.label} className="camp-fact-item">
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* Overview */}
          {camp.overview ? (
            <section className="camp-detail-block">
              <h2 className="camp-detail-h2">{L.overview}</h2>
              <div className="camp-prose">
                <p>
                  <FormattedText text={camp.overview} />
                </p>
              </div>
            </section>
          ) : null}

          {/* Itinerary / Highlights table */}
          {camp.highlights.length > 0 && (
            <section className="camp-detail-block">
              <h2 className="camp-detail-h2">{L.highlights}</h2>
              <div className="camp-itinerary-table-wrap">
                <table className="camp-itinerary-table">
                  <thead>
                    <tr>
                      <th scope="col" className="camp-itinerary-day-col">Day</th>
                      <th scope="col" className="camp-itinerary-activities-col">Activities / Schedule</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupItineraryDays(camp.highlights).map((row, idx) => (
                      <tr key={`${row.day}-${idx}`}>
                        <th scope="row" className="camp-itinerary-day-cell">
                          {row.day}
                        </th>
                        <td className="camp-itinerary-activities-cell">
                          {row.activities.map((activity, actIdx) => (
                            <div key={`${actIdx}-${activity}`} className="camp-itinerary-activity">
                              {activity}
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Inclusions & Exclusions */}
          {(camp.inclusions.length > 0 || camp.exclusions.length > 0) && (
            <section className="camp-detail-block camp-inc-exc-grid">
              {camp.inclusions.length > 0 && (
                <div className="camp-box is-included">
                  <h3>{L.inclusions}</h3>
                  <ul>
                    {camp.inclusions.map((item, idx) => (
                      <li key={`${idx}-${item}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {camp.exclusions.length > 0 && (
                <div className="camp-box is-excluded">
                  <h3>{L.exclusions}</h3>
                  <ul>
                    {camp.exclusions.map((item, idx) => (
                      <li key={`${idx}-${item}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Things to Carry */}
          {camp.thingsToCarry.length > 0 && (
            <section className="camp-detail-block">
              <h2 className="camp-detail-h2">{L.thingsToCarry}</h2>
              <ul className="camp-carry-grid">
                {camp.thingsToCarry.map((item, idx) => (
                  <li key={`${idx}-${item}`}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Photo Gallery */}
          {camp.gallery.length > 0 && (
            <CampGallery images={camp.gallery} heading={L.gallery} />
          )}
        </div>

        {/* Sticky action sidebar */}
        <aside className="camp-detail-aside">
          <div className="camp-action-card">
            {camp.pricePaise !== null && (
              <div className="camp-price-block">
                <span className="camp-price-label">{L.price}</span>
                <strong className="camp-price-value">
                  {formatRupees(camp.pricePaise)}
                </strong>
                {camp.priceNote ? (
                  <span className="camp-price-note">{camp.priceNote}</span>
                ) : null}
              </div>
            )}

            {camp.hasPdf && (
              <a
                href={pdfHref}
                target="_blank"
                rel="noreferrer"
                className="camp-pdf-btn"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <polyline points="9 15 12 18 15 15" />
                </svg>
                {L.downloadPdf}
              </a>
            )}

            {camp.brochureDriveUrl && isValidGoogleDriveUrl(camp.brochureDriveUrl) && (
              <a
                href={camp.brochureDriveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="camp-pdf-btn"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <polyline points="9 15 12 18 15 15" />
                </svg>
                Download Camp Brochure
              </a>
            )}

            <a
              href={campWhatsapp}
              target="_blank"
              rel="noreferrer"
              className="button camp-enquire-btn"
            >
              {L.enquireCta}
            </a>

            <a href={phoneHref} className="camp-call-link">
              Call {phoneDisplay}
            </a>

            {camp.categories.length > 0 && (
              <div className="camp-aside-cats">
                <span className="camp-aside-cats-label">{L.alsoIn}</span>
                <div className="camp-aside-cat-links">
                  {camp.categories.map((c) => (
                    <Link key={c.id} href={`/camps/${c.slug}`}>
                      {c.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
