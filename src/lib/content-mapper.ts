import type { ContentItemDTO, ContentType } from "./content-types";

export type ContentRow = {
  id: string;
  title: string;
  body: string;
  type: ContentType;
  source: string;
  source_url: string | null;
  created_at: string;
  father: { slug: string; name: string } | null;
  topic: { name: string; slug: string } | null;
};

export const CONTENT_ROW_SELECT =
  "id,title,body,type,source,source_url,created_at,father:fathers(slug,name),topic:topics(name,slug)";

export function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|h[1-6]|li|blockquote)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function toItem(r: ContentRow): ContentItemDTO {
  const text = htmlToText(r.body);
  const limit = r.type === "quote" ? 1200 : 220;
  return {
    id: r.id,
    title: r.title,
    type: r.type,
    excerpt: text.length > limit ? `${text.slice(0, limit)}…` : text,
    source: r.source.includes("نص تجريبي") ? "" : r.source,
    sourceUrl: r.source_url,
    createdAt: r.created_at,
    fatherName: r.father?.name ?? "",
    fatherSlug: r.father?.slug ?? "",
    topicName: r.topic?.name ?? null,
    topicSlug: r.topic?.slug ?? null,
  };
}
