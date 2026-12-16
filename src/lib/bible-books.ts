export interface BibleBook {
  id: number;
  name: string;
  chapters: number;
  testament: "OT" | "NT";
}

const OT: [string, number][] = [
  ["التكوين", 50],
  ["الخروج", 40],
  ["اللاويين", 27],
  ["العدد", 36],
  ["التثنية", 34],
  ["يشوع", 24],
  ["القضاة", 21],
  ["راعوث", 4],
  ["صموئيل الأول", 31],
  ["صموئيل الثاني", 24],
  ["الملوك الأول", 22],
  ["الملوك الثاني", 25],
  ["أخبار الأيام الأول", 29],
  ["أخبار الأيام الثاني", 36],
  ["عزرا", 10],
  ["نحميا", 13],
  ["أستير", 10],
  ["أيوب", 42],
  ["المزامير", 150],
  ["الأمثال", 31],
  ["الجامعة", 12],
  ["نشيد الأنشاد", 8],
  ["إشعياء", 66],
  ["إرميا", 52],
  ["مراثي إرميا", 5],
  ["حزقيال", 48],
  ["دانيال", 12],
  ["هوشع", 14],
  ["يوئيل", 3],
  ["عاموس", 9],
  ["عوبديا", 1],
  ["يونان", 4],
  ["ميخا", 7],
  ["ناحوم", 3],
  ["حبقوق", 3],
  ["صفنيا", 3],
  ["حجي", 2],
  ["زكريا", 14],
  ["ملاخي", 4],
];

const NT: [string, number][] = [
  ["متى", 28],
  ["مرقس", 16],
  ["لوقا", 24],
  ["يوحنا", 21],
  ["أعمال الرسل", 28],
  ["رومية", 16],
  ["كورنثوس الأولى", 16],
  ["كورنثوس الثانية", 13],
  ["غلاطية", 6],
  ["أفسس", 6],
  ["فيلبي", 4],
  ["كولوسي", 4],
  ["تسالونيكي الأولى", 5],
  ["تسالونيكي الثانية", 3],
  ["تيموثاوس الأولى", 6],
  ["تيموثاوس الثانية", 4],
  ["تيطس", 3],
  ["فليمون", 1],
  ["العبرانيين", 13],
  ["يعقوب", 5],
  ["بطرس الأولى", 5],
  ["بطرس الثانية", 3],
  ["يوحنا الأولى", 5],
  ["يوحنا الثانية", 1],
  ["يوحنا الثالثة", 1],
  ["يهوذا", 1],
  ["رؤيا يوحنا", 22],
];

export const BIBLE_BOOKS: BibleBook[] = [
  ...OT.map(([name, chapters], i) => ({ id: i + 1, name, chapters, testament: "OT" as const })),
  ...NT.map(([name, chapters], i) => ({
    id: OT.length + i + 1,
    name,
    chapters,
    testament: "NT" as const,
  })),
];

export function getBook(id: number): BibleBook | undefined {
  return BIBLE_BOOKS[id - 1];
}

export interface BibleVerseHit {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function foldArabic(text: string): string {
  return text
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ئ/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه");
}

function toAsciiDigits(text: string): string {
  return text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));
}

export type BibleRef = {
  book: number;
  chapter: number;
  from?: number | undefined;
  to?: number | undefined;
};

export function formatRef(ref: BibleRef): string {
  const name = getBook(ref.book)?.name ?? "";
  if (!ref.from) return `${name} ${ref.chapter}`;
  const range = ref.to && ref.to !== ref.from ? `${ref.from}-${ref.to}` : `${ref.from}`;
  return `${name} ${ref.chapter}:${range}`;
}

const ORDINALS: [string, number][] = [
  ["الاولي", 1],
  ["الثانيه", 2],
  ["الثالثه", 3],
];

const BOOK_NAMES = BIBLE_BOOKS.flatMap((book) => {
  const folded = foldArabic(book.name);
  const names = [{ id: book.id, name: folded }];
  for (const [word, n] of ORDINALS) {
    if (folded.endsWith(` ${word}`)) {
      names.push({ id: book.id, name: `${n} ${folded.slice(0, -word.length - 1)}` });
    }
  }
  if (book.id === 66) names.push({ id: 66, name: "رؤيا" });
  if (book.id === 19) names.push({ id: 19, name: "مزمور" });
  if (book.id === 44) names.push({ id: 44, name: "اعمال" });
  return names;
}).sort((a, b) => b.name.length - a.name.length);

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Finds a reference like "يوحنا 3:16-18" or "مزمور" style names followed by a chapter. */
export function parseReference(raw: string): BibleRef | null {
  const text = toAsciiDigits(foldArabic(raw));
  for (const { id, name } of BOOK_NAMES) {
    const book = getBook(id);
    if (!book) continue;
    const re = new RegExp(
      `(?:^|\\s)${escapeRe(name)}\\s*(\\d{1,3})(?:\\s*[:.،]\\s*(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?)?(?!\\d)`,
    );
    const m = re.exec(text);
    if (!m) continue;
    const chapter = Number(m[1]);
    if (chapter < 1 || chapter > book.chapters) continue;
    const from = m[2] ? Number(m[2]) : undefined;
    const to = m[3] ? Number(m[3]) : undefined;
    return { book: id, chapter, from, to: to && from && to >= from ? to : undefined };
  }
  return null;
}

const TRIGGERS = new Set(["ايه", "ايات", "الايه", "الايات", "مزمور", "مزامير", "انجيل", "الانجيل"]);
const STOP = new Set([
  ...TRIGGERS,
  "عن",
  "في",
  "من",
  "الكتاب",
  "المقدس",
  "اعطني",
  "اعطيني",
  "ابحث",
  "اريد",
  "ارني",
  "لي",
  "ما",
  "هي",
  "هل",
  "يوجد",
  "عن",
  "بخصوص",
  "حول",
]);

export type BibleQuery = { kind: "ref"; ref: BibleRef } | { kind: "search"; words: string };

/** Returns null when the question is not about the Bible. */
export function parseBibleQuery(raw: string): BibleQuery | null {
  const ref = parseReference(raw);
  if (ref) return { kind: "ref", ref };
  const tokens = foldArabic(raw)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const bibleish =
    tokens.some((t) => TRIGGERS.has(t)) ||
    foldArabic(raw).includes("الكتاب المقدس") ||
    foldArabic(raw).includes("الاناجيل");
  if (!bibleish) return null;
  return { kind: "search", words: tokens.filter((t) => !STOP.has(t)).join(" ") };
}

export const VERSE_OF_DAY: [number, number, number][] = [
  [43, 3, 16],
  [19, 23, 1],
  [50, 4, 13],
  [23, 41, 10],
  [40, 11, 28],
  [20, 3, 5],
  [45, 8, 28],
  [19, 46, 1],
  [6, 1, 9],
  [24, 29, 11],
  [40, 6, 33],
  [43, 14, 6],
  [46, 13, 4],
  [19, 121, 1],
  [43, 14, 27],
  [49, 2, 8],
  [58, 11, 1],
  [59, 1, 5],
  [19, 119, 105],
  [40, 5, 16],
  [48, 5, 22],
  [43, 15, 5],
  [19, 27, 1],
  [23, 40, 31],
  [45, 12, 2],
  [47, 12, 9],
  [51, 3, 23],
  [52, 5, 16],
  [43, 1, 1],
  [19, 34, 8],
  [42, 1, 37],
];
