import { useEffect, useState } from "react";

type Heading = { id: string; text: string; level: number };

/** Builds a table of contents from the headings inside the article element. */
export function TableOfContents({ containerId, html }: { containerId: string; html: string }) {
  const [headings, setHeadings] = useState<Heading[]>([]);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(`#${containerId} h2, #${containerId} h3`);
    setHeadings(
      Array.from(nodes).map((node, index) => {
        node.id = node.id || `section-${index + 1}`;
        node.style.scrollMarginTop = "5rem";
        return { id: node.id, text: node.textContent ?? "", level: node.tagName === "H2" ? 2 : 3 };
      }),
    );
  }, [containerId, html]);

  if (headings.length < 3) return null;

  return (
    <nav aria-label="فهرس المحتوى" className="mt-6 rounded-xl border bg-card p-4 text-sm">
      <p className="mb-2 font-bold">في هذا المحتوى</p>
      <ol className="space-y-1.5">
        {headings.map((h) => (
          <li key={h.id} className={h.level === 3 ? "pr-4" : undefined}>
            <a href={`#${h.id}`} className="text-muted-foreground hover:text-gold">
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
