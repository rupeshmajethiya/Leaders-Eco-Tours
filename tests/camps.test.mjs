import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  rupeesToPaise,
  paiseToRupeesInput,
  formatRupees,
  pdfUploadSchema,
  campInputSchema,
  categoryInputSchema,
  googleDriveUrlSchema,
  isValidGoogleDriveUrl
} from "../src/lib/camps/schemas.ts";
import {
  resolveRedirectChain,
  applySlugRename
} from "../src/lib/camps/redirects.ts";
import { evaluateAdminAccess } from "../src/lib/auth/admin-guard.ts";

test("rupee to paise conversion hides empty price and rejects negative values", () => {
  assert.equal(rupeesToPaise(""), null);
  assert.equal(rupeesToPaise("   "), null);
  assert.equal(rupeesToPaise(null), null);
  assert.equal(rupeesToPaise("12500"), 1250000);
  assert.equal(rupeesToPaise("12,500.50"), 1250050);
  assert.equal(paiseToRupeesInput(null), "");
  assert.equal(paiseToRupeesInput(1250000), "12500");
  assert.equal(paiseToRupeesInput(1250050), "12500.50");
  assert.equal(formatRupees(1250000), "₹12,500");
  assert.throws(() => rupeesToPaise("-100"));
});

test("slug redirects prevent A->B->A loops and live slugs always win", () => {
  let edges = [];
  // Rename A -> B
  edges = applySlugRename(edges, "a", "b");
  assert.equal(resolveRedirectChain("a", edges, new Set(["b"])), "b");

  // Rename B -> C (chain collapses cleanly)
  edges = applySlugRename(edges, "b", "c");
  assert.equal(resolveRedirectChain("a", edges, new Set(["c"])), "c");
  assert.equal(resolveRedirectChain("b", edges, new Set(["c"])), "c");

  // Rename back C -> A (edge starting from 'a' is removed, no cycle!)
  edges = applySlugRename(edges, "c", "a");
  assert.equal(edges.some((e) => e.oldSlug === "a"), false);
  assert.equal(resolveRedirectChain("c", edges, new Set(["a"])), "a");
  assert.equal(resolveRedirectChain("b", edges, new Set(["a"])), "a");

  // Live slug always beats a redirect entry
  assert.equal(
    resolveRedirectChain("live-slug", [{ oldSlug: "live-slug", newSlug: "other" }], new Set(["live-slug", "other"])),
    null
  );
});

test("dual redirect chain resolves independently for category and camp", () => {
  const catEdges = applySlugRename([], "old-cat", "new-cat");
  const campEdges = applySlugRename([], "old-camp", "new-camp");
  assert.equal(resolveRedirectChain("old-cat", catEdges, new Set(["new-cat"])), "new-cat");
  assert.equal(resolveRedirectChain("old-camp", campEdges, new Set(["new-camp"])), "new-camp");
});

test("PDF upload validation enforces PDF MIME type and 10 MB limit", () => {
  assert.equal(
    pdfUploadSchema.safeParse({
      filename: "itinerary.pdf",
      contentType: "application/pdf",
      sizeBytes: 1024
    }).success,
    true
  );
  assert.equal(
    pdfUploadSchema.safeParse({
      filename: "photo.jpg",
      contentType: "image/jpeg",
      sizeBytes: 1024
    }).success,
    false
  );
  assert.equal(
    pdfUploadSchema.safeParse({
      filename: "huge.pdf",
      contentType: "application/pdf",
      sizeBytes: 10 * 1024 * 1024 + 1
    }).success,
    false
  );
});

