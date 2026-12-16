import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { OfflineBook } from "@/components/OfflineBook";
import { getBook } from "@/lib/bible-books";

export const Route = createFileRoute("/bible/$book/")({
  loader: ({ params }) => {
    const book = getBook(Number(params.book));
    if (!book) throw notFound();
    return { book };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return { meta: [{ title: "مكتبة الآباء" }, { name: "robots", content: "noindex" }] };
    const title = `سفر ${loaderData.book.name} — الكتاب المقدس`;
    return {
      meta: [
        { title },
        { name: "description", content: `اقرأ سفر ${loaderData.book.name} بالعربية.` },
        { property: "og:title", content: title },
      ],
    };
  },
  component: BookPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BookPage() {
  const { book } = Route.useLoaderData();
  return (
    <PageContainer>
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="مسار التنقل">
        <Link to="/bible" className="hover:text-gold">
          الكتاب المقدس
        </Link>
      </nav>
      <h1 className="text-2xl font-bold">{book.name}</h1>
      <p className="mt-2 text-sm text-muted-foreground">اختر الأصحاح ({book.chapters})</p>
      <OfflineBook book={book.id} chapters={book.chapters} />
      <ul className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
        {Array.from({ length: book.chapters }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <Link
              to="/bible/$book/$chapter"
              params={{ book: String(book.id), chapter: String(n) }}
              className="flex min-h-11 items-center justify-center rounded-lg border bg-card text-sm font-semibold hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-ring"
            >
              {n}
            </Link>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
