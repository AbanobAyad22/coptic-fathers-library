import { Link } from "@tanstack/react-router";
import { History, Lightbulb, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseIntent } from "@/lib/assistant-intent";
import {
  CONTENT_TYPE_LABELS,
  CONTENT_TYPE_SINGULAR,
  type AssistantReplyDTO,
  type ContentType,
} from "@/lib/content-types";
import { bibleAssistantFn } from "@/lib/bible.functions";
import { formatRef, parseBibleQuery, type BibleRef } from "@/lib/bible-books";
import { aiSummaryFn } from "@/lib/ai.functions";
import { assistantFn } from "@/lib/library.functions";
import { readHistory } from "@/lib/reading-history";

type Entry = { id: string; title: string; type: ContentType; fatherName: string };
type VerseEntry = { book: number; chapter: number; verse: number; text: string };
type Message =
  | { role: "user"; text: string }
  | {
      role: "bot";
      text: string;
      items: Entry[];
      suggestions: Entry[];
      suggestionsTitle: string;
      verses?: VerseEntry[];
      more?: BibleRef | { search: string } | undefined;
    };

const QUICK = [
  { label: "آخر ما قرأته", query: "ما الذي قرأته مؤخرا" },
  { label: "كتب", query: "كتب" },
  { label: "عظات", query: "عظات" },
  { label: "أقوال للتأمل", query: "أقوال" },
  { label: "اقتراحات لي", query: "اقترح لي" },
  { label: "آية للتأمل", query: "آية" },
  { label: "آيات عن المحبة", query: "آيات عن المحبة" },
];

const GREETING: Message = {
  role: "bot",
  text: "أهلًا بك. اسألني عن كتاب أو عظة أو قول، أو اطلب «آخر ما قرأته» أو «اقتراحات». مثال: «عظات عن الصلاة للبابا شنوده».",
  items: [],
  suggestions: [],
  suggestionsTitle: "",
};

function describe(reply: AssistantReplyDTO): string {
  const parts: string[] = [];
  if (reply.type) parts.push(CONTENT_TYPE_LABELS[reply.type]);
  if (reply.fatherName) parts.push(`من ${reply.fatherName}`);
  if (reply.topicName) parts.push(`عن ${reply.topicName}`);
  const scope = parts.length > 0 ? ` (${parts.join(" ")})` : "";
  if (reply.popular) {
    const kind = reply.type ? ` ${CONTENT_TYPE_LABELS[reply.type]}` : "";
    return reply.items.length === 0
      ? "لا توجد بيانات قراءة كافية بعد. سيظهر الترتيب عندما يقرأ الزوار المحتوى."
      : `الأكثر قراءةً${kind} في المكتبة (مرتبة من الأعلى):`;
  }
  if (reply.items.length === 0) return "لم أجد نتائج مطابقة. جرّب كلمات أخرى.";
  if (reply.relaxed) return `لم أجد تطابقًا تامًا${scope}، وهذه أقرب ما في المكتبة:`;
  return `وجدت ${reply.items.length} من النتائج${scope}:`;
}

function EntryLink({ entry, onNavigate }: { entry: Entry; onNavigate: () => void }) {
  return (
    <Link
      to="/content/$id"
      params={{ id: entry.id }}
      onClick={onNavigate}
      className="block rounded-lg border bg-background px-3 py-2 text-sm hover:border-gold/60"
    >
      <span className="mb-1 flex items-center gap-2">
        <Badge variant="secondary" className="text-[10px]">
          {CONTENT_TYPE_SINGULAR[entry.type]}
        </Badge>
        <span className="truncate text-xs text-muted-foreground">{entry.fatherName}</span>
      </span>
      <span className="line-clamp-2 font-semibold leading-snug">{entry.title}</span>
    </Link>
  );
}

