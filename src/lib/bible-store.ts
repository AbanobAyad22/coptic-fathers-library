import { useSyncExternalStore } from "react";

export const HIGHLIGHT_COLORS = ["yellow", "green", "blue", "pink"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];
export const READER_THEMES = [
  "default",
  "sepia",
  "night",
  "parchment",
  "dawn",
  "olive",
  "royal",
  "sky",
  "cross",
] as const;
export type ReaderTheme = (typeof READER_THEMES)[number];

export type BibleState = {
  highlights: Record<string, HighlightColor>;
  notes: Record<string, string>;
  bookmarks: string[];
  lastRead: { book: number; chapter: number; verse?: number } | null;
  settings: { size: number; theme: ReaderTheme; single: boolean };
  plan: { id: string; start: number; done: number[] } | null;
  days: number[];
};

const KEY = "bibleState";
export const FONT_SIZES = [16, 18, 20, 22, 26, 30, 36, 44];

const EMPTY: BibleState = {
  highlights: {},
  notes: {},
  bookmarks: [],
  lastRead: null,
  settings: { size: 20, theme: "default", single: false },
  plan: null,
  days: [],
};

export const verseKey = (book: number, chapter: number, verse: number) =>
  `${book}:${chapter}:${verse}`;

export function parseKey(key: string): { book: number; chapter: number; verse: number } | null {
  const m = /^(\d{1,2}):(\d{1,3}):(\d{1,3})$/.exec(key);
  return m ? { book: Number(m[1]), chapter: Number(m[2]), verse: Number(m[3]) } : null;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

type RawState = {
  highlights?: unknown;
  notes?: unknown;
  bookmarks?: unknown;
  lastRead?: unknown;
  settings?: unknown;
  plan?: unknown;
  days?: unknown;
};
type RawPos = { book?: unknown; chapter?: unknown; verse?: unknown };
type RawSettings = { size?: unknown; theme?: unknown; single?: unknown };
type RawPlan = { id?: unknown; start?: unknown; done?: unknown };

export function sanitizeState(value: unknown): BibleState {
  if (!isRecord(value)) return EMPTY;
  const v = value as RawState;
  const highlights: BibleState["highlights"] = {};
  if (isRecord(v.highlights)) {
    for (const [k, c] of Object.entries(v.highlights)) {
      if (parseKey(k) && HIGHLIGHT_COLORS.includes(c as HighlightColor)) {
        highlights[k] = c as HighlightColor;
      }
    }
  }
  const notes: BibleState["notes"] = {};
  if (isRecord(v.notes)) {
    for (const [k, n] of Object.entries(v.notes)) {
      if (parseKey(k) && typeof n === "string" && n.trim()) notes[k] = n.slice(0, 2000);
    }
  }
  const bookmarks = Array.isArray(v.bookmarks)
    ? v.bookmarks.filter((k): k is string => typeof k === "string" && !!parseKey(k))
    : [];
  const lr = (isRecord(v.lastRead) ? v.lastRead : {}) as RawPos;
  const lastRead =
    Number.isInteger(lr.book) && Number.isInteger(lr.chapter)
      ? {
          book: lr.book as number,
          chapter: lr.chapter as number,
          ...(Number.isInteger(lr.verse) && (lr.verse as number) >= 1 && (lr.verse as number) <= 200
            ? { verse: lr.verse as number }
            : {}),
        }
      : null;
  const s = (isRecord(v.settings) ? v.settings : {}) as RawSettings;
  const settings = {
    size: FONT_SIZES.includes(s.size as number) ? (s.size as number) : EMPTY.settings.size,
    theme: READER_THEMES.includes(s.theme as ReaderTheme) ? (s.theme as ReaderTheme) : "default",
    single: s.single === true,
  };
  const p = (isRecord(v.plan) ? v.plan : null) as RawPlan | null;
  const plan =
    p && typeof p.id === "string" && Number.isInteger(p.start) && Array.isArray(p.done)
      ? {
          id: p.id,
          start: p.start as number,
          done: (p.done as unknown[]).filter((n): n is number => Number.isInteger(n)),
        }
      : null;
  const days = Array.isArray(v.days)
    ? [...new Set(v.days.filter((n): n is number => Number.isInteger(n)))]
        .sort((a, b) => a - b)
        .slice(-120)
    : [];
  return { highlights, notes, bookmarks, lastRead, settings, plan, days };
}

let raw: string | null | undefined;
let snapshot: BibleState = EMPTY;
const listeners = new Set<() => void>();

function read(): BibleState {
  if (typeof window === "undefined") return EMPTY;
  let current: string | null = null;
  try {
    current = window.localStorage.getItem(KEY);
  } catch {
    return snapshot;
  }
  if (current !== raw) {
    raw = current;
    try {
      snapshot = current ? sanitizeState(JSON.parse(current)) : EMPTY;
    } catch {
      snapshot = EMPTY;
    }
  }
  return snapshot;
}

export function updateBible(change: (state: BibleState) => BibleState) {
  const next = change(read());
  snapshot = next;
  try {
    raw = JSON.stringify(next);
    window.localStorage.setItem(KEY, raw);
  } catch {
    // storage unavailable: keep the change in memory for this session
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const getBibleState = read;
export const subscribeBible = subscribe;

/** Union-merges two states; the local one wins on conflicts. */
export function mergeBibleStates(remote: BibleState, local: BibleState): BibleState {
  const samePlan = remote.plan && local.plan && remote.plan.id === local.plan.id;
  return {
    highlights: { ...remote.highlights, ...local.highlights },
    notes: { ...remote.notes, ...local.notes },
    bookmarks: [...new Set([...remote.bookmarks, ...local.bookmarks])],
    lastRead: local.lastRead ?? remote.lastRead,
    days: [...new Set([...remote.days, ...local.days])].sort((a, b) => a - b).slice(-120),
    settings: local.settings,
    plan:
      samePlan && remote.plan && local.plan
        ? { ...local.plan, done: [...new Set([...remote.plan.done, ...local.plan.done])] }
        : (local.plan ?? remote.plan),
  };
}

export function useBibleState(): BibleState {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function setHighlight(keys: string[], color: HighlightColor | null) {
  updateBible((s) => {
    const highlights = { ...s.highlights };
    for (const k of keys) {
      if (color) highlights[k] = color;
      else delete highlights[k];
    }
    return { ...s, highlights };
  });
}

export function setNote(key: string, text: string) {
  updateBible((s) => {
    const notes = { ...s.notes };
    if (text.trim()) notes[key] = text.trim().slice(0, 2000);
    else delete notes[key];
    return { ...s, notes };
  });
}

export function toggleBookmarks(keys: string[]) {
  updateBible((s) => {
    const all = keys.every((k) => s.bookmarks.includes(k));
    const bookmarks = all
      ? s.bookmarks.filter((k) => !keys.includes(k))
      : [...new Set([...s.bookmarks, ...keys])];
    return { ...s, bookmarks };
  });
}

export function setLastRead(book: number, chapter: number) {
  updateBible((s) => {
    const today = todayNumber();
    const sameSpot = s.lastRead?.book === book && s.lastRead.chapter === chapter;
    if (sameSpot && s.days.includes(today)) return s;
    return {
      ...s,
      // Keep the verse when re-opening the same chapter; a new chapter starts at its top.
      lastRead: sameSpot && s.lastRead ? s.lastRead : { book, chapter },
      days: s.days.includes(today) ? s.days : [...s.days, today].slice(-120),
    };
  });
}

/** Remembers the verse the reader stopped at in this chapter. */
export function setLastVerse(book: number, chapter: number, verse: number) {
  updateBible((s) => {
    if (s.lastRead?.book !== book || s.lastRead.chapter !== chapter) return s;
    if (s.lastRead.verse === verse) return s;
    return { ...s, lastRead: { book, chapter, verse } };
  });
}

/** Consecutive reading days ending today (or yesterday, so the streak survives until tonight). */
export function readingStreak(days: number[], today = todayNumber()): number {
  const set = new Set(days);
  let day = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(day)) {
    n++;
    day--;
  }
  return n;
}

export function setSettings(patch: Partial<BibleState["settings"]>) {
  updateBible((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

export const todayNumber = () =>
  Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);

export function startPlan(id: string) {
  updateBible((s) => ({ ...s, plan: { id, start: todayNumber(), done: [] } }));
}

export function stopPlan() {
  updateBible((s) => ({ ...s, plan: null }));
}

export function togglePlanDay(index: number) {
  updateBible((s) => {
    if (!s.plan) return s;
    const done = s.plan.done.includes(index)
      ? s.plan.done.filter((n) => n !== index)
      : [...s.plan.done, index];
    return { ...s, plan: { ...s.plan, done } };
  });
}
