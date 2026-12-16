import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Cross } from "lucide-react";
import type { CSSProperties } from "react";

import { EmptyState, RouteError, RouteNotFound } from "@/components/PageStates";
import { SearchBox } from "@/components/SearchBox";
import { formatRef } from "@/lib/bible-books";
import { ContinueReading } from "@/components/ContinueReading";
import { DailyReading } from "@/components/DailyReading";
import { verseOfDayQuery } from "@/lib/bible-queries";
import { homeQuery } from "@/lib/queries";

const DESCRIPTION =
  "مكتبة الآباء تجمع تراث آباء الكنيسة القبطية المعاصرين: كتب، عظات، مقالات، تأملات وأقوال، منظمة وسهلة التصفح.";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(homeQuery()),
      context.queryClient.ensureQueryData(verseOfDayQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "مكتبة الآباء — تراث آباء الكنيسة القبطية المعاصرين" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "مكتبة الآباء" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-bold">
      <span className="h-6 w-1 rounded-full bg-gold" aria-hidden />
      {children}
    </h2>
  );
}

function Index() {
  const { data } = useSuspenseQuery(homeQuery());
  const { data: verse } = useSuspenseQuery(verseOfDayQuery());

  return (
    <>
      <section className="hero-pattern relative z-20 overflow-hidden bg-hero text-primary-foreground dark:text-foreground">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-gold/25 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-7 px-5 pb-9 pt-8 sm:px-6 sm:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-20">
          <div className="relative z-10 flex flex-col items-center gap-4 text-center sm:items-start sm:text-right lg:gap-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-bold text-gold">
              <BookOpen className="size-3.5" aria-hidden />
              مكتبة الآباء
            </span>
            <h1 className="max-w-2xl font-serif text-2xl font-normal leading-[1.9] text-gold drop-shadow-sm sm:text-3xl lg:text-4xl">
              <strong className="block font-sans text-3xl font-extrabold leading-snug text-white [text-shadow:0_0_24px_rgba(255,236,170,0.8)] sm:text-4xl lg:text-5xl">
                أنا هو نور العالم.
              </strong>{" "}
              من يتبعني فلا يمشي في الظلمة بل يكون له نور الحياة.
            </h1>
            <p className="flex items-center gap-3 font-serif text-base text-primary-foreground/80 dark:text-foreground/80 lg:text-lg">
              <span className="h-px w-8 bg-gold/60" aria-hidden />
              يوحنا 8:12
              <span className="h-px w-8 bg-gold/60 sm:hidden" aria-hidden />
            </p>
            <p className="hidden max-w-xl text-base leading-8 text-primary-foreground/75 dark:text-foreground/75 lg:block lg:text-lg">
              مكتبة تجمع كتب وعظات ومقالات وتأملات آباء الكنيسة القبطية المعاصرين، لتجد ما تبحث عنه
              وتعود إليه بسهولة.
            </p>
          </div>
          <div className="relative z-10 w-full">
            <SearchBox pill />
            <p className="mt-3 text-center text-xs text-primary-foreground/60 dark:text-foreground/60 sm:text-right">
              ابحث باسم الأب أو العنوان أو الموضوع أو أي كلمة تتذكرها.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <ContinueReading />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[1.4fr_1fr]">
          {verse ? (
            <section
              aria-labelledby="daily-verse"
              className="flex flex-col justify-center rounded-2xl border bg-card p-3 shadow-soft sm:p-6"
            >
              <p className="text-xs font-bold tracking-widest text-gold">من الكتاب المقدس</p>
              <h2 id="daily-verse" className="mt-1 text-lg font-bold">
                آية اليوم
              </h2>
              <Link
                to="/bible/$book/$chapter"
                params={{ book: String(verse.book), chapter: String(verse.chapter) }}
                search={{ v: String(verse.verse) }}
                className="mt-3 block hover:text-gold"
              >
                <p className="font-serif text-sm leading-loose sm:text-xl">«{verse.text}»</p>
                <p className="mt-2 text-sm font-bold text-gold">
                  {formatRef({ book: verse.book, chapter: verse.chapter, from: verse.verse })}
                </p>
              </Link>
            </section>
          ) : null}
          <DailyReading />
        </div>

        <section>
          <div className="mb-5 flex items-center justify-between gap-3">
            <SectionTitle>الآباء</SectionTitle>
            <Link to="/fathers" className="text-sm font-bold text-gold hover:underline">
              عرض الكل
            </Link>
          </div>
          {data.fathers.length === 0 ? (
            <EmptyState>لم يُضف أي أب بعد.</EmptyState>
          ) : (
            <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
              {data.fathers.map((father, i) => (
                <li
                  key={father.id}
                  style={{ "--i": i } as CSSProperties}
                  className="rise-in w-[44vw] max-w-48 shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <Link
                    to="/fathers/$slug"
                    params={{ slug: father.slug }}
                    className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-3xl bg-hero shadow-lg ring-1 ring-gold/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-gold active:scale-[0.97]"
                  >
                    {father.imageUrl ? (
                      <img
                        src={father.imageUrl}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-gold/40">
                        <Cross className="size-16" strokeWidth={1.2} aria-hidden />
                      </span>
                    )}
                    <span
                      className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
                      aria-hidden
                    />
                    <span className="relative z-10 p-3.5 text-right">
                      <span className="mb-1.5 block h-0.5 w-8 rounded-full bg-gold" aria-hidden />
                      <span className="block text-sm font-bold leading-snug text-white">
                        {father.name}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
