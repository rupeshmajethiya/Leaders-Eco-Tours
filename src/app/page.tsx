import type { Metadata } from "next";
import {
  getDestinationOptions,
  getSiteSettings,
  getHeroImage,
  getHeroSlides,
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

const HOME_CAMPS_INTRO =
  "Make Summer 2027 unforgettable! Discover exciting adventure camps, outdoor experiences and fun-filled holidays designed to inspire confidence, friendship and leadership in children.";

const HOME_CATEGORY_DISPLAY_TITLES: Record<string, string> = {
  "junior-adventure": "Junior Adventure Camps",
  "senior-adventure": "Senior Adventure Camps",
  "special-camps": "Special Camps"
};

export default async function Home() {
  const [
    site,
    destinations,
    heroImage,
    heroSlides,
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
    getHeroSlides(),
    getContactImage(),
    getSections(),
    getProgrammeOptions(),
    getEnquiryCopy(),
    getCampUiSettings(),
    getVisibleCategories()
  ]);

  const homeCategories = visibleCategories.map((cat) => ({
    ...cat,
    name: HOME_CATEGORY_DISPLAY_TITLES[cat.slug] ?? cat.name
  }));

  return (
    <main id="main">
      <Hero site={site} image={heroImage} slides={heroSlides} />
      <Introduction copy={copy} />
      <CategoryCards
        categories={homeCategories}
        heading={campSettings.sectionHeading}
        description={campSettings.sectionIntro || HOME_CAMPS_INTRO}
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
