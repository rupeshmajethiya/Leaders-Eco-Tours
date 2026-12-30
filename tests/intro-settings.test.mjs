import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DEFAULT_INTRO_SETTINGS,
  introSettingsSchema,
  mergeIntroSettings,
  splitIntroParagraphs
} from "../src/lib/content/intro.ts";

test("default Welcome Section settings match matching card copy", () => {
  assert.equal(DEFAULT_INTRO_SETTINGS.welcomeHeading, "Our Philosophy");
  assert.equal(DEFAULT_INTRO_SETTINGS.experienceHeading, "Our Experience");
  const philosophyParagraphs = splitIntroParagraphs(DEFAULT_INTRO_SETTINGS.welcomeContent);
  assert.equal(philosophyParagraphs.length, 5);
  assert.equal(
    philosophyParagraphs[0],
    "We believe that the greatest lessons in life are often learned beyond the classroom."
  );
  assert.equal(
    philosophyParagraphs[4],
    "At Leaders Eco Tours, every journey is an opportunity to discover the world and discover yourself!"
  );
  const experienceParagraphs = splitIntroParagraphs(DEFAULT_INTRO_SETTINGS.experienceContent);
  assert.equal(experienceParagraphs.length, 3);
  assert.ok(experienceParagraphs[0].startsWith("With over 20 years of experience"));
});

test("mergeIntroSettings falls back safely when empty or partial", () => {
  assert.deepEqual(mergeIntroSettings(null), DEFAULT_INTRO_SETTINGS);
  assert.deepEqual(mergeIntroSettings({}), DEFAULT_INTRO_SETTINGS);
  assert.deepEqual(
    mergeIntroSettings({
      welcomeHeading: "  Custom Welcome  ",
      welcomeContent: "   ",
      experienceHeading: "  20+ Years  "
    }),
    {
      welcomeHeading: "Custom Welcome",
      welcomeContent: DEFAULT_INTRO_SETTINGS.welcomeContent,
      experienceHeading: "20+ Years",
      experienceContent: DEFAULT_INTRO_SETTINGS.experienceContent
    }
  );
});

test("introSettingsSchema validates required fields and trims whitespace", () => {
  assert.equal(introSettingsSchema.safeParse(DEFAULT_INTRO_SETTINGS).success, true);
  assert.equal(
    introSettingsSchema.safeParse({ ...DEFAULT_INTRO_SETTINGS, welcomeHeading: "   " }).success,
    false
  );
  assert.equal(
    introSettingsSchema.safeParse({ ...DEFAULT_INTRO_SETTINGS, welcomeContent: "" }).success,
    false
  );
  assert.equal(
    introSettingsSchema.safeParse({ ...DEFAULT_INTRO_SETTINGS, experienceHeading: "  " }).success,
    false
  );
  assert.equal(
    introSettingsSchema.safeParse({ ...DEFAULT_INTRO_SETTINGS, experienceContent: "" }).success,
    false
  );
});

test("splitIntroParagraphs splits on blank lines and ignores empty chunks", () => {
  assert.deepEqual(splitIntroParagraphs("First\n\nSecond\r\n\r\n  Third  \n\n"), [
    "First",
    "Second",
    "Third"
  ]);
  assert.deepEqual(splitIntroParagraphs("Single paragraph"), ["Single paragraph"]);
});

test("intro settings migration adds intro_settings column safely", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261229010000_intro_settings.sql", import.meta.url),
    "utf8"
  );
  assert.ok(sql.includes("alter table public.site_settings"));
  assert.ok(sql.includes("add column if not exists intro_settings jsonb not null default '{}'::jsonb;"));
  assert.equal(/drop\s+table/i.test(sql), false);
});
