import { z } from "zod";

export const introSectionItemSchema = z.object({
  heading: z
    .string()
    .trim()
    .min(1, "Section heading cannot be blank.")
    .max(160, "Section heading must be 160 characters or fewer."),
  content: z
    .string()
    .trim()
    .min(1, "Section content cannot be blank.")
    .max(6000, "Section content must be 6,000 characters or fewer.")
});

export type IntroSectionItem = z.infer<typeof introSectionItemSchema>;

export const introSettingsSchema = z.object({
  welcomeHeading: z
    .string()
    .trim()
    .min(1, "Welcome heading cannot be blank.")
    .max(160, "Welcome heading must be 160 characters or fewer."),
  welcomeContent: z
    .string()
    .trim()
    .min(1, "Welcome content cannot be blank.")
    .max(6000, "Welcome content must be 6,000 characters or fewer."),
  experienceHeading: z
    .string()
    .trim()
    .min(1, "Experience heading cannot be blank.")
    .max(160, "Experience heading must be 160 characters or fewer."),
  experienceContent: z
    .string()
    .trim()
    .min(1, "Experience content cannot be blank.")
    .max(3000, "Experience content must be 3,000 characters or fewer."),
  sections: z.array(introSectionItemSchema).min(1).optional()
});

export type IntroSettings = z.infer<typeof introSettingsSchema>;

export const DEFAULT_INTRO_SETTINGS: IntroSettings = {
  welcomeHeading: "Our Philosophy",
  welcomeContent: [
    "We believe that the greatest lessons in life are often learned beyond the classroom.",
    "We organise exciting summer camps, adventure camps, wildlife and nature camps, educational excursions and leadership development programmes for children, teenagers, college students and school groups.",
    "Our programmes combine adventure, exploration, experiential learning and personality development in a safe, supportive and enjoyable environment.",
    "From the mountains of Manali and Shimla to the scenic landscapes of Panchgani and the historic trails of Pawankhind, we take young explorers on journeys that inspire curiosity, build confidence, develop leadership qualities and create lifelong memories.",
    "At Leaders Eco Tours, every journey is an opportunity to discover the world and discover yourself!"
  ].join("\n\n"),
  experienceHeading: "Our Experience",
  experienceContent: [
    "With over 20 years of experience in organising educational tours, adventure camps and experiential learning programmes.",
    "Leaders Eco Tours brings knowledge, commitment and passion to every journey.",
    "Our experience helps us create meaningful outdoor experiences that inspire young minds, develop confidence and nurture future leaders."
  ].join("\n\n")
};

export function splitIntroParagraphs(text: string): string[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function getIntroSections(settings: IntroSettings): IntroSectionItem[] {
  if (Array.isArray(settings.sections) && settings.sections.length > 0) {
    return settings.sections;
  }
  return [
    { heading: settings.welcomeHeading, content: settings.welcomeContent },
    { heading: settings.experienceHeading, content: settings.experienceContent }
  ];
}

export function mergeIntroSettings(raw: unknown): IntroSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_INTRO_SETTINGS };
  }

  const r = raw as Record<string, unknown>;
  const pick = (key: "welcomeHeading" | "welcomeContent" | "experienceHeading" | "experienceContent") =>
    typeof r[key] === "string" && (r[key] as string).trim()
      ? (r[key] as string).trim()
      : DEFAULT_INTRO_SETTINGS[key];

  const base: IntroSettings = {
    welcomeHeading: pick("welcomeHeading"),
    welcomeContent: pick("welcomeContent"),
    experienceHeading: pick("experienceHeading"),
    experienceContent: pick("experienceContent")
  };

  if (Array.isArray(r.sections)) {
    const valid = r.sections
      .map((item) => introSectionItemSchema.safeParse(item))
      .filter((res): res is { success: true; data: IntroSectionItem } => res.success)
      .map((res) => res.data);
    if (valid.length > 0) {
      base.sections = valid;
    }
  }

  return base;
}
