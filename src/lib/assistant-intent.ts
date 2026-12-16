import { CONTENT_TYPES, type ContentType } from "./content-types";

/** Letter folding used only to compare words; never shown to the user. */
export function foldArabic(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase();
}

const TYPE_WORDS: Record<ContentType, string[]> = {
  book: ["كتاب", "كتب", "كتابا"],
  sermon: ["عظه", "عظات", "موعظه", "مواعظ"],
  article: ["مقال", "مقالات", "مقاله"],
  meditation: ["تامل", "تاملات", "تاملا"],
  quote: ["قول", "اقوال", "اقتباس", "اقتباسات", "مقوله", "مقولات"],
};

const RECENT_WORDS = ["موخرا", "قرات", "قراته", "قرانا", "تصفحت", "تصفحته", "اخيرا"];
const POPULAR_WORDS = ["اكتر", "اكثر", "الاكتر", "الاكثر", "شائع", "شعبيه", "مشهور"];
const READ_LISTEN = /(?:تقر[يا]|يقر[يا]|تسمع|يسمع|يستمع|استماع|مسموع|مقروء|قراءه)/;

const SUGGEST_WORDS = [
  "اقتراح",
  "اقتراحات",
  "اقترح",
  "رشح",
  "ترشيح",
  "ترشيحات",
  "انصحني",
  "توصيه",
  "توصيات",
];

const FATHER_TITLES = new Set([
  "قداسه",
  "البابا",
  "القمص",
  "الانبا",
  "ابونا",
  "الاب",
  "القس",
  "نيافه",
  "المتنيح",
  "القديس",
  "الثالث",
]);

const STOPWORDS = new Set([
  "من",
  "في",
  "عن",
  "الي",
  "على",
  "ما",
  "ماذا",
  "هو",
  "هي",
  "لي",
  "لو",
  "ممكن",
  "سمحت",
  "اريد",
  "ابغي",
  "عايز",
  "عاوز",
  "ابحث",
  "ابحثي",
  "دور",
  "هات",
  "اعطني",
  "اظهر",
  "اعرض",
  "عرض",
  "كل",
  "بعض",
  "او",
  "هل",
  "يوجد",
  "عندك",
  "عندكم",
  "لدي",
  "الذي",
  "التي",
  "كان",
  "كنت",
  "انا",
  "اي",
  "ايه",
  "حول",
  "بخصوص",
  "عنوان",
  "اللي",
  "مع",
  "ده",
  "دي",
  "لنا",
  "لك",
  "به",
  "بها",
  "ان",
  "ثم",
  "بعد",
  "قبل",
  "جديد",
  "جديده",
  "ايضا",
  "مثل",
  "كتبه",
  "قاله",
  "قالها",
  "ذكر",
  "اخر",
  "اخرى",
  "ما",
]);

export type Intent = {
  type: ContentType | null;
  wantsRecent: boolean;
  wantsSuggestions: boolean;
  /** Asks for the most read item ("أكثر كتاب يُقرأ"). */
  wantsPopular: boolean;
  /** Folded words that are left once command words are removed. */
  tokens: string[];
};

function stripArticle(word: string): string {
  return word.length > 4 && word.startsWith("ال") ? word.slice(2) : word;
}

export function parseIntent(raw: string): Intent {
  const words = foldArabic(raw)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2)
    // A word like "للصلاة" is the preposition "ل" glued to "الصلاة"; restore the article.
    .map((w) => (w.length > 4 && w.startsWith("لل") ? `ال${w.slice(2)}` : w));

  let type: ContentType | null = null;
  let wantsRecent = false;
  let wantsSuggestions = false;
  let popularWord = false;
  let readWord = false;
  const held: string[] = [];
  const tokens: string[] = [];

  for (const word of words) {
    const bare = stripArticle(word);
    const matchedType = CONTENT_TYPES.find(
      (t) => TYPE_WORDS[t].includes(word) || TYPE_WORDS[t].includes(bare),
    );
    if (matchedType) {
      type ??= matchedType;
    } else if (RECENT_WORDS.includes(word)) {
      wantsRecent = true;
    } else if (POPULAR_WORDS.includes(word)) {
      popularWord = true;
      held.push(word);
    } else if (READ_LISTEN.test(word) && !RECENT_WORDS.includes(word)) {
      readWord = true;
      held.push(word);
    } else if (SUGGEST_WORDS.includes(word)) {
      wantsSuggestions = true;
    } else if (!STOPWORDS.has(word) && !FATHER_TITLES.has(word)) {
      tokens.push(word);
    }
  }
  const wantsPopular = popularWord && (readWord || type !== null) && !wantsRecent;
  // Without a "most read" request these are ordinary search words.
  if (!wantsPopular) tokens.push(...held);
  return { type, wantsRecent, wantsSuggestions, wantsPopular, tokens };
}

/** Name words of a father that can identify him in a question, without titles like "القمص". */
export function nameWords(name: string): string[] {
  return foldArabic(name)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3 && !FATHER_TITLES.has(w) && !STOPWORDS.has(w));
}

/** Higher when more of the words appear, and when they appear in the title. */
export function scoreText(tokens: string[], title: string, body: string): number {
  const foldedTitle = foldArabic(title);
  const foldedBody = foldArabic(body);
  let score = 0;
  for (const token of tokens) {
    const root = stripArticle(token);
    if (foldedTitle.includes(root)) score += 3;
    if (foldedBody.includes(root)) score += 1;
  }
  return score;
}

export { stripArticle };
