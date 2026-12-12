import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { QuoteCard } from "@/components/QuoteCard";
import { fathersQuery, searchQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const DESCRIPTION = "أقوال آباء الكنيسة القبطية المعاصرين في بطاقات يمكن نسخها أو مشاركتها كصورة.";

const quotesFilters = (father: string) => ({ q: "", father, type: "quote", topic: "" });

export const Route = createFileRoute("/quotes")({
  validateSearch: z.object({ father: z.string().default("").catch("") }),
  loaderDeps: ({ search }) => ({ father: search.father }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(searchQuery(quotesFilters(deps.father))),
      context.queryClient.ensureQueryData(fathersQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "الأقوال — مكتبة الآباء" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "الأقوال — مكتبة الآباء" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuotesPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Chip({ father, active, children }: { father: string; active: boolean; children: string }) {
  return (
    <Link
      to="/quotes"
      search={{ father }}
      replace
      className={cn(
        "shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
      )}
    >
      {children}
    </Link>
  );
}

function QuotesPage() {
  const { father } = Route.useSearch();
  const { data: quotes } = useSuspenseQuery(searchQuery(quotesFilters(father)));
  const { data: fathers } = useSuspenseQuery(fathersQuery());

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">أقوال الآباء</h1>
      <p className="mt-2 text-sm text-muted-foreground">انسخ القول أو شاركه كصورة.</p>

      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2">
        <Chip father="" active={father === ""}>
          الكل
        </Chip>
        {fathers.map((f) => (
          <Chip key={f.id} father={f.slug} active={father === f.slug}>
            {f.name}
          </Chip>
        ))}
      </div>

      <div className="mt-5">
        {quotes.length === 0 ? (
          <EmptyState>لا توجد أقوال مضافة بعد.</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {quotes.map((quote) => (
              <QuoteCard key={quote.id} quote={quote} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
