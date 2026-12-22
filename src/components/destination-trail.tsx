import Link from "next/link";
import type { Destination } from "@/types/content";
import type { SiteSettings } from "@/types/site";
import { DestinationsCarousel } from "@/components/destinations-carousel";

type DestinationWithImage = Destination & {
  image: { src: string; alt: string; subject: string; illustrative?: boolean };
};

export function DestinationTrail({
  destinations,
  site
}: {
  destinations: DestinationWithImage[];
  site: SiteSettings;
}) {
  return (
    <section className="trail-section" id="destinations">
      <div className="container trail-home-head">
        <div>
          <h2 className="display-h2">{site.sectionHeadings.destinations}</h2>
          <p className="trail-intro">{site.destinationCopy.intro}</p>
        </div>
        <Link href="/destinations" className="trail-all-btn">
          {site.destinationCopy.exploreAll}
          <span aria-hidden="true"> →</span>
        </Link>
      </div>

      <DestinationsCarousel destinations={destinations} site={site} variant="home" />

      <div className="container">
        <p className="trail-closing">{site.destinationCopy.closing}</p>
      </div>
    </section>
  );
}
