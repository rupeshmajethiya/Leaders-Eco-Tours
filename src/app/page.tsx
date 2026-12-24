import type { Metadata } from "next";
import {
  getDestinations,
  getSiteSettings,
  getHeroImage,
  getHeroSettings,
  getContactImage,
  getSections,
  getProgrammes,
  getSafety,
  getEnquiryCopy
} from "@/lib/content";
import { Hero } from "@/components/hero";
import { DestinationTrail } from "@/components/destination-trail";
import { CategoryCards } from "@/components/camps/category-cards";
import {
  Introduction,
  WhySection,
  SafetySection,
  ParentSection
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
    heroSettings,
    contactImage,
    copy,
    programmes,
    safety,
    enquiryCopy,
    campSettings,
    visibleCategories
  ] = await Promise.all([
    getSiteSettings(),
    getDestinations(),
    getHeroImage(),
    getHeroSettings(),
    getContactImage(),
    getSections(),
    getProgrammes(),
    getSafety(),
    getEnquiryCopy(),
    getCampUiSettings(),
    getVisibleCategories()
  ]);

  return (
    <main id="main">
      <Hero site={site} image={heroImage} heroSettings={heroSettings} />
      <Introduction copy={copy} />
      <CategoryCards
        categories={visibleCategories}
        heading={campSettings.sectionHeading}
        intro={campSettings.sectionIntro}
        sectionId="camps"
      />
      <DestinationTrail destinations={destinations} site={site} />
      <WhySection copy={copy} />
      <SafetySection copy={copy} safety={safety} />
      <ParentSection copy={copy} safety={safety} />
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
