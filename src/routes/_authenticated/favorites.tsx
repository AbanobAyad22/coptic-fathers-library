import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Music } from "lucide-react";

import { ContentCard } from "@/components/ContentCard";
import { EmptyState, PageContainer } from "@/components/PageStates";
import { supabase } from "@/integrations/supabase/client";
import { useSongFavorites } from "@/lib/song-favorites";
import { getSong } from "@/lib/songs";
import { CONTENT_ROW_SELECT, toItem, type ContentRow } from "@/lib/content-mapper";

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({
    meta: [{ title: "المفضلة — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { user } = Route.useRouteContext();
  const songs = useSongFavorites().flatMap((id) => getSong(id) ?? []);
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
        ) : data.length === 0 && songs.length === 0 ? (
          <EmptyState>لم تضف شيئاً إلى المفضلة بعد.</EmptyState>
        ) : data.length === 0 ? null : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.map((item) => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
      {songs.length > 0 && (
        <section className="mt-10" aria-labelledby="fav-songs">
          <h2 id="fav-songs" className="text-lg font-bold">
            التسابيح
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {songs.map((song) => (
              <li key={song.id}>
                <Link
                  to="/songs/$id"
                  params={{ id: song.id }}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-4 shadow-soft hover:border-gold/60"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-gold">
                    <Music className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold group-hover:text-gold">{song.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {song.category} · {song.source}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageContainer>
  );
}
