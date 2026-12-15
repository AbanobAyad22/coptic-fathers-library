import { describe, expect, it } from "vitest";

import { contactSchema } from "@/lib/contact";

const valid = {
  name: "مينا",
  email: "mina@example.com",
  kind: "correction",
  body: "يوجد خطأ في مصدر أحد الأقوال.",
  website: "",
};

describe("contact form rules", () => {
  it("accepts a complete message of each kind", () => {
    for (const kind of ["suggestion", "correction", "copyright", "other"]) {
      expect(contactSchema.safeParse({ ...valid, kind }).success).toBe(true);
    }
  });

  it("rejects a missing name, a bad email, an unknown kind and an empty message", () => {
    expect(contactSchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, kind: "spam" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, body: "" }).success).toBe(false);
  });
});
