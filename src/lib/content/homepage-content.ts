import { z } from "zod";

export const homepageContentSettingsSchema = z.object({
  programmesHeading: z.string().trim().min(1, "Programmes heading cannot be blank.").max(160),
  illustrativeNote: z.string().trim().min(1, "Illustrative note cannot be blank.").max(240),
  audienceHeading: z.string().trim().min(1, "Audience heading cannot be blank.").max(160),
  audienceClosing: z.string().trim().min(1, "Audience closing text cannot be blank.").max(300),
  audienceGroups: z
    .array(z.string().trim().min(1, "Audience group cannot be blank.").max(120))
    .min(1, "Keep at least one audience group."),
  safetyHeading: z.string().trim().min(1, "Safety heading cannot be blank.").max(160),
  parentHeading: z.string().trim().min(1, "Parent heading cannot be blank.").max(160),
  parentReportLabel: z.string().trim().min(1, "Report label cannot be blank.").max(120),
  parentEmergencyLabel: z.string().trim().min(1, "Emergency label cannot be blank.").max(120),
  parentExampleBadge: z.string().trim().min(1, "Example badge cannot be blank.").max(60),
  parentChannelTitle: z.string().trim().min(1, "Channel title cannot be blank.").max(120),
  parentPhotoLabel: z.string().trim().min(1, "Photo label cannot be blank.").max(120),
  parentExampleCaption: z.string().trim().min(1, "Example caption cannot be blank.").max(300)
});

export type HomepageContentSettings = z.infer<typeof homepageContentSettingsSchema>;

export const DEFAULT_HOMEPAGE_CONTENT_SETTINGS: HomepageContentSettings = {
  programmesHeading: "Our Programmes",
  illustrativeNote: "Illustrative landscape photo",
  audienceHeading: "Who can join",
  audienceClosing: "Individual participants and organised school groups are both welcome.",
  audienceGroups: [
    "Children (6-10)",
    "Pre-teens (11-13)",
    "Teenagers (14-17)",
    "College students",
    "School groups"
  ],
  safetyHeading: "Your Child's Safety Is Our Priority",
  parentHeading: "Stay close to the camp, from home",
  parentReportLabel: "Daily activity report",
  parentEmergencyLabel: "Emergency contact support",
  parentExampleBadge: "Example",
  parentChannelTitle: "Daily camp updates",
  parentPhotoLabel: "Activity photographs",
  parentExampleCaption:
    "Illustration of a daily WhatsApp update. Not a real message or camp photo."
};

export function mergeHomepageContentSettings(raw: unknown): HomepageContentSettings {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_HOMEPAGE_CONTENT_SETTINGS,
      audienceGroups: [...DEFAULT_HOMEPAGE_CONTENT_SETTINGS.audienceGroups]
    };
  }

  const r = raw as Record<string, unknown>;
  const pickStr = (key: Exclude<keyof HomepageContentSettings, "audienceGroups">) =>
    typeof r[key] === "string" && (r[key] as string).trim()
      ? (r[key] as string).trim()
      : DEFAULT_HOMEPAGE_CONTENT_SETTINGS[key];

  const groups = Array.isArray(r.audienceGroups)
    ? r.audienceGroups
        .filter((g): g is string => typeof g === "string" && Boolean(g.trim()))
        .map((g) => g.trim())
    : [];

  return {
    programmesHeading: pickStr("programmesHeading"),
    illustrativeNote: pickStr("illustrativeNote"),
    audienceHeading: pickStr("audienceHeading"),
    audienceClosing: pickStr("audienceClosing"),
    audienceGroups:
      groups.length > 0 ? groups : [...DEFAULT_HOMEPAGE_CONTENT_SETTINGS.audienceGroups],
    safetyHeading: pickStr("safetyHeading"),
    parentHeading: pickStr("parentHeading"),
    parentReportLabel: pickStr("parentReportLabel"),
    parentEmergencyLabel: pickStr("parentEmergencyLabel"),
    parentExampleBadge: pickStr("parentExampleBadge"),
    parentChannelTitle: pickStr("parentChannelTitle"),
    parentPhotoLabel: pickStr("parentPhotoLabel"),
    parentExampleCaption: pickStr("parentExampleCaption")
  };
}
