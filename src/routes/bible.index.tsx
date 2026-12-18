import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { bibleSearchFn } from "@/lib/bible.functions";
import { BIBLE_BOOKS, formatRef, getBook } from "@/lib/bible-books";
import { useBibleState } from "@/lib/bible-store";
import { siteUrl } from "@/lib/site";

const TITLE = "الكتاب المقدس — مكتبة الآباء";
const DESCRIPTION = "الكتاب المقدس بالعربية (ترجمة سميث وفان دايك) للقراءة والبحث في الآيات.";
const URL = siteUrl("/bible");

export const Route = createFileRoute("/bible/")({
  validateSearch: z.object({
    q: z.string().max(100).default("").catch(""),
    book: z.number().int().min(1).max(66).optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => ({ q: search.q.trim(), book: search.book }),
  loader: async ({ deps }) =>
    deps.q ? await bibleSearchFn({ data: { q: deps.q, book: deps.book } }) : null,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: BiblePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BookGrid({ testament, title }: { testament: "OT" | "NT"; title: string }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {BIBLE_BOOKS.filter((b) => b.testament === testament).map((book) => (
          <li key={book.id}>
            <Link
              to="/bible/$book"
              params={{ book: String(book.id) }}
              className="flex min-h-12 items-center justify-center rounded-lg border bg-card px-3 py-2 text-center text-sm font-semibold shadow-soft transition-colors hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-ring"
            >
              {book.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BiblePage() {
  const { q, book } = Route.useSearch();
  const result = Route.useLoaderData();
  const navigate = useNavigate({ from: "/bible/" });
  const [text, setText] = useState(q);
  const { lastRead } = useBibleState();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void navigate({ search: (prev) => ({ ...prev, q: text.trim() }) });
  };

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">الكتاب المقدس</h1>
      <p className="mt-2 text-sm text-muted-foreground">ترجمة سميث وفان دايك (١٨٦٥) — ملك عام.</p>

      <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
        {lastRead && (
          <Link
            to="/bible/$book/$chapter"
            params={{ book: String(lastRead.book), chapter: String(lastRead.chapter) }}
            {...(lastRead.verse ? { search: { v: String(lastRead.verse) } } : {})}
            className="rounded-lg border-2 border-gold/60 bg-card px-3 py-2 hover:text-gold"
          >
            تابع القراءة: {formatRef({ ...lastRead, from: lastRead.verse })}
          </Link>
        )}
        <Link to="/bible/plan" className="rounded-lg border bg-card px-3 py-2 hover:border-gold">
          خطة القراءة
        </Link>
        <Link to="/bible/my" className="rounded-lg border bg-card px-3 py-2 hover:border-gold">
          علاماتي وملاحظاتي
        </Link>
      </div>

      <form onSubmit={submit} className="mt-5 flex flex-wrap gap-2" role="search">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={100}
          placeholder="ابحث في الآيات، مثل: المحبة لا تسقط"
          aria-label="بحث في الكتاب المقدس"
          className="min-h-11 min-w-0 flex-1 rounded-lg border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
        />
        <select
          value={book ?? ""}
          onChange={(e) =>
            void navigate({
              search: (prev) => ({
                ...prev,
                q: text.trim() || prev.q,
                book: e.target.value ? Number(e.target.value) : undefined,
              }),
            })
          }
          aria-label="السفر"
          className="min-h-11 rounded-lg border bg-card px-2 text-sm"
        >
          <option value="">كل الأسفار</option>
          {BIBLE_BOOKS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="min-h-11 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          بحث
        </button>
      </form>

      {result ? (
        <section className="mt-6" aria-live="polite">
          <p className="mb-3 text-sm text-muted-foreground">
            {result.hits.length === 0
              ? "لا توجد آيات مطابقة."
              : `${result.hits.length}${result.truncated ? "+" : ""} آية`}
          </p>
          <ul className="space-y-3">
            {result.hits.map((hit) => (
              <li key={`${hit.book}-${hit.chapter}-${hit.verse}`}>
                <Link
                  to="/bible/$book/$chapter"
                  params={{ book: String(hit.book), chapter: String(hit.chapter) }}
                  search={{ v: String(hit.verse) }}
                  className="block rounded-xl border bg-card p-4 shadow-soft hover:border-gold focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <p className="font-serif leading-loose">{hit.text}</p>
                  <p className="mt-1 text-xs font-bold text-gold">
                    {getBook(hit.book)?.name} {hit.chapter}:{hit.verse}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <BookGrid testament="OT" title="العهد القديم" />
          <BookGrid testament="NT" title="العهد الجديد" />
        </>
      )}
    </PageContainer>
  );
}
