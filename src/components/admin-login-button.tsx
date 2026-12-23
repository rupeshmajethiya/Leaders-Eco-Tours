"use client";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminLoginForm({
  googleLabel,
  loadingLabel,
  errorLabel
}: {
  googleLabel: string;
  loadingLabel: string;
  errorLabel: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleSignIn() {
    setLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/admin`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" }
        }
      });
      if (oauthError) {
        setError(errorLabel);
        setLoading(false);
      }
    } catch (signInError) {
      console.error("Google sign-in failed.", signInError);
      setError(errorLabel);
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-form">
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="button admin-login-submit"
        onClick={handleGoogleSignIn}
        disabled={loading}
      >
        {loading ? loadingLabel : googleLabel}
      </button>
    </div>
  );
}
