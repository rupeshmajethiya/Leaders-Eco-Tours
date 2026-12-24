import { z } from "zod";

export const whyChooseSchema = z.object({
  heading: z
    .string()
    .trim()
    .min(1, "Section heading cannot be blank.")
    .max(120, "Section heading must be 120 characters or fewer."),
  items: z
    .tuple([
      z.string().trim().min(1, "Point 01 cannot be blank.").max(200, "Point 01 must be 200 characters or fewer."),
      z.string().trim().min(1, "Point 02 cannot be blank.").max(200, "Point 02 must be 200 characters or fewer."),
      z.string().trim().min(1, "Point 03 cannot be blank.").max(200, "Point 03 must be 200 characters or fewer."),
      z.string().trim().min(1, "Point 04 cannot be blank.").max(200, "Point 04 must be 200 characters or fewer.")
    ])
});

export type WhyChooseSettings = z.infer<typeof whyChooseSchema>;

export const DEFAULT_WHY_CHOOSE: WhyChooseSettings = {
  heading: "Why Choose Leaders Eco Tours?",
  items: [
    "More than 20 years of experience",
    "Programmes for ages 6 to college, and for school groups",
    "Learning through adventure, nature and experience",
    "Daily updates for parents"
  ]
};

export function mergeWhyChoose(raw: unknown): WhyChooseSettings {
  if (!raw || typeof raw !== "object") {
    return {
      heading: DEFAULT_WHY_CHOOSE.heading,
      items: [...DEFAULT_WHY_CHOOSE.items] as WhyChooseSettings["items"]
    };
  }

  const r = raw as { heading?: unknown; items?: unknown };
  const heading =
    typeof r.heading === "string" && r.heading.trim()
      ? r.heading.trim()
      : DEFAULT_WHY_CHOOSE.heading;

  const rawItems = Array.isArray(r.items) ? r.items : [];
  const items: WhyChooseSettings["items"] = [
    typeof rawItems[0] === "string" && rawItems[0].trim() ? rawItems[0].trim() : DEFAULT_WHY_CHOOSE.items[0],
    typeof rawItems[1] === "string" && rawItems[1].trim() ? rawItems[1].trim() : DEFAULT_WHY_CHOOSE.items[1],
    typeof rawItems[2] === "string" && rawItems[2].trim() ? rawItems[2].trim() : DEFAULT_WHY_CHOOSE.items[2],
    typeof rawItems[3] === "string" && rawItems[3].trim() ? rawItems[3].trim() : DEFAULT_WHY_CHOOSE.items[3]
  ];

  return { heading, items };
}
