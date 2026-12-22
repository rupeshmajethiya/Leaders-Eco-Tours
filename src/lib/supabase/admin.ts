import { createClient } from "@supabase/supabase-js";
import { getSupabaseServiceEnv } from "./env";

/**
 * Server-only Supabase client using the service-role key.
 * Bypasses RLS — only use in trusted server handlers after explicit auth checks.
 */
export function createSupabaseAdminClient() {
  const env = getSupabaseServiceEnv();
  if (!env) return null;
  return createClient(env.url, env.serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}
