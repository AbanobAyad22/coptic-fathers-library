import data from "../data/songs.json";
import { foldArabic } from "./bible-books";

export type Song = {
  id: string;
  title: string;
  category: string;
  source: string;
  lyrics: string[];
};

export const SONGS: Song[] = data;

export const SONG_CATEGORIES = [...new Set(SONGS.map((s) => s.category))];

export function getSong(id: string): Song | undefined {
  return SONGS.find((s) => s.id === id);
}

export function searchSongs(query: string, category: string): Song[] {
  const words = foldArabic(query)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  return SONGS.filter((song) => {
    if (category && song.category !== category) return false;
    if (words.length === 0) return true;
    const haystack = foldArabic(`${song.title} ${song.source} ${song.lyrics.join(" ")}`);
    return words.every((w) => haystack.includes(w));
  });
}
