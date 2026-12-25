import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { SiteSettings } from "@/types/site";
import type { getFooterSettings } from "@/lib/content";

type FooterSettings = Awaited<ReturnType<typeof getFooterSettings>>;

export function Footer({
  site,
  settings
}: {
  site: SiteSettings;
  settings: FooterSettings;
}) {
  const socialLinks = [
    {
      label: "Facebook",
      href: site.socialLinks.facebook,
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14.2 8.2V6.7c0-.8.5-1 1-1h2.5V2h-3.4C10.8 2 9.2 4.1 9.2 6.5v1.7H6.5v4h2.7V22h4.7v-9.8h3.2l.5-4h-3.4Z" />
        </svg>
      )
    },
    {
      label: "YouTube",
      href: site.socialLinks.youtube,
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="4" />
          <path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none" />
        </svg>
      )
    }
  ].filter((link) => Boolean(link.href));

  return (
    <footer className="site-footer">
      <div className="footer-info">
        <div className="container footer-info-grid">
          <div className="footer-brand">
            <div className="logo-panel">
              <Image
                src="/images/lets-logo.svg"
                alt={site.logoAlt}
                width={500}
                height={244}
                className="footer-logo"
              />
            </div>
            <p>{site.tagline}</p>
            <div className="footer-socials" aria-label="Social media">
              <a
                href={site.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="footer-social-link footer-whatsapp-link"
                aria-label="Chat with us on WhatsApp"
                title="WhatsApp"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.4-4.8a8.5 8.5 0 1 1 16.1-4Z" />
                  <path d="M8.2 7.7c.2-.5.5-.5.8-.5h.4c.2 0 .4.1.5.4l.8 1.9c.1.3 0 .5-.2.7l-.6.7c-.1.2-.1.3 0 .5.5 1 1.3 1.8 2.3 2.3.2.1.4.1.5-.1l.7-.8c.2-.2.4-.3.7-.2l1.8.9c.3.1.4.3.4.5 0 .8-.5 1.6-1.2 2-.5.3-1.2.4-2 .2-1.1-.2-2.5-.9-3.8-2.1-1.1-1-1.9-2.2-2.2-3.3-.3-1.1-.1-2 .1-2.6Z" fill="currentColor" stroke="none" />
                </svg>
              </a>
              {site.socialLinks.instagram && (
                <a
                  href={site.socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-link footer-instagram-link"
                  aria-label="Visit our Instagram"
                  title="Instagram"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="footer-social-link"
                  aria-label={`Visit our ${link.label}`}
                  title={link.label}
                >
                  {link.icon}
                </a>
              ))}
            </div>
          </div>
          <nav className="footer-nav" aria-label="Footer">
            <h2>{site.footerCopy.quickLinksHeading}</h2>
            <Link href="/">{site.footerCopy.home}</Link>
            <Link href="/camps">{site.footerCopy.summerCamps}</Link>
            <Link href="/#contact">{site.footerCopy.contact}</Link>
            <Link href="/privacy">{site.footerCopy.privacy}</Link>
          </nav>
          <div className="footer-contact">
            <h2>{site.footerCopy.getInTouchHeading}</h2>
            <a href={site.phoneHref}>{site.phone}</a>
            <a href={`mailto:${site.footerEmail}`}>{site.footerEmail}</a>
            <a href={site.whatsapp} target="_blank" rel="noreferrer">
              {site.footerCopy.whatsappEnquiry}
            </a>
          </div>
        </div>
      </div>

      <div
        className={`footer-landscape footer-landscape-${settings.height}`}
        style={
          {
            "--footer-overlay-opacity": settings.overlay / 100
          } as CSSProperties
        }
      >
        {settings.image ? (
          <Image
            src={settings.image.src}
            alt=""
            fill
            sizes="100vw"
            className="footer-landscape-photo"
            style={{ objectPosition: settings.position }}
          />
        ) : null}
        <div className="footer-landscape-overlay" aria-hidden="true" />
        <div className="container footer-landscape-inner">
          <p className="copyright">{site.footerCopy.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
