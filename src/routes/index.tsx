import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookMarked, BookOpen, Library, Quote } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { FatherAvatar } from "@/components/FatherAvatar";
import { EmptyState, RouteError, RouteNotFound } from "@/components/PageStates";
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
      <section className="hero-pattern overflow-hidden bg-hero text-primary-foreground dark:text-foreground">
        <div className="relative mx-auto grid max-w-6xl items-center gap-5 px-4 py-6 sm:gap-10 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8">
          <div className="relative z-10 flex flex-col items-start gap-2 text-right sm:gap-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-gold">
              <span className="h-px w-8 bg-gold" aria-hidden /> تراث آبائي في مكان واحد
            </p>
            <h1 className="max-w-2xl text-2xl font-bold leading-[1.25] sm:text-5xl tracking-tight lg:text-6xl">
              كلمةٌ حيّة، <span className="text-gold">وذاكرةٌ لا تنقطع</span>
            </h1>
            <p className="hidden max-w-xl text-base leading-8 sm:block text-primary-foreground/75 dark:text-foreground/75 sm:text-lg">
              مكتبة تجمع كتب وعظات ومقالات وتأملات آباء الكنيسة القبطية المعاصرين، لتجد ما تبحث عنه
              وتعود إليه بسهولة.
            </p>
          </div>
          <div className="relative z-10 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-md sm:p-6 max-sm:p-3">
            <div className="mb-2 flex items-center justify-between text-sm sm:mb-4 text-primary-foreground/70 dark:text-foreground/70">
              <span>ابحث في المكتبة</span>
              <BookOpen className="size-5 text-gold" aria-hidden />
            </div>
            <div className="[&_input]:bg-card [&_input]:shadow-lg">
              <SearchBox />
            </div>
            <p className="mt-4 hidden text-xs leading-relaxed sm:block text-primary-foreground/60 dark:text-foreground/60">
              ابحث باسم الأب أو العنوان أو الموضوع أو أي كلمة تتذكرها.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="استكشف المكتبة" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <LinkTile
            to="/fathers"
            icon={<Library />}
            title="الآباء"
            detail={`${data.fathers.length} أب`}
          />
          <LinkTile to="/quotes" icon={<Quote />} title="الأقوال" detail="كلمات للتأمل" />
          <LinkTile to="/bible" icon={<BookMarked />} title="الكتاب المقدس" detail="قراءة وبحث" />
          <LinkTile to="/search" icon={<BookOpen />} title="كل المحتوى" detail="كتب وعظات" />
        </nav>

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
            <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
              {data.fathers.map((father, i) => (
                <li
                  key={father.id}
                  style={{ "--i": i } as CSSProperties}
                  className="rise-in w-36 shrink-0 snap-start sm:w-auto"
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

function LinkTile({
  to,
  icon,
  title,
  detail,
}: {
  to: "/fathers" | "/quotes" | "/search" | "/bible";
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
