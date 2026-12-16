import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { BibleReader } from "@/components/BibleReader";

import { PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { bibleChapterFn } from "@/lib/bible.functions";
import { BIBLE_BOOKS, getBook } from "@/lib/bible-books";

export const Route = createFileRoute("/bible/$book/$chapter")({
  validateSearch: z.object({
    v: z
      .string()
      .regex(/^\d{1,3}(-\d{1,3})?$/)
      .optional()
      .catch(undefined),
  }),
  loader: async ({ params }) => {
    const bookId = Number(params.book);
    const chapter = Number(params.chapter);
    const book = Number.isInteger(bookId) ? getBook(bookId) : undefined;
    if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) {
      throw notFound();
    }
    const data = await bibleChapterFn({ data: { book: book.id, chapter } });
    if (!data) throw notFound();
    return { book, chapter, verses: data.verses };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return { meta: [{ title: "مكتبة الآباء" }, { name: "robots", content: "noindex" }] };
    const { book, chapter, verses } = loaderData;
    const title = `${book.name} ${chapter} — الكتاب المقدس`;
    return {
      meta: [
        { title },
        { name: "description", content: verses.slice(0, 2).join(" ").slice(0, 160) },
        { property: "og:title", content: title },
      ],
    };
  },
  component: ChapterPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ChapterPage() {
  const { book, chapter, verses } = Route.useLoaderData();
  const { v } = Route.useSearch();
  const range = (() => {
    if (!v) return null;
    const [a, b] = v.split("-").map(Number);
    if (!a || a > verses.length) return null;
    return { from: a, to: Math.min(b ?? a, verses.length) };
  })();

  const prev =
    chapter > 1
      ? { book: book.id, chapter: chapter - 1 }
      : book.id > 1
        ? { book: book.id - 1, chapter: BIBLE_BOOKS[book.id - 2]?.chapters ?? 1 }
        : null;
  const next =
    chapter < book.chapters
      ? { book: book.id, chapter: chapter + 1 }
      : book.id < BIBLE_BOOKS.length
        ? { book: book.id + 1, chapter: 1 }
        : null;

  const nav = (
    <div className="flex items-center justify-between gap-2">
      {next ? (
        <Link
          to="/bible/$book/$chapter"
          params={{ book: String(next.book), chapter: String(next.chapter) }}
          className="rounded-lg border bg-card px-4 py-2 text-sm font-semibold hover:border-gold"
        >
          ← التالي
        </Link>
      ) : (
        <span />
      )}
      {prev ? (
        <Link
          to="/bible/$book/$chapter"
          params={{ book: String(prev.book), chapter: String(prev.chapter) }}
          className="rounded-lg border bg-card px-4 py-2 text-sm font-semibold hover:border-gold"
        >
          السابق →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );

  return (
    <PageContainer>
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="مسار التنقل">
        <Link to="/bible" className="hover:text-gold">
          الكتاب المقدس
        </Link>
        {" / "}
        <Link to="/bible/$book" params={{ book: String(book.id) }} className="hover:text-gold">
          {book.name}
        </Link>
      </nav>
      <h1 className="text-2xl font-bold">
        {book.name} {chapter}
      </h1>
      <div className="mt-5">{nav}</div>
      <div className="mt-4">
        <BibleReader book={book.id} chapter={chapter} verses={verses} range={range} />
      </div>
      <div className="mt-8">{nav}</div>
    </PageContainer>
  );
}
