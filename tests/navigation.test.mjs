import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DEFAULT_NAVIGATION_LABELS,
  mergeNavigationLabels,
  navigationLabelsSchema
} from "../src/lib/content/navigation.ts";

test("default navigation labels match existing site menu", () => {
  assert.deepEqual(DEFAULT_NAVIGATION_LABELS, {
    programs: "Programs",
    destinations: "Destinations",
    safety: "Safety",
    contact: "Contact",
    enquire: "Enquire now"
  });
});

test("mergeNavigationLabels preserves defaults and respects legacy camp navLabel", () => {
  assert.deepEqual(mergeNavigationLabels(null), DEFAULT_NAVIGATION_LABELS);
  assert.deepEqual(mergeNavigationLabels({}, "Our Camps"), {
    ...DEFAULT_NAVIGATION_LABELS,
    programs: "Our Camps"
  });
  assert.deepEqual(
    mergeNavigationLabels(
      {
        programs: "  Adventures  ",
        destinations: "Places",
        safety: "Care",
        contact: "Reach Us",
        enquire: "Book Now"
      },
      "Ignored Legacy Label"
    ),
    {
      programs: "Adventures",
      destinations: "Places",
      safety: "Care",
      contact: "Reach Us",
      enquire: "Book Now"
    }
  );
  assert.deepEqual(
    mergeNavigationLabels({
      programs: "   ",
      destinations: "",
      safety: "Safety First",
      contact: "   ",
      enquire: ""
    }),
    {
      ...DEFAULT_NAVIGATION_LABELS,
      safety: "Safety First"
    }
  );
});

test("navigationLabelsSchema rejects blank, whitespace-only, and overly long labels", () => {
  assert.equal(navigationLabelsSchema.safeParse(DEFAULT_NAVIGATION_LABELS).success, true);

  for (const field of ["programs", "destinations", "safety", "contact", "enquire"]) {
    assert.equal(
      navigationLabelsSchema.safeParse({
        ...DEFAULT_NAVIGATION_LABELS,
        [field]: ""
      }).success,
      false,
      `Expected empty ${field} to fail validation`
    );
    assert.equal(
      navigationLabelsSchema.safeParse({
        ...DEFAULT_NAVIGATION_LABELS,
        [field]: "   "
      }).success,
      false,
      `Expected whitespace-only ${field} to fail validation`
    );
    assert.equal(
      navigationLabelsSchema.safeParse({
        ...DEFAULT_NAVIGATION_LABELS,
        [field]: "x".repeat(41)
      }).success,
      false,
      `Expected >40-char ${field} to fail validation`
    );
  }
});

test("navigation migration adds navigation_labels column on site_settings without dropping anything", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261224000000_navigation_settings.sql", import.meta.url),
    "utf8"
  );
  assert.ok(sql.includes("alter table public.site_settings"));
  assert.ok(sql.includes("add column if not exists navigation_labels jsonb not null default '{}'::jsonb;"));
  assert.equal(/drop\s+table/i.test(sql), false);
});
