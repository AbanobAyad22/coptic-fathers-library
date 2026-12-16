const DIACRITICS_AND_TATWEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
// ilike treats "_" as any single character, so spelling variants match each other without a database change.
const VARIANT_LETTERS = /[أإآٱاىيئةه]/g;

export function normalizeArabicQuery(raw: string): string {
  return raw
    .replace(/["\\%_*(),]/g, " ")
    .replace(DIACRITICS_AND_TATWEEL, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export function toLikePattern(normalized: string): string {
  return normalized.replace(VARIANT_LETTERS, "_");
}
