import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Heart, Music } from "lucide-react";
import { z } from "zod";

import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { toggleSongFavorite, useSongFavorites } from "@/lib/song-favorites";
import { cn } from "@/lib/utils";
import { getSong, searchSongs, SONG_CATEGORIES } from "@/lib/songs";

const TITLE = "الترانيم — مكتبة الآباء";
const DESCRIPTION = "ترانيم وتسابيح من الكتاب المقدس للقراءة والتسبيح.";

export const Route = createFileRoute("/songs/")({
  validateSearch: z.object({
    q: z.string().max(100).default("").catch(""),
    category: z.string().max(60).default("").catch(""),
    fav: z.boolean().default(false).catch(false),
  }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: SongsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SongsPage() {
  const { q, category, fav } = Route.useSearch();
  const favorites = useSongFavorites().filter((id) => getSong(id));
  const navigate = useNavigate({ from: "/songs/" });
  const songs = searchSongs(q, category).filter((song) => !fav || favorites.includes(song.id));

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">الترانيم</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        نصوص من الكتاب المقدس (ترجمة فان دايك، ملك عام) للتسبيح والتأمل.
      </p>

      <div className="mt-5 flex flex-wrap gap-2" role="search">
        <input
          type="search"
          defaultValue={q}
          key={q}
          maxLength={100}
          placeholder="ابحث في العناوين والكلمات"
          aria-label="بحث في الترانيم"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              void navigate({ search: (p) => ({ ...p, q: e.currentTarget.value.trim() }) });
            }
          }}
          onBlur={(e) => {
            if (e.currentTarget.value.trim() !== q) {
              void navigate({ search: (p) => ({ ...p, q: e.currentTarget.value.trim() }) });
            }
          }}
          className="min-h-11 min-w-0 flex-1 rounded-lg border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
        />
        <select
          value={category}
          onChange={(e) => void navigate({ search: (p) => ({ ...p, category: e.target.value }) })}
          aria-label="التصنيف"
          className="min-h-11 rounded-lg border bg-card px-2 text-sm"
        >
          <option value="">كل التصنيفات</option>
          {SONG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex gap-2" role="group" aria-label="العرض">
        <button
          type="button"
          aria-pressed={!fav}
          onClick={() => void navigate({ search: (p) => ({ ...p, fav: false }) })}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm",
            !fav ? "border-gold bg-accent font-bold" : "bg-card",
          )}
        >
          الكل
        </button>
        <button
          type="button"
          aria-pressed={fav}
          onClick={() => void navigate({ search: (p) => ({ ...p, fav: true }) })}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-4 py-1.5 text-sm",
            fav ? "border-gold bg-accent font-bold" : "bg-card",
          )}
        >
          <Heart className="size-4 text-gold" aria-hidden />
          المفضلة ({favorites.length})
        </button>
      </div>

      <div className="mt-6">
        {songs.length === 0 ? (
          <EmptyState>
            {fav ? "لم تضف أي ترنيمة إلى المفضلة بعد." : "لا توجد نتائج مطابقة."}
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {songs.map((song) => (
              <li key={song.id} className="relative">
                <Link
                  to="/songs/$id"
                  params={{ id: song.id }}
                  className="group flex items-center gap-3 rounded-xl pe-14 border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5 hover:border-gold/60 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-gold"
                    aria-hidden
                  >
                    <Music className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold group-hover:text-gold">{song.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {song.category} · {song.source}
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => toggleSongFavorite(song.id)}
                  aria-pressed={favorites.includes(song.id)}
                  aria-label={
                    favorites.includes(song.id) ? "إزالة من المفضلة" : "إضافة إلى المفضلة"
                  }
                  className="absolute end-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Heart
                    className={cn("size-5", favorites.includes(song.id) && "fill-gold text-gold")}
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageContainer>
  );
}
