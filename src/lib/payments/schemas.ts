import { z } from "zod";
import { normalisePhone } from "../enquiries/schema.ts";
import { contentStatusSchema } from "../admin/schemas.ts";

export const participantSchema = z.object({
  name: z.string().trim().min(2, "Enter participant name.").max(80),
  age: z.number().int().min(1, "Enter valid age.").max(120)
});

/**
 * Public booking input schema.
 * Intentionally contains NO price/amount field (strictly stripped & computed on server).
 */
export const createBookingOrderSchema = z
  .object({
    departureId: z.string().uuid("Invalid departure."),
    payerName: z.string().trim().min(2, "Enter payer name.").max(80),
    payerPhone: z.string().transform((v, ctx) => {
      try {
        return normalisePhone(v);
      } catch {
        ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number." });
        return z.NEVER;
      }
    }),
    payerEmail: z.string().trim().email("Enter a valid email address.").max(160).or(z.literal("")).default(""),
    seatCount: z.number().int().min(1).max(20),
    participants: z.array(participantSchema).min(1).max(20),
    parentalConsent: z.boolean().default(false)
  })
  .superRefine((data, ctx) => {
    if (data.participants.length !== data.seatCount) {
      ctx.addIssue({
        code: "custom",
        path: ["participants"],
        message: "Provide name and age for every seat booked."
      });
    }
    const hasMinor = data.participants.some((p) => p.age < 18);
    if (hasMinor && !data.parentalConsent) {
      ctx.addIssue({
        code: "custom",
        path: ["parentalConsent"],
        message: "Parental consent is required for participants under 18."
      });
    }
  });

export const verifyCheckoutSchema = z.object({
  bookingId: z.string().uuid(),
  razorpay_order_id: z.string().trim().min(1).max(120),
  razorpay_payment_id: z.string().trim().min(1).max(120),
  razorpay_signature: z.string().trim().min(1).max(256)
});

export const departureAdminSchema = z
  .object({
    id: z.string().uuid().optional(),
    camp_id: z.string().uuid("Select a valid camp.").nullable().optional(),
    destination_id: z.string().trim().max(80).nullable().optional(),
    programme_id: z.string().trim().max(80).nullable().optional(),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date."),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date."),
    price_rupees: z.number().finite().min(0, "Price cannot be negative.").max(5_000_000),
    capacity: z.number().int().min(1).max(5000),
    age_group: z.string().trim().max(80).default(""),
    booking_open: z.boolean().default(false),
    status: contentStatusSchema.default("draft")
  })
  .refine((d) => Boolean(d.camp_id || d.destination_id), {
    message: "Select a camp (or legacy destination) for this departure.",
    path: ["camp_id"]
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date must be on or after start date.",
    path: ["end_date"]
  });
