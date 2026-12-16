import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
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
        <div className="relative mx-auto grid max-w-6xl items-center gap-5 px-4 py-6 sm:px-6 lg:py-20 sm:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8">
          <div className="relative z-10 flex flex-col items-start gap-2 text-right lg:gap-5">
            <h1 className="max-w-2xl font-serif text-2xl font-normal leading-[1.9] text-gold drop-shadow-sm sm:text-3xl lg:text-4xl">
              <strong className="block font-sans font-bold text-white [text-shadow:0_0_18px_rgba(255,236,170,0.75)]">
                أنا هو نور العالم.
              </strong>{" "}
              من يتبعني فلا يمشي في الظلمة بل يكون له نور الحياة.
            </h1>
            <p className="font-serif text-lg text-primary-foreground/80 dark:text-foreground/80 lg:text-xl">
              — يوحنا 8:12
            </p>
            <p className="hidden max-w-xl text-base leading-8 lg:block text-primary-foreground/75 dark:text-foreground/75 lg:text-lg">
              مكتبة تجمع كتب وعظات ومقالات وتأملات آباء الكنيسة القبطية المعاصرين، لتجد ما تبحث عنه
              وتعود إليه بسهولة.
            </p>
          </div>
          <div className="relative z-10 rounded-2xl border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur-md lg:p-6">
            <div className="mb-2 flex items-center justify-between text-sm lg:mb-4 text-primary-foreground/70 dark:text-foreground/70">
              <span>ابحث في المكتبة</span>
              <BookOpen className="size-5 text-gold" aria-hidden />
            </div>
            <div className="[&_input]:bg-card [&_input]:shadow-lg">
              <SearchBox />
            </div>
            <p className="mt-4 hidden text-xs leading-relaxed lg:block text-primary-foreground/60 dark:text-foreground/60">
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
                  className="rise-in w-[42vw] max-w-44 shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <Link
                    to="/fathers/$slug"
                    params={{ slug: father.slug }}
                    className="father-card group flex h-full flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center shadow-soft transition-transform hover:-translate-y-0.5 hover:border-gold/60"
                  >
                    <FatherAvatar name={father.name} imageUrl={father.imageUrl} className="w-20" />
                    <span className="text-sm font-bold leading-snug group-hover:text-gold">
                      {father.name}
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
