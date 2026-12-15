import { Link } from "@tanstack/react-router";

import { formatYears, type FatherDTO } from "@/lib/content-types";
import { FatherAvatar } from "./FatherAvatar";

export function FatherCard({ father, count }: { father: FatherDTO; count?: number }) {
  const years = formatYears(father.birthYear, father.reposeYear);
  return (
    <Link
      to="/fathers/$slug"
      params={{ slug: father.slug }}
      className="group flex flex-col items-center gap-3 rounded-xl border bg-card p-5 text-center shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <FatherAvatar name={father.name} imageUrl={father.imageUrl} className="w-24" />
      <div className="min-w-0">
        <h3 className="font-bold leading-snug text-foreground group-hover:text-gold">
          {father.name}
        </h3>
        {years && <p className="mt-1 text-xs text-muted-foreground">{years}</p>}
        {count !== undefined && (
          <p className="mt-1 text-xs font-semibold text-gold">عدد المحتويات: {count}</p>
        )}
      </div>
      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{father.bio}</p>
    </Link>
  );
}
