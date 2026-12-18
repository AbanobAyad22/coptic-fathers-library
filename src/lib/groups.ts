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

export const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export function scheduleLabel(days: number[], time: string | null): string {
  if (days.length === 0 || !time) return "";
  const names = [...days].sort((a, b) => a - b).map((d) => WEEKDAYS[d]);
  return `${names.join("، ")} الساعة ${time} (بتوقيت القاهرة)`;
}

/** Days until the next session in Cairo time: 0 = later today, null when no schedule or already passed today and no other day. */
export function nextSessionIn(
  days: number[],
  time: string | null,
  now = new Date(),
): number | null {
  if (days.length === 0 || !time) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const today = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const nowMin = Number(get("hour")) * 60 + Number(get("minute"));
  const [h = 0, m = 0] = time.split(":").map(Number);
  for (let offset = 0; offset < 8; offset++) {
    if (!days.includes((today + offset) % 7)) continue;
    if (offset === 0 && h * 60 + m <= nowMin) continue;
    return offset;
  }
  return null;
}

/** Minutes from now until today's session in Cairo time (negative once it has started); null if none today. */
export function minutesToSessionToday(
  days: number[],
  time: string | null,
  now = new Date(),
): number | null {
  if (days.length === 0 || !time) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const today = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  if (!days.includes(today)) return null;
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m - (Number(get("hour")) * 60 + Number(get("minute")));
}
