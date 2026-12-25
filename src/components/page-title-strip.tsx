import Link from "next/link";
import { FormattedText } from "@/components/formatted-text";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function PageTitleStrip({
  title,
  description,
  breadcrumbs
}: {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
}) {
  return (
    <header className="page-title-strip">
      <div className="container page-title-strip-inner">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="page-title-breadcrumb" aria-label="Breadcrumb">
            {breadcrumbs.map((item, idx) => (
              <span key={`${idx}-${item.label}`} className="page-title-crumb">
                {idx > 0 && (
                  <span className="page-title-crumb-sep" aria-hidden="true">
                    /
                  </span>
                )}
                {item.href ? (
                  <Link href={item.href}>{item.label}</Link>
                ) : (
                  <span>{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}

        <h1 className="page-title-strip-title">{title}</h1>
        <div className="page-title-strip-rule" aria-hidden="true" />

        {description ? (
          <p className="page-title-strip-desc">
            <FormattedText text={description} />
          </p>
        ) : null}
      </div>
    </header>
  );
}
