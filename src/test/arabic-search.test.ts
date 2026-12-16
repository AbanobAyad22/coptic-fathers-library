import { describe, expect, it } from "vitest";

import { normalizeArabicQuery, toLikePattern } from "@/lib/arabic-search";

describe("normalizeArabicQuery", () => {
  it("removes diacritics and tatweel", () => {
    expect(normalizeArabicQuery("الصَّلاةُ")).toBe("الصلاة");
    expect(normalizeArabicQuery("محبـــة")).toBe("محبة");
  });

  it("strips characters that break the PostgREST filter", () => {
    expect(normalizeArabicQuery('a%b_c"d,e(f)')).toBe("a b c d e f");
  });

  it("limits the length", () => {
    expect(normalizeArabicQuery("ا".repeat(300))).toHaveLength(100);
  });
});

describe("toLikePattern", () => {
  it("lets alef, yaa and taa marbuta variants match each other", () => {
    expect(toLikePattern("إيمان")).toBe("__م_ن");
    expect(toLikePattern("محبة")).toBe("محب_");
  });

  it("keeps other letters and spaces", () => {
    expect(toLikePattern("صوم كبير")).toBe("صوم كب_ر");
  });
});
