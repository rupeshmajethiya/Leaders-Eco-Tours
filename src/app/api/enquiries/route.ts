import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { enquirySchema } from "@/lib/enquiries/schema";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { sendAlertEmail } from "@/lib/email/resend";
import { recordAnalyticsEvent } from "@/lib/analytics/track";

function getClientIpHash(request: Request): { ip: string; key: string } {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip =
    request.headers.get("cf-connecting-ip")?.trim() ||
    forwarded.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  // Store only an in-memory hash as the rate-limit bucket key (never log or persist raw IP).
  const key = "enquiry:" + createHash("sha256").update(ip).digest("hex").slice(0, 16);
  return { ip, key };
}

export async function POST(request: Request) {
  const { ip, key } = getClientIpHash(request);
  const rate = checkRateLimit(key, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let raw: Record<string, unknown>;
  try {
    raw = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "validation", fields: { general: "invalid" } }, { status: 400 });
  }

  // Honeypot trap: pretend success quietly so bots do not probe further.
  if (typeof raw?.website === "string" && raw.website.trim().length > 0) {
    return NextResponse.json({ id: "accepted" }, { status: 201 });
  }

  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fields = Object.fromEntries(
      parsed.error.issues.map((issue) => [String(issue.path[0] ?? "general"), "invalid"])
    );
    return NextResponse.json({ error: "validation", fields }, { status: 400 });
  }

  const turnstileToken = typeof raw?.turnstileToken === "string" ? raw.turnstileToken : undefined;
  const turnstile = await verifyTurnstileToken(turnstileToken, ip === "unknown" ? undefined : ip);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: "validation", fields: { turnstile: "invalid" } },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const data = parsed.data;
  const { data: inserted, error } = await supabase
    .from("enquiries")
    .insert({
      name: data.name,
      phone: data.phone,
      enquirer_type: data.enquirerType,
      age_group: data.ageGroup,
      programme_id: data.programmeId ?? null,
      destination_id: data.destinationId ?? null,
      preferred_month: data.preferredMonth ?? null,
      group_size: data.groupSize ?? null,
      message: data.message ?? "",
      consent: true,
      status: "new"
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  await recordAnalyticsEvent({
    eventType: "enquiry_sent",
    path: "/",
    destinationSlug: data.destinationId && data.destinationId !== "not-sure" ? data.destinationId : undefined
  });

  // Best-effort email alert; failure never loses the saved enquiry.
  await sendAlertEmail({
    subject: `New enquiry: ${data.name} (${data.enquirerType})`,
    text: [
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Enquirer: ${data.enquirerType}`,
      `Age group: ${data.ageGroup}`,
      data.programmeId ? `Programme: ${data.programmeId}` : "",
      data.destinationId ? `Destination: ${data.destinationId}` : "",
      data.preferredMonth ? `Preferred month: ${data.preferredMonth}` : "",
      data.groupSize ? `Group size: ${data.groupSize}` : "",
      data.message ? `\nMessage:\n${data.message}` : ""
    ]
      .filter(Boolean)
      .join("\n")
  });

  return NextResponse.json({ id: inserted.id as string }, { status: 201 });
}
