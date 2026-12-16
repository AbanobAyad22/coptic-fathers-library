import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, Highlighter, StickyNote } from "lucide-react";

import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { bibleVersesFn } from "@/lib/bible.functions";
import { formatRef } from "@/lib/bible-books";
import { parseKey, setHighlight, setNote, toggleBookmarks, useBibleState } from "@/lib/bible-store";

export const Route = createFileRoute("/bible/my")({
  head: () => ({
    meta: [
      { title: "ملاحظاتي في الكتاب المقدس — مكتبة الآباء" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyBiblePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const COLOR_DOT = {
  yellow: "bg-yellow-300",
  green: "bg-green-400",
  blue: "bg-sky-400",
  pink: "bg-pink-400",
} as const;

function byPosition(a: string, b: string) {
  const x = parseKey(a);
  const y = parseKey(b);
  if (!x || !y) return 0;
  return x.book - y.book || x.chapter - y.chapter || x.verse - y.verse;
}

type Kind = "bookmarks" | "highlights" | "notes";

function MyBiblePage() {
  const state = useBibleState();
  const bookmarks = [...state.bookmarks].sort(byPosition);
  const highlights = Object.keys(state.highlights).sort(byPosition);
  const notes = Object.keys(state.notes).sort(byPosition);

  const all = [...new Set([...bookmarks, ...highlights, ...notes])];
  const refs = all.map(parseKey).filter((r): r is NonNullable<typeof r> => r !== null);
  const { data: texts = [] } = useQuery({
    queryKey: ["bible-verses", all.join(",")],
    queryFn: () => bibleVersesFn({ data: { refs } }),
    enabled: refs.length > 0,
    staleTime: Infinity,
  });
  const textOf = new Map(texts.map((t) => [`${t.book}:${t.chapter}:${t.verse}`, t.text]));

  function Section({
    kind,
    title,
    icon,
    keys,
  }: {
    kind: Kind;
    title: string;
    icon: React.ReactNode;
    keys: string[];
  }) {
    return (
      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          {icon} {title}{" "}
          <span className="text-sm font-normal text-muted-foreground">({keys.length})</span>
        </h2>
        {keys.length === 0 ? (
          <EmptyState>لا يوجد شيء هنا بعد. اضغط على أي آية أثناء القراءة لإضافته.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {keys.map((key) => {
              const r = parseKey(key);
              if (!r) return null;
              const color = state.highlights[key];
              return (
                <li key={key} className="rounded-xl border bg-card p-4 shadow-soft">
                  <Link
                    to="/bible/$book/$chapter"
                    params={{ book: String(r.book), chapter: String(r.chapter) }}
                    search={{ v: String(r.verse) }}
                    className="block hover:text-gold"
                  >
                    <p className="font-serif leading-loose">{textOf.get(key) ?? "…"}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs font-bold text-gold">
                      {kind === "highlights" && color && (
                        <span className={`size-3 rounded-full ${COLOR_DOT[color]}`} aria-hidden />
                      )}
                      {formatRef({ book: r.book, chapter: r.chapter, from: r.verse })}
                    </p>
                  </Link>
                  {kind === "notes" && (
                    <p className="mt-2 rounded-md border-s-4 border-gold/60 bg-gold/10 px-3 py-1 text-sm">
                      {state.notes[key]}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (kind === "bookmarks") toggleBookmarks([key]);
                      else if (kind === "highlights") setHighlight([key], null);
                      else setNote(key, "");
                    }}
                    className="mt-2 text-xs text-muted-foreground hover:text-destructive"
                  >
                    حذف
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  }

  return (
    <PageContainer>
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="مسار التنقل">
        <Link to="/bible" className="hover:text-gold">
          الكتاب المقدس
        </Link>
      </nav>
      <h1 className="text-2xl font-bold">علاماتي وملاحظاتي</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        محفوظة على هذا الجهاز فقط، ولا تُرسل إلى أي خادم.
      </p>
      <Section
        kind="bookmarks"
        title="العلامات"
        icon={<Bookmark className="size-5 text-gold" />}
        keys={bookmarks}
      />
      <Section
        kind="highlights"
        title="التظليلات"
        icon={<Highlighter className="size-5 text-gold" />}
        keys={highlights}
      />
      <Section
        kind="notes"
        title="الملاحظات"
        icon={<StickyNote className="size-5 text-gold" />}
        keys={notes}
      />
    </PageContainer>
  );
}
