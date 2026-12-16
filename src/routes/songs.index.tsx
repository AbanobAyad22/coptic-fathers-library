import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Music } from "lucide-react";
import { z } from "zod";

import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { searchSongs, SONG_CATEGORIES } from "@/lib/songs";

const TITLE = "التسابيح والترانيم — مكتبة الآباء";
const DESCRIPTION = "تسابيح ومزامير وترانيم من الكتاب المقدس للقراءة والتسبيح.";

export const Route = createFileRoute("/songs/")({
  validateSearch: z.object({
    q: z.string().max(100).default("").catch(""),
    category: z.string().max(60).default("").catch(""),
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
  const { q, category } = Route.useSearch();
  const navigate = useNavigate({ from: "/songs/" });
  const songs = searchSongs(q, category);

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">التسابيح والترانيم</h1>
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
          aria-label="بحث في التسابيح"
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

      <div className="mt-6">
        {songs.length === 0 ? (
          <EmptyState>لا توجد نتائج مطابقة.</EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {songs.map((song) => (
              <li key={song.id}>
                <Link
                  to="/songs/$id"
                  params={{ id: song.id }}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5 hover:border-gold/60 focus-visible:outline-2 focus-visible:outline-ring"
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
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageContainer>
  );
}
