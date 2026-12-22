export type ContentRecord = {
  id: string;
  slug: string;
  order: number;
  published: boolean;
};

export type Programme = ContentRecord & {
  name: string;
  description: string;
  draft: boolean;
};

export type ItineraryDay = {
  dayNumber: number;
  title: string;
  summary: string;
  activities: string[];
  draft?: boolean;
};

export type Destination = ContentRecord & {
  name: string;
  state: string;
  region: string;
  summary: string;
  duration: string;
  bestSeason: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  itinerary: ItineraryDay[];
  programmeIds: string[];
  draft: boolean;
  seo?: {
    title?: string;
    description?: string;
  };
  updatedAt?: string;
};

export type SafetyItem = ContentRecord & {
  text: string;
  placement: "safety" | "parent";
};
