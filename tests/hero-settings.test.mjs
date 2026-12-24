import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DEFAULT_HERO_SETTINGS,
  heroSettingsSchema,
  mergeHeroSettings
} from "../src/lib/content/hero-settings.ts";

test("default hero settings match existing homepage hero", () => {
  assert.deepEqual(DEFAULT_HERO_SETTINGS, {
    mediaId: null,
    imageOpacity: 100,
    overlayEnabled: false,
    overlayColor: "#133327",
    overlayOpacity: 40
  });
});

test("mergeHeroSettings safely normalises partial, missing, or out-of-range values", () => {
  assert.deepEqual(mergeHeroSettings(null), DEFAULT_HERO_SETTINGS);
  assert.deepEqual(mergeHeroSettings({}), DEFAULT_HERO_SETTINGS);
  assert.deepEqual(
    mergeHeroSettings({
      mediaId: "  hero-123  ",
      imageOpacity: 150,
      overlayEnabled: true,
      overlayColor: "#1b4535",
      overlayOpacity: -10
    }),
    {
      mediaId: "hero-123",
      imageOpacity: 100,
      overlayEnabled: true,
      overlayColor: "#1b4535",
      overlayOpacity: 0
    }
  );
  assert.deepEqual(
    mergeHeroSettings({
      mediaId: "   ",
      overlayColor: "not-a-hex"
    }),
    {
      ...DEFAULT_HERO_SETTINGS,
      mediaId: null,
      overlayColor: "#133327"
    }
  );
});

test("heroSettingsSchema validates opacity bounds and hex colour", () => {
  assert.equal(heroSettingsSchema.safeParse(DEFAULT_HERO_SETTINGS).success, true);
  assert.equal(
    heroSettingsSchema.safeParse({
      mediaId: "abc",
      imageOpacity: 65,
      overlayEnabled: true,
      overlayColor: "#133327",
      overlayOpacity: 35
    }).success,
    true
  );
  assert.equal(
    heroSettingsSchema.safeParse({
      ...DEFAULT_HERO_SETTINGS,
      imageOpacity: 105
    }).success,
    false
  );
  assert.equal(
    heroSettingsSchema.safeParse({
      ...DEFAULT_HERO_SETTINGS,
      overlayOpacity: -5
    }).success,
    false
  );
  assert.equal(
    heroSettingsSchema.safeParse({
      ...DEFAULT_HERO_SETTINGS,
      overlayColor: "red"
    }).success,
    false
  );
});

test("hero settings migration adds hero_settings column on site_settings without dropping anything", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261224010000_hero_settings.sql", import.meta.url),
    "utf8"
  );
  assert.ok(sql.includes("alter table public.site_settings"));
  assert.ok(sql.includes("add column if not exists hero_settings jsonb not null default '{}'::jsonb;"));
  assert.equal(/drop\s+table/i.test(sql), false);
});
