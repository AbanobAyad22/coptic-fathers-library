import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { SongFavoriteButton } from "@/components/SongFavoriteButton";
import { getSong } from "@/lib/songs";

export const Route = createFileRoute("/songs/$id")({
  loader: ({ params }) => {
    const song = getSong(params.id);
    if (!song) throw notFound();
    return { song };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "مكتبة الآباء" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${loaderData.song.title} — مكتبة الآباء`;
    return {
      meta: [
        { title },
        {
          name: "description",
          content: loaderData.song.lyrics.slice(0, 2).join(" ").slice(0, 160),
        },
        { property: "og:title", content: title },
      ],
    };
  },
  component: SongPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SongPage() {
  const { song } = Route.useLoaderData();
  return (
    <PageContainer>
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="مسار التنقل">
        <Link to="/songs" className="hover:text-gold">
          التسابيح والترانيم
        </Link>
      </nav>
      <h1 className="text-2xl font-bold">{song.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {song.category} · {song.source}
      </p>
      <div className="mt-4">
        <SongFavoriteButton id={song.id} />
      </div>
      <div className="mt-6 space-y-2 rounded-2xl border bg-card p-5 font-serif text-xl leading-loose shadow-soft sm:p-8">
        {song.lyrics.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
    </PageContainer>
  );
}
