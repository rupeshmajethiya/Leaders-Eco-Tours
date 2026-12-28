import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  GUARDIAN_CONSENT_VERSION,
  PRIVACY_CONSENT_VERSION,
  VOLUNTEER_ADULT_AGE,
  volunteerApplicationSchema
} from "@/lib/volunteers/schema";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

function getClientIpHash(request: Request): { ip: string; key: string } {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip =
    request.headers.get("cf-connecting-ip")?.trim() ||
    forwarded.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const key = "volunteer:" + createHash("sha256").update(ip).digest("hex").slice(0, 16);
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
    return NextResponse.json(
      { error: "validation", fields: { general: "Invalid request payload." } },
      { status: 400 }
    );
  }

  // Honeypot trap: pretend success quietly so bots do not probe further.
  if (typeof raw?.website === "string" && raw.website.trim().length > 0) {
    return NextResponse.json({ id: "accepted" }, { status: 201 });
  }

  const parsed = volunteerApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "general");
      if (!fields[field]) {
        fields[field] = issue.message;
      }
    }
    return NextResponse.json({ error: "validation", fields }, { status: 400 });
  }

  const turnstileToken =
    typeof raw?.turnstileToken === "string" ? raw.turnstileToken : undefined;
  const turnstile = await verifyTurnstileToken(
    turnstileToken,
    ip === "unknown" ? undefined : ip
  );
  if (!turnstile.ok) {
    return NextResponse.json(
      {
        error: "validation",
        fields: { turnstile: "Please complete the verification check and try again." }
      },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const d = parsed.data;
  const isMinor = d.age < VOLUNTEER_ADULT_AGE;
  // Consent timestamps and wording versions are strictly assigned server-side (never accepted from client).
  const consentTimestamp = new Date().toISOString();

  const { data: inserted, error } = await supabase
    .from("volunteer_applications")
    .insert({
      full_name: d.fullName,
      age: d.age,
      phone: d.phone,
      email: d.email,
      city: d.city,
      experience: d.experience,
      areas_of_interest: d.areasOfInterest,
      motivation: d.motivation,
      privacy_consent: true,
      privacy_consent_at: consentTimestamp,
      privacy_consent_version: PRIVACY_CONSENT_VERSION,
      guardian_consent: isMinor ? d.guardianConsent : false,
      guardian_consent_at: isMinor && d.guardianConsent ? consentTimestamp : null,
      guardian_consent_version: isMinor && d.guardianConsent ? GUARDIAN_CONSENT_VERSION : null,
      guardian_name: isMinor ? d.guardianName : "",
      guardian_relationship: isMinor ? d.guardianRelationship : "",
      guardian_phone: isMinor ? d.guardianPhone : "",
      status: "new"
    })
    .select("id")
    .single();

  if (error || !inserted) {
    console.error("Volunteer application insert failed:", {
      code: error?.code,
      message: error?.message
    });
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  // No external email notifications configured (per approval scope).
  return NextResponse.json({ id: inserted.id as string }, { status: 201 });
}