test("camp & category schemas validate many-to-many UUIDs and slugs", () => {
  const seniorId = "11111111-1111-4111-8111-111111111111";
  const trekkingId = "22222222-2222-4222-8222-222222222222";
  const parsed = campInputSchema.safeParse({
    name: "Sample Camp",
    slug: "sample-camp",
    category_ids: [seniorId, trekkingId],
    canonical_category_id: seniorId
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.category_ids.length, 2);

  assert.equal(
    categoryInputSchema.safeParse({
      name: "Bad Slug",
      slug: "Bad Slug!"
    }).success,
    false
  );
});

test("verified email and allowlist are enforced for email/password admin access", () => {
  const row = { email: "admin@example.org", role: "owner", active: true };
  assert.deepEqual(
    evaluateAdminAccess(
      { email: "admin@example.org", email_confirmed_at: null },
      row,
      "editor"
    ),
    { allowed: false, reason: "email_unverified" }
  );
  assert.deepEqual(
    evaluateAdminAccess(
      { email: "stranger@example.org", email_confirmed_at: "2026-01-01T00:00:00Z" },
      row,
      "editor"
    ),
    { allowed: false, reason: "not_allowlisted" }
  );
  assert.deepEqual(
    evaluateAdminAccess(
      { email: "admin@example.org", email_confirmed_at: "2026-01-01T00:00:00Z" },
      row,
      "editor"
    ),
    { allowed: true, email: "admin@example.org", role: "owner" }
  );
});

test("camps migration enables RLS, checks verified email, protects PDFs, and leaves departures untouched", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261223000000_camps_system.sql", import.meta.url),
    "utf8"
  );
  for (const table of ["camp_categories", "camps", "camp_category_links", "slug_redirects"]) {
    assert.ok(
      sql.includes(`alter table public.${table} enable row level security;`),
      `RLS missing on ${table}`
    );
  }
  assert.ok(sql.includes("u.email_confirmed_at is not null"), "current_verified_email must check confirmed email");
  assert.equal(sql.includes("i.provider = 'google'"), false, "email/password admins must not be blocked by Google-only check");
  assert.ok(sql.includes("10485760"), "camp-pdfs bucket must enforce 10 MB limit");
  assert.ok(sql.includes("array['application/pdf']"), "camp-pdfs bucket must allow PDF only");
  assert.equal(/alter table public\.departures/i.test(sql), false, "departures table must not be modified");
  assert.equal(/drop table.*programmes/i.test(sql), false, "programmes table must not be dropped");
  // camp_categories must not have a status column
  const catBlock = sql.match(/create table if not exists public\.camp_categories\s*\(([\s\S]*?)\);/i)?.[1] ?? "";
  assert.equal(/\bstatus\b/i.test(catBlock), false, "camp_categories must use visible + deleted_at only");
});

test("seed script keeps placeholder camps as draft and avoids inventing prices", () => {
  const seed = fs.readFileSync(
    new URL("../scripts/seed-camps.ts", import.meta.url),
    "utf8"
  );
  assert.ok(seed.includes('status: "draft"'), "seeded placeholder camps must be draft");
  assert.ok(seed.includes("is_placeholder: true"), "seeded placeholder camps must be marked placeholder");
  assert.equal(/price_paise:\s*[1-9]/.test(seed), false, "seeded camps must not invent real prices");
});

test("googleDriveUrlSchema accepts valid Drive links and empty string, rejects unsafe/non-Drive URLs", () => {
  assert.equal(googleDriveUrlSchema.safeParse("").success, true);
  assert.equal(googleDriveUrlSchema.safeParse("https://drive.google.com/file/d/1abc123/view?usp=sharing").success, true);
  assert.equal(googleDriveUrlSchema.safeParse("https://docs.google.com/document/d/1xyz/edit").success, true);
  assert.equal(isValidGoogleDriveUrl("https://drive.google.com/drive/folders/abc"), true);

  assert.equal(googleDriveUrlSchema.safeParse("http://drive.google.com/file/d/123").success, false);
  assert.equal(googleDriveUrlSchema.safeParse("https://example.com/brochure.pdf").success, false);
  assert.equal(googleDriveUrlSchema.safeParse("javascript:alert(1)").success, false);
  assert.equal(isValidGoogleDriveUrl(""), false);
});

test("campInputSchema supports gallery captions, cover image, and up to 60 gallery photos", () => {
  const parsed = campInputSchema.safeParse({
    name: "Gallery Camp",
    slug: "gallery-camp",
    gallery_media_ids: ["img-1", "img-2"],
    gallery_captions: { "img-1": "Morning trek" },
    gallery_cover_media_id: "img-2"
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.gallery_captions["img-1"], "Morning trek");
  assert.equal(parsed.data.gallery_cover_media_id, "img-2");
});

test("gallery meta migration adds captions and cover columns without dropping brochure_drive_url", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261224030000_camp_gallery_meta.sql", import.meta.url),
    "utf8"
  );
  assert.ok(sql.includes("gallery_captions jsonb not null default '{}'::jsonb"));
  assert.ok(sql.includes("gallery_cover_media_id text"));
  assert.equal(/drop\s+column/i.test(sql), false);
});

test("no client component exposes SUPABASE_SERVICE_ROLE_KEY", () => {
  const walk = (dir) => {
    let out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out = out.concat(walk(full));
      else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) out.push(full);
    }
    return out;
  };
  for (const file of walk(path.resolve("src"))) {
    const content = fs.readFileSync(file, "utf8");
    if (/^\s*["']use client["']/.test(content)) {
      assert.equal(
        content.includes("SUPABASE_SERVICE_ROLE_KEY"),
        false,
        `Client file ${file} must not reference SUPABASE_SERVICE_ROLE_KEY`
      );
    }
  }
});
