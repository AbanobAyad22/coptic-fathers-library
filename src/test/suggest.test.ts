import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/library.server", () => {
  const chain = {
    select: () => chain,
    ilike: () => chain,
    limit: () => Promise.resolve({ data: [] }),
  };
  return { publicDb: () => ({ from: () => chain }) };
});

import { suggest } from "@/lib/suggest.server";

describe("suggest", () => {
  it("finds the Bible word and verse when a conjunction is glued on", async () => {
    const out = await suggest("وسنتيخي");
    expect(out.some((s) => s.kind === "word" && s.label.includes("سنتيخي"))).toBe(true);
    expect(out.some((s) => s.kind === "verse")).toBe(true);
  });
  it("completes a partial word", async () => {
    const out = await suggest("مسي");
    expect(out.some((s) => s.kind === "word" && s.label.startsWith("مسيح"))).toBe(true);
  });
});
