import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { SiteSettings } from "@/types/site";
import { SocialPlatformIcon, type SocialIconName } from "@/components/footer-social-icon";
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

  const customFooter =
    "builder" in settings && settings.builder && settings.builder.columns.length > 0
      ? settings.builder
      : null;

  const colGap: Record<string, string> = {
    tight: "0.3rem",
    normal: "0.55rem",
    relaxed: "0.9rem"
  };

  const bgStyle: CSSProperties | undefined = customFooter?.background
    ? {
        backgroundColor: customFooter.background.color || undefined,
        backgroundImage: customFooter.background.imageUrl
          ? `url("${customFooter.background.imageUrl}")`
          : undefined,
        backgroundPosition: customFooter.background.position || undefined,
        backgroundSize: customFooter.background.size || undefined,
        backgroundRepeat: customFooter.background.repeat || undefined
      }
    : undefined;

  const hasCustomBg = Boolean(
    customFooter?.background?.imageUrl || customFooter?.background?.color
  );

  return (
    <footer className="site-footer" style={bgStyle}>
      <div
        className="footer-info"
        style={hasCustomBg ? { background: "transparent" } : undefined}
      >
        {customFooter ? (
          <div className="container">
            <div className={customFooter.logoUrl ? "footer-builder-top" : undefined}>
              {customFooter.logoUrl ? (
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customFooter.logoUrl}
                    alt={site.logoAlt}
                    className="footer-builder-logo"
                    style={
                      {
                        "--footer-logo-w": `${customFooter.logoWidth ?? 180}px`,
                        "--footer-logo-mobile-w": `${customFooter.logoMobileWidth ?? 140}px`,
                        height: customFooter.logoHeight ? `${customFooter.logoHeight}px` : "auto",
                        maxHeight: customFooter.logoHeight ? `${customFooter.logoHeight}px` : undefined
                      } as CSSProperties
                    }
                  />
                </div>
              ) : null}
              <div className="footer-builder-grid">
            {customFooter.columns.map((col) => (
              <div
                key={col.id}
                className="footer-nav"
                style={{
                  textAlign: col.align ?? "left",
                  display: "flex",
                  flexDirection: "column",
                  gap: colGap[col.gap] ?? colGap.normal,
                  minWidth: 0
                }}
              >
                {col.items.map((item) => {
                  if (item.type === "heading") {
                    const headingHref = item.href?.trim();
                    if (!headingHref) {
                      return <h2 key={item.id}>{item.label}</h2>;
                    }
                    const isExternal =
                      Boolean(item.newTab) ||
                      headingHref.startsWith("http://") ||
                      headingHref.startsWith("https://");
                    return (
                      <h2 key={item.id}>
                        {isExternal ? (
                          <a
                            href={headingHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "inherit", textDecoration: "none" }}
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link
                            href={headingHref}
                            style={{ color: "inherit", textDecoration: "none" }}
                          >
                            {item.label}
                          </Link>
                        )}
                      </h2>
                    );
                  }
                  if (item.type === "text") {
                    return <p key={item.id} style={{ margin: 0 }}>{item.label}</p>;
                  }
                  const href = item.href?.trim() || "#";
                  if (item.newTab || href.startsWith("http://") || href.startsWith("https://")) {
                    return (
                      <a key={item.id} href={href} target="_blank" rel="noopener noreferrer">
                        {item.label}
                      </a>
                    );
                  }
                  return (
                    <Link key={item.id} href={href}>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
            </div>
            </div>
            {(customFooter.contacts?.length || customFooter.socials?.length) ? (
              <div
                style={{
                  marginTop: "1.5rem",
                  paddingTop: "1rem",
                  borderTop: "1px solid rgba(19, 51, 39, 0.14)",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "1rem 2rem",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                {customFooter.contacts && customFooter.contacts.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem 1.5rem", alignItems: "center" }}>
                    {customFooter.contacts.map((c) => {
                      const text = c.label?.trim() || c.value;
                      if (c.type === "phone") {
                        const clean = c.value.replace(/[^\d+]/g, "");
                        return (
                          <a key={c.id} href={`tel:${clean}`} style={{ color: "var(--color-forest)", fontWeight: 600 }}>
                            {text}
                          </a>
                        );
                      }
                      if (c.type === "whatsapp") {
                        const digits = c.value.replace(/\D/g, "");
                        return (
                          <a key={c.id} href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-forest)", fontWeight: 600 }}>
                            {text}
                          </a>
                        );
                      }
                      if (c.type === "email") {
                        const email = c.value.trim().replace(/^mailto:/i, "");
                        return (
                          <a key={c.id} href={`mailto:${email}`} style={{ color: "var(--color-forest)", fontWeight: 600 }}>
                            {text}
                          </a>
                        );
                      }
                      return (
                        <span key={c.id} style={{ color: "var(--color-ink)", whiteSpace: "pre-line" }}>
                          {text}
                        </span>
                      );
                    })}
                  </div>
                )}
                {customFooter.socials && customFooter.socials.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
                    {customFooter.socials.map((s) => {
                      const iconName: SocialIconName =
                        s.platform === "custom" ? (s.icon ?? "globe") : s.platform;
                      return (
                        <a
                          key={s.id}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={s.label?.trim() || s.platform}
                          title={s.label?.trim() || s.platform}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            textDecoration: "none",
                            background: "transparent",
                            border: "none",
                            padding: 0
                          }}
                        >
                          <SocialPlatformIcon name={iconName} size={22} />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : (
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
            <a
              href="https://docs.google.com/document/d/1nuCVJ3adBPsUrw3haPBm6rrgujqOvImrrzt1GMtWMC8/edit?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
            >
              Cancellation &amp; Refund Policy
            </a>
            <a
              href="https://docs.google.com/document/d/1Cdxcz41_f0KNid3M5DojQM_sNjA86skxfarweF6qaVc/edit?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
            >
              Disclaimer
            </a>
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
        )}
      </div>

      {(!customFooter || customFooter.landscapeBand?.imageUrl || settings.image?.src) && (
      <div
        className={`footer-landscape footer-landscape-${customFooter?.landscapeBand?.height ?? settings.height}`}
        style={
          {
            "--footer-overlay-opacity": (customFooter?.landscapeBand?.overlay ?? settings.overlay) / 100
          } as CSSProperties
        }
      >
        {(customFooter?.landscapeBand?.imageUrl || settings.image?.src) ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={customFooter?.landscapeBand?.imageUrl || settings.image!.src}
            alt=""
            className="footer-landscape-photo"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: customFooter?.landscapeBand?.position ?? settings.position
            }}
          />
        ) : null}
        <div className="footer-landscape-overlay" aria-hidden="true" />
        <div className="container footer-landscape-inner">
          <p className="copyright">{site.footerCopy.copyright}</p>
        </div>
      </div>
      )}
    </footer>
  );
}
