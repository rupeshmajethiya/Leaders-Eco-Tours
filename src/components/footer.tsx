import Image from "next/image";
import Link from "next/link";
import type { SiteSettings } from "@/types/site";
import type { ImageCredit } from "@/content/credits";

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
          {site.navigation.map((item) => (
            <a key={item.href} href={item.href.startsWith("/") ? item.href : "/" + item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="footer-contact">
          <a href={site.phoneHref}>{site.phone}</a>
          <a href={site.whatsapp}>{site.whatsappLabel}</a>
          {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
          {site.socialLinks.instagram && (
            <a href={site.socialLinks.instagram} target="_blank" rel="noreferrer">Instagram</a>
          )}
          {site.socialLinks.facebook && (
            <a href={site.socialLinks.facebook} target="_blank" rel="noreferrer">Facebook</a>
          )}
          {site.socialLinks.youtube && (
            <a href={site.socialLinks.youtube} target="_blank" rel="noreferrer">YouTube</a>
          )}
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
