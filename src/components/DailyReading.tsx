import { Link } from "@tanstack/react-router";
import { Flame } from "lucide-react";
import { useEffect, useState } from "react";

import { getBook } from "@/lib/bible-books";
import { getPlan, type PlanChapter } from "@/lib/bible-plans";
import { cairoDateString } from "@/lib/daily-quote";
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
  // Server and first client render must agree, so start from the Cairo day and switch to the device's day after mount.
  const [day, setDay] = useState(() =>
    Math.floor(Date.parse(`${cairoDateString(new Date())}T00:00:00Z`) / 86_400_000),
  );
  useEffect(() => setDay(todayNumber()), []);
  const plan = state.plan ? getPlan(state.plan.id) : undefined;
  const streak = readingStreak(state.days);

  const items: PlanChapter[] = [];
  let progress: { done: number; total: number; name: string } | null = null;
  if (plan && state.plan) {
    const next = plan.days.findIndex((_, i) => !state.plan?.done.includes(i));
    if (next !== -1) items.push(...plan.days[next]!);
    progress = { done: state.plan.done.length, total: plan.days.length, name: plan.name };
  }
  if (items.length === 0) {
    items.push({ book: 19, chapter: (day % PSALMS) + 1 });
    items.push(GOSPEL_CHAPTERS[day % GOSPEL_CHAPTERS.length]!);
  }

  return (
    <section
      aria-labelledby="daily-reading"
      className="flex flex-col rounded-2xl border bg-card p-3 shadow-soft sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="hidden text-xs font-bold tracking-widest text-gold sm:block">
            {progress ? progress.name : "اقتراح اليوم"}
          </p>
          <h2 id="daily-reading" className="text-base font-bold sm:mt-1 sm:text-lg">
            قراءة اليوم
          </h2>
        </div>
        {streak > 0 && (
          <p className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold">
            <Flame className="size-4 text-gold" aria-hidden />
            {streak} {streak === 1 ? "يوم" : "أيام"}
          </p>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
        {items.map((c) => (
          <Link
            key={`${c.book}:${c.chapter}:${c.verses ?? ""}`}
            to="/bible/$book/$chapter"
            params={{ book: String(c.book), chapter: String(c.chapter) }}
            className="rounded-lg border bg-background px-3 py-1 text-xs font-bold sm:px-4 sm:py-2 sm:text-sm hover:border-gold/60 hover:text-gold"
          >
            {getBook(c.book)?.name} {c.verses ?? c.chapter}
          </Link>
        ))}
      </div>
      {progress && (
        <div className="mt-auto pt-2 sm:pt-4">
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
