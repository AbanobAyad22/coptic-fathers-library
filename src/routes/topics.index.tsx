import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { topicsWithCountsQuery } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

const TITLE = "المواضيع — مكتبة الآباء";
const DESCRIPTION =
  "تصفح محتوى مكتبة الآباء حسب الموضوع: الصلاة، التوبة، المحبة، الصوم، الاتضاع، الرجاء، الكتاب المقدس والصليب.";
const URL = siteUrl("/topics");

export const Route = createFileRoute("/topics/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(topicsWithCountsQuery());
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
  component: TopicsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function TopicsPage() {
  const { data: topics } = useSuspenseQuery(topicsWithCountsQuery());

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">المواضيع</h1>
      <p className="mt-2 text-sm text-muted-foreground">اختر موضوعاً لتقرأ ما قاله الآباء عنه.</p>
      <div className="mt-6">
        {topics.length === 0 ? (
          <EmptyState>لا توجد مواضيع بعد.</EmptyState>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {topics.map((topic) => (
              <li key={topic.id}>
                <Link
                  to="/topics/$slug"
                  params={{ slug: topic.slug }}
                  className="group flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border bg-card p-4 text-center shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="font-bold text-foreground group-hover:text-gold">
                    {topic.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    عدد المحتويات: {topic.contentCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageContainer>
  );
}
