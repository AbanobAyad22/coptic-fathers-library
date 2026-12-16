import type { ContentType } from "./content-types";

const KEY = "readingHistory";
const MAX = 30;

export type HistoryEntry = {
  id: string;
  title: string;
  type: ContentType;
  fatherSlug: string;
  fatherName: string;
  at: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["id"] === "string" &&
    UUID.test(v["id"]) &&
    typeof v["title"] === "string" &&
    typeof v["type"] === "string" &&
    typeof v["fatherSlug"] === "string" &&
    typeof v["fatherName"] === "string" &&
    typeof v["at"] === "number"
  );
}

/** Most recent first. Stays on this device: nothing is sent to the server except ids of recent items. */
export function readHistory(): HistoryEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function recordView(entry: Omit<HistoryEntry, "at">): void {
  try {
    const rest = readHistory().filter((e) => e.id !== entry.id);
    localStorage.setItem(
      KEY,
      JSON.stringify([{ ...entry, at: Date.now() }, ...rest].slice(0, MAX)),
    );
  } catch {
    // Storage can be blocked (private mode); history is optional.
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

const POS_KEY = "readingPositions";

function readPositions(): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(POS_KEY) ?? "{}");
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/** Reading progress (0 to 1) for an item, remembered on this device. */
export function getProgress(id: string): number {
  const v = readPositions()[id];
  return typeof v === "number" && v >= 0 && v <= 1 ? v : 0;
}

export function saveProgress(id: string, ratio: number): void {
  try {
    const all = readPositions();
    all[id] = Math.min(1, Math.max(0, Math.round(ratio * 100) / 100));
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX))) delete all[k];
    localStorage.setItem(POS_KEY, JSON.stringify(all));
  } catch {
    // Storage can be blocked; progress is optional.
  }
}
