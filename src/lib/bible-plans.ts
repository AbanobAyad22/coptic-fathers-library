export type PlanChapter = { book: number; chapter: number };

export type ReadingPlan = {
  id: string;
  name: string;
  description: string;
  chapters: PlanChapter[];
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

export const READING_PLANS: ReadingPlan[] = [
  {
    id: "gospels",
    name: "الأناجيل الأربعة",
    description: "أصحاح كل يوم من متى إلى يوحنا (٨٩ يومًا)",
    chapters: nt.filter((c) => c.book >= 40 && c.book <= 43),
  },
  {
    id: "nt",
    name: "العهد الجديد",
    description: "أصحاح كل يوم من العهد الجديد كله (٢٦٠ يومًا)",
    chapters: nt,
  },
  {
    id: "psalms",
    name: "المزامير",
    description: "مزمور كل يوم (١٥٠ يومًا)",
    chapters: range(19, 150),
  },
  {
    id: "proverbs",
    name: "الأمثال",
    description: "أصحاح كل يوم لمدة شهر (٣١ يومًا)",
    chapters: range(20, 31),
  },
];

export function getPlan(id: string): ReadingPlan | undefined {
  return READING_PLANS.find((p) => p.id === id);
}
