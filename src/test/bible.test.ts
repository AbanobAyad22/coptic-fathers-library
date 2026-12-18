import { describe, expect, it } from "vitest";

import {
  bibleAssistant,
  bibleChapter,
  foldArabic,
  searchBible,
  verseOfDay,
} from "@/lib/bible.server";
import {
  BIBLE_BOOKS,
  VERSE_OF_DAY,
  formatRef,
  parseBibleQuery,
  parseReference,
} from "@/lib/bible-books";
import { READING_PLANS } from "@/lib/bible-plans";
import { sanitizeState } from "@/lib/bible-store";

describe("bible data", () => {
  it("has 66 books whose chapter counts match the data", async () => {
    expect(BIBLE_BOOKS).toHaveLength(66);
    for (const book of BIBLE_BOOKS) {
      expect(await bibleChapter(book.id, book.chapters)).not.toBeNull();
      expect(await bibleChapter(book.id, book.chapters + 1)).toBeNull();
    }
  });

  it("reads John 3:16", async () => {
    const chapter = await bibleChapter(43, 3);
    expect(foldArabic(chapter!.verses[15] ?? "")).toContain("هكذا احب الله العالم");
  });

  it("searches ignoring diacritics and letter variants", async () => {
    const { hits } = await searchBible("هكذا أحب الله العالم", 43);
    expect(hits.some((h) => h.chapter === 3 && h.verse === 16)).toBe(true);
  });
});

describe("references", () => {
  it("parses chapters, verses and ranges", () => {
    expect(parseReference("يوحنا 3:16")).toEqual({ book: 43, chapter: 3, from: 16, to: undefined });
    expect(parseReference("اقرأ لي مزمور ٢٣")).toMatchObject({ book: 19, chapter: 23 });
    expect(parseReference("رومية 8:28-30")).toEqual({ book: 45, chapter: 8, from: 28, to: 30 });
    expect(parseReference("١ كورنثوس 13")).toMatchObject({ book: 46, chapter: 13 });
    expect(parseReference("يوحنا الأولى 4:8")).toMatchObject({ book: 62, chapter: 4, from: 8 });
    expect(parseReference("متى 99")).toBeNull();
  });

  it("formats references", () => {
    expect(formatRef({ book: 43, chapter: 3, from: 16, to: 18 })).toBe("يوحنا 3:16-18");
    expect(formatRef({ book: 43, chapter: 3 })).toBe("يوحنا 3");
  });

  it("detects Bible questions", () => {
    expect(parseBibleQuery("آيات عن المحبة")).toEqual({ kind: "search", words: "المحبه" });
    expect(parseBibleQuery("عظات عن الصلاة")).toBeNull();
    expect(parseBibleQuery("آية")).toEqual({ kind: "search", words: "" });
  });
});

describe("bible features", () => {
  it("every verse of the day and plan chapter exists", async () => {
    for (const [book, chapter, verse] of VERSE_OF_DAY) {
      const c = await bibleChapter(book, chapter);
      expect(c?.verses[verse - 1], `${book}:${chapter}:${verse}`).toBeTruthy();
    }
    for (const plan of READING_PLANS) {
      for (const c of plan.days.flat()) {
        expect(await bibleChapter(c.book, c.chapter)).not.toBeNull();
      }
    }
    expect(await verseOfDay()).not.toBeNull();
  });

  it("answers the assistant", async () => {
    const ref = await bibleAssistant("يوحنا 3:16");
    expect(ref.verses).toHaveLength(1);
    const found = await bibleAssistant("آيات عن المحبة");
    expect(found.verses.length).toBeGreaterThan(0);
    expect((await bibleAssistant("كتب عن الصلاة")).kind).toBe("none");
  });

  it("ignores corrupt stored state", () => {
    const state = sanitizeState({
      highlights: { "43:3:16": "yellow", bad: "yellow", "1:1:1": "red" },
      notes: { "43:3:16": "ok", x: "no" },
      bookmarks: ["43:3:16", 5],
      settings: { size: 99, theme: "x" },
    });
    expect(state.highlights).toEqual({ "43:3:16": "yellow" });
    expect(state.notes).toEqual({ "43:3:16": "ok" });
    expect(state.bookmarks).toEqual(["43:3:16"]);
    expect(state.settings).toEqual({ size: 20, theme: "default", single: false });
  });
});

describe("searchBible phrase and prefix handling", () => {
  it("finds a word written with a conjunction prefix", async () => {
    const { hits } = await searchBible("وسنتيخي");
    expect(hits.length).toBeGreaterThan(0);
  });
  it("puts verses with the exact phrase first", async () => {
    const { hits } = await searchBible("الله محبة");
    expect(foldArabic(hits[0]?.text ?? "")).toContain(foldArabic("الله محبة"));
  });
});
