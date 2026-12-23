import type { Metadata } from "next";
import Link from "next/link";
import { getAdminCopy } from "@/lib/content";
import { AdminLoginForm } from "@/components/admin-login-button";
import "../admin.css";

export const metadata: Metadata = {
  title: "Admin sign-in",
  robots: { index: false, follow: false }
};

export default async function AdminLoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ error }, copy] = await Promise.all([searchParams, getAdminCopy()]);
  const errorMessage =
    error && error in copy.login.errors
      ? copy.login.errors[error as keyof typeof copy.login.errors]
      : null;

  return (
    <main id="main" className="admin-login-page">
      <div className="admin-login-card">
        <p className="admin-brand-label">{copy.brandTitle}</p>
        <h1 className="admin-login-heading">{copy.login.heading}</h1>
        <p className="admin-login-subtitle">{copy.login.subtitle}</p>

        {errorMessage && (
          <p className="admin-error" role="alert">
            {errorMessage}
          </p>
        )}

        <AdminLoginForm
          emailLabel={copy.login.emailLabel}
          passwordLabel={copy.login.passwordLabel}
          submitLabel={copy.login.submitButton}
          loadingLabel={copy.login.loading}
          errorLabel={copy.login.errors.login_failed}
        />

        <Link href="/" className="admin-back-link">
          ← {copy.login.backHome}
        </Link>
      </div>
    </main>
  );
}
