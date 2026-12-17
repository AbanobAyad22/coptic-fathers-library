import { Link } from "@tanstack/react-router";

import { Badge } from "@/components/ui/badge";
import { CONTENT_TYPE_SINGULAR, type ContentItemDTO } from "@/lib/content-types";

/** A content item in a list. Always shows the father's name and the source. */
export function ContentCard({ item }: { item: ContentItemDTO }) {
  return (
    <Link
      to="/content/$id"
      params={{ id: item.id }}
      className="group flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{CONTENT_TYPE_SINGULAR[item.type]}</Badge>
        {item.topicName && <Badge variant="outline">{item.topicName}</Badge>}
      </div>
      <h3 className="font-bold leading-snug text-foreground group-hover:text-gold">{item.title}</h3>
      <p className="reading line-clamp-3 text-muted-foreground">{item.excerpt}</p>
      <p className="mt-auto break-words pt-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
        <span className="font-semibold text-foreground">{item.fatherName}</span>
        {item.source && <span> · المصدر: {item.source}</span>}
      </p>
    </Link>
  );
}
