import { z } from "zod";

export const navigationHrefSchema = z
  .string()
  .trim()
  .min(1, "Page link / URL cannot be blank.")
  .max(300, "Page link / URL must be 300 characters or fewer.")
  .refine(
    (val) =>
      val.startsWith("/") ||
      val.startsWith("#") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Enter a relative path (e.g. /camps), section link (e.g. #contact), or full https:// URL."
  );

export const navigationChildItemSchema = z.object({
  id: z.string().trim().min(1, "Sub-item ID is required.").max(80),
  label: z
    .string()
    .trim()
    .min(1, "Sub-menu name cannot be blank.")
    .max(60, "Sub-menu names must be 60 characters or fewer."),
  href: navigationHrefSchema
});

export type NavigationChildItem = z.infer<typeof navigationChildItemSchema>;

export const navigationItemSchema = z.object({
  id: z.string().trim().min(1, "Navigation item ID is required.").max(80),
  label: z
    .string()
    .trim()
    .min(1, "Menu name cannot be blank.")
    .max(40, "Menu names must be 40 characters or fewer."),
  href: navigationHrefSchema,
  style: z.enum(["link", "button"]).default("link"),
  children: z.array(navigationChildItemSchema).max(10).optional()
});

export type NavigationItem = z.infer<typeof navigationItemSchema>;

export const navigationItemsSchema = z
  .array(navigationItemSchema)
  .min(1, "Keep at least one navigation item.")
  .max(20, "You can have up to 20 navigation items.");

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

export const CORE_NAVIGATION_IDS = new Set([
  "programs",
  "destinations",
  "safety",
  "contact",
  "enquire"
]);

export const DEFAULT_NAVIGATION_LABELS: NavigationLabels = {
  programs: "Programs",
  destinations: "Destinations",
  safety: "Safety",
  contact: "Contact",
  enquire: "Enquire now"
};

export const DEFAULT_NAVIGATION_ITEMS: NavigationItem[] = [
  { id: "home", label: "Home", href: "/", style: "link" },
  { id: "programs", label: "Summer Camps 2027", href: "/camps", style: "link" },
  {
    id: "special-programmes",
    label: "Special Programmes",
    href: "/school-trips-educational-tours",
    style: "link",
    children: [
      {
        id: "school-trips",
        label: "School Trips & Educational Tours",
        href: "/school-trips-educational-tours"
      },
      {
        id: "corporate-programmes",
        label: "Corporate Programmes",
        href: "/corporate-programmes"
      },
      {
        id: "leadership-team-building",
        label: "Leadership & Team Building Programmes",
        href: "/leadership-team-building"
      }
    ]
  },
  { id: "volunteer", label: "Volunteer with Us", href: "/volunteer-with-us", style: "link" },
  { id: "about-us", label: "About Us", href: "/about-us", style: "link" },
  { id: "contact", label: "Contact", href: "#contact", style: "link" },
  { id: "enquire", label: "Enquire Now", href: "#enquire-form", style: "button" }
];

function normalizeNavigationItem(item: NavigationItem): NavigationItem {
  const normalizedHref = item.href.trim().toLowerCase();
  if (
    item.id === "enquire" &&
    (normalizedHref === "#contact" || normalizedHref === "/#contact")
  ) {
    return { ...item, href: "#enquire-form" };
  }
  return item;
}

function isRemovedNavItem(item: NavigationItem): boolean {
  const normalizedHref = item.href.trim().toLowerCase().replace(/\/+$/, "");
  return (
    item.id === "destinations" ||
    normalizedHref === "/destinations" ||
    item.id === "safety" ||
    normalizedHref === "#safety" ||
    normalizedHref === "/#safety"
  );
}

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

export function mergeNavigationItems(
  raw: unknown,
  legacyCampNavLabel?: string | null
): NavigationItem[] {
  if (raw && typeof raw === "object" && "items" in raw) {
    const candidate = (raw as { items?: unknown }).items;
    if (Array.isArray(candidate) && candidate.length > 0) {
      const valid: NavigationItem[] = [];
      for (const entry of candidate) {
        const parsed = navigationItemSchema.safeParse(entry);
        if (parsed.success) {
          valid.push(parsed.data);
        }
      }
      if (valid.length > 0) {
        const filtered = valid
          .filter((item) => !isRemovedNavItem(item))
          .map(normalizeNavigationItem);
        if (filtered.length > 0) return filtered;
      }
    }
  }

  const labels = mergeNavigationLabels(raw, legacyCampNavLabel);
  return DEFAULT_NAVIGATION_ITEMS.map((item) => ({
    ...item,
    label: labels[item.id as keyof NavigationLabels] ?? item.label
  }));
}

export function serializeNavigationStorage(items: NavigationItem[]): Record<string, unknown> {
  const byId = new Map(items.map((item) => [item.id, item.label]));
  return {
    programs: byId.get("programs") ?? DEFAULT_NAVIGATION_LABELS.programs,
    destinations: byId.get("destinations") ?? DEFAULT_NAVIGATION_LABELS.destinations,
    safety: byId.get("safety") ?? DEFAULT_NAVIGATION_LABELS.safety,
    contact: byId.get("contact") ?? DEFAULT_NAVIGATION_LABELS.contact,
    enquire: byId.get("enquire") ?? DEFAULT_NAVIGATION_LABELS.enquire,
    items
  };
}

export function resolveNavigationHref(href: string): string {
  const trimmed = href.trim();
  return trimmed.startsWith("#") ? "/" + trimmed : trimmed;
}

export function isExternalNavigationHref(href: string): boolean {
  return href.startsWith("https://") || href.startsWith("http://");
}
