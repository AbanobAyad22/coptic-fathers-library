import { describe, expect, it } from "vitest";

import { cairoDateString, pickDailyIndex } from "@/lib/daily-quote";

describe("quote of the day", () => {
  it("stays the same during one day", () => {
    expect(pickDailyIndex("2026-12-12", 15)).toBe(pickDailyIndex("2026-12-12", 15));
  });

  it("changes the next day and cycles through every quote", () => {
    const first = pickDailyIndex("2026-12-12", 15);
    expect(pickDailyIndex("2026-12-13", 15)).toBe((first + 1) % 15);
    expect(pickDailyIndex("2026-12-27", 15)).toBe(first);
  });

  it("returns -1 when there are no quotes", () => {
    expect(pickDailyIndex("2026-12-12", 0)).toBe(-1);
  });

  it("switches day at Cairo midnight, not UTC midnight", () => {
    expect(cairoDateString(new Date("2026-12-12T22:30:00Z"))).toBe("2026-12-13");
  });
});
