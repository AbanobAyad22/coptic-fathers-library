import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  FileText,
  Mic,
  Quote,
  ScrollText,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";

import { ContentCard } from "@/components/ContentCard";
import { FatherAvatar } from "@/components/FatherAvatar";
import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { QuoteCard } from "@/components/QuoteCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CONTENT_TYPES,
  CONTENT_TYPE_LABELS,
  formatYears,
  type ContentType,
} from "@/lib/content-types";
import { fatherPageQuery } from "@/lib/queries";

const LIFE = "life";

const TAB_ICONS: Record<ContentType, LucideIcon> = {
  book: BookOpen,
  sermon: Mic,
  article: FileText,
  meditation: Sparkles,
  quote: Quote,
};

const PILL =
  "group h-10 gap-2 rounded-full border bg-card px-4 text-sm font-semibold text-muted-foreground shadow-none hover:border-gold/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-0 data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md";
const COUNT =
  "rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground group-data-[state=active]:bg-white/20 group-data-[state=active]:text-primary-foreground";
const PANEL =
  "mt-5 max-h-[65vh] overflow-y-auto overscroll-contain rounded-xl pb-2 [scrollbar-width:thin] lg:max-h-[70vh] duration-300 animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none";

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

  useEffect(() => {
    document
      .querySelector<HTMLElement>('[role="tab"][data-state="active"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [active]);
  const years = formatYears(father.birthYear, father.reposeYear);

  return (
    <PageContainer>
      <header className="rise-in relative flex flex-col items-center gap-5 overflow-hidden rounded-2xl border bg-card p-6 text-center shadow-soft sm:flex-row sm:items-start sm:text-right">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-hero" aria-hidden />
        <FatherAvatar
          name={father.name}
          imageUrl={father.imageUrl}
          className="relative mt-6 w-32 border-4 border-card sm:w-36"
          priority
        />
        <div className="relative min-w-0 sm:pt-[5.5rem]">
          <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{father.name}</h1>
          {years && <p className="mt-1 text-sm font-semibold text-gold">{years}</p>}
          <p className="reading mt-3 text-muted-foreground">{father.bio}</p>
        </div>
      </header>

      <Tabs
        dir="rtl"
        value={active}
        onValueChange={(value) => void navigate({ to: ".", search: { tab: value }, replace: true })}
        className="mt-8 min-w-0"
      >
        <div className="sticky top-14 z-20 -mx-4 max-w-[100vw] overflow-x-auto overscroll-x-contain bg-background/90 px-4 pb-2 pt-2 backdrop-blur [mask-image:linear-gradient(to_right,transparent,black_1.25rem,black_calc(100%-1.25rem),transparent)] [scrollbar-width:none] md:[scrollbar-width:thin] lg:top-16 [&::-webkit-scrollbar]:hidden">
          <TabsList className="h-auto w-max gap-2 bg-transparent p-0">
            {CONTENT_TYPES.map((type) => {
              const Icon = TAB_ICONS[type];
              const count = contents.filter((c) => c.type === type).length;
              return (
                <TabsTrigger key={type} value={type} className={PILL}>
                  <Icon className="size-4" aria-hidden />
                  {CONTENT_TYPE_LABELS[type]}
                  <span className={COUNT}>{count}</span>
                </TabsTrigger>
              );
            })}
            <TabsTrigger value={LIFE} className={PILL}>
              <ScrollText className="size-4" aria-hidden />
              قصة حياته
            </TabsTrigger>
          </TabsList>
        </div>

        {CONTENT_TYPES.map((type) => {
          const items = contents.filter((c) => c.type === type);
          return (
            <TabsContent key={type} value={type} className={PANEL}>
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

        <TabsContent value={LIFE} className={PANEL}>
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
