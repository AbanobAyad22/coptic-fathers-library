import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { getBook } from "@/lib/bible-books";
import { dayLabel, getPlan, READING_PLANS } from "@/lib/bible-plans";
import { startPlan, stopPlan, todayNumber, togglePlanDay, useBibleState } from "@/lib/bible-store";

export const Route = createFileRoute("/bible/plan")({
  head: () => ({
    meta: [
      { title: "خطة قراءة الكتاب المقدس — مكتبة الآباء" },
      {
        name: "description",
        content:
          "خطط قراءة يومية للكتاب المقدس: الكتاب المقدس في سنة أو سنتين، رسائل بولس، الأناجيل المتوازية، والمزامير والأمثال.",
      },
    ],
  }),
  component: PlanPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function PlanPage() {
  const { plan: active } = useBibleState();
  const plan = active ? getPlan(active.id) : undefined;

  return (
    <PageContainer>
      <nav className="mb-3 text-sm text-muted-foreground" aria-label="مسار التنقل">
        <Link to="/bible" className="hover:text-gold">
          الكتاب المقدس
        </Link>
      </nav>
      <h1 className="text-2xl font-bold">خطة القراءة</h1>

      {active && plan ? (
        <ActivePlan />
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            اختر خطة وابدأ اليوم. يُحفظ تقدمك على هذا الجهاز فقط.
          </p>
          <Link
            to="/bible/gospels"
            className="mt-4 inline-block rounded-lg border bg-card px-3 py-2 text-sm font-semibold hover:border-gold"
          >
            جدول الأناجيل المتوازية
          </Link>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {READING_PLANS.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-soft"
              >
                <div>
                  <h2 className="font-bold">{p.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startPlan(p.id)}
                  className="mt-auto min-h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"
                >
                  ابدأ الخطة
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </PageContainer>
  );
}

function ActivePlan() {
  const { plan: active } = useBibleState();
  const plan = active ? getPlan(active.id) : undefined;
  if (!active || !plan) return null;

  const total = plan.days.length;
  const day = Math.min(Math.max(todayNumber() - active.start, 0), total - 1);
  const doneCount = active.done.filter((i) => i >= 0 && i < total).length;
  const percent = Math.round((doneCount / total) * 100);
  const nextUnread = plan.days.findIndex((_, i) => !active.done.includes(i));
  const todayIndex = active.done.includes(day) && nextUnread >= 0 ? nextUnread : day;
  const today = plan.days[todayIndex];

  return (
    <div className="mt-4 space-y-6">
      <div className="rounded-xl border bg-card p-4 shadow-soft">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">{plan.name}</h2>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("هل تريد إنهاء هذه الخطة وحذف تقدمك؟")) stopPlan();
            }}
            className="text-xs text-muted-foreground hover:text-destructive"
          >
            إنهاء الخطة
          </button>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="تقدم الخطة"
        >
          <div className="h-full rounded-full bg-gold" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          أكملت {doneCount} من {total} ({percent}%)
        </p>
      </div>

      {today && doneCount < total && (
        <div className="rounded-xl border-2 border-gold/60 bg-card p-4 shadow-soft">
          <p className="text-xs font-bold text-gold">قراءة اليوم — اليوم {todayIndex + 1}</p>
          <p className="mt-1 text-xl font-bold">{dayLabel(today)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {today.map((c) => (
              <Link
                key={`${c.book}:${c.chapter}`}
                to="/bible/$book/$chapter"
                params={{ book: String(c.book), chapter: String(c.chapter) }}
                className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"
              >
                {getBook(c.book)?.name} {c.verses ?? c.chapter}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => togglePlanDay(todayIndex)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border px-4 text-sm font-semibold hover:border-gold"
            >
              <Check className="size-4" aria-hidden /> تمّت القراءة
            </button>
          </div>
        </div>
      )}
      {doneCount >= total && <p className="font-bold text-gold">أتممت الخطة، المجد لله!</p>}

      <details className="rounded-xl border bg-card p-4">
        <summary className="cursor-pointer text-sm font-bold">كل الأيام</summary>
        <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
          {plan.days.map((day, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={active.done.includes(i)}
                onChange={() => togglePlanDay(i)}
                aria-label={`اليوم ${i + 1}`}
                className="size-4 shrink-0 accent-[var(--gold)]"
              />
              <Link
                to="/bible/$book/$chapter"
                params={{ book: String(day[0]!.book), chapter: String(day[0]!.chapter) }}
                className="hover:text-gold"
              >
                {i + 1}. {dayLabel(day)}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
