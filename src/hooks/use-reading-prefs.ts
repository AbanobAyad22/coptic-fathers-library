import { useCallback, useEffect, useState } from "react";

const MIN = 0.8;
const MAX = 1.6;
const STEP = 0.1;

/** Runs before paint (inlined in the page head) so there is no flash. */
export const READING_PREFS_SCRIPT = `try{var d=document.documentElement;var t=localStorage.getItem("theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");var s=parseFloat(localStorage.getItem("fontScale"));if(s>=${MIN}&&s<=${MAX})d.style.setProperty("--reading-scale",String(s))}catch(e){}`;

export function useReadingPrefs() {
  const [dark, setDark] = useState(false);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const saved = parseFloat(localStorage.getItem("fontScale") ?? "");
    if (saved >= MIN && saved <= MAX) setScale(saved);
  }, []);

  const toggleDark = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  }, []);

  const changeScale = useCallback((direction: 1 | -1) => {
    setScale((current) => {
      const next = Math.min(MAX, Math.max(MIN, Math.round((current + direction * STEP) * 10) / 10));
      document.documentElement.style.setProperty("--reading-scale", String(next));
      localStorage.setItem("fontScale", String(next));
      return next;
    });
  }, []);

  return { dark, toggleDark, scale, changeScale, canGrow: scale < MAX, canShrink: scale > MIN };
}
