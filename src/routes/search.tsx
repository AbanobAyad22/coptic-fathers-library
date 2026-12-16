import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { ContentCard } from "@/components/ContentCard";
import { FilterSelect } from "@/components/FilterSelect";
import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bibleSearchFn } from "@/lib/bible.functions";
import { formatRef } from "@/lib/bible-books";
import { CONTENT_TYPES, CONTENT_TYPE_LABELS } from "@/lib/content-types";
import { fathersQuery, searchQuery, topicsQuery } from "@/lib/queries";

const DESCRIPTION =
  "ابحث بالكلمات داخل كل محتوى مكتبة الآباء، مع فلاتر للأب ونوع المحتوى والموضوع.";

export const Route = createFileRoute("/search")({
  validateSearch: z.object({
    q: z.string().default("").catch(""),
    father: z.string().default("").catch(""),
    type: z.string().default("").catch(""),
    topic: z.string().default("").catch(""),
    limit: z.number().int().min(60).max(240).default(60).catch(60),
  }),
  loaderDeps: ({ search }) => ({
    q: search.q,
    father: search.father,
    type: search.type,
    topic: search.topic,
    limit: search.limit,
  }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(searchQuery(deps)),
      context.queryClient.ensureQueryData(fathersQuery()),
      context.queryClient.ensureQueryData(topicsQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "البحث — مكتبة الآباء" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "البحث — مكتبة الآباء" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SearchPage() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: results } = useSuspenseQuery(searchQuery(filters));
  const { data: fathers } = useSuspenseQuery(fathersQuery());
  const { data: topics } = useSuspenseQuery(topicsQuery());
  const [text, setText] = useState(filters.q);
  const bibleQ = filters.q.trim();
  const { data: bible } = useQuery({
    queryKey: ["bible-search-inline", bibleQ],
    queryFn: () => bibleSearchFn({ data: { q: bibleQ } }),
    enabled: bibleQ.length > 0 && !filters.father && !filters.type && !filters.topic,
    staleTime: 5 * 60_000,
  });

  useEffect(() => setText(filters.q), [filters.q]);

  function update(patch: Partial<typeof filters>) {
    void navigate({ to: ".", search: (prev) => ({ ...prev, limit: 60, ...patch }), replace: true });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    update({ q: text.trim() });
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">البحث في المكتبة</h1>

      <form onSubmit={submit} role="search" className="mt-5 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب كلمة للبحث داخل كل المحتوى…"
          aria-label="كلمات البحث"
          className="h-11 bg-card text-base"
        />
        <Button type="submit" className="h-11 shrink-0">
          <Search className="size-4" />
          بحث
        </Button>
      </form>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <FilterSelect
          label="الأب"
          value={filters.father}
          onChange={(father) => update({ father })}
          options={fathers.map((f) => ({ value: f.slug, label: f.name }))}
        />
        <FilterSelect
          label="نوع المحتوى"
          value={filters.type}
          onChange={(type) => update({ type })}
          options={CONTENT_TYPES.map((t) => ({ value: t, label: CONTENT_TYPE_LABELS[t] }))}
        />
        <FilterSelect
          label="الموضوع"
          value={filters.topic}
          onChange={(topic) => update({ topic })}
          options={topics.map((t) => ({ value: t.slug, label: t.name }))}
        />
      </div>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        عدد النتائج: {results.length}
      </p>
      <div className="mt-3">
        {results.length === 0 ? (
          <EmptyState>
            {bible && bible.hits.length > 0
              ? "لا توجد نتائج في المكتبة، لكن وُجدت آيات من الكتاب المقدس أدناه."
              : "لا توجد نتائج مطابقة. جرّب كلمات أخرى أو غيّر الفلاتر."}
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {results.map((item) => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
      {bible && bible.hits.length > 0 && (
        <section className="mt-8" aria-label="نتائج الكتاب المقدس">
          <h2 className="text-lg font-bold">
            من الكتاب المقدس
            <span className="ms-2 text-sm font-normal text-muted-foreground">
              {bible.truncated ? `أول ${bible.hits.length}` : bible.hits.length} آية
            </span>
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2">
            {bible.hits.slice(0, 20).map((v) => (
              <Link
                key={`${v.book}:${v.chapter}:${v.verse}`}
                to="/bible/$book/$chapter"
                params={{ book: String(v.book), chapter: String(v.chapter) }}
                search={{ v: String(v.verse) }}
                className="block rounded-lg border bg-card px-4 py-3 text-sm hover:border-gold/60"
              >
                <span className="line-clamp-3 font-serif leading-loose">{v.text}</span>
                <span className="mt-1 block text-xs font-bold text-gold">
                  {formatRef({ book: v.book, chapter: v.chapter, from: v.verse })}
                </span>
              </Link>
            ))}
          </div>
          {bible.hits.length > 20 && (
            <Link
              to="/bible"
              search={{ q: bibleQ }}
              className="mt-3 inline-block text-sm font-bold text-gold hover:underline"
            >
              كل نتائج الكتاب المقدس
            </Link>
          )}
        </section>
      )}
      {results.length >= filters.limit && filters.limit < 240 && (
        <div className="mt-6 text-center">
          <Button
            variant="outline"
            onClick={() =>
              void navigate({
                to: ".",
                search: (prev) => ({ ...prev, limit: Math.min(filters.limit + 60, 240) }),
                replace: true,
                resetScroll: false,
              })
            }
          >
            عرض المزيد
          </Button>
        </div>
      )}
    </PageContainer>
  );
}
