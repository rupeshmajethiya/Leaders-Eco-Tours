import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  getContactImage,
  getDestinationPageCopy,
  getDestinations,
  getEnquiryCopy,
  getProgrammes,
  getSiteSettings
} from "@/lib/content";
import { DestinationsCarousel } from "@/components/destinations-carousel";
import { Terrain } from "@/components/terrain";
import { ContactSection } from "@/components/contact-section";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings();
  return {
    title: site.sectionHeadings.destinations,
    description: site.destinationCopy.intro,
    alternates: { canonical: "/destinations" },
    openGraph: {
      title: `${site.sectionHeadings.destinations} | ${site.name}`,
      description: site.destinationCopy.intro,
      type: "website",
      locale: "en_IN"
    }
  };
}

export default async function DestinationsPage() {
  const [site, destinations, pageCopy, programmes, enquiryCopy, contactImage] =
    await Promise.all([
      getSiteSettings(),
      getDestinations(),
      getDestinationPageCopy(),
      getProgrammes(),
      getEnquiryCopy(),
      getContactImage()
    ]);

  return (
    <main id="main">
      {/* Compact editorial page header */}
      <section className="dests-hero">
        <div className="container">
          <nav className="dests-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">{pageCopy.breadcrumbHome}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{site.sectionHeadings.destinations}</span>
          </nav>
          <h1 className="dests-title">{site.sectionHeadings.destinations}</h1>
          <p className="dests-lead">{site.destinationCopy.intro}</p>
        </div>
      </section>

      {/* Signature animated carousel with region filters */}
      <section className="dests-carousel-band">
        <DestinationsCarousel
          destinations={destinations}
          site={site}
          variant="page"
        />
      </section>

      {/* Clean scannable north-to-south grid of all individual camps */}
      <section className="section-space dests-grid-band">
        <div className="container">
          <div className="dests-grid-head">
            <h2 className="display-h2">{site.destinationCopy.gridHeading}</h2>
            <p>{site.destinationCopy.closing}</p>
          </div>

          <div className="dests-grid">
            {destinations.map((dest, index) => (
              <Link
                key={dest.id}
                href={`/destinations/${dest.slug}`}
                className="dests-grid-card"
              >
                <div className="dests-grid-media">
                  {dest.image.src ? (
                    <Image
                      src={dest.image.src}
                      alt={dest.image.alt}
                      fill
                      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw"
                      className="dests-grid-img"
                    />
                  ) : (
                    <Terrain variant={index} label={dest.image.alt} />
                  )}
                  <span className="dests-grid-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="dests-grid-body">
                  <span className="dests-grid-region">{dest.region}</span>
                  <h3>{dest.name}</h3>
                  <p className="dests-grid-state">{dest.state}</p>
                  <span className="dests-grid-cta">
                    {site.destinationCopy.askLabel} →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Closing Contact / Enquiry scene */}
      <ContactSection
        site={site}
        image={contactImage}
        enquiryCopy={enquiryCopy}
        programmes={programmes}
        destinations={destinations}
        mode={process.env.NEXT_PUBLIC_ENQUIRY_MODE === "api" ? "api" : "whatsapp"}
      />
    </main>
  );
}
