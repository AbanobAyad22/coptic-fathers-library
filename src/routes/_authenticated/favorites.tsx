import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { ContentCard } from "@/components/ContentCard";
import { EmptyState, PageContainer } from "@/components/PageStates";
import { supabase } from "@/integrations/supabase/client";
import { CONTENT_ROW_SELECT, toItem, type ContentRow } from "@/lib/content-mapper";

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({
    meta: [{ title: "المفضلة — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { user } = Route.useRouteContext();
  const { data, isPending, isError } = useQuery({
    queryKey: ["favorites", user.id],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("favorites")
        .select(`created_at,content:contents(${CONTENT_ROW_SELECT})`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return rows
        .map((r) => r.content as unknown as ContentRow | null)
        .filter((c): c is ContentRow => c !== null)
        .map(toItem);
    },
  });

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">المفضلة</h1>
      <div className="mt-6">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : isError ? (
          <EmptyState>تعذر تحميل المفضلة. حدّث الصفحة وحاول مرة أخرى.</EmptyState>
        ) : data.length === 0 ? (
          <EmptyState>لم تضف شيئاً إلى المفضلة بعد.</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.map((item) => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
