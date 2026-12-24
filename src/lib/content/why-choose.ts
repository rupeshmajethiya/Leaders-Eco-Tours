import { z } from "zod";

export const whyChooseItemSchema = z.object({
  id: z.string().trim().min(1).max(80).default("why-item"),
  title: z
    .string()
    .trim()
    .min(1, "Each point heading / title cannot be blank.")
    .max(200, "Point heading must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(500, "Point description must be 500 characters or fewer.")
    .default("")
});

export const whyChooseSchema = z.object({
  heading: z
    .string()
    .trim()
    .min(1, "Section heading cannot be blank.")
    .max(120, "Section heading must be 120 characters or fewer."),
  items: z
    .array(whyChooseItemSchema)
    .min(1, "Keep at least one point in the Why Choose Us section.")
});

export type WhyChooseItem = z.infer<typeof whyChooseItemSchema>;
export type WhyChooseSettings = z.infer<typeof whyChooseSchema>;

export const DEFAULT_WHY_CHOOSE: WhyChooseSettings = {
  heading: "Why Choose Leaders Eco Tours?",
  items: [
    {
      id: "why-1",
      title: "More than 20 years of experience",
      description: ""
    },
    {
      id: "why-2",
      title: "Programmes for ages 6 to college, and for school groups",
      description: ""
    },
    {
      id: "why-3",
      title: "Learning through adventure, nature and experience",
      description: ""
    },
    {
      id: "why-4",
      title: "Daily updates for parents",
      description: ""
    }
  ]
};

export function mergeWhyChoose(raw: unknown): WhyChooseSettings {
  if (!raw || typeof raw !== "object") {
    return {
      heading: DEFAULT_WHY_CHOOSE.heading,
      items: DEFAULT_WHY_CHOOSE.items.map((item) => ({ ...item }))
    };
  }

  const r = raw as { heading?: unknown; items?: unknown };
  const heading =
    typeof r.heading === "string" && r.heading.trim()
      ? r.heading.trim()
      : DEFAULT_WHY_CHOOSE.heading;

  const rawItems = Array.isArray(r.items) ? r.items : [];
  const items: WhyChooseItem[] = [];

  for (let i = 0; i < rawItems.length; i += 1) {
    const entry = rawItems[i];
    if (typeof entry === "string") {
      const trimmed = entry.trim();
      if (trimmed) {
        items.push({ id: `why-${i + 1}`, title: trimmed, description: "" });
      }
      continue;
    }
    if (entry && typeof entry === "object") {
      const e = entry as { id?: unknown; title?: unknown; description?: unknown };
      const title = typeof e.title === "string" ? e.title.trim() : "";
      const description = typeof e.description === "string" ? e.description.trim() : "";
      if (title) {
        const id =
          typeof e.id === "string" && e.id.trim() ? e.id.trim() : `why-${i + 1}`;
        items.push({ id, title, description });
      }
    }
  }

  if (items.length === 0) {
    return {
      heading,
      items: DEFAULT_WHY_CHOOSE.items.map((item) => ({ ...item }))
    };
  }

  return { heading, items };
}
