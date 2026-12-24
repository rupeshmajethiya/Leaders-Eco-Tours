import { z } from "zod";

export const navigationLabelsSchema = z.object({
  programs: z
    .string()
    .trim()
    .min(1, "Programs menu label cannot be blank.")
    .max(40, "Menu labels must be 40 characters or fewer."),
  destinations: z
    .string()
    .trim()
    .min(1, "Destinations menu label cannot be blank.")
    .max(40, "Menu labels must be 40 characters or fewer."),
  safety: z
    .string()
    .trim()
    .min(1, "Safety menu label cannot be blank.")
    .max(40, "Menu labels must be 40 characters or fewer."),
  contact: z
    .string()
    .trim()
    .min(1, "Contact menu label cannot be blank.")
    .max(40, "Menu labels must be 40 characters or fewer."),
  enquire: z
    .string()
    .trim()
    .min(1, "Enquire Now menu label cannot be blank.")
    .max(40, "Menu labels must be 40 characters or fewer.")
});

export type NavigationLabels = z.infer<typeof navigationLabelsSchema>;

export const DEFAULT_NAVIGATION_LABELS: NavigationLabels = {
  programs: "Programs",
  destinations: "Destinations",
  safety: "Safety",
  contact: "Contact",
  enquire: "Enquire now"
};

export function mergeNavigationLabels(
  raw: unknown,
  legacyCampNavLabel?: string | null
): NavigationLabels {
  const r = raw && typeof raw === "object" ? (raw as Partial<NavigationLabels>) : {};
  const fallbackPrograms =
    typeof legacyCampNavLabel === "string" && legacyCampNavLabel.trim()
      ? legacyCampNavLabel.trim()
      : DEFAULT_NAVIGATION_LABELS.programs;

  return {
    programs:
      typeof r.programs === "string" && r.programs.trim()
        ? r.programs.trim()
        : fallbackPrograms,
    destinations:
      typeof r.destinations === "string" && r.destinations.trim()
        ? r.destinations.trim()
        : DEFAULT_NAVIGATION_LABELS.destinations,
    safety:
      typeof r.safety === "string" && r.safety.trim()
        ? r.safety.trim()
        : DEFAULT_NAVIGATION_LABELS.safety,
    contact:
      typeof r.contact === "string" && r.contact.trim()
        ? r.contact.trim()
        : DEFAULT_NAVIGATION_LABELS.contact,
    enquire:
      typeof r.enquire === "string" && r.enquire.trim()
        ? r.enquire.trim()
        : DEFAULT_NAVIGATION_LABELS.enquire
  };
}
