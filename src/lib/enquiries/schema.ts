import { z } from "zod";

export function normalisePhone(value: string): string {
  const compact = value.replace(/[\s-]/g, "");
  const local = compact.startsWith("+91") ? compact.slice(3) : compact;
  if (!/^[6-9]\d{9}$/.test(local)) throw new Error("Invalid Indian mobile");
  return "+91" + local;
}
const optionalBoundedText = (max: number) => z.string().trim().max(max).optional();
export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().transform((value, ctx) => {
    try { return normalisePhone(value); }
    catch { ctx.addIssue({ code: "custom" }); return z.NEVER; }
  }),
  enquirerType: z.enum(["parent", "school", "college-student", "other"]),
  ageGroup: z.enum(["6-10", "11-13", "14-17", "college", "school-group"]),
  programmeId: optionalBoundedText(80),
  destinationId: optionalBoundedText(80),
  preferredMonth: optionalBoundedText(32),
  groupSize: z.number().int().min(1).max(1000).optional(),
  message: z.string().trim().max(500).optional(),
  consent: z.literal(true)
});
export type Enquiry = z.output<typeof enquirySchema>;

