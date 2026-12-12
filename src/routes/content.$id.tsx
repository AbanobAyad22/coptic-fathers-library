import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { FavoriteButton } from "@/components/FavoriteButton";
import { RouteError, RouteNotFound } from "@/components/PageStates";
import { ShareButton } from "@/components/ShareButton";
import { Badge } from "@/components/ui/badge";
import { CONTENT_TYPE_SINGULAR } from "@/lib/content-types";
import { contentQuery } from "@/lib/queries";

export const Route = createFileRoute("/content/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(contentQuery(params.id)),
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "مكتبة الآباء" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.title} — ${loaderData.fatherName}`;
    const description = loaderData.excerpt.slice(0, 160) || title;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ContentPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function isHttpUrl(value: string | null): value is string {
  return !!value && /^https?:\/\//i.test(value);
}

function ContentPage() {
  const { id } = Route.useParams();
  const { data: item } = useSuspenseQuery(contentQuery(id));
  const date = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long", timeZone: "Africa/Cairo" }).format(
    new Date(item.createdAt),
  );

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{CONTENT_TYPE_SINGULAR[item.type]}</Badge>
        {item.topicName && item.topicSlug && (
          <Link to="/search" search={{ topic: item.topicSlug }}>
            <Badge variant="outline">{item.topicName}</Badge>
          </Link>
        )}
      </div>

      <h1 className="mt-4 text-2xl font-bold leading-snug sm:text-3xl">{item.title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        <Link
          to="/fathers/$slug"
          params={{ slug: item.fatherSlug }}
          className="font-bold text-foreground hover:text-gold"
        >
          {item.fatherName}
        </Link>
        <span> · أُضيف في {date}</span>
      </p>

      <article
        className="rich-text reading mt-8 border-t pt-8"
        dangerouslySetInnerHTML={{ __html: item.html }}
      />

      <aside className="mt-8 rounded-xl border bg-card p-4 text-sm">
        <p>
          <span className="font-bold">المصدر: </span>
          {item.source || "غير مذكور"}
        </p>
        {isHttpUrl(item.sourceUrl) && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 font-semibold text-gold hover:underline"
          >
            <ExternalLink className="size-4" />
            فتح رابط المصدر
          </a>
        )}
      </aside>

      <div className="mt-6 flex flex-wrap gap-2">
        <ShareButton title={item.title} text={`${item.title} — ${item.fatherName}`} />
        <FavoriteButton contentId={item.id} />
      </div>
    </div>
  );
}
