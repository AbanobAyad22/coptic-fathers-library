import { Download } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { bibleChapterFn } from "@/lib/bible.functions";

/** Fetches every chapter once so the service worker keeps it for offline reading. */
export function OfflineBook({ book, chapters }: { book: number; chapters: number }) {
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => setSupported("serviceWorker" in navigator), []);

  async function save() {
    setBusy(true);
    setFailed(false);
    setDone(0);
    try {
      for (let chapter = 1; chapter <= chapters; chapter++) {
        await Promise.all([
          bibleChapterFn({ data: { book, chapter } }),
          fetch(`/bible/${book}/${chapter}`, { headers: { Accept: "text/html" } }),
        ]);
        setDone(chapter);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (!supported) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button variant="outline" size="sm" onClick={() => void save()} disabled={busy}>
        <Download className="size-4" />
        {busy ? `جارٍ الحفظ ${done}/${chapters}` : "حفظ للقراءة بدون إنترنت"}
      </Button>
      {!busy && done === chapters && <span className="text-xs text-green-700">تم الحفظ</span>}
      {failed && <span className="text-xs text-destructive">تعذر الحفظ، حاول مرة أخرى</span>}
    </div>
  );
}
