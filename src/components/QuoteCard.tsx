import { Link } from "@tanstack/react-router";
import { Copy, ImageDown, Quote } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { ContentItemDTO } from "@/lib/content-types";
import { renderQuoteImage } from "@/lib/quote-image";
import { cn } from "@/lib/utils";

export function QuoteCard({
  quote,
  featured = false,
}: {
  quote: ContentItemDTO;
  featured?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const attribution = `— ${quote.fatherName}${quote.source ? ` (${quote.source})` : ""}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`«${quote.excerpt}»\n${attribution}`);
      toast.success("تم نسخ القول");
    } catch {
      toast.error("تعذر النسخ");
    }
  }

  async function shareImage() {
    setBusy(true);
    try {
      const blob = await renderQuoteImage({
        text: quote.excerpt,
        fatherName: quote.fatherName,
        source: quote.source,
      });
      const file = new File([blob], "quote.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: quote.fatherName });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "quote.png";
        a.click();
        URL.revokeObjectURL(url);
        toast.success("تم تنزيل الصورة");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error("تعذر إنشاء الصورة");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <figure
      className={cn(
        "relative flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-soft",
        featured && "border-gold/60 p-6 sm:p-8",
      )}
    >
      <Quote className="size-6 text-gold" aria-hidden />
      <blockquote className={cn("reading font-bold text-foreground", featured && "text-center")}>
        <Link
          to="/content/$id"
          params={{ id: quote.id }}
          className="hover:text-gold focus-visible:outline-2 focus-visible:outline-ring"
        >
          {quote.excerpt}
        </Link>
      </blockquote>
      <figcaption className={cn("mt-auto text-sm", featured && "text-center")}>
        <Link
          to="/fathers/$slug"
          params={{ slug: quote.fatherSlug }}
          className="font-bold text-foreground hover:text-gold"
        >
          {quote.fatherName}
        </Link>
        {quote.source && (
          <span className="block break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
            المصدر: {quote.source}
          </span>
        )}
      </figcaption>
      <div className={cn("flex flex-wrap gap-2", featured && "justify-center")}>
        <Button variant="outline" size="sm" onClick={copy}>
          <Copy className="size-4" />
          نسخ
        </Button>
        <Button variant="outline" size="sm" onClick={shareImage} disabled={busy}>
          <ImageDown className="size-4" />
          {busy ? "جارٍ التجهيز…" : "مشاركة كصورة"}
        </Button>
      </div>
    </figure>
  );
}
