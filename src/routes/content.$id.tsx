import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { useEffect } from "react";

import { AddToCollection } from "@/components/AddToCollection";
import { FavoriteButton } from "@/components/FavoriteButton";
import { RouteError, RouteNotFound } from "@/components/PageStates";
import { ReadingProgress } from "@/components/ReadingProgress";
import { RelatedContent } from "@/components/RelatedContent";
import { ShareButton } from "@/components/ShareButton";
import { TableOfContents } from "@/components/TableOfContents";
import { Badge } from "@/components/ui/badge";
import { CONTENT_TYPE_SINGULAR } from "@/lib/content-types";
import { SaveNote } from "@/components/SaveNote";
import { ShareSelection } from "@/components/ShareSelection";
import { StartGroup } from "@/components/StartGroup";
import { recordViewFn } from "@/lib/library.functions";
import { contentQuery } from "@/lib/queries";
import { getProgress, recordView, saveProgress } from "@/lib/reading-history";

export const Route = createFileRoute("/content/$id")({
  validateSearch: (s: Record<string, unknown>): { group?: string } =>
    typeof s["group"] === "string" ? { group: s["group"] } : {},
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
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: loaderData.title,
            inLanguage: "ar",
            datePublished: loaderData.createdAt,
            author: { "@type": "Person", name: loaderData.fatherName },
            ...(loaderData.source ? { isBasedOn: loaderData.source } : {}),
          }).replace(/</g, "\\u003c"),
        },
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

function readingMinutes(html: string): number {
  const words = html
    .replace(/<[^>]*>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function ContentPage() {
  const { id } = Route.useParams();
  const { group } = Route.useSearch();
  const { data: item } = useSuspenseQuery(contentQuery(id));
  const date = new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "long",
    timeZone: "Africa/Cairo",
  }).format(new Date(item.createdAt));
  const minutes = readingMinutes(item.html);

  useEffect(() => {
    recordView({
      id: item.id,
      title: item.title,
      type: item.type,
      fatherSlug: item.fatherSlug,
      fatherName: item.fatherName,
    });
  }, [item.id, item.title, item.type, item.fatherSlug, item.fatherName]);

  useEffect(() => {
    // Count one read per browser session so refreshing does not inflate the number.
    const key = `viewed:${item.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    void recordViewFn({ data: { id: item.id } }).catch(() => undefined);
  }, [item.id]);

  useEffect(() => {
    const article = document.getElementById("article-body");
    if (!article) return;
    const span = () => article.offsetHeight + article.offsetTop - window.innerHeight;
    const saved = getProgress(item.id);
    if (saved > 0.02 && saved < 0.98 && !window.location.hash) {
      window.scrollTo({ top: saved * Math.max(1, span()) });
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => saveProgress(item.id, window.scrollY / Math.max(1, span())), 400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [item.id]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <ReadingProgress />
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
        <span> · {minutes} د للقراءة</span>
      </p>

      <TableOfContents containerId="article-body" html={item.html} />

      <article
        id="article-body"
        className="rich-text reading mt-8 border-t pt-8"
        dangerouslySetInnerHTML={{ __html: item.html }}
      />

      <aside className="mt-8 min-w-0 break-words rounded-xl border bg-card p-4 text-sm [overflow-wrap:anywhere]">
        {item.source && (
          <p>
            <span className="font-bold">المصدر: </span>
            {item.source}
          </p>
        )}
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
        <AddToCollection contentId={item.id} />
        <SaveNote contentId={item.id} />
        <StartGroup contentId={item.id} title={item.title} />
        {group && <ShareSelection groupId={group} />}
      </div>

      <RelatedContent fatherSlug={item.fatherSlug} excludeId={item.id} />
    </div>
  );
}