const POS_KEY = "assistantPos";

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const endRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const didDrag = useRef(false);
  const drag = useRef<{ dx: number; dy: number; x0: number; y0: number; moved: boolean } | null>(
    null,
  );
  // Draggable launcher: null keeps the default corner, otherwise a saved left/top in px.
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) ?? "null") as {
        left: number;
        top: number;
      } | null;
      if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
        setPos({
          left: Math.min(Math.max(saved.left, 8), document.documentElement.clientWidth - 52),
          top: Math.min(Math.max(saved.top, 64), window.innerHeight - 120),
        });
      }
    } catch {
      // ignore corrupt saved position
    }
  }, []);

  function onDragStart(e: PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = {
      dx: e.clientX - r.left,
      dy: e.clientY - r.top,
      x0: e.clientX,
      y0: e.clientY,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onDragMove(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return;
    d.moved = true;
    const w = e.currentTarget.offsetWidth;
    const h = e.currentTarget.offsetHeight;
    setPos({
      left: Math.min(Math.max(e.clientX - d.dx, 4), document.documentElement.clientWidth - w - 4),
      top: Math.min(Math.max(e.clientY - d.dy, 60), window.innerHeight - h - 4),
    });
  }

  function onDragEnd(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    drag.current = null;
    didDrag.current = !!d?.moved;
    if (!d?.moved) return;
    // Snap to the nearest side so it never covers the reading column.
    const w = e.currentTarget.offsetWidth;
    const left =
      e.clientX - d.dx + w / 2 < document.documentElement.clientWidth / 2
        ? 8
        : document.documentElement.clientWidth - w - 8;
    const next = {
      left,
      top: Math.min(
        Math.max(e.clientY - d.dy, 60),
        window.innerHeight - e.currentTarget.offsetHeight - 4,
      ),
    };
    setPos(next);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable
    }
  }
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setText("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", text: q }]);

    if (parseBibleQuery(q)) {
      try {
        const bible = await bibleAssistantFn({ data: { q } });
        const text =
          bible.verses.length === 0
            ? "لم أجد آيات مطابقة. جرّب كلمات أخرى أو اذكر الموضع مثل «يوحنا 3:16»."
            : bible.kind === "ref" && bible.ref
              ? `${formatRef(bible.ref)}:`
              : bible.kind === "daily"
                ? "آية للتأمل:"
                : `وجدت هذه الآيات${bible.truncated ? " (أول النتائج)" : ""}:`;
        const first = bible.verses[0];
        setMessages((m) => [
          ...m,
          {
            role: "bot",
            text,
            items: [],
            suggestions: [],
            suggestionsTitle: "",
            verses: bible.verses,
            more:
              bible.ref && bible.truncated
                ? bible.ref
                : bible.kind === "search" && bible.truncated
                  ? { search: q }
                  : first && bible.kind === "daily"
                    ? { book: first.book, chapter: first.chapter }
                    : undefined,
          },
        ]);
      } catch {
        setMessages((m) => [
          ...m,
          {
            role: "bot",
            text: "تعذّر الوصول إلى الكتاب المقدس الآن. حاول مرة أخرى بعد قليل.",
            items: [],
            suggestions: [],
            suggestionsTitle: "",
          },
        ]);
      } finally {
        setBusy(false);
      }
      return;
    }

    const history = readHistory();
    const intent = parseIntent(q);
    try {
      const reply = await assistantFn({
        data: {
          q,
          recent: history.slice(0, 10).map((h) => ({ id: h.id, fatherSlug: h.fatherSlug })),
        },
      });
      const personal = history.length > 0;
      const bot: Message = intent.wantsRecent
        ? {
            role: "bot",
            text: personal
              ? "هذه آخر المواد التي قرأتها في هذا المتصفح:"
              : "لا يوجد سجل قراءة في هذا المتصفح بعد. ابدأ بقراءة شيء.",
            items: history.slice(0, 5),
            suggestions: [],
            suggestionsTitle: "",
          }
        : {
            role: "bot",
            text:
              reply.items.length === 0 && intent.wantsSuggestions
                ? personal
                  ? "بناءً على ما قرأته، أقترح عليك:"
                  : "هذه بعض الاقتراحات من المكتبة:"
                : describe(reply),
            items: reply.items,
            suggestions: [],
            suggestionsTitle: "",
          };
      if (reply.items.length === 0 && intent.wantsSuggestions && !intent.wantsRecent) {
        bot.items = reply.suggestions;
      }
      setMessages((m) => [...m, bot]);
      if (!intent.wantsRecent && !intent.wantsPopular) {
        void bibleAssistantFn({ data: { q } })
          .then((bible) => {
            if (bible.kind !== "search" || bible.verses.length === 0) return;
            setMessages((m) => [
              ...m,
              {
                role: "bot",
                text: "وجدت هذه الآيات:",
                items: [],
                suggestions: [],
                suggestionsTitle: "",
                verses: bible.verses,
              },
            ]);
          })
          .catch(() => undefined);
      }
      const ids = [...bot.items, ...bot.suggestions].map((e) => e.id).slice(0, 5);
      if (!intent.wantsRecent && !intent.wantsPopular) {
        void aiSummaryFn({ data: { q, ids } })
          .then(({ text: summary }) => {
            if (!summary) return;
            setMessages((m) => [
              ...m,
              { role: "bot", text: summary, items: [], suggestions: [], suggestionsTitle: "" },
            ]);
          })
          .catch(() => undefined);
      }
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          text: "تعذّر الوصول إلى المكتبة الآن. حاول مرة أخرى بعد قليل.",
          items: [],
          suggestions: [],
          suggestionsTitle: "",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(text);
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="مساعد المكتبة"
          className="fixed bottom-36 left-4 z-40 flex h-[min(34rem,calc(100vh-11rem))] w-[min(24rem,calc(100vw-2rem))] flex-col lg:bottom-20 lg:h-[min(34rem,calc(100vh-7rem))] overflow-hidden rounded-2xl border bg-card shadow-2xl duration-200 animate-in fade-in-0 slide-in-from-bottom-4 motion-reduce:animate-none"
        >
          <header className="flex items-center gap-2 bg-primary px-4 py-3 text-primary-foreground">
            <Sparkles className="size-5 text-gold" aria-hidden />
            <h2 className="flex-1 font-bold">مساعد المكتبة</h2>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
              onClick={() => setOpen(false)}
              aria-label="إغلاق"
            >
              <X className="size-4" />
            </Button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-live="polite">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <p
                  key={i}
                  className="mr-auto w-fit max-w-[85%] rounded-2xl rounded-tl-sm bg-primary px-3 py-2 text-sm text-primary-foreground"
                >
                  {m.text}
                </p>
              ) : (
                <div key={i} className="max-w-[95%] space-y-2">
                  <p className="w-fit rounded-2xl rounded-tr-sm bg-muted px-3 py-2 text-sm leading-relaxed">
                    {m.text}
                  </p>
                  {m.verses && m.verses.length > 0 && (
                    <div className="space-y-2">
                      {m.verses.map((v) => (
                        <Link
                          key={`${v.book}:${v.chapter}:${v.verse}`}
                          to="/bible/$book/$chapter"
                          params={{ book: String(v.book), chapter: String(v.chapter) }}
                          search={{ v: String(v.verse) }}
                          onClick={() => setOpen(false)}
                          className="block rounded-lg border bg-background px-3 py-2 text-sm hover:border-gold/60"
                        >
                          <span className="line-clamp-4 font-serif leading-loose">{v.text}</span>
                          <span className="mt-1 block text-xs font-bold text-gold">
                            {formatRef({ book: v.book, chapter: v.chapter, from: v.verse })}
                          </span>
                        </Link>
                      ))}
                      {m.more && (
                        <Link
                          {...("search" in m.more
                            ? { to: "/bible" as const, search: { q: m.more.search } }
                            : {
                                to: "/bible/$book/$chapter" as const,
                                params: {
                                  book: String(m.more.book),
                                  chapter: String(m.more.chapter),
                                },
                              })}
                          onClick={() => setOpen(false)}
                          className="block text-xs font-bold text-gold hover:underline"
                        >
                          {"search" in m.more
                            ? "عرض كل النتائج في الكتاب المقدس"
                            : "افتح الأصحاح كاملًا"}
                        </Link>
                      )}
                    </div>
                  )}
                  {m.items.length > 0 && (
                    <div className="space-y-2">
                      {m.items.map((entry) => (
                        <EntryLink key={entry.id} entry={entry} onNavigate={() => setOpen(false)} />
                      ))}
                    </div>
                  )}
                  {m.suggestions.length > 0 && (
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 pt-1 text-xs font-bold text-gold">
                        <Lightbulb className="size-3.5" aria-hidden />
                        {m.suggestionsTitle}
                      </p>
                      {m.suggestions.map((entry) => (
                        <EntryLink key={entry.id} entry={entry} onNavigate={() => setOpen(false)} />
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {busy && (
              <p className="w-fit rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                جارٍ البحث…
              </p>
            )}
            <div ref={endRef} />
          </div>

          <div className="flex gap-1.5 overflow-x-auto border-t px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {QUICK.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={busy}
                onClick={() => void ask(chip.query)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-gold/60 hover:text-foreground disabled:opacity-50"
              >
                {chip.label === "آخر ما قرأته" && <History className="size-3" aria-hidden />}
                {chip.label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t p-3">
            <Input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="كتاب أو عظة أو قول أو آية…"
              aria-label="اكتب سؤالك"
              maxLength={200}
              className="h-10"
            />
            <Button
              type="submit"
              size="icon"
              className="size-10 shrink-0"
              disabled={busy || !text.trim()}
              aria-label="إرسال"
            >
              <Send className="size-4 rotate-180" />
            </Button>
          </form>
        </div>
      )}

      <Button
        ref={btnRef}
        type="button"
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        style={
          pos
            ? { left: pos.left, top: pos.top, bottom: "auto", touchAction: "none" }
            : { touchAction: "none" }
        }
        onClick={() => {
          if (!didDrag.current) setOpen((v) => !v);
          didDrag.current = false;
        }}
        aria-expanded={open}
        aria-label={open ? "إغلاق المساعد" : "فتح مساعد المكتبة"}
        className="fixed bottom-[4.75rem] left-3 z-40 size-11 gap-2 rounded-full p-0 opacity-90 shadow-lg lg:bottom-4 lg:left-4 lg:h-12 lg:w-auto lg:px-5 lg:opacity-100"
      >
        <Sparkles className="size-5 text-gold" aria-hidden />
        <span className="hidden font-bold lg:inline">المساعد</span>
      </Button>
    </>
  );
}
