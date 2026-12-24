import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/types/site";
import type { ImageCredit } from "@/content/credits";
import {
  isExternalNavigationHref,
  resolveNavigationHref
} from "@/lib/content/navigation";

export function Footer({
  site,
  credits
}: {
  site: SiteSettings;
  credits: {
    copy: { toggleLabel: string; intro: string; illustrativeTag: string };
    items: ImageCredit[];
  };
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
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="logo-panel">
            <Image src="/brand/logo-full.png" alt={site.logoAlt} width={176} height={88} />
          </div>
          <p>{site.tagline}</p>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          {site.navigation
            .filter((item) => item.style !== "button")
            .map((item) => {
              const href = resolveNavigationHref(item.href);
              return isExternalNavigationHref(href) ? (
                <a key={item.id} href={href} target="_blank" rel="noreferrer">
                  {item.label}
                </a>
              ) : (
                <a key={item.id} href={href}>
                  {item.label}
                </a>
              );
            })}
        </nav>
        <div className="footer-contact">
          <a href={site.phoneHref}>{site.phone}</a>
          {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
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
          <Link href="/privacy">{site.privacy}</Link>
        </div>
        {site.address && <p className="footer-address">{site.address}</p>}

        <details className="credits-panel">
          <summary>{credits.copy.toggleLabel}</summary>
          <p className="credits-intro">{credits.copy.intro}</p>
          <ul className="credits-list">
            {credits.items.map((item) => (
              <li key={item.id}>
                <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                  {item.label}
                </a>
                {item.illustrative ? <span className="credit-tag">{credits.copy.illustrativeTag}</span> : null}
                <span className="credit-meta">
                  {" — "}
                  {item.author},{" "}
                  <a href={item.licenseUrl} target="_blank" rel="noreferrer">
                    {item.license}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </details>

        <p className="copyright">
          {site.copyright} {new Date().getFullYear()} {site.name}
        </p>
      </div>
    </footer>
  );
}
