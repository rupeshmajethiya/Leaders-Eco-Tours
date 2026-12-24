import test from "node:test";
import assert from "node:assert/strict";
import { groupItineraryDays } from "../src/lib/camps/itinerary.ts";

test("groupItineraryDays groups explicit day headers and subsequent activity lines", () => {
  const input = [
    "Day 1: Arrive at base camp and complete orientation",
    "Evening campfire and ice-breaker games",
    "Day 2",
    "Morning trek to waterfall",
    "Afternoon nature walk",
    "Day 3 - Closing ceremony and departure"
  ];

  assert.deepEqual(groupItineraryDays(input), [
    {
      day: "Day 1",
      activities: [
        "Arrive at base camp and complete orientation",
        "Evening campfire and ice-breaker games"
      ]
    },
    {
      day: "Day 2",
      activities: [
        "Morning trek to waterfall",
        "Afternoon nature walk"
      ]
    },
    {
      day: "Day 3",
      activities: ["Closing ceremony and departure"]
    }
  ]);
});

test("groupItineraryDays merges consecutive duplicate Day labels into one row", () => {
  const input = [
    "Day 1: Arrival",
    "Day 1: Camp orientation",
    "Day 2: Trek"
  ];

  assert.deepEqual(groupItineraryDays(input), [
    { day: "Day 1", activities: ["Arrival", "Camp orientation"] },
    { day: "Day 2", activities: ["Trek"] }
  ]);
});

test("groupItineraryDays auto-numbers plain lines when no Day prefix is present", () => {
  const input = ["Arrival and welcome", "Forest trail", "Departure"];
  assert.deepEqual(groupItineraryDays(input), [
    { day: "Day 1", activities: ["Arrival and welcome"] },
    { day: "Day 2", activities: ["Forest trail"] },
    { day: "Day 3", activities: ["Departure"] }
  ]);
});

test("groupItineraryDays handles empty or whitespace lines cleanly", () => {
  assert.deepEqual(groupItineraryDays([]), []);
  assert.deepEqual(groupItineraryDays(["  ", ""]), []);
});
