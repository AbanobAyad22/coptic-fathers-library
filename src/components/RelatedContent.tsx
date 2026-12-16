import { useQuery } from "@tanstack/react-query";

import { ContentCard } from "@/components/ContentCard";
import { searchQuery } from "@/lib/queries";

export function RelatedContent({
  fatherSlug,
  excludeId,
}: {
  fatherSlug: string;
  excludeId: string;
}) {
  const { data } = useQuery(
    searchQuery({ q: "", father: fatherSlug, type: "", topic: "", limit: 7 }),
  );
  const related = (data ?? []).filter((item) => item.id !== excludeId).slice(0, 4);
  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related" className="mt-12 border-t pt-8">
      <h2 id="related" className="mb-4 text-lg font-bold">
        المزيد لنفس الأب
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {related.map((item) => (
          <ContentCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
