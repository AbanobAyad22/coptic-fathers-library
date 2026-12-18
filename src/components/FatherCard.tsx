import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import { formatYears, type FatherDTO } from "@/lib/content-types";
import { FatherAvatar } from "./FatherAvatar";

export function FatherCard({
  father,
  count,
  index = 0,
}: {
  father: FatherDTO;
  count?: number;
  index?: number;
}) {
  const years = formatYears(father.birthYear, father.reposeYear);
  return (
    <Link
      to="/fathers/$slug"
      params={{ slug: father.slug }}
      style={{ "--i": index } as CSSProperties}
      className="father-card rise-in group relative flex flex-row items-center gap-3 overflow-hidden rounded-2xl border bg-card p-3 text-start sm:flex-col sm:gap-3 sm:rounded-xl sm:p-5 sm:text-center shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span
        className="absolute inset-x-0 top-0 h-1 origin-right scale-x-0 bg-gold transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
        aria-hidden
      />
      <FatherAvatar
        name={father.name}
        imageUrl={father.imageUrl}
        className="w-16 border sm:w-24 sm:border-2"
      />
      <div className="min-w-0 flex-1 sm:flex-none">
        <h3 className="font-bold leading-snug text-foreground group-hover:text-gold">
          {father.name}
        </h3>
        {years && <p className="mt-1 text-xs text-muted-foreground">{years}</p>}
        {count !== undefined && (
          <p className="mt-1 text-xs font-semibold text-gold">عدد المحتويات: {count}</p>
        )}
      </div>
      <p className="hidden line-clamp-3 text-sm sm:block leading-relaxed text-muted-foreground">
        {father.bio}
      </p>
    </Link>
  );
}
