import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { bibleAssistant, bibleChapter, bibleVerses, searchBible, verseOfDay } from "./bible.server";

export const bibleChapterFn = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({ book: z.number().int().min(1).max(66), chapter: z.number().int().min(1) }).parse(d),
  )
  .handler(async ({ data }) => bibleChapter(data.book, data.chapter));

export const bibleSearchFn = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({ q: z.string().max(100), book: z.number().int().min(1).max(66).optional() }).parse(d),
  )
  .handler(async ({ data }) => searchBible(data.q, data.book));

export const bibleVersesFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        refs: z
          .array(
            z.object({
              book: z.number().int().min(1).max(66),
              chapter: z.number().int().min(1).max(150),
              verse: z.number().int().min(1).max(176),
            }),
          )
          .max(200),
      })
      .parse(d),
  )
  .handler(async ({ data }) => bibleVerses(data.refs));

export const verseOfDayFn = createServerFn({ method: "GET" }).handler(async () => verseOfDay());

export const bibleAssistantFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ q: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => bibleAssistant(data.q));
