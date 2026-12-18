import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ChevronLeft } from "lucide-react";
import type { CSSProperties } from "react";

import { FatherAvatar } from "@/components/FatherAvatar";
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
      <section className="hero-pattern relative z-20 bg-hero text-primary-foreground dark:text-foreground">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-gold/25 blur-3xl" />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-3 px-5 pb-4 pt-4 sm:gap-7 sm:px-6 sm:pb-9 sm:pt-8 sm:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-20">
          <div className="relative z-10 flex flex-col items-center gap-2 text-center sm:items-start sm:gap-4 sm:text-right lg:gap-5">
            <span className="hidden items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-bold text-gold sm:inline-flex">
              <BookOpen className="size-3.5" aria-hidden />
              مكتبة الآباء
            </span>
            <h1 className="max-w-2xl font-serif text-base font-normal leading-[1.8] sm:text-2xl sm:leading-[1.9] text-gold drop-shadow-sm sm:text-3xl lg:text-4xl">
              <strong className="block font-sans text-2xl font-extrabold leading-snug text-white [text-shadow:0_0_24px_rgba(255,236,170,0.8)] sm:text-4xl lg:text-5xl">
                أنا هو نور العالم.
              </strong>{" "}
              من يتبعني فلا يمشي في الظلمة بل يكون له نور الحياة.
            </h1>
            <p className="flex items-center gap-3 font-serif text-sm text-primary-foreground/80 dark:text-foreground/80 lg:text-lg">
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
            <p className="mt-3 hidden text-center text-xs text-primary-foreground/60 dark:text-foreground/60 sm:block sm:text-right">
              ابحث باسم الأب أو العنوان أو الموضوع أو أي كلمة تتذكرها.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-4 pt-4 sm:gap-10 sm:px-6 sm:pt-10 lg:px-8">
        <ContinueReading />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[1.4fr_1fr]">
          {verse ? (
            <section
              aria-labelledby="daily-verse"
              className="flex flex-col justify-center rounded-2xl border bg-card p-3 shadow-soft sm:p-6"
            >
              <p className="hidden text-xs font-bold tracking-widest text-gold sm:block">
                من الكتاب المقدس
              </p>
              <h2 id="daily-verse" className="text-base font-bold sm:mt-1 sm:text-lg">
                آية اليوم
              </h2>
              <Link
                to="/bible/$book/$chapter"
                params={{ book: String(verse.book), chapter: String(verse.chapter) }}
                search={{ v: String(verse.verse) }}
                className="mt-1.5 block hover:text-gold sm:mt-3"
              >
                <p className="line-clamp-3 font-serif text-xs leading-relaxed sm:line-clamp-none sm:text-xl sm:leading-loose">
                  «{verse.text}»
                </p>
                <p className="mt-1 text-xs font-bold text-gold sm:mt-2 sm:text-sm">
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
            <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
              {data.fathers.slice(0, 6).map((father, i) => (
                <li
                  key={father.id}
                  style={{ "--i": i } as CSSProperties}
                  className="rise-in w-[84px] shrink-0 snap-start sm:w-auto"
                >
                  <Link
                    to="/fathers/$slug"
                    params={{ slug: father.slug }}
                    className="group flex flex-col items-center gap-2 text-center transition-all active:scale-[0.97] sm:flex-row sm:gap-3.5 sm:rounded-2xl sm:border sm:border-border/60 sm:bg-card sm:p-3 sm:text-start sm:shadow-soft sm:hover:border-gold/60"
                  >
                    <FatherAvatar
                      name={father.name}
                      imageUrl={father.imageUrl}
                      className="size-[72px] shrink-0 sm:size-14"
                    />
                    <span className="line-clamp-2 min-w-0 text-xs font-bold leading-snug group-hover:text-gold sm:flex-1 sm:text-[15px]">
                      {father.name}
                    </span>
                    <ChevronLeft className="hidden size-5 sm:block shrink-0 text-gold transition-transform group-hover:-translate-x-1" />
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
