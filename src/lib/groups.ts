export type Section = { key: string; title: string };

export const WHOLE_SECTION: Section = { key: "all", title: "المحتوى كاملًا" };

/** Sections follow the article's h2/h3 headings; the keys match the ids set by TableOfContents. */
export function extractSections(html: string): Section[] {
  const out: Section[] = [];
  const re = /<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const title = (m[2] ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    out.push({ key: `section-${out.length + 1}`, title: title || `القسم ${out.length + 1}` });
  }
  return out.length > 0 ? out : [WHOLE_SECTION];
}

const DAY = 86_400_000;

function dayNumber(iso: string): number {
  // Cairo calendar day, so a streak does not break around midnight UTC.
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(
    new Date(iso),
  );
  return Math.floor(Date.parse(`${parts}T00:00:00Z`) / DAY);
}

/** Consecutive days with reading activity, ending today or yesterday. */
export function streakOf(timestamps: string[], now = new Date()): number {
  const days = new Set(timestamps.map(dayNumber));
  let day = dayNumber(now.toISOString());
  if (!days.has(day)) day -= 1;
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}

export function inviteUrl(origin: string, code: string): string {
  return `${origin}/join/${code}`;
}
