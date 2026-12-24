import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DEFAULT_WHY_CHOOSE,
  mergeWhyChoose,
  whyChooseSchema
} from "../src/lib/content/why-choose.ts";

test("default Why Choose content matches existing homepage copy", () => {
  assert.equal(DEFAULT_WHY_CHOOSE.heading, "Why Choose Leaders Eco Tours?");
  assert.equal(DEFAULT_WHY_CHOOSE.items.length, 4);
  assert.equal(DEFAULT_WHY_CHOOSE.items[0], "More than 20 years of experience");
});

test("mergeWhyChoose preserves defaults for missing or blank entries", () => {
  assert.deepEqual(mergeWhyChoose(null), DEFAULT_WHY_CHOOSE);
  assert.deepEqual(mergeWhyChoose({}), DEFAULT_WHY_CHOOSE);
  assert.deepEqual(
    mergeWhyChoose({
      heading: "  Why Travel With Us?  ",
      items: ["  20+ years  ", "   ", "Outdoor learning", ""]
    }),
    {
      heading: "Why Travel With Us?",
      items: [
        "20+ years",
        DEFAULT_WHY_CHOOSE.items[1],
        "Outdoor learning",
        DEFAULT_WHY_CHOOSE.items[3]
      ]
    }
  );
});

test("whyChooseSchema rejects blank heading, blank items, and wrong item count", () => {
  assert.equal(whyChooseSchema.safeParse(DEFAULT_WHY_CHOOSE).success, true);
  assert.equal(
    whyChooseSchema.safeParse({ ...DEFAULT_WHY_CHOOSE, heading: "   " }).success,
    false
  );
  assert.equal(
    whyChooseSchema.safeParse({
      ...DEFAULT_WHY_CHOOSE,
      items: ["One", "", "Three", "Four"]
    }).success,
    false
  );
  assert.equal(
    whyChooseSchema.safeParse({
      ...DEFAULT_WHY_CHOOSE,
      items: ["One", "Two", "Three"]
    }).success,
    false
  );
});

test("why choose migration adds why_choose_settings column safely", () => {
  const sql = fs.readFileSync(
    new URL("../supabase/migrations/20261225010000_why_choose_settings.sql", import.meta.url),
    "utf8"
  );
  assert.ok(sql.includes("alter table public.site_settings"));
  assert.ok(sql.includes("add column if not exists why_choose_settings jsonb not null default '{}'::jsonb;"));
  assert.equal(/drop\s+table/i.test(sql), false);
});
