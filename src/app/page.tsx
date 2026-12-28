import type { Metadata } from "next";
import {
  getDestinationOptions,
  getSiteSettings,
  getHeroImage,
  getContactImage,
  getSections,
  getProgrammeOptions,
  getEnquiryCopy
} from "@/lib/content";
import { Hero } from "@/components/hero";
import { CategoryCards } from "@/components/camps/category-cards";
import {
  Introduction,
  WhySection
} from "@/components/sections";
import { ContactSection } from "@/components/contact-section";
import { getCampUiSettings, getVisibleCategories } from "@/lib/camps/queries";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const dynamic = "force-dynamic";

export default async function Home() {
  const [
    site,
    destinations,
    heroImage,
    contactImage,
    copy,
    programmes,
    enquiryCopy,
    campSettings,
    visibleCategories
  ] = await Promise.all([
    getSiteSettings(),
    getDestinationOptions(),
    getHeroImage(),
    getContactImage(),
    getSections(),
    getProgrammeOptions(),
    getEnquiryCopy(),
    getCampUiSettings(),
    getVisibleCategories()
  ]);

  return (
    <main id="main">
      <Hero site={site} image={heroImage} />
      <Introduction copy={copy} />
      <CategoryCards
        categories={visibleCategories}
        heading={campSettings.sectionHeading}
        intro={campSettings.sectionIntro}
        sectionId="camps"
      />
      <WhySection copy={copy} />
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
