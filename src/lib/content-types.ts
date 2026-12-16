export const CONTENT_TYPES = ["book", "sermon", "article", "meditation", "quote"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  book: "كتب",
  sermon: "عظات",
  article: "مقالات",
  meditation: "تأملات",
  quote: "أقوال",
};

export const CONTENT_TYPE_SINGULAR: Record<ContentType, string> = {
  book: "كتاب",
  sermon: "عظة",
  article: "مقال",
  meditation: "تأمل",
  quote: "قول",
};

export function isContentType(value: string): value is ContentType {
  return (CONTENT_TYPES as readonly string[]).includes(value);
}

export type FatherDTO = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  bio: string;
  birthYear: number | null;
  reposeYear: number | null;
};

export type FatherWithCountDTO = FatherDTO & { contentCount: number };

export type TopicDTO = { id: string; name: string; slug: string };
export type TopicWithCountDTO = TopicDTO & { contentCount: number };

export type ContentItemDTO = {
  id: string;
  title: string;
  type: ContentType;
  /** Plain text: the whole text for a quote, a short excerpt otherwise. */
  excerpt: string;
  source: string;
  sourceUrl: string | null;
  createdAt: string;
  fatherName: string;
  fatherSlug: string;
  topicName: string | null;
  topicSlug: string | null;
};

export type ContentDetailDTO = ContentItemDTO & { html: string };

export type FatherPageDTO = {
  father: FatherDTO;
  lifeStoryHtml: string;
  contents: ContentItemDTO[];
};

export type HomeDTO = {
  fathers: FatherDTO[];
  latest: ContentItemDTO[];
  dailyQuote: ContentItemDTO | null;
};

export type AssistantReplyDTO = {
  items: ContentItemDTO[];
  /** True when nothing matched exactly and the filters were loosened. */
  relaxed: boolean;
  suggestions: ContentItemDTO[];
  fatherName: string | null;
  topicName: string | null;
  type: ContentType | null;
  wantsRecent: boolean;
  /** True when `items` are the most read ones, in order. */
  popular: boolean;
};

export function formatYears(birth: number | null, repose: number | null): string {
  if (birth && repose) return `${birth} – ${repose}`;
  if (birth) return `مواليد ${birth}`;
  if (repose) return `تنيح ${repose}`;
  return "";
}
