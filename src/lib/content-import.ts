import { isContentType, type ContentType } from "./content-types";

export type ImportRow = {
  title: string;
  body: string;
  type: ContentType;
  father: string;
  topic: string;
  source: string;
  sourceUrl: string;
};

export type ImportResult = { rows: ImportRow[]; errors: string[] };

const FIELDS = ["title", "body", "type", "father", "topic", "source", "source_url"] as const;

/** Parses CSV text (quotes, escaped quotes, newlines inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text becomes paragraphs; text that already looks like HTML is kept as is. */
export function bodyToHtml(body: string): string {
  const text = body.trim();
  if (/^<[a-z][\s\S]*>$/i.test(text)) return text;
  return text
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, "<br>")}</p>`)
    .join("");
}

function toRecords(text: string): { records: Record<string, string>[]; errors: string[] } {
  const trimmed = text.trim();
  if (!trimmed) return { records: [], errors: ["لا توجد بيانات."] };
  if (trimmed.startsWith("[")) {
    try {
      const data: unknown = JSON.parse(trimmed);
      if (!Array.isArray(data)) return { records: [], errors: ["JSON يجب أن يكون قائمة."] };
      return {
        records: data.map((d) => {
          const rec: Record<string, string> = {};
          if (typeof d === "object" && d !== null) {
            for (const f of FIELDS) {
              const v = (d as Record<string, unknown>)[f];
              rec[f] = typeof v === "string" ? v : "";
            }
          }
          return rec;
        }),
        errors: [],
      };
    } catch {
      return { records: [], errors: ["تعذرت قراءة JSON."] };
    }
  }
  const [header, ...body] = parseCsv(trimmed);
  const cols = (header ?? []).map((h) => h.trim().toLowerCase());
  const missing = ["title", "body", "type", "father", "source"].filter((f) => !cols.includes(f));
  if (missing.length) return { records: [], errors: [`أعمدة ناقصة: ${missing.join("، ")}`] };
  return {
    records: body.map((r) => Object.fromEntries(cols.map((c, i) => [c, (r[i] ?? "").trim()]))),
    errors: [],
  };
}

export function parseImport(text: string): ImportResult {
  const { records, errors } = toRecords(text);
  const rows: ImportRow[] = [];
  records.slice(0, 500).forEach((r, i) => {
    const n = i + 1;
    const title = (r["title"] ?? "").trim();
    const body = (r["body"] ?? "").trim();
    const type = (r["type"] ?? "").trim();
    const father = (r["father"] ?? "").trim();
    const source = (r["source"] ?? "").trim();
    const sourceUrl = (r["source_url"] ?? "").trim();
    if (!title || !body || !father || !source) {
      errors.push(`السطر ${n}: العنوان والنص والأب والمصدر مطلوبة.`);
    } else if (!isContentType(type)) {
      errors.push(`السطر ${n}: نوع غير معروف «${type}».`);
    } else if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      errors.push(`السطر ${n}: رابط المصدر يجب أن يبدأ بـ https://`);
    } else {
      rows.push({ title, body, type, father, topic: (r["topic"] ?? "").trim(), source, sourceUrl });
    }
  });
  if (records.length > 500) errors.push("الحد الأقصى ٥٠٠ سطر في المرة الواحدة؛ تجاهلنا الزائد.");
  return { rows, errors };
}
