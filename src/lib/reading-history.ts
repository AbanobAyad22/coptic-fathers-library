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
