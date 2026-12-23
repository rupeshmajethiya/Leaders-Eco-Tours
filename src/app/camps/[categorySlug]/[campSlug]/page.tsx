import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CampDetailView } from "@/components/camps/camp-detail-view";
import { getCampUiSettings, resolvePublicCampPage } from "@/lib/camps/queries";
import { getSiteSettings } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params
}: {
  params: Promise<{ categorySlug: string; campSlug: string }>;
}): Promise<Metadata> {
  const { categorySlug, campSlug } = await params;
  const resolved = await resolvePublicCampPage(categorySlug, campSlug);
  if (resolved.type !== "found") {
    return { title: "Camp not found", robots: { index: false, follow: false } };
  }
  const { camp, category } = resolved;
  const canonicalUrl = `/camps/${camp.canonicalCategorySlug}/${camp.slug}`;
  return {
    title: camp.seoTitle || `${camp.name} — ${category.name}`,
    description: camp.seoDescription || camp.shortSummary || undefined,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: camp.seoTitle || camp.name,
      description: camp.seoDescription || camp.shortSummary || undefined,
      images: camp.heroImage ? [{ url: camp.heroImage.url, alt: camp.heroImage.alt }] : undefined
    }
  };
}

export default async function CampDetailPage({
  params
}: {
  params: Promise<{ categorySlug: string; campSlug: string }>;
}) {
  const { categorySlug, campSlug } = await params;
  const resolved = await resolvePublicCampPage(categorySlug, campSlug);

  if (resolved.type === "redirect") {
    permanentRedirect(resolved.toPath);
  }
  if (resolved.type === "not_found") {
    notFound();
  }

  const [settings, site] = await Promise.all([
    getCampUiSettings(),
    getSiteSettings()
  ]);

  return (
    <main id="main">
      <CampDetailView
        camp={resolved.camp}
        categoryName={resolved.category.name}
        categorySlug={resolved.category.slug}
        settings={settings}
        whatsappHref={site.whatsapp}
        phoneHref={site.phoneHref}
        phoneDisplay={site.phone}
      />
    </main>
  );
}
