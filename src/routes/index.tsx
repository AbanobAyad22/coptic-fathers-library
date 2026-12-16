import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Library, Quote } from "lucide-react";
import type { ReactNode } from "react";

import { FatherCard } from "@/components/FatherCard";
import { EmptyState, RouteError, RouteNotFound } from "@/components/PageStates";
import { QuoteCard } from "@/components/QuoteCard";
import { SearchBox } from "@/components/SearchBox";
import { formatRef } from "@/lib/bible-books";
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
    <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">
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
      <section className="hero-pattern overflow-hidden bg-hero text-primary-foreground dark:text-foreground">
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8">
          <div className="relative z-10 flex flex-col items-start gap-5 text-right">
            <p className="flex items-center gap-2 text-sm font-semibold text-gold">
              <span className="h-px w-8 bg-gold" aria-hidden /> تراث آبائي في مكان واحد
            </p>
            <h1 className="max-w-2xl text-4xl font-bold leading-[1.25] tracking-tight sm:text-5xl lg:text-6xl">
              كلمةٌ حيّة، <span className="text-gold">وذاكرةٌ لا تنقطع</span>
            </h1>
            <p className="max-w-xl text-base leading-8 text-primary-foreground/75 dark:text-foreground/75 sm:text-lg">
              مكتبة تجمع كتب وعظات ومقالات وتأملات آباء الكنيسة القبطية المعاصرين، لتجد ما تبحث عنه
              وتعود إليه بسهولة.
            </p>
          </div>
          <div className="relative z-10 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-md sm:p-6">
            <div className="mb-4 flex items-center justify-between text-sm text-primary-foreground/70 dark:text-foreground/70">
              <span>ابحث في المكتبة</span>
              <BookOpen className="size-5 text-gold" aria-hidden />
            </div>
            <div className="[&_input]:bg-card [&_input]:shadow-lg">
              <SearchBox />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-primary-foreground/60 dark:text-foreground/60">
              ابحث باسم الأب أو العنوان أو الموضوع أو أي كلمة تتذكرها.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-12 sm:px-6 lg:px-8">
        <nav aria-label="استكشف المكتبة" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <LinkTile
            to="/fathers"
            icon={<Library />}
            title="الآباء"
            detail={`${data.fathers.length} أب`}
          />
          <LinkTile to="/quotes" icon={<Quote />} title="الأقوال" detail="كلمات للتأمل" />
          <LinkTile
            to="/search"
            icon={<BookOpen />}
            title="كل المحتوى"
            detail="كتب وعظات ومقالات"
          />
        </nav>

        <DailyReading />

        {verse && (
          <section aria-labelledby="daily-verse" className="section-rule">
            <p className="mb-1 text-xs font-bold tracking-widest text-gold">من الكتاب المقدس</p>
            <h2 id="daily-verse" className="mb-4 text-2xl font-bold">
              آية اليوم
            </h2>
            <Link
              to="/bible/$book/$chapter"
              params={{ book: String(verse.book), chapter: String(verse.chapter) }}
              search={{ v: String(verse.verse) }}
              className="mx-auto block max-w-3xl rounded-2xl border bg-card p-6 text-center shadow-soft transition-transform hover:-translate-y-0.5 hover:border-gold/60"
            >
              <p className="font-serif text-xl leading-loose sm:text-2xl">«{verse.text}»</p>
              <p className="mt-3 text-sm font-bold text-gold">
                {formatRef({ book: verse.book, chapter: verse.chapter, from: verse.verse })}
              </p>
            </Link>
          </section>
        )}

        {data.dailyQuote && (
          <section aria-labelledby="daily-quote" className="section-rule">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-bold tracking-widest text-gold">للتأمل اليوم</p>
                <h2 id="daily-quote" className="text-2xl font-bold">
                  اقتباس اليوم
                </h2>
              </div>
              <Link
                to="/quotes"
                className="hidden items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-gold sm:flex"
              >
                كل الأقوال <ArrowLeft className="size-4" />
              </Link>
            </div>
            <div className="mx-auto max-w-3xl">
              <QuoteCard quote={data.dailyQuote} featured />
            </div>
          </section>
        )}

        <section>
          <SectionTitle>الآباء</SectionTitle>
          {data.fathers.length === 0 ? (
            <EmptyState>لم يُضف أي أب بعد.</EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.fathers.map((father) => (
                <FatherCard key={father.id} father={father} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function LinkTile({
  to,
  icon,
  title,
  detail,
}: {
  to: "/fathers" | "/quotes" | "/search";
  icon: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-xl border bg-card px-5 py-4 shadow-soft transition-transform hover:-translate-y-0.5 hover:border-gold/60"
    >
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-gold [&_svg]:size-5"
        aria-hidden
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-foreground group-hover:text-gold">{title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>
      </span>
      <ArrowLeft
        className="mr-auto size-4 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-gold"
        aria-hidden
      />
    </Link>
  );
}
