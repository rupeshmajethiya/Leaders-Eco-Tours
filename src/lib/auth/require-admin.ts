import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  evaluateAdminAccess,
  type AdminAccessResult,
  type AdminRole,
  type AdminUserRow
} from "./admin-guard";

/**
 * Verifies the signed-in user against Supabase Auth and public.admin_users.
 * Never trusts client-sent roles or emails.
 */
export async function checkAdminSession(
  requiredRole: AdminRole = "editor"
): Promise<AdminAccessResult | { allowed: false; reason: "not_configured" }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { allowed: false, reason: "not_configured" };

  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user || !user.email) {
    return { allowed: false, reason: "signed_out" };
  }

  const email = user.email.trim().toLowerCase();
  const { data: row } = await supabase
    .from("admin_users")
    .select("email, role, active")
    .eq("email", email)
    .maybeSingle<AdminUserRow>();

  return evaluateAdminAccess(
    {
      email: user.email,
      email_confirmed_at: user.email_confirmed_at ?? null,
      identities: user.identities ?? []
    },
    row ?? null,
    requiredRole
  );
}

/**
 * Guard for Server Components inside /admin.
 * Redirects unauthenticated or unauthorised users to /admin/login.
 */
export async function requireAdmin(requiredRole: AdminRole = "editor") {
  const result = await checkAdminSession(requiredRole);
  if (!result.allowed) {
    const query =
      result.reason === "signed_out" ? "" : `?error=${encodeURIComponent(result.reason)}`;
    redirect(`/admin/login${query}`);
  }
  return result;
}
