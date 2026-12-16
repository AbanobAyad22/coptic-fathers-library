import { Link } from "@tanstack/react-router";
import { Flame } from "lucide-react";

import { getBook } from "@/lib/bible-books";
import { getPlan } from "@/lib/bible-plans";
import { readingStreak, todayNumber, useBibleState } from "@/lib/bible-store";

const PSALMS = 150;
const GOSPEL_CHAPTERS = [
  [40, 28],
  [41, 16],
  [42, 24],
  [43, 21],
].flatMap(([book, n]) => Array.from({ length: n! }, (_, i) => ({ book: book!, chapter: i + 1 })));

/** Today's reading: the next chapter of the user's plan, or a Psalm and a Gospel chapter. */
export function DailyReading() {
  const state = useBibleState();
  const day = todayNumber();
  const plan = state.plan ? getPlan(state.plan.id) : undefined;
  const streak = readingStreak(state.days);

  const items: { book: number; chapter: number }[] = [];
  let progress: { done: number; total: number; name: string } | null = null;
  if (plan && state.plan) {
    const next = plan.chapters.findIndex((_, i) => !state.plan?.done.includes(i));
    const chosen = next === -1 ? undefined : plan.chapters[next];
    if (chosen) items.push(chosen);
    progress = { done: state.plan.done.length, total: plan.chapters.length, name: plan.name };
  }
  if (items.length === 0) {
    items.push({ book: 19, chapter: (day % PSALMS) + 1 });
    items.push(GOSPEL_CHAPTERS[day % GOSPEL_CHAPTERS.length]!);
  }

  return (
    <section aria-labelledby="daily-reading" className="section-rule">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="mb-1 text-xs font-bold tracking-widest text-gold">
            {progress ? progress.name : "اقتراح اليوم"}
          </p>
          <h2 id="daily-reading" className="text-2xl font-bold">
            قراءة اليوم
          </h2>
        </div>
        {streak > 0 && (
          <p className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1 text-sm font-semibold">
            <Flame className="size-4 text-gold" aria-hidden />
            {streak} {streak === 1 ? "يوم" : "أيام"} متتالية
          </p>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((c) => (
          <Link
            key={`${c.book}:${c.chapter}`}
            to="/bible/$book/$chapter"
            params={{ book: String(c.book), chapter: String(c.chapter) }}
            className="rounded-xl border bg-card p-4 font-bold shadow-soft hover:border-gold/60"
          >
            {getBook(c.book)?.name} {c.chapter}
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              اضغط للقراءة
            </span>
          </Link>
        ))}
      </div>
      {progress && (
        <div className="mt-3">
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={progress.done}
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-label="تقدمك في الخطة"
          >
            <div
              className="h-full bg-gold"
              style={{ width: `${(progress.done / progress.total) * 100}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            أتممت {progress.done} من {progress.total}
          </p>
        </div>
      )}
    </section>
  );
}
