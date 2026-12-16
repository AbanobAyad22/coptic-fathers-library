import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { BookMarked, BookOpen, FileText, Search, User } from "lucide-react";
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { suggestFn } from "@/lib/suggest.functions";
import type { Suggestion } from "@/lib/suggest.server";

const LABELS = { word: "الكتاب المقدس", verse: "آية", father: "أب", title: "المكتبة" } as const;
const ICONS = { word: BookOpen, title: FileText, father: User, verse: BookMarked } as const;

/** Quick search with live suggestions: Bible words, library titles and fathers. */
export function SearchBox({ initial = "", pill = false }: { initial?: string; pill?: boolean }) {
  const navigate = useNavigate();
  const listId = useId();
  const [q, setQ] = useState(initial);
  const [debounced, setDebounced] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);

  const { data: items = [] } = useQuery({
    queryKey: ["suggest", debounced],
    queryFn: () => suggestFn({ data: { q: debounced } }),
    enabled: debounced.length >= 2,
    staleTime: 5 * 60_000,
  });
  const visible = open && debounced === q.trim() ? items : [];

  function run(text: string) {
    setOpen(false);
    void navigate({ to: "/search", search: (prev) => ({ ...prev, q: text.trim() }) });
  }

  function choose(item: Suggestion) {
    if (item.kind === "father" && item.slug) {
      setOpen(false);
      void navigate({ to: "/fathers/$slug", params: { slug: item.slug } });
      return;
    }
    if (item.kind === "verse" && item.verse) {
      setOpen(false);
      void navigate({
        to: "/bible/$book/$chapter",
        params: { book: String(item.verse.book), chapter: String(item.verse.chapter) },
        search: { v: String(item.verse.verse) },
      });
      return;
    }
    setQ(item.q);
    run(item.q);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const picked = visible[active];
    if (picked) choose(picked);
    else run(q);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" && visible.length > 0) {
      e.preventDefault();
      setActive((i) => (i + 1) % visible.length);
    } else if (e.key === "ArrowUp" && visible.length > 0) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? visible.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className={`relative flex w-full gap-2 ${pill ? "items-center rounded-full border border-white/20 bg-card p-1.5 shadow-xl shadow-black/20 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/40" : ""}`}
    >
      <Input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        placeholder="ابحث عن كلمة، موضوع، أو عنوان…"
        aria-label="كلمات البحث"
        role="combobox"
        aria-expanded={visible.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        className={`h-11 bg-card text-base text-foreground ${pill ? "rounded-full border-0 bg-transparent px-4 shadow-none focus-visible:ring-0" : ""}`}
      />
      <Button
        type="submit"
        aria-label="بحث"
        className={`h-11 shrink-0 bg-gold text-gold-foreground hover:bg-gold/90 ${pill ? "size-11 rounded-full p-0 sm:w-auto sm:px-5" : ""}`}
      >
        <Search className="size-4" />
        <span className={pill ? "hidden sm:inline" : ""}>بحث</span>
      </Button>
      {visible.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-xl border bg-card py-1 text-foreground shadow-lg"
        >
          {visible.map((item, i) => {
            const Icon = ICONS[item.kind];
            return (
              <li
                key={`${item.kind}:${item.label}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(item);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-3 px-4 py-2 text-sm ${i === active ? "bg-accent" : ""}`}
              >
                <Icon className="size-4 shrink-0 text-gold" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {item.kind === "word"
                    ? "الكتاب المقدس"
                    : item.kind === "father"
                      ? "أب"
                      : "المكتبة"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}
