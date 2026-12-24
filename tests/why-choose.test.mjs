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
  assert.equal(DEFAULT_WHY_CHOOSE.items[0].title, "More than 20 years of experience");
  assert.equal(DEFAULT_WHY_CHOOSE.items[0].description, "");
});

test("mergeWhyChoose supports legacy string arrays and new object arrays", () => {
  assert.deepEqual(mergeWhyChoose(null), DEFAULT_WHY_CHOOSE);
  assert.deepEqual(mergeWhyChoose({}), DEFAULT_WHY_CHOOSE);

  // Legacy string[] format
  assert.deepEqual(
    mergeWhyChoose({
      heading: "  Why Travel With Us?  ",
      items: ["  20+ years  ", "   ", "Outdoor learning"]
    }),
    {
      heading: "Why Travel With Us?",
      items: [
        { id: "why-1", title: "20+ years", description: "" },
        { id: "why-3", title: "Outdoor learning", description: "" }
      ]
    }
  );

  // New object[] format with unlimited items and descriptions
  const sixItems = Array.from({ length: 6 }, (_, i) => ({
    id: `p-${i + 1}`,
    title: `Point ${i + 1}`,
    description: `Detail ${i + 1}`
  }));
  assert.deepEqual(
    mergeWhyChoose({ heading: "Our Strengths", items: sixItems }),
    { heading: "Our Strengths", items: sixItems }
  );
});

test("whyChooseSchema allows any count >= 1 and rejects blank heading or titles", () => {
  assert.equal(whyChooseSchema.safeParse(DEFAULT_WHY_CHOOSE).success, true);

  // 2 points allowed
  assert.equal(
    whyChooseSchema.safeParse({
      heading: "Why Us",
      items: [
        { id: "a", title: "Experienced leaders", description: "Over 20 years" },
        { id: "b", title: "Safe camps", description: "" }
      ]
    }).success,
    true
  );

  // 8 points allowed (no fixed 4-point limit)
  assert.equal(
    whyChooseSchema.safeParse({
      heading: "Why Us",
      items: Array.from({ length: 8 }, (_, i) => ({
        id: `p-${i}`,
        title: `Strength ${i + 1}`,
        description: `Description ${i + 1}`
      }))
    }).success,
    true
  );

  // Empty list / blank heading / blank title rejected
  assert.equal(
    whyChooseSchema.safeParse({ heading: "Why Us", items: [] }).success,
    false
  );
  assert.equal(
    whyChooseSchema.safeParse({ ...DEFAULT_WHY_CHOOSE, heading: "   " }).success,
    false
  );
  assert.equal(
    whyChooseSchema.safeParse({
      heading: "Why Us",
      items: [{ id: "a", title: "   ", description: "Valid desc" }]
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
