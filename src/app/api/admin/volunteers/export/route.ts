import { NextResponse } from "next/server";
import { checkAdminSession } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { VOLUNTEER_STATUSES } from "@/lib/volunteers/schema";

/** Prevents CSV formula injection when opened in Excel / Google Sheets. */
function csvCell(value: unknown): string {
  let str = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const session = await checkAdminSession("editor");
  if (!session.allowed) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: session.reason === "signed_out" ? 401 : 403 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const statusFilter = new URL(request.url).searchParams.get("status") ?? "all";
  let query = supabase
    .from("volunteer_applications")
    .select(
      "created_at, status, full_name, age, phone, email, city, areas_of_interest, experience, motivation, privacy_consent, privacy_consent_at, privacy_consent_version, guardian_consent, guardian_consent_at, guardian_consent_version, guardian_name, guardian_relationship, guardian_phone, notes"
    )
    .order("created_at", { ascending: false })
    .limit(5000);

  if ((VOLUNTEER_STATUSES as readonly string[]).includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const headers = [
    "created_at",
    "status",
    "full_name",
    "age",
    "phone",
    "email",
    "city",
    "areas_of_interest",
    "experience",
    "motivation",
    "privacy_consent",
    "privacy_consent_at",
    "privacy_consent_version",
    "guardian_consent",
    "guardian_consent_at",
    "guardian_consent_version",
    "guardian_name",
    "guardian_relationship",
    "guardian_phone",
    "notes"
  ];
  const lines = [
    headers.join(","),
    ...(data ?? []).map((row) =>
      headers.map((h) => csvCell((row as Record<string, unknown>)[h])).join(",")
    )
  ];

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="volunteer-applications-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
