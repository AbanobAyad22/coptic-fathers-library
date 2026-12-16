// Adds songs to src/data/songs.json from a JSON or CSV file you have the right to publish.
// Usage: node scripts/import-songs.mjs songs.csv
// CSV/JSON fields: title, category, source, lyrics (lines separated by | in CSV or an array in JSON).
// Existing songs with the same id are replaced; ids come from "id" or are generated from the title.
import { readFileSync, writeFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/import-songs.mjs <file.csv|file.json>");
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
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

const text = readFileSync(file, "utf8");
let records;
if (file.endsWith(".json")) {
  records = JSON.parse(text);
} else {
  const [header, ...rows] = parseCsv(text);
  const cols = header.map((h) => h.trim().toLowerCase());
  records = rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, (r[i] ?? "").trim()])));
}

const target = new URL("../src/data/songs.json", import.meta.url);
const songs = JSON.parse(readFileSync(target, "utf8"));
let added = 0;
let skipped = 0;

for (const [i, r] of records.entries()) {
  const lyrics = (Array.isArray(r.lyrics) ? r.lyrics : String(r.lyrics ?? "").split("|"))
    .map((l) => String(l).trim())
    .filter(Boolean);
  const title = String(r.title ?? "").trim();
  if (!title || lyrics.length === 0) {
    console.warn(`Row ${i + 1}: title and lyrics are required, skipped.`);
    skipped++;
    continue;
  }
  const id = String(r.id || `song-${Date.now().toString(36)}-${i}`).replace(/[^\w-]/g, "-");
  const song = {
    id,
    title,
    category: String(r.category ?? "").trim() || "تسابيح",
    source: String(r.source ?? "").trim(),
    lyrics,
  };
  const at = songs.findIndex((s) => s.id === id);
  if (at >= 0) songs[at] = song;
  else songs.push(song);
  added++;
}

writeFileSync(target, JSON.stringify(songs, null, 2) + "\n");
console.log(`Imported ${added}, skipped ${skipped}. Total songs: ${songs.length}.`);
