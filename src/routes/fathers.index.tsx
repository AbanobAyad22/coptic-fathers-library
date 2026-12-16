import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { FatherCard } from "@/components/FatherCard";
import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { fathersWithCountsQuery } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

const TITLE = "الآباء — مكتبة الآباء";
const DESCRIPTION =
  "تعرّف على آباء الكنيسة القبطية المعاصرين في مكتبة الآباء، وتصفح كتب وعظات ومقالات وتأملات وأقوال كل أب.";
const URL = siteUrl("/fathers");

export const Route = createFileRoute("/fathers/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(fathersWithCountsQuery());
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: FathersPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function FathersPage() {
  const { data: fathers } = useSuspenseQuery(fathersWithCountsQuery());

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">الآباء</h1>
      <p className="mt-2 text-sm text-muted-foreground">اختر أباً لتتصفح تراثه.</p>
      <div className="mt-6">
        {fathers.length === 0 ? (
          <EmptyState>لم يُضف أي أب بعد.</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fathers.map((father, i) => (
              <FatherCard key={father.id} father={father} count={father.contentCount} index={i} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
