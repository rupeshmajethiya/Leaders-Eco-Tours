import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { evaluateAdminAccess, type AdminUserRow } from "@/lib/auth/admin-guard";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/admin/login?error=oauth_failed`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/admin/login?error=not_configured`);
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(`${origin}/admin/login?error=oauth_failed`);
  }

  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user || !user.email) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/admin/login?error=oauth_failed`);
  }

  const email = user.email.trim().toLowerCase();
  const { data: allowlistRow } = await supabase
    .from("admin_users")
    .select("email, role, active")
    .eq("email", email)
    .maybeSingle<AdminUserRow>();

  const access = evaluateAdminAccess(
    { email: user.email, email_confirmed_at: user.email_confirmed_at ?? null },
    allowlistRow ?? null,
    "editor"
  );

  if (!access.allowed) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      `${origin}/admin/login?error=${encodeURIComponent(access.reason)}`
    );
  }

  return NextResponse.redirect(`${origin}/admin`);
}
