import { normalizeArabicQuery, toLikePattern } from "./arabic-search";
import { BIBLE_BOOKS, foldArabic, formatRef } from "./bible-books";
import { bibleBook, searchBible } from "./bible.server";
import { publicDb } from "./library.server";

export type Suggestion = {
  kind: "word" | "title" | "father" | "verse";
  label: string;
  /** Search text to run when chosen; fathers open their own page instead. */
  q: string;
  slug?: string;
  verse?: { book: number; chapter: number; verse: number };
};

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

type WordIndex = { key: string; word: string; count: number }[];
let wordIndex: Promise<WordIndex> | null = null;

/** Every distinct Bible word (folded spelling), with its most common written form and frequency. */
function buildWordIndex(): Promise<WordIndex> {
  wordIndex ??= (async () => {
    const forms = new Map<string, Map<string, number>>();
    for (const book of BIBLE_BOOKS) {
      for (const chapter of (await bibleBook(book.id)) ?? []) {
        for (const verse of chapter) {
          for (const raw of verse.replace(MARKS, "").split(/[^\p{L}]+/u)) {
            if (raw.length < 2) continue;
            const key = foldArabic(raw);
            const seen = forms.get(key) ?? new Map<string, number>();
            seen.set(raw, (seen.get(raw) ?? 0) + 1);
            forms.set(key, seen);
          }
        }
      }
    }
    return [...forms.entries()].map(([key, seen]) => {
      const sorted = [...seen.entries()].sort((a, b) => b[1] - a[1]);
      return {
        key,
        word: sorted[0]?.[0] ?? key,
        count: sorted.reduce((n, [, c]) => n + c, 0),
      };
    });
  })();
  return wordIndex;
}

async function bibleWordSuggestions(prefixWords: string[], last: string): Promise<Suggestion[]> {
  const p = foldArabic(last);
  if (p.length < 2) return [];
  const index = await buildWordIndex();
  const find = (key: string) =>
    index.filter((e) => e.key.startsWith(key) || e.key.startsWith(`ال${key}`));
  let matches = find(p);
  // A leading conjunction (و، ف، ب، ل، ك) may be glued to the word.
  if (matches.length === 0 && p.length > 2 && "وفبلك".includes(p[0] ?? "")) {
    matches = find(p.slice(1));
  }
  return matches
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((e) => {
      const text = [...prefixWords, e.word].join(" ");
      return { kind: "word", label: text, q: text };
    });
}

async function verseSuggestions(query: string): Promise<Suggestion[]> {
  const { hits } = await searchBible(query);
  return hits.slice(0, 3).map((h) => ({
    kind: "verse",
    label: `${h.text.length > 70 ? `${h.text.slice(0, 70)}…` : h.text} — ${formatRef({ book: h.book, chapter: h.chapter, from: h.verse })}`,
    q: query,
    verse: { book: h.book, chapter: h.chapter, verse: h.verse },
  }));
}

export async function suggest(rawQuery: string): Promise<Suggestion[]> {
  const normalized = normalizeArabicQuery(rawQuery);
  if (normalized.length < 2) return [];
  const words = normalized.split(" ");
  const last = words[words.length - 1] ?? "";
  const pattern = toLikePattern(normalized);
  const db = publicDb();

  const [bibleWords, verses, titles, fathers] = await Promise.all([
    bibleWordSuggestions(words.slice(0, -1), last).catch(() => []),
    verseSuggestions(normalized).catch(() => []),
    db
      .from("contents")
      .select("title")
      .ilike("title", `%${pattern}%`)
      .limit(5)
      .then((r) => r.data ?? []),
    db
      .from("fathers")
      .select("name,slug")
      .ilike("name", `%${pattern}%`)
      .limit(3)
      .then((r) => r.data ?? []),
  ]);

  const out: Suggestion[] = fathers.map((f) => ({
    kind: "father",
    label: f.name,
    q: f.name,
    slug: f.slug,
  }));
  const seen = new Set<string>();
  for (const t of titles) {
    if (seen.has(t.title)) continue;
    seen.add(t.title);
    out.push({ kind: "title", label: t.title, q: t.title });
  }
  return [...out, ...bibleWords, ...verses];
}
