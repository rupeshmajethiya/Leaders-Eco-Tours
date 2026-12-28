import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  VOLUNTEER_STATUSES,
  volunteerApplicationSchema,
  volunteerUpdateSchema
} from "../src/lib/volunteers/schema.ts";
import { DEFAULT_NAVIGATION_ITEMS, navigationItemsSchema } from "../src/lib/content/navigation.ts";

const baseValid = {
  fullName: "Aarav Kulkarni",
  age: 19,
  phone: "9876543210",
  email: "aarav@example.com",
  city: "Mumbai",
  experience: "Helped at a college nature club.",
  areasOfInterest: ["Summer camps", "Nature and wildlife programmes"],
  motivation: "I love working outdoors and supporting group learning.",
  privacyConsent: true
};

test("rejects applicants younger than 16", () => {
  const res = volunteerApplicationSchema.safeParse({ ...baseValid, age: 15 });
  assert.equal(res.success, false);
  assert.equal(res.error.issues[0].path[0], "age");
});

test("requires guardian details and separate consent for ages 16-17", () => {
  const missingGuardian = volunteerApplicationSchema.safeParse({
    ...baseValid,
    age: 17,
    privacyConsent: true,
    guardianConsent: false,
    guardianName: "",
    guardianRelationship: "",
    guardianPhone: ""
  });
  assert.equal(missingGuardian.success, false);
  const paths = new Set(missingGuardian.error.issues.map((i) => String(i.path[0])));
  assert.ok(paths.has("guardianConsent"));
  assert.ok(paths.has("guardianName"));
  assert.ok(paths.has("guardianRelationship"));
  assert.ok(paths.has("guardianPhone"));

  const validMinor = volunteerApplicationSchema.safeParse({
    ...baseValid,
    age: 16,
    privacyConsent: true,
    guardianConsent: true,
    guardianName: "Meera Kulkarni",
    guardianRelationship: "Mother",
    guardianPhone: "9123456789"
  });
  assert.equal(validMinor.success, true);
  assert.equal(validMinor.data.guardianConsent, true);
  assert.equal(validMinor.data.guardianPhone, "+919123456789");
});

test("privacy consent is never a substitute for guardian consent and is always mandatory", () => {
  const noPrivacy = volunteerApplicationSchema.safeParse({
    ...baseValid,
    age: 16,
    privacyConsent: false,
    guardianConsent: true,
    guardianName: "Meera Kulkarni",
    guardianRelationship: "Mother",
    guardianPhone: "9123456789"
  });
  assert.equal(noPrivacy.success, false);
  assert.ok(noPrivacy.error.issues.some((i) => String(i.path[0]) === "privacyConsent"));
});

test("accepts 18+ applicants without guardian consent and clears guardian fields", () => {
  const res = volunteerApplicationSchema.safeParse({
    ...baseValid,
    age: 18,
    guardianConsent: true,
    guardianName: "Should Clear",
    guardianRelationship: "Parent",
    guardianPhone: "9123456789"
  });
  assert.equal(res.success, true);
  assert.equal(res.data.guardianConsent, false);
  assert.equal(res.data.guardianName, "");
  assert.equal(res.data.guardianPhone, "");
});

test("validates volunteer admin statuses", () => {
  assert.deepEqual([...VOLUNTEER_STATUSES], ["new", "reviewed", "shortlisted", "rejected"]);
  const ok = volunteerUpdateSchema.safeParse({
    id: "11111111-1111-4111-8111-111111111111",
    status: "shortlisted",
    notes: "Good outdoor experience."
  });
  assert.equal(ok.success, true);
  const bad = volunteerUpdateSchema.safeParse({
    id: "11111111-1111-4111-8111-111111111111",
    status: "approved"
  });
  assert.equal(bad.success, false);
});

test("volunteer migration enables RLS, blocks anon, and enforces under-18 guardian constraint", () => {
  const sql = fs.readFileSync(
    "supabase/migrations/20261229000000_volunteer_applications.sql",
    "utf8"
  );
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all on table public\.volunteer_applications from anon;/i);
  assert.match(sql, /revoke all on table public\.volunteer_applications from authenticated;/i);
  assert.match(sql, /revoke all on table public\.volunteer_applications from service_role;/i);
  assert.match(sql, /grant select, insert on table public\.volunteer_applications to service_role;/i);
  assert.match(sql, /grant select, update on table public\.volunteer_applications to authenticated;/i);
  assert.doesNotMatch(sql, /grant .* to anon;/i);
  assert.ok(
    sql.indexOf("revoke all on table public.volunteer_applications from service_role;") <
      sql.indexOf("grant select, insert on table public.volunteer_applications to service_role;"),
    "service_role REVOKE ALL must appear before GRANT SELECT, INSERT"
  );
  assert.match(sql, /public\.is_admin\(\)/i);
  assert.match(sql, /check \(age between 16 and 99\)/i);
  assert.match(sql, /privacy_consent boolean not null default false check \(privacy_consent = true\)/i);
  assert.match(sql, /privacy_consent_at timestamptz not null,/i);
  assert.match(sql, /privacy_consent_version text not null/i);
  assert.doesNotMatch(sql, /privacy_consent_at timestamptz not null default/i);
  assert.doesNotMatch(sql, /privacy_consent_version text not null default/i);
  assert.match(sql, /guardian_consent_at timestamptz/i);
  assert.match(sql, /guardian_consent_version text/i);
  assert.match(sql, /volunteer_guardian_required_under_18/i);
  assert.match(sql, /volunteer_guardian_not_applicable_adult/i);
});

test("consent audit timestamps and versions are assigned server-side only", () => {
  const api = fs.readFileSync("src/app/api/volunteers/route.ts", "utf8");
  assert.match(api, /privacy_consent_at:\s*consentTimestamp/);
  assert.match(api, /privacy_consent_version:\s*PRIVACY_CONSENT_VERSION/);
  assert.match(api, /guardian_consent_at:\s*isMinor && d\.guardianConsent \? consentTimestamp : null/);
  assert.match(api, /guardian_consent_version:\s*isMinor && d\.guardianConsent \? GUARDIAN_CONSENT_VERSION : null/);
});

test("default navigation has the exact 7 items with Volunteer separate from Special Programmes", () => {
  assert.equal(DEFAULT_NAVIGATION_ITEMS.length, 7);
  assert.deepEqual(
    DEFAULT_NAVIGATION_ITEMS.map((i) => i.label),
    [
      "Home",
      "Summer Camps 2027",
      "Special Programmes",
      "Volunteer with Us",
      "About Us",
      "Contact",
      "Enquire Now"
    ]
  );
  const special = DEFAULT_NAVIGATION_ITEMS[2];
  assert.equal(special.children?.length, 3);
  assert.deepEqual(
    special.children?.map((c) => c.label),
    [
      "School Trips & Educational Tours",
      "Corporate Programmes",
      "Leadership & Team Building Programmes"
    ]
  );
  assert.equal(navigationItemsSchema.safeParse(DEFAULT_NAVIGATION_ITEMS).success, true);
});

test("page blocks support reusable cards block and reserve volunteer-with-us slug", () => {
  const src = fs.readFileSync("src/lib/admin/page-blocks.ts", "utf8");
  assert.match(src, /"volunteer-with-us"/);
  assert.match(src, /type:\s*z\.literal\("cards"\)/);
  assert.match(src, /columns:\s*z\.enum\(\["2",\s*"3"\]\)/);
});
