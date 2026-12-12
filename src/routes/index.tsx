import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { ContentCard } from "@/components/ContentCard";
import { FatherCard } from "@/components/FatherCard";
import { EmptyState, RouteError, RouteNotFound } from "@/components/PageStates";
import { QuoteCard } from "@/components/QuoteCard";
import { SearchBox } from "@/components/SearchBox";
import { homeQuery } from "@/lib/queries";

const DESCRIPTION =
  "مكتبة الآباء تجمع تراث آباء الكنيسة القبطية المعاصرين: كتب، عظات، مقالات، تأملات وأقوال، منظمة وسهلة التصفح.";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(homeQuery());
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

  return (
    <>
      <section className="bg-hero text-primary-foreground dark:text-foreground">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 py-12 text-center sm:py-16">
          <p className="text-sm font-semibold text-gold">تراث آبائي في مكان واحد</p>
          <h1 className="text-3xl font-bold leading-snug sm:text-4xl">أهلاً بك في مكتبة الآباء</h1>
          <p className="max-w-xl leading-relaxed opacity-85">
            كتب وعظات ومقالات وتأملات وأقوال لآباء الكنيسة القبطية المعاصرين، منظمة وسهلة التصفح.
          </p>
          <div className="w-full max-w-xl">
            <SearchBox />
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-10">
        {data.dailyQuote && (
          <section aria-labelledby="daily-quote">
            <h2 id="daily-quote" className="mb-5 text-center text-xl font-bold">
              اقتباس اليوم
            </h2>
            <div className="mx-auto max-w-2xl">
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

        <section>
          <SectionTitle>آخر المحتوى المضاف</SectionTitle>
          {data.latest.length === 0 ? (
            <EmptyState>لا يوجد محتوى بعد.</EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.latest.map((item) => (
                <ContentCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
