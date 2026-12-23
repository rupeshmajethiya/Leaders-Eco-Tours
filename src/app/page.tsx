import type { Metadata } from "next";
import {
  getDestinations,
  getSiteSettings,
  getHeroImage,
  getContactImage,
  getSections,
  getProgrammes,
  getSafety,
  getEnquiryCopy
} from "@/lib/content";
import { Hero } from "@/components/hero";
import { DestinationTrail } from "@/components/destination-trail";
import {
  Introduction,
  ProgrammesSection,
  WhySection,
  SafetySection,
  ParentSection
} from "@/components/sections";
import { ContactSection } from "@/components/contact-section";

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
    safety,
    enquiryCopy
  ] = await Promise.all([
    getSiteSettings(),
    getDestinations(),
    getHeroImage(),
    getContactImage(),
    getSections(),
    getProgrammes(),
    getSafety(),
    getEnquiryCopy()
  ]);

  return (
    <main id="main">
      <Hero site={site} image={heroImage} />
      <Introduction copy={copy} />
      <ProgrammesSection copy={copy} programmes={programmes} />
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
