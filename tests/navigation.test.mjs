import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DEFAULT_NAVIGATION_ITEMS,
  DEFAULT_NAVIGATION_LABELS,
  isExternalNavigationHref,
  mergeNavigationItems,
  mergeNavigationLabels,
  navigationHrefSchema,
  navigationItemsSchema,
  navigationLabelsSchema,
  resolveNavigationHref,
  serializeNavigationStorage
} from "../src/lib/content/navigation.ts";
import { extractHomeHashTarget, parseHashTargetId } from "../src/lib/navigation-scroll.ts";

test("default navigation labels match existing site menu", () => {
  assert.deepEqual(DEFAULT_NAVIGATION_LABELS, {
    programs: "Programs",
    destinations: "Destinations",
    safety: "Safety",
    contact: "Contact",
    enquire: "Enquire now"
  });
  assert.equal(DEFAULT_NAVIGATION_ITEMS.length, 7);
  assert.equal(DEFAULT_NAVIGATION_ITEMS[0].id, "home");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[1].id, "programs");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[2].id, "special-programmes");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[3].id, "volunteer");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[4].id, "about-us");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[5].id, "contact");
  assert.equal(resolveNavigationHref(DEFAULT_NAVIGATION_ITEMS[5].href), "/#contact");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[6].id, "enquire");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[6].href, "#enquire-form");
  assert.equal(resolveNavigationHref(DEFAULT_NAVIGATION_ITEMS[6].href), "/#enquire-form");
  assert.equal(DEFAULT_NAVIGATION_ITEMS[6].style, "button");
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

test("mergeNavigationItems falls back cleanly from legacy label object", () => {
  const items = mergeNavigationItems(
    {
      programs: "Camps",
      destinations: "Places",
      safety: "Safety First",
      contact: "Contact Us",
      enquire: "Book Now"
    },
    "Ignored"
  );
  assert.equal(items.length, 7);
  assert.deepEqual(
    items.map((item) => item.label),
    [
      "Home",
      "Camps",
      "Special Programmes",
      "Volunteer with Us",
      "About Us",
      "Contact Us",
      "Book Now"
    ]
  );
  assert.equal(items[6].style, "button");
});

test("serializeNavigationStorage and mergeNavigationItems preserve custom items, edits, order, and button style", () => {
  const custom = [
    { id: "enquire", label: "Book Now", href: "#contact", style: "button" },
    { id: "programs", label: "Camps", href: "/camps", style: "link" },
    { id: "nav-about", label: "About Us", href: "/about", style: "link" },
    { id: "destinations", label: "Destinations", href: "/destinations", style: "link" },
    { id: "nav-blog", label: "Journal", href: "https://example.org/journal", style: "link" },
    { id: "safety", label: "Safety", href: "#safety", style: "link" },
    { id: "contact", label: "Contact", href: "#contact", style: "link" }
  ];

  const serialized = serializeNavigationStorage(custom);
  assert.equal(serialized.programs, "Camps");
  assert.equal(serialized.enquire, "Book Now");
  assert.equal(serialized.items.length, 7);

  const restored = mergeNavigationItems(serialized);
  assert.equal(restored.length, 5);
  assert.equal(restored.some((item) => item.id === "destinations" || item.href === "/destinations"), false);
  assert.equal(restored.some((item) => item.id === "safety" || item.href === "#safety"), false);
  assert.equal(restored[0].id, "enquire");
  assert.equal(restored[0].style, "button");
  assert.equal(restored[2].href, "/about");
  assert.equal(restored[3].href, "https://example.org/journal");
});

test("navigationItemsSchema and navigationHrefSchema validate labels and safe URLs", () => {
  assert.equal(navigationItemsSchema.safeParse(DEFAULT_NAVIGATION_ITEMS).success, true);

  for (const ok of ["/camps", "/about/team", "#safety", "https://example.com", "http://example.com"]) {
    assert.equal(navigationHrefSchema.safeParse(ok).success, true, `Expected valid href: ${ok}`);
  }
  for (const bad of ["", "   ", "about", "javascript:alert(1)", "data:text/html,hi"]) {
    assert.equal(navigationHrefSchema.safeParse(bad).success, false, `Expected invalid href: ${bad}`);
  }

  assert.equal(navigationItemsSchema.safeParse([]).success, false);
  assert.equal(
    navigationItemsSchema.safeParse([
      { id: "x", label: "   ", href: "/about", style: "link" }
    ]).success,
    false
  );
  assert.equal(resolveNavigationHref("#safety"), "/#safety");
  assert.equal(resolveNavigationHref("/camps"), "/camps");
  assert.equal(isExternalNavigationHref("https://example.com"), true);
  assert.equal(isExternalNavigationHref("/camps"), false);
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

test("mergeNavigationItems upgrades legacy enquire #contact href while preserving custom items and order", () => {
  const saved = {
    items: [
      { id: "home", label: "Home", href: "/", style: "link" },
      { id: "contact", label: "Contact", href: "#contact", style: "link" },
      { id: "enquire", label: "Enquire now", href: "#contact", style: "button" }
    ]
  };
  const restored = mergeNavigationItems(saved);
  assert.deepEqual(
    restored.map((item) => ({ id: item.id, href: resolveNavigationHref(item.href) })),
    [
      { id: "home", href: "/" },
      { id: "contact", href: "/#contact" },
      { id: "enquire", href: "/#enquire-form" }
    ]
  );

  const customized = mergeNavigationItems({
    items: [
      { id: "enquire", label: "Apply", href: "/camps", style: "button" }
    ]
  });
  assert.equal(customized[0].href, "/camps");
});

test("extractHomeHashTarget and parseHashTargetId handle homepage hash IDs cleanly", () => {
  assert.equal(extractHomeHashTarget("/#contact"), "contact");
  assert.equal(extractHomeHashTarget("/#enquire-form"), "enquire-form");
  assert.equal(extractHomeHashTarget("#enquire-form"), "enquire-form");
  assert.equal(extractHomeHashTarget("/camps"), null);
  assert.equal(extractHomeHashTarget("https://example.com/#contact"), null);
  assert.equal(extractHomeHashTarget("/#"), null);
  assert.equal(parseHashTargetId("#enquire-form"), "enquire-form");
  assert.equal(parseHashTargetId("#contact"), "contact");
  assert.equal(parseHashTargetId("#my%20section"), "my section");
  assert.equal(parseHashTargetId(""), null);
  assert.equal(parseHashTargetId("#"), null);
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
