import { describe, expect, it } from "vitest";

import { extractSections, minutesToSessionToday, streakOf, WHOLE_SECTION } from "@/lib/groups";

describe("extractSections", () => {
  it("numbers h2 and h3 headings like the table of contents", () => {
    const html = "<p>x</p><h2>الأول</h2><p>y</p><h3><em>الثاني</em></h3><h4>no</h4>";
    expect(extractSections(html)).toEqual([
      { key: "section-1", title: "الأول" },
      { key: "section-2", title: "الثاني" },
    ]);
  });
  it("falls back to one whole-content section", () => {
    expect(extractSections("<p>no headings</p>")).toEqual([WHOLE_SECTION]);
  });
});

describe("streakOf", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  it("counts consecutive days ending today", () => {
    expect(
      streakOf(["2026-12-16T08:00:00Z", "2026-12-15T08:00:00Z", "2026-12-14T08:00:00Z"], now),
    ).toBe(3);
  });
  it("keeps the streak alive if the last read was yesterday", () => {
    expect(streakOf(["2026-12-15T08:00:00Z"], now)).toBe(1);
  });
  it("is zero after a gap", () => {
    expect(streakOf(["2026-12-13T08:00:00Z"], now)).toBe(0);
  });
});

describe("minutesToSessionToday", () => {
  // 2026-12-18 is a Friday (5); Cairo is UTC+2 in winter.
  const at = (hhmm: string) => new Date(`2026-12-18T${hhmm}:00+02:00`);
  it("counts the minutes until today's session", () => {
    expect(minutesToSessionToday([5], "20:00", at("19:50"))).toBe(10);
    expect(minutesToSessionToday([5], "20:00", at("20:03"))).toBe(-3);
  });
  it("is null on other days or without a time", () => {
    expect(minutesToSessionToday([1], "20:00", at("19:50"))).toBeNull();
    expect(minutesToSessionToday([5], null, at("19:50"))).toBeNull();
  });
});
