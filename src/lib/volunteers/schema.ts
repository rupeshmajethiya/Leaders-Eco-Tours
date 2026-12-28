import { z } from "zod";

function normalisePhone(value: string): string {
  const compact = value.replace(/[\s-]/g, "");
  const local = compact.startsWith("+91") ? compact.slice(3) : compact;
  if (!/^[6-9]\d{9}$/.test(local)) throw new Error("Invalid Indian mobile");
  return "+91" + local;
}

export const VOLUNTEER_INTEREST_OPTIONS = [
  "Summer camps",
  "School trips",
  "Adventure activities",
  "Nature and wildlife programmes",
  "Educational and leadership programmes"
] as const;

export const VOLUNTEER_STATUSES = [
  "new",
  "reviewed",
  "shortlisted",
  "rejected"
] as const;

export type VolunteerStatus = (typeof VOLUNTEER_STATUSES)[number];

export const VOLUNTEER_STATUS_LABELS: Record<VolunteerStatus, string> = {
  new: "New",
  reviewed: "Reviewed",
  shortlisted: "Shortlisted",
  rejected: "Rejected"
};

export const VOLUNTEER_MIN_AGE = 16;
export const VOLUNTEER_ADULT_AGE = 18;

export const PRIVACY_CONSENT_VERSION = "2026-12-v1";
export const PRIVACY_CONSENT_TEXT =
  "I consent to Leaders Eco Tours collecting and using the information submitted in this form to review my volunteer application and communicate with me regarding volunteering opportunities.";

export const GUARDIAN_CONSENT_VERSION = "2026-12-v1";
export const GUARDIAN_CONSENT_TEXT =
  "I confirm that I am the parent or legal guardian of the applicant and I give permission for them to submit this volunteer application and be contacted by Leaders Eco Tours.";

const phoneTransform = z.string().transform((value, ctx) => {
  try {
    return normalisePhone(value);
  } catch {
    ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number." });
    return z.NEVER;
  }
});

export const volunteerApplicationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(120),
    age: z.coerce
      .number()
      .int("Enter a whole number for age.")
      .min(VOLUNTEER_MIN_AGE, `Applicants must be at least ${VOLUNTEER_MIN_AGE} years old.`)
      .max(99, "Enter a valid age."),
    phone: phoneTransform,
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
    city: z.string().trim().min(2, "Enter your city or location.").max(120),
    experience: z.string().trim().max(3000).default(""),
    areasOfInterest: z
      .array(z.string().trim().min(1).max(120))
      .min(1, "Select at least one area of interest.")
      .max(10),
    motivation: z
      .string()
      .trim()
      .min(10, "Please share a short note on why you would like to volunteer (at least 10 characters).")
      .max(3000),
    privacyConsent: z.literal(true, {
      error: "Please accept the privacy consent to submit your application."
    }),
    guardianConsent: z.boolean().default(false),
    guardianName: z.string().trim().max(120).default(""),
    guardianRelationship: z.string().trim().max(80).default(""),
    guardianPhone: z.string().trim().max(20).default("")
  })
  .superRefine((data, ctx) => {
    if (data.age < VOLUNTEER_ADULT_AGE) {
      if (!data.guardianConsent) {
        ctx.addIssue({
          code: "custom",
          path: ["guardianConsent"],
          message: "Parental or guardian consent is mandatory for applicants aged 16–17."
        });
      }
      if (data.guardianName.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["guardianName"],
          message: "Enter your parent or guardian's full name."
        });
      }
      if (data.guardianRelationship.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["guardianRelationship"],
          message: "Enter your relationship to the parent or guardian."
        });
      }
      try {
        normalisePhone(data.guardianPhone);
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["guardianPhone"],
          message: "Enter a valid 10-digit Indian mobile number for your parent or guardian."
        });
      }
    }
  })
  .transform((data) => {
    if (data.age >= VOLUNTEER_ADULT_AGE) {
      return {
        ...data,
        guardianConsent: false,
        guardianName: "",
        guardianRelationship: "",
        guardianPhone: ""
      };
    }
    return {
      ...data,
      guardianPhone: normalisePhone(data.guardianPhone)
    };
  });

export type VolunteerApplicationInput = z.output<typeof volunteerApplicationSchema>;

export const volunteerUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(VOLUNTEER_STATUSES),
  notes: z.string().trim().max(2000).default("")
});

export type VolunteerUpdateInput = z.output<typeof volunteerUpdateSchema>;
