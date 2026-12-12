import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Quick search: sends the visitor to the search page with their words. */
export function SearchBox({ initial = "" }: { initial?: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState(initial);

  function submit(e: FormEvent) {
    e.preventDefault();
    void navigate({ to: "/search", search: (prev) => ({ ...prev, q: q.trim() }) });
  }

  return (
    <form onSubmit={submit} role="search" className="flex w-full gap-2">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ابحث عن كلمة، موضوع، أو عنوان…"
        aria-label="كلمات البحث"
        className="h-11 bg-card text-base text-foreground"
      />
      <Button type="submit" className="h-11 shrink-0 bg-gold text-gold-foreground hover:bg-gold/90">
        <Search className="size-4" />
        بحث
      </Button>
    </form>
  );
}
