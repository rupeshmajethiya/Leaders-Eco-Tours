import Image from "next/image";
import { EnquiryForm } from "@/components/enquiry-form";
import type {
  getEnquiryCopy,
  getProgrammes,
  getDestinations,
  getSiteSettings
} from "@/lib/content";

type Copy = Awaited<ReturnType<typeof getEnquiryCopy>>;
type Site = Awaited<ReturnType<typeof getSiteSettings>>;
type Programmes = Awaited<ReturnType<typeof getProgrammes>>;
type Destinations = Awaited<ReturnType<typeof getDestinations>>;

export function ContactSection({
  site,
  image,
  enquiryCopy,
  programmes,
  destinations,
  mode,
  defaultDestinationId,
  whatsappHref
}: {
  site: Site;
  image: { src: string; alt: string; subject: string };
  enquiryCopy: Copy;
  programmes: Programmes;
  destinations: Destinations;
  mode: "whatsapp" | "api";
  defaultDestinationId?: string;
  whatsappHref?: string;
}) {
  return (
    <section id="contact" className="contact-finale">
      <div className="contact-bg" aria-hidden="true">
        {image.src ? (
          <Image
            src={image.src}
            alt=""
            fill
            sizes="100vw"
            className="contact-bg-photo"
          />
        ) : null}
        <div className="contact-scrim" />
      </div>

      <div className="container contact-inner">
        <div className="contact-direct">
          <h2 className="display-h2 contact-h2">{site.sectionHeadings.contact}</h2>
          <p className="contact-lead">{site.contactCopy.directHeading}</p>

          <div className="contact-cta-stack">
            <a className="contact-cta contact-cta-whatsapp" href={whatsappHref ?? site.whatsapp}>
              <span className="contact-cta-icon" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </span>
              <span>
                <strong>{site.whatsappUs}</strong>
                <small>{site.contactCopy.whatsappSub}</small>
              </span>
              <span className="contact-cta-arrow" aria-hidden="true">↗</span>
            </a>

            <a className="contact-cta contact-cta-call" href={site.phoneHref}>
              <span className="contact-cta-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <span>
                <strong>{site.phone}</strong>
                <small>{site.contactCopy.callLabel}</small>
              </span>
              <span className="contact-cta-arrow" aria-hidden="true">→</span>
            </a>
          </div>
          {(site.email || site.address) && (
            <div className="contact-extra">
              {site.email && (
                <p>
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                </p>
              )}
              {site.address && <p>{site.address}</p>}
            </div>
          )}
          {(site.socialLinks.instagram || site.socialLinks.facebook || site.socialLinks.youtube) && (
            <div className="contact-socials" aria-label="Social media">
              {site.socialLinks.instagram && (
                <a href={site.socialLinks.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {site.socialLinks.facebook && (
                <a href={site.socialLinks.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14.2 8.2V6.7c0-.8.5-1 1-1h2.5V2h-3.4C10.8 2 9.2 4.1 9.2 6.5v1.7H6.5v4h2.7V22h4.7v-9.8h3.2l.5-4h-3.4Z" />
                  </svg>
                </a>
              )}
              {site.socialLinks.youtube && (
                <a href={site.socialLinks.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" title="YouTube">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="2" y="5" width="20" height="14" rx="4" />
                    <path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
            </div>
          )}
        </div>

        <div className="contact-form-panel">
          <EnquiryForm
            copy={enquiryCopy}
            site={site}
            programmes={programmes}
            destinations={destinations}
            mode={mode}
            defaultDestinationId={defaultDestinationId}
          />
        </div>
      </div>
    </section>
  );
}
