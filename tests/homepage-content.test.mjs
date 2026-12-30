import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DEFAULT_HOMEPAGE_CONTENT_SETTINGS,
  homepageContentSettingsSchema,
  mergeHomepageContentSettings
} from "../src/lib/content/homepage-content.ts";

test("default Homepage Content settings match existing sections copy", () => {
  assert.equal(DEFAULT_HOMEPAGE_CONTENT_SETTINGS.programmesHeading, "Our Programmes");
  assert.equal(DEFAULT_HOMEPAGE_CONTENT_SETTINGS.safetyHeading, "Your Child's Safety Is Our Priority");
  assert.equal(DEFAULT_HOMEPAGE_CONTENT_SETTINGS.audienceGroups.length, 5);
});

test("mergeHomepageContentSettings falls back safely when empty or partial", () => {
  assert.deepEqual(mergeHomepageContentSettings(null), DEFAULT_HOMEPAGE_CONTENT_SETTINGS);
  const partial = mergeHomepageContentSettings({
    programmesHeading: "  Custom Programmes  ",
    audienceGroups: ["  Juniors  ", "  "]
  });
  assert.equal(partial.programmesHeading, "Custom Programmes");
  assert.deepEqual(partial.audienceGroups, ["Juniors"]);
  assert.equal(partial.safetyHeading, DEFAULT_HOMEPAGE_CONTENT_SETTINGS.safetyHeading);
});

test("homepageContentSettingsSchema validates required fields", () => {
  assert.equal(homepageContentSettingsSchema.safeParse(DEFAULT_HOMEPAGE_CONTENT_SETTINGS).success, true);
  assert.equal(
    homepageContentSettingsSchema.safeParse({
      ...DEFAULT_HOMEPAGE_CONTENT_SETTINGS,
      audienceGroups: []
    }).success,
    false
  );
});

test("homepage content migration adds homepage_content_settings column safely", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261230010000_homepage_content_settings.sql", import.meta.url),
    "utf8"
  );
  assert.ok(sql.includes("alter table public.site_settings"));
  assert.ok(sql.includes("add column if not exists homepage_content_settings jsonb not null default '{}'::jsonb;"));
  assert.equal(/drop\s+table/i.test(sql), false);
});
