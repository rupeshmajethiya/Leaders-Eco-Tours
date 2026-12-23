import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { checkAdminSession } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { pdfUploadSchema } from "@/lib/camps/schemas";

export async function POST(request: Request) {
  const session = await checkAdminSession("editor");
  if (!session.allowed) {
    return NextResponse.json(
      { error: "unauthorized", message: "Sign in as an admin to upload PDFs." },
      { status: session.reason === "signed_out" ? 401 : 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = pdfUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", message: parsed.error.issues[0]?.message ?? "Only PDF files up to 10 MB are allowed." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const safeBase =
    parsed.data.filename
      .toLowerCase()
      .replace(/\.pdf$/i, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "itinerary";

  const path = `itineraries/${safeBase}-${randomUUID()}.pdf`;

  const { data, error } = await admin.storage
    .from("camp-pdfs")
    .createSignedUploadUrl(path);

  if (error || !data) {
    return NextResponse.json(
      { error: "upload_url_failed", message: error?.message ?? "Could not prepare PDF upload." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    path,
    token: data.token,
    filename: parsed.data.filename.endsWith(".pdf")
      ? parsed.data.filename
      : `${parsed.data.filename}.pdf`
  });
}
