import {
  BIBLE_BOOKS,
  VERSE_OF_DAY,
  foldArabic,
  getBook,
  parseBibleQuery,
  type BibleRef,
  type BibleVerseHit,
} from "./bible-books";

export { foldArabic };

const loaders = import.meta.glob<string[][]>("../data/bible/*.json", {
  import: "default",
});

const cache = new Map<number, string[][]>();

async function loadBook(id: number): Promise<string[][] | null> {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = loaders[`../data/bible/${String(id).padStart(2, "0")}.json`];
  if (!load) return null;
  const data = await load();
  cache.set(id, data);
  return data;
}

export async function bibleChapter(
  bookId: number,
  chapter: number,
): Promise<{ verses: string[] } | null> {
  const book = getBook(bookId);
  if (!book || chapter < 1 || chapter > book.chapters) return null;
  const data = await loadBook(bookId);
  const verses = data?.[chapter - 1];
  return verses ? { verses } : null;
}

/** Raw verse text of one book, for modules that need to scan the whole Bible. */
export const bibleBook = loadBook;

const foldedCache = new Map<number, string[][]>();

async function foldedBook(id: number): Promise<string[][]> {
  const hit = foldedCache.get(id);
  if (hit) return hit;
  const data = (await loadBook(id)) ?? [];
  const folded = data.map((chapter) => chapter.map(foldArabic));
  foldedCache.set(id, folded);
  return folded;
}

export const SEARCH_LIMIT = 60;

function queryWords(rawQuery: string): string[] {
  return foldArabic(rawQuery)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w))
    .slice(0, 8);
}

/** Drops a one-letter prefix (و، ف، ب، ل، ك) so "وسنتيخي" still finds "سنتيخي". */
function stripPrefixes(words: string[]): string[] {
  return words.map((w) => (w.length > 3 && "وفبلك".includes(w[0] ?? "") ? w.slice(1) : w));
}

async function scanBible(
  words: string[],
  books: typeof BIBLE_BOOKS,
): Promise<{ hits: BibleVerseHit[]; truncated: boolean }> {
  const phrase = words.join(" ");
  const exact: BibleVerseHit[] = [];
  const loose: BibleVerseHit[] = [];
  for (const book of books) {
    const folded = await foldedBook(book.id);
    const original = await loadBook(book.id);
    for (const [c, chapter] of folded.entries()) {
      for (const [v, line] of chapter.entries()) {
        if (!words.every((w) => line.includes(w))) continue;
        const hit = {
          book: book.id,
          chapter: c + 1,
          verse: v + 1,
          text: original?.[c]?.[v] ?? "",
        };
        const plain = line.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ");
        (words.length > 1 && plain.includes(phrase) ? exact : loose).push(hit);
      }
    }
  }
  const all = [...exact, ...loose];
  return { hits: all.slice(0, SEARCH_LIMIT), truncated: all.length > SEARCH_LIMIT };
}

/** Finds verses containing every word (any order); verses with the exact phrase come first. */
export async function searchBible(
  rawQuery: string,
  bookId?: number,
): Promise<{ hits: BibleVerseHit[]; truncated: boolean }> {
  const words = queryWords(rawQuery);
  if (words.length === 0) return { hits: [], truncated: false };
  const books = bookId ? BIBLE_BOOKS.filter((b) => b.id === bookId) : BIBLE_BOOKS;
  const result = await scanBible(words, books);
  if (result.hits.length > 0) return result;
  const stripped = stripPrefixes(words);
  return stripped.join(" ") === words.join(" ") ? result : scanBible(stripped, books);
}

export async function bibleVerses(
  refs: { book: number; chapter: number; verse: number }[],
): Promise<BibleVerseHit[]> {
  const out: BibleVerseHit[] = [];
  for (const r of refs.slice(0, 200)) {
    const chapter = await bibleChapter(r.book, r.chapter);
    const text = chapter?.verses[r.verse - 1];
    if (text) out.push({ ...r, text });
  }
  return out;
}

export async function verseOfDay(date = new Date()): Promise<BibleVerseHit | null> {
  const day = Math.floor(date.getTime() / 86_400_000);
  const pick = VERSE_OF_DAY[day % VERSE_OF_DAY.length];
  if (!pick) return null;
  const [book, chapter, verse] = pick;
  return (await bibleVerses([{ book, chapter, verse }]))[0] ?? null;
}

export type BibleAssistantReply = {
  kind: "none" | "ref" | "search" | "daily";
  ref: BibleRef | null;
  verses: BibleVerseHit[];
  truncated: boolean;
};

const ASSISTANT_VERSES = 5;

export async function bibleAssistant(q: string): Promise<BibleAssistantReply> {
  const parsed = parseBibleQuery(q);
  if (!parsed) {
    // No "bible" keyword (a pasted quote or a rare word): still show verses when only a few match.
    const { hits, truncated } = await searchBible(q);
    const short = q.split(/\s+/).filter(Boolean).length <= 2;
    if (hits.length > 0 && (hits.length <= ASSISTANT_VERSES || short)) {
      return {
        kind: "search",
        ref: null,
        verses: hits.slice(0, ASSISTANT_VERSES),
        truncated: truncated || hits.length > ASSISTANT_VERSES,
      };
    }
    return { kind: "none", ref: null, verses: [], truncated: false };
  }

  if (parsed.kind === "ref") {
    const { ref } = parsed;
    const chapter = await bibleChapter(ref.book, ref.chapter);
    if (!chapter) return { kind: "ref", ref, verses: [], truncated: false };
    const from = ref.from ?? 1;
    const to = Math.min(
      ref.to ?? (ref.from ? ref.from : chapter.verses.length),
      chapter.verses.length,
    );
    const all = chapter.verses
      .map((text, i) => ({ book: ref.book, chapter: ref.chapter, verse: i + 1, text }))
      .filter((v) => v.verse >= from && v.verse <= to);
    return {
      kind: "ref",
      ref,
      verses: all.slice(0, ASSISTANT_VERSES),
      truncated: all.length > ASSISTANT_VERSES,
    };
  }

  if (!parsed.words) {
    const daily = await verseOfDay();
    return { kind: "daily", ref: null, verses: daily ? [daily] : [], truncated: false };
  }
  const { hits, truncated } = await searchBible(parsed.words);
  return {
    kind: "search",
    ref: null,
    verses: hits.slice(0, ASSISTANT_VERSES),
    truncated: truncated || hits.length > ASSISTANT_VERSES,
  };
}
