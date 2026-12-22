import type { Destination } from "@/types/content";

/**
 * Editable destination camp records (ordered north to south).
 * When the backend and admin panel are added later, these records map
 * directly to database rows without changing the page components.
 * Leave summary, duration, bestSeason, highlights, inclusions, exclusions,
 * and itinerary empty until approved by the owner.
 */
const baseDestinations: Array<[string, string, string, string]> = [
  ["manali", "Manali", "Himachal Pradesh", "Himalaya"],
  ["dharamshala", "Dharamshala", "Himachal Pradesh", "Himalaya"],
  ["shimla", "Shimla", "Himachal Pradesh", "Himalaya"],
  ["mount-abu", "Mount Abu", "Rajasthan", "Aravalli"],
  ["panchgani", "Panchgani", "Maharashtra", "Western Ghats"],
  ["koyna", "Koyna", "Maharashtra", "Western Ghats"],
  ["pawankhind", "Pawankhind", "Maharashtra", "Western Ghats"]
];

export const destinations: Destination[] = baseDestinations.map(
  ([slug, name, state, region], order) => ({
    id: slug,
    slug,
    name,
    state,
    region,
    summary: "",
    duration: "",
    bestSeason: "",
    highlights: [],
    inclusions: [],
    exclusions: [],
    itinerary: [],
    programmeIds: [],
    order,
    published: true,
    draft: true
  })
);
