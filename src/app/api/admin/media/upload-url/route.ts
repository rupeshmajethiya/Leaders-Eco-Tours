import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { checkAdminSession } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { signedUploadSchema } from "@/lib/admin/schemas";

export async function POST(request: Request) {
  const session = await checkAdminSession("editor");
  if (!session.allowed) {
    return NextResponse.json({ error: "unauthorized" }, { status: session.reason === "signed_out" ? 401 : 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = signedUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid file." },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const safeBase = parsed.data.filename
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "photo";
  const ext =
    parsed.data.contentType === "image/webp"
      ? "webp"
      : parsed.data.contentType === "image/png"
      ? "png"
      : "jpg";
  const mediaId = `${safeBase}-${randomUUID()}`;
  const path = `uploads/${mediaId}.${ext}`;

  const { data, error } = await admin.storage
    .from("camp-media")
    .createSignedUploadUrl(path);

  if (error || !data) {
    return NextResponse.json({ error: "upload_url_failed" }, { status: 500 });
  }

  return NextResponse.json({
    id: mediaId,
    path,
    token: data.token,
    signedUrl: data.signedUrl
  });
}
