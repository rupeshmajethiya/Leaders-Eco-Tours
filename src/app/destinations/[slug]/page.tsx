import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getContactImage,
  getDestinationBySlug,
  getDestinationPageCopy,
  getDestinationSlugs,
  getEnquiryCopy,
  getProgrammes,
  getSafety,
  getSiteSettings
} from "@/lib/content";
import { Terrain } from "@/components/terrain";
import { ContactSection } from "@/components/contact-section";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getDestinationSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, pageCopy, site] = await Promise.all([
    getDestinationBySlug(slug),
    getDestinationPageCopy(),
    getSiteSettings()
  ]);
  if (!data) return {};
  const { destination } = data;
  const title =
    destination.seo?.title ||
    `${destination.name} — ${pageCopy.seoTitleSuffix}`;
  const description =
    destination.seo?.description ||
    `${pageCopy.seoDescriptionPrefix} ${destination.name}, ${destination.state} ${pageCopy.seoDescriptionSuffix}`;

  return {
    title,
    description,
    alternates: { canonical: `/destinations/${destination.slug}` },
    openGraph: {
      title: `${title} | ${site.name}`,
      description,
      type: "website",
      locale: "en_IN"
    }
  };
}

export default async function DestinationPage({ params }: Props) {
  const { slug } = await params;
  const [data, pageCopy, site, safety, programmes, enquiryCopy, contactImage] =
    await Promise.all([
      getDestinationBySlug(slug),
      getDestinationPageCopy(),
      getSiteSettings(),
      getSafety(),
      getProgrammes(),
      getEnquiryCopy(),
      getContactImage()
    ]);

  if (!data) notFound();

  const { destination, index, total, prev, next, all } = data;
  const destinationWhatsapp = `${site.whatsapp}?text=${encodeURIComponent(
    `${pageCopy.whatsappIntro} ${destination.name} (${destination.state}).`
  )}`;
  const safetyItems = safety.filter((item) => item.placement === "safety");
  const parentItems = safety
    .filter((item) => item.placement === "parent")
    .reverse();
  const hasFacts = Boolean(destination.duration || destination.bestSeason);
  const hasInclusions =
    destination.inclusions.length > 0 || destination.exclusions.length > 0;

  return (
    <main id="main">
      {/* Destination Hero */}
      <section className="dest-hero">
        <div className="dest-hero-media">
          {destination.image.src ? (
            <Image
              src={destination.image.src}
              alt={destination.image.alt}
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              className="dest-hero-photo"
            />
          ) : (
            <Terrain variant={index} label={destination.image.alt} />
          )}
          <div className="dest-hero-scrim" aria-hidden="true" />
        </div>

        <div className="container dest-hero-inner">
          <nav className="dest-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">{pageCopy.breadcrumbHome}</Link>
            <span aria-hidden="true">/</span>
            <Link href="/destinations">{pageCopy.breadcrumbDestinations}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{destination.name}</span>
          </nav>

          <p className="dest-hero-meta">
            <span className="dest-stop-num">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <span>
              {destination.region} · {destination.state}
            </span>
          </p>

          <h1 className="dest-hero-title">{destination.name}</h1>

          <div className="dest-hero-actions">
            <a className="button" href="#contact">
              {pageCopy.heroEnquire} {destination.name}
            </a>
            <a className="hero-whatsapp" href={destinationWhatsapp}>
              {site.whatsappUs}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* Overview & editable metadata */}
      <section className="section-space dest-overview-section">
        <div className="container dest-overview-grid">
          <div className="dest-overview-main">
            <h2 className="display-h2">{pageCopy.overviewHeading}</h2>
            <p className="dest-overview-text">
              {destination.summary || pageCopy.fallbackOverview}
            </p>

            {destination.highlights.length > 0 && (
              <div className="dest-highlights">
                <h3>{pageCopy.highlightsHeading}</h3>
                <ul>
                  {destination.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="dest-facts-card">
            <dl className="dest-facts-list">
              <div>
                <dt>{pageCopy.metaState}</dt>
                <dd>{destination.state}</dd>
              </div>
              <div>
                <dt>{pageCopy.metaRegion}</dt>
                <dd>{destination.region}</dd>
              </div>
              {hasFacts && destination.duration && (
                <div>
                  <dt>{pageCopy.metaDuration}</dt>
                  <dd>{destination.duration}</dd>
                </div>
              )}
              {hasFacts && destination.bestSeason && (
                <div>
                  <dt>{pageCopy.metaSeason}</dt>
                  <dd>{destination.bestSeason}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>
      </section>

      {/* Itinerary (auto-switches from empty state to day timeline when populated via CMS/admin) */}
      <section className="section-space dest-itinerary-section" id="itinerary">
        <div className="container">
          <h2 className="display-h2">{pageCopy.itineraryHeading}</h2>

          {destination.itinerary.length > 0 ? (
            <ol className="itinerary-timeline">
              {destination.itinerary.map((day) => (
                <li key={day.dayNumber} className="itinerary-day">
                  <div className="itinerary-marker" aria-hidden="true">
                    <span>
                      {pageCopy.itineraryDayLabel} {day.dayNumber}
                    </span>
                  </div>
                  <div className="itinerary-card">
                    <h3>{day.title}</h3>
                    {day.summary && <p>{day.summary}</p>}
                    {day.activities.length > 0 && (
                      <ul>
                        {day.activities.map((activity) => (
                          <li key={activity}>{activity}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="itinerary-empty">
              <div className="itinerary-empty-copy">
                <h3>{pageCopy.itineraryEmptyHeading}</h3>
                <p>{pageCopy.itineraryEmptyText}</p>
              </div>
              <div className="itinerary-empty-actions">
                <a className="button" href={destinationWhatsapp}>
                  {site.whatsappUs}
                  <span aria-hidden="true">↗</span>
                </a>
                <a className="dest-call-btn" href={site.phoneHref}>
                  {site.phone}
                </a>
              </div>
            </div>
          )}

          {hasInclusions && (
            <div className="dest-inc-grid">
              {destination.inclusions.length > 0 && (
                <div className="dest-inc-col">
                  <h3>{pageCopy.inclusionsHeading}</h3>
                  <ul>
                    {destination.inclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {destination.exclusions.length > 0 && (
                <div className="dest-inc-col">
                  <h3>{pageCopy.exclusionsHeading}</h3>
                  <ul>
                    {destination.exclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Reassuring Safety & Parent Communication strip */}
      <div className="safety-wrapper dest-safety-wrapper">
        <svg
          className="ridge-divider ridge-to-forest"
          viewBox="0 0 1440 88"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 58 Q180 28 360 52 T720 34 T1080 54 T1440 24 V88 H0 Z"
            fill="#1B4535"
            fillOpacity="0.32"
          />
          <path
            d="M0 70 Q210 38 430 62 T860 44 T1240 60 L1440 42 V88 H0 Z"
            fill="#1B4535"
          />
        </svg>
        <section className="safety-section section-space">
          <div className="container dest-safety-grid">
            <div>
              <h2 className="display-h2 safety-h2">{pageCopy.safetyHeading}</h2>
              <ul className="dest-safety-list">
                {safetyItems.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </div>
            <div className="dest-parent-panel">
              <h3>{pageCopy.parentUpdatesHeading}</h3>
              <ul>
                {parentItems.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* Browse other camps north to south */}
      <section className="section-space dest-nav-section">
        <div className="container">
          <div className="dest-nav-head">
            <h2>{pageCopy.allDestinationsHeading}</h2>
            <Link href="/destinations" className="dest-back-link">
              {pageCopy.allDestinationsLink} →
            </Link>
          </div>

          <div className="dest-prev-next">
            {prev ? (
              <Link href={`/destinations/${prev.slug}`} className="dest-neighbor">
                <span className="dest-neighbor-dir">← {pageCopy.previousCamp}</span>
                <strong>{prev.name}</strong>
                <small>{prev.state} · {prev.region}</small>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                href={`/destinations/${next.slug}`}
                className="dest-neighbor dest-neighbor-next"
              >
                <span className="dest-neighbor-dir">{pageCopy.nextCamp} →</span>
                <strong>{next.name}</strong>
                <small>{next.state} · {next.region}</small>
              </Link>
            )}
          </div>

          <nav className="dest-pill-nav" aria-label={pageCopy.allDestinationsHeading}>
            {all.map((item) => (
              <Link
                key={item.id}
                href={`/destinations/${item.slug}`}
                className={
                  item.id === destination.id ? "dest-pill is-current" : "dest-pill"
                }
                aria-current={item.id === destination.id ? "page" : undefined}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* Closing Enquiry scene pre-selected for this destination */}
      <ContactSection
        site={site}
        image={contactImage}
        enquiryCopy={enquiryCopy}
        programmes={programmes}
        destinations={all}
        mode={process.env.NEXT_PUBLIC_ENQUIRY_MODE === "api" ? "api" : "whatsapp"}
        defaultDestinationId={destination.id}
        whatsappHref={destinationWhatsapp}
      />
    </main>
  );
}
