"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminLoginForm({
  emailLabel,
  passwordLabel,
  submitLabel,
  loadingLabel,
  errorLabel
}: {
  emailLabel: string;
  passwordLabel: string;
  submitLabel: string;
  loadingLabel: string;
  errorLabel: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const formData = new FormData(event.currentTarget);
      const email = String(formData.get("email") ?? "").trim();
      const password = String(formData.get("password") ?? "");
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (signInError) {
        setError(errorLabel);
        setLoading(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (signInError) {
      console.error("Admin password sign-in failed.", signInError);
      setError(errorLabel);
      setLoading(false);
    }
  }

  return (
    <form className="admin-login-form" onSubmit={handleSubmit}>
      <label>
        {emailLabel}
        <input
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          required
        />
      </label>
      <label>
        {passwordLabel}
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="button admin-login-submit"
        disabled={loading}
      >
        {loading ? loadingLabel : submitLabel}
      </button>
    </form>
  );
}
