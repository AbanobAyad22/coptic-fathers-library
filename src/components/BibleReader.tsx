import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  ImageDown,
  Layers,
  Maximize2,
  Minimize2,
  Share2,
  StickyNote,
  Type,
  X,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import {
  FONT_SIZES,
  getBibleState,
  HIGHLIGHT_COLORS,
  setHighlight,
  setLastRead,
  setLastVerse,
  setNote,
  setSettings,
  toggleBookmarks,
  useBibleState,
  verseKey,
  type HighlightColor,
  type ReaderTheme,
} from "@/lib/bible-store";
import { BIBLE_BOOKS, formatRef } from "@/lib/bible-books";
import { renderQuoteImage } from "@/lib/quote-image";

const HIGHLIGHT_BG: Record<HighlightColor, string> = {
  yellow: "bg-yellow-300/45",
  green: "bg-green-400/35",
  blue: "bg-sky-400/35",
  pink: "bg-pink-400/35",
};

const SWATCH: Record<HighlightColor, string> = {
  yellow: "bg-yellow-300",
  green: "bg-green-400",
  blue: "bg-sky-400",
  pink: "bg-pink-400",
};

const COLOR_LABEL: Record<HighlightColor, string> = {
  yellow: "أصفر",
  green: "أخضر",
  blue: "أزرق",
  pink: "وردي",
};

type ThemeDef = { id: ReaderTheme; label: string; box: string; style?: CSSProperties };

const DARK = "border-zinc-700 text-zinc-100";

const THEMES: ThemeDef[] = [
  { id: "default", label: "صفاء", box: "" },
  { id: "sepia", label: "سكينة", box: "border-[#e0d3b3] bg-[#f4ecd8] text-[#3b2f1e]" },
  { id: "night", label: "سكون", box: "border-zinc-700 bg-zinc-900 text-zinc-100" },
  {
    id: "parchment",
    label: "وقار",
    box: "border-[#c9a96a] text-[#3a2a12]",
    style: {
      background:
        "radial-gradient(ellipse at 15% 10%, rgba(255,255,255,.55), transparent 55%), radial-gradient(ellipse at 90% 95%, rgba(150,100,30,.28), transparent 60%), #ecd9ab",
    },
  },
  {
    id: "dawn",
    label: "أمل",
    box: "border-[#f0c9a0] text-[#3b2a20]",
    style: { background: "linear-gradient(180deg, #fde9d3 0%, #fff6ea 55%, #f6efe6 100%)" },
  },
  {
    id: "olive",
    label: "هدوء",
    box: "border-[#a9b98a] text-[#27331a]",
    style: { background: "linear-gradient(160deg, #eef3de 0%, #dfe8c6 100%)" },
  },
  {
    id: "royal",
    label: "خشوع",
    box: DARK,
    style: {
      background: `radial-gradient(circle at 20% 30%, rgba(212,175,55,.35) 0 1.5px, transparent 2px), radial-gradient(circle at 70% 60%, rgba(212,175,55,.3) 0 1.5px, transparent 2px), radial-gradient(circle at 45% 85%, rgba(212,175,55,.25) 0 1px, transparent 2px), linear-gradient(180deg, #4a1222 0%, #2a0a14 100%)`,
    },
  },
  {
    id: "sky",
    label: "انسجام",
    box: "border-[#a8c8e8] text-[#13293d]",
    style: {
      background:
        "radial-gradient(ellipse at 20% 0%, rgba(255,255,255,.9), transparent 55%), linear-gradient(180deg, #cfe5f8 0%, #eaf4fc 100%)",
    },
  },
  {
    id: "cross",
    label: "بركة",
    box: "border-[#e0d3b3] text-[#3b2f1e]",
    style: {
      background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56'%3E%3Cpath d='M28 18v20M20 26h16' stroke='%23b8892b' stroke-opacity='.16' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E"), #f7f1e2`,
    },
  },
];

