/** Today's date in Egypt as YYYY-MM-DD, so the quote changes at Cairo midnight. */
export function cairoDateString(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(now);
}

/** Same quote all day, a different one the next day, cycling through all quotes. */
export function pickDailyIndex(dateString: string, count: number): number {
  if (count <= 0) return -1;
  const days = Math.floor(Date.parse(`${dateString}T00:00:00Z`) / 86_400_000);
  return ((days % count) + count) % count;
}
