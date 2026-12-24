export type CampUiSettings = {
  navLabel: string;
  sectionHeading: string;
  sectionIntro: string;
  categoryTitleSuffix: string;
  categoryEmptyHeading: string;
  categoryEmptyText: string;
  detailLabels: {
    overview: string;
    gallery: string;
    location: string;
    duration: string;
    dates: string;
    ageGroup: string;
    difficulty: string;
    highlights: string;
    inclusions: string;
    exclusions: string;
    thingsToCarry: string;
    price: string;
    downloadPdf: string;
    enquireCta: string;
    alsoIn: string;
  };
};

export const DEFAULT_CAMP_SETTINGS: CampUiSettings = {
  navLabel: "Programs",
  sectionHeading: "Summer Camps 2027",
  sectionIntro:
    "Explore camps across four outdoor pathways — from first adventures for juniors to trekking and special group journeys.",
  categoryTitleSuffix: "Leaders Eco Tours",
  categoryEmptyHeading: "No camps published here yet",
  categoryEmptyText:
    "New camps for this category are being updated. Call or WhatsApp us for upcoming schedules.",
  detailLabels: {
    overview: "Overview",
    gallery: "Photo Gallery",
    location: "Location",
    duration: "Duration",
    dates: "Dates",
    ageGroup: "Age Group",
    difficulty: "Difficulty",
    highlights: "Highlights",
    inclusions: "What is Included",
    exclusions: "What is Not Included",
    thingsToCarry: "Things to Carry",
    price: "Camp Fee",
    downloadPdf: "Download Itinerary (PDF)",
    enquireCta: "Enquire about this camp",
    alsoIn: "Categories"
  }
};

export function mergeCampSettings(raw: unknown): CampUiSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_CAMP_SETTINGS;
  const r = raw as Partial<CampUiSettings> & { detailLabels?: Partial<CampUiSettings["detailLabels"]> };
  return {
    navLabel: r.navLabel?.trim() || DEFAULT_CAMP_SETTINGS.navLabel,
    sectionHeading: r.sectionHeading?.trim() || DEFAULT_CAMP_SETTINGS.sectionHeading,
    sectionIntro: r.sectionIntro?.trim() ?? DEFAULT_CAMP_SETTINGS.sectionIntro,
    categoryTitleSuffix: r.categoryTitleSuffix?.trim() || DEFAULT_CAMP_SETTINGS.categoryTitleSuffix,
    categoryEmptyHeading: r.categoryEmptyHeading?.trim() || DEFAULT_CAMP_SETTINGS.categoryEmptyHeading,
    categoryEmptyText: r.categoryEmptyText?.trim() || DEFAULT_CAMP_SETTINGS.categoryEmptyText,
    detailLabels: {
      overview: r.detailLabels?.overview?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.overview,
      gallery: r.detailLabels?.gallery?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.gallery,
      location: r.detailLabels?.location?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.location,
      duration: r.detailLabels?.duration?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.duration,
      dates: r.detailLabels?.dates?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.dates,
      ageGroup: r.detailLabels?.ageGroup?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.ageGroup,
      difficulty: r.detailLabels?.difficulty?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.difficulty,
      highlights: r.detailLabels?.highlights?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.highlights,
      inclusions: r.detailLabels?.inclusions?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.inclusions,
      exclusions: r.detailLabels?.exclusions?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.exclusions,
      thingsToCarry: r.detailLabels?.thingsToCarry?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.thingsToCarry,
      price: r.detailLabels?.price?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.price,
      downloadPdf: r.detailLabels?.downloadPdf?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.downloadPdf,
      enquireCta: r.detailLabels?.enquireCta?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.enquireCta,
      alsoIn: r.detailLabels?.alsoIn?.trim() || DEFAULT_CAMP_SETTINGS.detailLabels.alsoIn
    }
  };
}
