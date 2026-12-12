import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { ContentCard } from "@/components/ContentCard";
import { FatherAvatar } from "@/components/FatherAvatar";
import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { QuoteCard } from "@/components/QuoteCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CONTENT_TYPES, CONTENT_TYPE_LABELS, formatYears } from "@/lib/content-types";
import { fatherPageQuery } from "@/lib/queries";

const LIFE = "life";

export const Route = createFileRoute("/fathers/$slug")({
  validateSearch: z.object({ tab: z.string().default("").catch("") }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(fatherPageQuery(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "مكتبة الآباء" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.father.name} — مكتبة الآباء`;
    const description = loaderData.father.bio.slice(0, 160) || title;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: FatherPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function FatherPage() {
  const { slug } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(fatherPageQuery(slug));
  const { father, contents, lifeStoryHtml } = data;

  const tabs = [...CONTENT_TYPES, LIFE];
  const firstWithContent = CONTENT_TYPES.find((t) => contents.some((c) => c.type === t));
  const active = tabs.includes(tab) ? tab : (firstWithContent ?? LIFE);
  const years = formatYears(father.birthYear, father.reposeYear);

  return (
    <PageContainer>
      <header className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-right">
        <FatherAvatar name={father.name} imageUrl={father.imageUrl} className="w-32 sm:w-36" priority />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{father.name}</h1>
          {years && <p className="mt-1 text-sm font-semibold text-gold">{years}</p>}
          <p className="reading mt-3 text-muted-foreground">{father.bio}</p>
        </div>
      </header>

      <Tabs
        dir="rtl"
        value={active}
        onValueChange={(value) => void navigate({ to: ".", search: { tab: value }, replace: true })}
        className="mt-8"
      >
        <div className="-mx-4 overflow-x-auto px-4">
          <TabsList className="h-11 w-max">
            {CONTENT_TYPES.map((type) => (
              <TabsTrigger key={type} value={type} className="px-4 py-1.5">
                {CONTENT_TYPE_LABELS[type]}
              </TabsTrigger>
            ))}
            <TabsTrigger value={LIFE} className="px-4 py-1.5">
              قصة حياته
            </TabsTrigger>
          </TabsList>
        </div>

        {CONTENT_TYPES.map((type) => {
          const items = contents.filter((c) => c.type === type);
          return (
            <TabsContent key={type} value={type} className="mt-5">
              {items.length === 0 ? (
                <EmptyState>{`لا توجد ${CONTENT_TYPE_LABELS[type]} مضافة بعد.`}</EmptyState>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {items.map((item) =>
                    type === "quote" ? (
                      <QuoteCard key={item.id} quote={item} />
                    ) : (
                      <ContentCard key={item.id} item={item} />
                    ),
                  )}
                </div>
              )}
            </TabsContent>
          );
        })}

        <TabsContent value={LIFE} className="mt-5">
          {lifeStoryHtml ? (
            <article
              className="rich-text reading rounded-xl border bg-card p-5"
              dangerouslySetInnerHTML={{ __html: lifeStoryHtml }}
            />
          ) : (
            <EmptyState>لم تُضف قصة حياته بعد.</EmptyState>
          )}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
