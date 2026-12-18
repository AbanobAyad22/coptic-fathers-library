import { BIBLE_BOOKS, getBook } from "./bible-books";
import { GOSPEL_COLUMNS, HARMONY_ROWS, refChapter } from "./bible-harmony";

export type PlanChapter = { book: number; chapter: number; verses?: string };

/** The readings of one plan day. */
export type PlanDay = PlanChapter[];

export type ReadingPlan = {
  id: string;
  name: string;
  description: string;
  days: PlanDay[];
};

function range(book: number, count: number): PlanChapter[] {
  return Array.from({ length: count }, (_, i) => ({ book, chapter: i + 1 }));
}

const NT_CHAPTERS: [number, number][] = [
  [40, 28],
  [41, 16],
  [42, 24],
  [43, 21],
  [44, 28],
  [45, 16],
  [46, 16],
  [47, 13],
  [48, 6],
  [49, 6],
  [50, 4],
  [51, 4],
  [52, 5],
  [53, 3],
  [54, 6],
  [55, 4],
  [56, 3],
  [57, 1],
  [58, 13],
  [59, 5],
  [60, 5],
  [61, 3],
  [62, 5],
  [63, 1],
  [64, 1],
  [65, 1],
  [66, 22],
];

const nt = NT_CHAPTERS.flatMap(([book, count]) => range(book, count));
const ot = BIBLE_BOOKS.filter((b) => b.testament === "OT").flatMap((b) => range(b.id, b.chapters));

const single = (chapters: PlanChapter[]): PlanDay[] => chapters.map((c) => [c]);

/** Spreads chapters evenly over `count` days. */
function spread(chapters: PlanChapter[], count: number): PlanDay[] {
  return Array.from({ length: count }, (_, d) =>
    chapters.slice(
      Math.floor((d * chapters.length) / count),
      Math.floor(((d + 1) * chapters.length) / count),
    ),
  );
}

/** Old and New Testament together: each day has a part of both. */
function wholeBible(count: number): PlanDay[] {
  const a = spread(ot, count);
  const b = spread(nt, count);
  return a.map((day, i) => [...day, ...b[i]!]);
}

const gospelsParallel: PlanDay[] = HARMONY_ROWS.map((row) =>
  GOSPEL_COLUMNS.flatMap((g) => {
    const ref = row[g.key];
    return ref ? [{ book: g.book, chapter: refChapter(ref), verses: ref }] : [];
  }),
);

/** Short label such as "التكوين 1–3، متى 1". */
export function dayLabel(day: PlanDay): string {
  const parts: string[] = [];
  for (let i = 0; i < day.length;) {
    const c = day[i]!;
    if (c.verses) {
      parts.push(`${getBook(c.book)?.name} ${c.verses}`);
      i++;
      continue;
    }
    let j = i;
    while (
      day[j + 1] &&
      !day[j + 1]!.verses &&
      day[j + 1]!.book === c.book &&
      day[j + 1]!.chapter === day[j]!.chapter + 1
    )
      j++;
    const name = getBook(c.book)?.name;
    parts.push(j > i ? `${name} ${c.chapter}–${day[j]!.chapter}` : `${name} ${c.chapter}`);
    i = j + 1;
  }
  return parts.join("، ");
}

export const READING_PLANS: ReadingPlan[] = [
  {
    id: "bible-1y",
    name: "الكتاب المقدس في سنة",
    description: "العهدان القديم والجديد معًا، نحو ٣ أصحاحات كل يوم (٣٦٥ يومًا)",
    days: wholeBible(365),
  },
  {
    id: "bible-2y",
    name: "الكتاب المقدس في سنتين",
    description: "العهدان القديم والجديد معًا، نحو ١٫٥ أصحاح كل يوم (٧٣٠ يومًا)",
    days: wholeBible(730),
  },
  {
    id: "paul",
    name: "رسائل بولس الرسول",
    description: "الرسائل الأربع عشرة من رومية إلى العبرانيين، أصحاح كل يوم (١٠٠ يوم)",
    days: single(nt.filter((c) => c.book >= 45 && c.book <= 58)),
  },
  {
    id: "gospels-parallel",
    name: "الأناجيل المتوازية",
    description: "المواضع المتشابهة في الأناجيل الأربعة معًا، موضوع كل يوم (٧٨ يومًا)",
    days: gospelsParallel,
  },
  {
    id: "gospels",
    name: "الأناجيل الأربعة",
    description: "أصحاح كل يوم من متى إلى يوحنا (٨٩ يومًا)",
    days: single(nt.filter((c) => c.book >= 40 && c.book <= 43)),
  },
  {
    id: "nt",
    name: "العهد الجديد",
    description: "أصحاح كل يوم من العهد الجديد كله (٢٦٠ يومًا)",
    days: single(nt),
  },
  {
    id: "psalms",
    name: "المزامير",
    description: "مزمور كل يوم (١٥٠ يومًا)",
    days: single(range(19, 150)),
  },
  {
    id: "proverbs",
    name: "الأمثال",
    description: "أصحاح كل يوم لمدة شهر (٣١ يومًا)",
    days: single(range(20, 31)),
  },
];

export function getPlan(id: string): ReadingPlan | undefined {
  return READING_PLANS.find((p) => p.id === id);
}
