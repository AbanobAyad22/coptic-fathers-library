import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

import { ContentCard } from "@/components/ContentCard";
import { FilterSelect } from "@/components/FilterSelect";
import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { QuoteCard } from "@/components/QuoteCard";
import { CONTENT_TYPES, CONTENT_TYPE_LABELS } from "@/lib/content-types";
import { fathersQuery, searchQuery, topicQuery } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

const topicFilters = (topic: string, father: string, type: string) => ({
  q: "",
  father,
  type,
  topic,
});

export const Route = createFileRoute("/topics/$slug")({
  validateSearch: z.object({
    father: z.string().default("").catch(""),
    type: z.string().default("").catch(""),
  }),
  loaderDeps: ({ search }) => ({ father: search.father, type: search.type }),
  loader: async ({ context, params, deps }) => {
    const [topic] = await Promise.all([
      context.queryClient.ensureQueryData(topicQuery(params.slug)),
      context.queryClient.ensureQueryData(
        searchQuery(topicFilters(params.slug, deps.father, deps.type)),
      ),
      context.queryClient.ensureQueryData(fathersQuery()),
    ]);
    return { topic };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: "مكتبة الآباء" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.topic.name} — مواضيع مكتبة الآباء`;
    const description = `ما قاله آباء الكنيسة القبطية المعاصرون عن ${loaderData.topic.name}: كتب، عظات، مقالات، تأملات وأقوال مع ذكر المصدر.`;
    const url = siteUrl(`/topics/${params.slug}`);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: TopicPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function TopicPage() {
  const { slug } = Route.useParams();
  const { father, type } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: topic } = useSuspenseQuery(topicQuery(slug));
  const { data: items } = useSuspenseQuery(searchQuery(topicFilters(slug, father, type)));
  const { data: fathers } = useSuspenseQuery(fathersQuery());

  function update(patch: { father?: string; type?: string }) {
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
  }

  return (
    <PageContainer>
      <p className="text-sm">
        <Link to="/topics" className="font-semibold text-muted-foreground hover:text-gold">
          المواضيع
        </Link>
      </p>
      <h1 className="mt-1 text-2xl font-bold">{topic.name}</h1>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <FilterSelect
          label="الأب"
          value={father}
          onChange={(value) => update({ father: value })}
          options={fathers.map((f) => ({ value: f.slug, label: f.name }))}
        />
        <FilterSelect
          label="نوع المحتوى"
          value={type}
          onChange={(value) => update({ type: value })}
          options={CONTENT_TYPES.map((t) => ({ value: t, label: CONTENT_TYPE_LABELS[t] }))}
        />
      </div>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        عدد النتائج: {items.length}
      </p>
      <div className="mt-3">
        {items.length === 0 ? (
          <EmptyState>لا توجد نتائج في هذا الموضوع. جرّب تغيير الفلاتر.</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.map((item) =>
              item.type === "quote" ? (
                <QuoteCard key={item.id} quote={item} />
              ) : (
                <ContentCard key={item.id} item={item} />
              ),
            )}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
