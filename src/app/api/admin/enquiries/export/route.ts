import { NextResponse } from "next/server";
import { checkAdminSession } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Prevents CSV formula injection when opened in Excel / Google Sheets. */
function csvCell(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const session = await checkAdminSession("editor");
  if (!session.allowed) {
    return NextResponse.json({ error: "unauthorized" }, { status: session.reason === "signed_out" ? 401 : 403 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const statusFilter = new URL(request.url).searchParams.get("status") ?? "all";
  let query = supabase
    .from("enquiries")
    .select("created_at, status, name, phone, enquirer_type, age_group, programme_id, destination_id, preferred_month, group_size, message, notes")
    .order("created_at", { ascending: false })
    .limit(5000);

  if (["new", "contacted", "closed", "archived"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }

  const headers = [
    "created_at", "status", "name", "phone", "enquirer_type", "age_group",
    "programme_id", "destination_id", "preferred_month", "group_size", "message", "notes"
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
      "Content-Disposition": `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
