import { Pause, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

const MAX_CHUNK = 220;

function chunk(text: string): string[] {
  const parts = text.replace(/\s+/g, " ").match(/[^.!؟?،؛\n]+[.!؟?،؛]?/g) ?? [];
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > MAX_CHUNK && cur) {
      out.push(cur);
      cur = p;
    } else cur += p;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/** Reads text aloud with the browser's Arabic voice; hidden where speech is unsupported. */
export function ReadAloud({
  getText,
  label = "استماع",
}: {
  getText: () => string;
  label?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported("speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);

  if (!supported) return null;

  const stop = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const start = () => {
    const parts = chunk(getText());
    if (parts.length === 0) return;
    window.speechSynthesis.cancel();
    setSpeaking(true);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = "ar";
      if (i === parts.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    });
  };

  return (
    <Button variant="outline" onClick={speaking ? stop : start} aria-pressed={speaking}>
      {speaking ? <Pause className="size-4" /> : <Volume2 className="size-4" />}
      {speaking ? "إيقاف" : label}
    </Button>
  );
}