function contiguousRange(verses: number[]): string {
  const sorted = [...verses].sort((a, b) => a - b);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return first === last ? `${first}` : `${first}-${last}`;
}

export function BibleReader({
  book,
  chapter,
  verses,
  range,
}: {
  book: number;
  chapter: number;
  verses: string[];
  range: { from: number; to: number } | null;
}) {
  const state = useBibleState();
  const [selected, setSelected] = useState<number[]>([]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [message, setMessage] = useState("");
  const [full, setFull] = useState(false);
  const [cur, setCur] = useState(1);
  const touchX = useRef<number | null>(null);
  const rangeRef = useRef<HTMLLIElement | null>(null);

  const navigate = useNavigate();
  const single = state.settings.single;
  const paged = full || single;
  const bookMeta = BIBLE_BOOKS[book - 1];
  const nextChapter =
    bookMeta && chapter < bookMeta.chapters
      ? { book, chapter: chapter + 1 }
      : book < BIBLE_BOOKS.length
        ? { book: book + 1, chapter: 1 }
        : null;
  const lenRef = useRef(verses.length);
  const goRef = useRef<(d: number) => void>(() => undefined);

  // New chapter: go back to the verse the reader stopped at, or the linked verse, or the top.
  useEffect(() => {
    setLastRead(book, chapter);
    setSelected([]);
    setNoteOpen(false);
    const saved = getBibleState().lastRead;
    const savedVerse = saved?.book === book && saved.chapter === chapter ? saved.verse : undefined;
    const start = Math.min(range?.from ?? savedVerse ?? 1, verses.length);
    setCur(start);
    if (!range && savedVerse && savedVerse > 1 && !getBibleState().settings.single) {
      document.getElementById(`v${savedVerse}`)?.scrollIntoView({ block: "center" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, chapter]);

  // Remember the verse in view: the shown verse in one-verse mode, otherwise the first one on screen.
  useEffect(() => {
    if (paged) {
      const t = setTimeout(() => setLastVerse(book, chapter, Math.min(cur, lenRef.current)), 500);
      return () => clearTimeout(t);
    }
    let t: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        for (const el of document.querySelectorAll<HTMLElement>("[data-verse]")) {
          if (el.getBoundingClientRect().bottom > 140) {
            setLastVerse(book, chapter, Number(el.dataset["verse"]));
            break;
          }
        }
      }, 400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
    };
  }, [paged, cur, book, chapter]);

  useEffect(() => {
    if (range) rangeRef.current?.scrollIntoView({ block: "center" });
  }, [range, book, chapter]);

  useEffect(() => {
    lenRef.current = verses.length;
  }, [verses.length]);

  // One-verse pages: arrow keys (RTL: the left arrow moves forward).
  useEffect(() => {
    if (!paged) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowLeft") goRef.current(1);
      if (e.key === "ArrowRight") goRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paged]);

  // Full-screen reading: a fixed overlay (works on iOS too), plus the Fullscreen API where available.
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    const onFs = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [full]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 2000);
    return () => clearTimeout(t);
  }, [message]);

  const keys = useMemo(
    () => selected.map((v) => verseKey(book, chapter, v)),
    [selected, book, chapter],
  );
  const first = selected.length ? Math.min(...selected) : null;
  const allBookmarked = keys.length > 0 && keys.every((k) => state.bookmarks.includes(k));
  const theme = THEMES.find((t) => t.id === state.settings.theme) ?? THEMES[0]!;

  function toggle(verse: number) {
    setNoteOpen(false);
    setSelected((s) => (s.includes(verse) ? s.filter((v) => v !== verse) : [...s, verse]));
  }

  function selectionText() {
    const sorted = [...selected].sort((a, b) => a - b);
    const body = sorted.map((v) => verses[v - 1]).join(" ");
    const ref = formatRef({ book, chapter, from: sorted[0], to: sorted[sorted.length - 1] });
    const url = `${window.location.origin}/bible/${book}/${chapter}?v=${contiguousRange(selected)}`;
    return { text: `«${body}»\n— ${ref}\n${url}`, ref, url };
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(selectionText().text);
      setMessage("تم النسخ");
    } catch {
      setMessage("تعذّر النسخ");
    }
  }

  async function shareCurrent() {
    const ref = formatRef({ book, chapter, from: cur });
    const url = `${window.location.origin}/bible/${book}/${chapter}?v=${cur}`;
    const text = `«${verses[cur - 1]}»\n— ${ref}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: ref, text, url });
      } catch {
        // user dismissed the share sheet
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMessage("تم النسخ");
    } catch {
      setMessage("تعذّر النسخ");
    }
  }

  async function share() {
    const { text, ref, url } = selectionText();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: ref, text: text.replace(`\n${url}`, ""), url });
      } catch {
        // user dismissed the share sheet
      }
      return;
    }
    await copy();
  }

  async function shareImage(only?: number) {
    const sorted = only ? [only] : [...selected].sort((a, b) => a - b);
    const ref = formatRef({ book, chapter, from: sorted[0], to: sorted[sorted.length - 1] });
    try {
      const blob = await renderQuoteImage({
        text: sorted.map((v) => verses[v - 1]).join(" "),
        fatherName: ref,
        source: "الكتاب المقدس — ترجمة فان دايك",
      });
      const file = new File([blob], "verse.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: ref });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "verse.png";
        a.click();
        URL.revokeObjectURL(url);
        setMessage("تم تنزيل الصورة");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage("تعذر إنشاء الصورة");
      }
    }
  }

  function openNote() {
    if (first === null) return;
    setNoteText(state.notes[verseKey(book, chapter, first)] ?? "");
    setNoteOpen(true);
  }

  function saveNote() {
    if (first === null) return;
    setNote(verseKey(book, chapter, first), noteText);
    setNoteOpen(false);
    setSelected([]);
  }

  const savedVerse = () => {
    const saved = getBibleState().lastRead;
    return saved?.book === book && saved.chapter === chapter ? saved.verse : undefined;
  };
  const openFull = () => {
    if (!single) setCur(Math.min(selected[0] ?? range?.from ?? savedVerse() ?? 1, verses.length));
    setFull(true);
  };
  const toggleSingle = () => {
    if (!single) setCur(Math.min(selected[0] ?? savedVerse() ?? 1, verses.length));
    else
      setTimeout(() => document.getElementById(`v${cur}`)?.scrollIntoView({ block: "center" }), 50);
    setSettings({ single: !single });
  };
  // Past the last verse the next page is the next chapter.
  const go = (d: number) => {
    if (d > 0 && cur >= verses.length) {
      if (nextChapter) {
        void navigate({
          to: "/bible/$book/$chapter",
          params: { book: String(nextChapter.book), chapter: String(nextChapter.chapter) },
        });
      }
      return;
    }
    setCur((c) => Math.min(Math.max(c + d, 1), verses.length));
  };
  useEffect(() => {
    goRef.current = go;
  });
  const sizeIndex = FONT_SIZES.indexOf(state.settings.size);
  const zoom = (d: number) => {
    const target = FONT_SIZES[sizeIndex + d];
    if (target) setSettings({ size: target });
  };

  return (
    <div
      className={
        full
          ? `fixed inset-0 z-[60] flex flex-col overflow-y-auto px-4 pb-24 pt-3 ${theme.box || "bg-background"}`
          : undefined
      }
      style={full ? theme.style : undefined}
      onTouchStart={paged ? (e) => (touchX.current = e.touches[0]?.clientX ?? null) : undefined}
      onTouchEnd={
        paged
          ? (e) => {
              const start = touchX.current;
              touchX.current = null;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - (start ?? 0);
              if (start === null || Math.abs(dx) < 60) return;
              go(dx < 0 ? 1 : -1);
            }
          : undefined
      }
    >
      {full && (
        <>
          <div aria-hidden className="fixed inset-x-0 top-0 h-1 bg-gold/15">
            <div
              className="h-full bg-gold transition-all"
              style={{ width: `${(cur / verses.length) * 100}%` }}
            />
          </div>
          <p className="mb-3 text-center font-serif text-lg font-bold text-gold">
            {formatRef({ book, chapter })}
          </p>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (full ? setFull(false) : openFull())}
          aria-pressed={full}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm font-semibold text-foreground hover:border-gold"
        >
          {full ? (
            <Minimize2 className="size-4" aria-hidden />
          ) : (
            <Maximize2 className="size-4" aria-hidden />
          )}
          {full ? "إغلاق ملء الشاشة" : "ملء الشاشة"}
        </button>
        {!full && (
          <button
            type="button"
            onClick={toggleSingle}
            aria-pressed={single}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm font-semibold text-foreground hover:border-gold aria-pressed:border-gold aria-pressed:bg-gold/15"
          >
            <Layers className="size-4" aria-hidden /> {single ? "كل الآيات" : "آية واحدة"}
          </button>
        )}
        {full && (
          <div className="flex items-center gap-2" role="group" aria-label="تكبير النص">
            <button
              type="button"
              disabled={sizeIndex <= 0}
              onClick={() => zoom(-1)}
              aria-label="تصغير الخط"
              className="size-10 rounded-lg border bg-card text-base font-bold text-foreground hover:border-gold disabled:opacity-40"
            >
              أ-
            </button>
            <button
              type="button"
              disabled={sizeIndex >= FONT_SIZES.length - 1}
              onClick={() => zoom(1)}
              aria-label="تكبير الخط"
              className="size-10 rounded-lg border bg-card text-base font-bold text-foreground hover:border-gold disabled:opacity-40"
            >
              أ+
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          aria-expanded={showSettings}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm font-semibold text-foreground hover:border-gold"
        >
          <Type className="size-4" aria-hidden /> إعدادات القراءة
        </button>
        <p className={`text-xs text-muted-foreground ${full ? "hidden" : ""}`}>
          اضغط على آية لتحديدها وتلوينها أو إضافة ملاحظة
        </p>
      </div>

      {showSettings && (
        <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border bg-card p-3">
          <div className="flex items-center gap-2" role="group" aria-label="حجم الخط">
            <span className="text-sm font-semibold">الخط</span>
            {[-1, 1].map((d) => {
              const i = FONT_SIZES.indexOf(state.settings.size);
              const target = FONT_SIZES[i + d];
              return (
                <button
                  key={d}
                  type="button"
                  disabled={target === undefined}
                  onClick={() => target && setSettings({ size: target })}
                  aria-label={d > 0 ? "تكبير الخط" : "تصغير الخط"}
                  className="size-9 rounded-lg border text-base font-bold hover:border-gold disabled:opacity-40"
                >
                  {d > 0 ? "أ+" : "أ-"}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="الخلفية">
            <span className="text-sm font-semibold">الخلفية</span>
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={state.settings.theme === t.id}
                onClick={() => setSettings({ theme: t.id })}
                style={t.style}
                className={`min-h-9 rounded-lg border px-3 text-sm font-semibold ${t.box} ${
                  state.settings.theme === t.id ? "ring-2 ring-gold" : ""
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <ol
        className={`mt-5 font-serif leading-loose ${
          full
            ? "flex flex-1 flex-col justify-center"
            : paged
              ? "rounded-3xl border border-gold/40 p-3 pb-6 sm:p-6"
              : "space-y-1 rounded-3xl border border-gold/40 bg-gradient-to-b from-gold/10 to-transparent p-3 shadow-[0_10px_40px_-14px_rgba(180,140,40,0.35)] sm:p-6"
        } ${theme.box}`}
        style={{ fontSize: state.settings.size, ...(full ? undefined : theme.style) }}
      >
        {verses.map((text, i) => {
          const n = i + 1;
          if (paged && n !== cur) return null;
          const key = verseKey(book, chapter, n);
          const color = state.highlights[key];
          const note = state.notes[key];
          const inRange = range && n >= range.from && n <= range.to;
          const isSelected = selected.includes(n);
          return (
            <li
              key={n}
              id={`v${n}`}
              data-verse={n}
              ref={range && n === range.from ? rangeRef : undefined}
              className={
                paged
                  ? "relative mx-auto mt-8 w-full max-w-2xl rounded-3xl border border-gold/50 bg-gradient-to-b from-gold/10 to-transparent px-5 pb-8 pt-12 shadow-[0_10px_40px_-12px_rgba(180,140,40,0.35)]"
                  : "scroll-mt-24 border-b border-gold/15 last:border-b-0"
              }
            >
              {paged && (
                <span
                  aria-hidden
                  className="absolute -top-7 start-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full border-2 border-gold bg-background font-sans text-2xl font-bold text-gold shadow-md rtl:translate-x-1/2"
                >
                  {n}
                </span>
              )}
              <button
                type="button"
                onClick={() => toggle(n)}
                aria-pressed={isSelected}
                className={`w-full ${paged ? "py-2 text-center leading-[2.2]" : "flex items-start gap-3 py-2.5"} rounded-md px-2 text-start transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                  color ? HIGHLIGHT_BG[color] : ""
                } ${isSelected ? "outline outline-2 outline-gold" : "hover:bg-gold/10"} ${
                  inRange ? "ring-2 ring-gold/70" : ""
                }`}
              >
                {!paged && (
                  <span
                    aria-hidden
                    className="mt-1.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-gold/70 bg-gold/10 font-sans text-xs font-bold text-[#7a5c14] dark:text-gold"
                  >
                    {n}
                  </span>
                )}
                {paged ? (
                  text
                ) : (
                  <span className="min-w-0 flex-1">
                    <span className="sr-only">{n} </span>
                    {text}
                    {state.bookmarks.includes(key) && (
                      <Bookmark
                        className="ms-1 inline size-4 fill-gold text-gold"
                        aria-label="علامة"
                      />
                    )}
                  </span>
                )}
                {paged && state.bookmarks.includes(key) && (
                  <Bookmark className="ms-1 inline size-4 fill-gold text-gold" aria-label="علامة" />
                )}
              </button>
              {paged && (
                <div aria-hidden className="mt-4 flex items-center justify-center gap-3 text-gold">
                  <span className="h-px w-16 bg-gold/50" />
                  <span className="text-lg leading-none">✝</span>
                  <span className="h-px w-16 bg-gold/50" />
                </div>
              )}
              {note && (
                <p className="mx-2 mt-1 flex gap-2 rounded-md border-s-4 border-gold/60 bg-gold/10 px-3 py-1 font-sans text-sm leading-relaxed">
                  <StickyNote className="mt-1 size-4 shrink-0 text-gold" aria-hidden />
                  {note}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {paged && (
        <div className="mx-auto mt-8 flex w-full max-w-2xl items-center justify-between gap-3 font-sans">
          <button
            type="button"
            disabled={cur >= verses.length && !nextChapter}
            onClick={() => go(1)}
            aria-label={cur >= verses.length ? "الأصحاح التالي" : "الآية التالية"}
            className={`flex h-14 items-center justify-center gap-1 rounded-full border-2 border-gold bg-gold/15 text-gold shadow-sm transition active:scale-95 disabled:opacity-30 ${
              cur >= verses.length && nextChapter ? "px-4 text-sm font-bold" : "w-14"
            }`}
          >
            <ChevronLeft className="size-7" aria-hidden />
            {cur >= verses.length && nextChapter && "الأصحاح التالي"}
          </button>
          <span
            className="rounded-full border border-gold/40 bg-card px-5 py-2 text-sm font-semibold text-foreground"
            aria-live="polite"
          >
            آية {cur} من {verses.length}
          </span>
          <button
            type="button"
            disabled={cur <= 1}
            onClick={() => go(-1)}
            aria-label="الآية السابقة"
            className="flex size-14 items-center justify-center rounded-full border-2 border-gold bg-gold/15 text-gold shadow-sm transition active:scale-95 disabled:opacity-30"
          >
            <ChevronRight className="size-7" aria-hidden />
          </button>
        </div>
      )}
      {paged && (
        <div className="mx-auto mt-4 flex w-full max-w-2xl justify-center gap-3 font-sans">
          <button
            type="button"
            onClick={() => void shareImage(cur)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold/50 bg-card px-5 text-sm font-semibold text-foreground hover:border-gold"
          >
            <ImageDown className="size-4 text-gold" aria-hidden /> حفظ كصورة
          </button>
          <button
            type="button"
            onClick={() => void shareCurrent()}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold/50 bg-card px-5 text-sm font-semibold text-foreground hover:border-gold"
          >
            <Share2 className="size-4 text-gold" aria-hidden /> مشاركة
          </button>
        </div>
      )}

      {selected.length > 0 && (
        <div
          role="toolbar"
          aria-label="أدوات الآيات المحددة"
          className="fixed inset-x-3 bottom-20 z-30 mx-auto max-w-xl rounded-2xl border bg-card p-3 shadow-2xl"
        >
          {noteOpen ? (
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="bible-note">
                ملاحظتك على الآية {first}
              </label>
              <textarea
                id="bible-note"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                maxLength={2000}
                rows={3}
                autoFocus
                className="w-full rounded-lg border bg-background p-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoteOpen(false)}
                  className="min-h-9 rounded-lg border px-3 text-sm"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={saveNote}
                  className="min-h-9 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"
                >
                  حفظ
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {selected.length} محددة
              </span>
              <div className="flex items-center gap-1.5" role="group" aria-label="لون التظليل">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setHighlight(keys, c);
                      setSelected([]);
                    }}
                    aria-label={`تظليل ${COLOR_LABEL[c]}`}
                    className={`size-7 rounded-full border-2 border-background shadow ${SWATCH[c]}`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setHighlight(keys, null);
                    setSelected([]);
                  }}
                  aria-label="إزالة التظليل"
                  className="flex size-7 items-center justify-center rounded-full border"
                >
                  <Eraser className="size-4" />
                </button>
              </div>
              <div className="me-auto flex items-center gap-1">
                <ToolButton label="ملاحظة" onClick={openNote}>
                  <StickyNote className="size-4" />
                </ToolButton>
                <ToolButton
                  label={allBookmarked ? "إزالة العلامة" : "علامة"}
                  onClick={() => {
                    toggleBookmarks(keys);
                    setSelected([]);
                  }}
                >
                  <Bookmark className={`size-4 ${allBookmarked ? "fill-gold text-gold" : ""}`} />
                </ToolButton>
                <ToolButton label="نسخ" onClick={() => void copy()}>
                  <Copy className="size-4" />
                </ToolButton>
                <ToolButton label="صورة" onClick={() => void shareImage()}>
                  <ImageDown className="size-4" />
                </ToolButton>
                <ToolButton label="مشاركة" onClick={() => void share()}>
                  <Share2 className="size-4" />
                </ToolButton>
                <ToolButton label="إلغاء التحديد" onClick={() => setSelected([])}>
                  <X className="size-4" />
                </ToolButton>
              </div>
            </div>
          )}
        </div>
      )}

      <p role="status" className="sr-only">
        {message}
      </p>
      {message && (
        <p className="fixed inset-x-0 bottom-36 z-40 mx-auto w-fit rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground shadow-lg">
          {message}
        </p>
      )}
    </div>
  );
}

function ToolButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-lg border hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </button>
  );
}
