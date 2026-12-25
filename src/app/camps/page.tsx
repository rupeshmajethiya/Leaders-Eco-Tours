import type { Metadata } from "next";
import { CategoryCards } from "@/components/camps/category-cards";
import { PageTitleStrip } from "@/components/page-title-strip";
import { getCampUiSettings, getVisibleCategories } from "@/lib/camps/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCampUiSettings();
  return {
    title: `${settings.sectionHeading}`,
    description: settings.sectionIntro || undefined,
    alternates: { canonical: "/camps" }
  };
}

export default async function CampsIndexPage() {
  const [settings, categories] = await Promise.all([
    getCampUiSettings(),
    getVisibleCategories()
  ]);

  return (
    <main id="main" className="camps-index-page">
      <PageTitleStrip
        title={settings.sectionHeading}
        description={settings.sectionIntro || undefined}
      />
      <CategoryCards categories={categories} sectionId="all-camps" />
    </main>
  );
}
