import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { evaluateAdminAccess } from "../src/lib/auth/admin-guard.ts";

const ownerRow = { email: "owner@example.org", role: "owner", active: true };
const editorRow = { email: "editor@example.org", role: "editor", active: true };
const inactiveRow = { email: "old@example.org", role: "editor", active: false };
const verified = (email) => ({ email, email_confirmed_at: "2026-01-01T00:00:00Z" });

test("blocks signed-out users", () => {
  assert.deepEqual(evaluateAdminAccess(null, ownerRow, "editor"), {
    allowed: false,
    reason: "signed_out"
  });
  assert.deepEqual(evaluateAdminAccess({ email: "" }, ownerRow, "editor"), {
    allowed: false,
    reason: "signed_out"
  });
});

test("blocks unverified email addresses even when listed in admin_users", () => {
  assert.deepEqual(
    evaluateAdminAccess({ email: "owner@example.org", email_confirmed_at: null }, ownerRow, "editor"),
    { allowed: false, reason: "email_unverified" }
  );
});

test("blocks non-allowlisted emails", () => {
  assert.deepEqual(evaluateAdminAccess(verified("stranger@example.org"), null, "editor"), {
    allowed: false,
    reason: "not_allowlisted"
  });
  assert.deepEqual(evaluateAdminAccess(verified("stranger@example.org"), ownerRow, "editor"), {
    allowed: false,
    reason: "not_allowlisted"
  });
});

test("blocks inactive admin accounts", () => {
  assert.deepEqual(evaluateAdminAccess(verified("old@example.org"), inactiveRow, "editor"), {
    allowed: false,
    reason: "inactive"
  });
});

test("enforces role boundaries: editor blocked from owner routes", () => {
  assert.deepEqual(evaluateAdminAccess(verified("editor@example.org"), editorRow, "editor"), {
    allowed: true,
    email: "editor@example.org",
    role: "editor"
  });
  assert.deepEqual(evaluateAdminAccess(verified("editor@example.org"), editorRow, "owner"), {
    allowed: false,
    reason: "forbidden_role"
  });
  assert.deepEqual(evaluateAdminAccess(verified("OWNER@example.org"), ownerRow, "owner"), {
    allowed: true,
    email: "owner@example.org",
    role: "owner"
  });
});

test("migration enables RLS on every public table and protects sensitive tables", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261222000000_initial_schema.sql", import.meta.url),
    "utf8"
  );
  const expectedTables = [
    "admin_users",
    "audit_log",
    "site_settings",
    "media",
    "programmes",
    "destinations",
    "itineraries",
    "itinerary_days",
    "pages",
    "departures",
    "bookings",
    "participants",
    "payments",
    "webhook_events",
    "enquiries",
    "analytics_events"
  ];
  for (const table of expectedTables) {
    assert.ok(
      sql.includes(`alter table public.${table} enable row level security;`),
      `RLS not enabled on public.${table}`
    );
  }
  // Ensure webhook_events has zero client/anon policies
  assert.equal(/create policy .* on public\.webhook_events/i.test(sql), false);
  // Ensure enquiries & bookings do not have public select policies
  assert.equal(/create policy .*_public_read on public\.(enquiries|bookings|participants|payments|admin_users|audit_log|analytics_events)/i.test(sql), false);
});
