import { describe, expect, it } from "vitest";

import { bodyToHtml, parseCsv, parseImport } from "@/lib/content-import";

describe("content import", () => {
  it("parses quoted CSV cells with commas, quotes and newlines", () => {
    expect(parseCsv('a,"b, ""c""",d\n"x\ny",2,3')).toEqual([
      ["a", 'b, "c"', "d"],
      ["x\ny", "2", "3"],
    ]);
  });

  it("imports valid CSV rows and reports bad ones", () => {
    const csv = [
      "title,body,type,father,topic,source,source_url",
      'عن الصلاة,"نص",quote,البابا شنودة,,كتاب,https://example.com',
      "بلا مصدر,نص,quote,البابا شنودة,,,",
      "نوع خاطئ,نص,song,البابا شنودة,,كتاب,",
    ].join("\n");
    const { rows, errors } = parseImport(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.sourceUrl).toBe("https://example.com");
    expect(errors).toHaveLength(2);
  });

  it("imports JSON arrays and rejects bad JSON", () => {
    const json = JSON.stringify([
      { title: "ت", body: "ب", type: "article", father: "أب", source: "م" },
    ]);
    expect(parseImport(json).rows).toHaveLength(1);
    expect(parseImport("[oops").errors).toHaveLength(1);
  });

  it("escapes plain text and keeps HTML bodies", () => {
    expect(bodyToHtml("a < b\n\nsecond")).toBe("<p>a &lt; b</p><p>second</p>");
    expect(bodyToHtml("<p>ok</p>")).toBe("<p>ok</p>");
  });

  it("rejects CSV without required columns", () => {
    expect(parseImport("title,body\nx,y").errors[0]).toContain("أعمدة ناقصة");
  });
});
