export type AdminRole = "owner" | "editor";

export type AdminUserRow = {
  email: string;
  role: AdminRole;
  active: boolean;
};

export type AuthUserLike = {
  email?: string | null;
  email_confirmed_at?: string | null;
  identities?: Array<{ provider?: string }> | null;
} | null;

export type AdminAccessResult =
  | { allowed: true; email: string; role: AdminRole }
  | {
      allowed: false;
      reason:
        | "signed_out"
        | "email_unverified"
        | "google_required"
        | "not_allowlisted"
        | "inactive"
        | "forbidden_role";
    };

/**
 * Pure allowlist and role evaluator (shared by server guard and unit tests).
 * Always denies by default unless user is signed in with a verified email
 * (and Google identity when identities are supplied) present and active in
 * admin_users with sufficient role.
 */
export function evaluateAdminAccess(
  user: AuthUserLike,
  allowlistRow: AdminUserRow | null,
  requiredRole: AdminRole = "editor"
): AdminAccessResult {
  if (!user || !user.email) {
    return { allowed: false, reason: "signed_out" };
  }
  if (!user.email_confirmed_at) {
    return { allowed: false, reason: "email_unverified" };
  }
  if (
    Array.isArray(user.identities) &&
    !user.identities.some((identity) => identity.provider === "google")
  ) {
    return { allowed: false, reason: "google_required" };
  }
  const email = user.email.trim().toLowerCase();
  if (!allowlistRow || allowlistRow.email.trim().toLowerCase() !== email) {
    return { allowed: false, reason: "not_allowlisted" };
  }
  if (!allowlistRow.active) {
    return { allowed: false, reason: "inactive" };
  }
  if (requiredRole === "owner" && allowlistRow.role !== "owner") {
    return { allowed: false, reason: "forbidden_role" };
  }
  return { allowed: true, email, role: allowlistRow.role };
}
