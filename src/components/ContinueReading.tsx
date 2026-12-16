import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { getProgress, readHistory, type HistoryEntry } from "@/lib/reading-history";

/** Resume strip for the last item this device opened and did not finish. */
export function ContinueReading() {
  const [last, setLast] = useState<{ entry: HistoryEntry; progress: number } | null>(null);

  useEffect(() => {
    const entry = readHistory().find((e) => {
      const p = getProgress(e.id);
      return p > 0.02 && p < 0.97;
    });
    if (entry) setLast({ entry, progress: getProgress(entry.id) });
  }, []);

  if (!last) return null;
  const percent = Math.round(last.progress * 100);

  return (
    <Link
      to="/content/$id"
      params={{ id: last.entry.id }}
      className="flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft transition-colors hover:bg-accent sm:p-4"
    >
      <BookOpen className="size-6 shrink-0 text-gold" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-gold">تابع القراءة</p>
        <p className="truncate font-bold">{last.entry.title}</p>
        <p className="truncate text-xs text-muted-foreground">{last.entry.fatherName}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-gold" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <span className="text-sm font-bold text-muted-foreground">{percent}%</span>
    </Link>
  );
}
