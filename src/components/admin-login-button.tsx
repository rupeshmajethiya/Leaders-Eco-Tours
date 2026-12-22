"use client";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminLoginButton({
  label,
  loadingLabel,
  errorLabel
}: {
  label: string;
  loadingLabel: string;
  errorLabel: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignIn() {
    setLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });
      if (oauthError) {
        setError(errorLabel);
        setLoading(false);
      }
    } catch {
      setError(errorLabel);
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-action">
      <button
        type="button"
        className="button admin-google-btn"
        onClick={handleSignIn}
        disabled={loading}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.44-1.66 4.22-5.51 4.22-3.32 0-6.02-2.75-6.02-6.15s2.7-6.15 6.02-6.15c1.89 0 3.16.81 3.88 1.5l2.64-2.55C17.01 3.12 14.81 2.2 12.17 2.2 6.84 2.2 2.5 6.53 2.5 11.9s4.34 9.7 9.67 9.7c5.58 0 9.28-3.92 9.28-9.44 0-.63-.07-1.11-.1-1.06z"
          />
        </svg>
        <span>{loading ? loadingLabel : label}</span>
      </button>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
