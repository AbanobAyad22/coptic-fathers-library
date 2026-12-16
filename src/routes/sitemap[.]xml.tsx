import { createFileRoute } from "@tanstack/react-router";

import { publicDb } from "@/lib/library.server";

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const db = publicDb();
        const [fathers, topics, contents] = await Promise.all([
          db.from("fathers").select("slug"),
          db.from("topics").select("slug"),
          db
            .from("contents")
            .select("id,created_at")
            .order("created_at", { ascending: false })
            .limit(5000),
        ]);

        const urls: { loc: string; lastmod?: string }[] = [
          { loc: "/" },
          { loc: "/fathers" },
          { loc: "/topics" },
          { loc: "/quotes" },
          { loc: "/search" },
          { loc: "/bible" },
          { loc: "/songs" },
          { loc: "/about" },
          ...(fathers.data ?? []).map((f) => ({ loc: `/fathers/${encodeURIComponent(f.slug)}` })),
          ...(topics.data ?? []).map((t) => ({ loc: `/topics/${encodeURIComponent(t.slug)}` })),
          ...(contents.data ?? []).map((c) => ({ loc: `/content/${c.id}`, lastmod: c.created_at })),
        ];

        const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `<url><loc>${escapeXml(origin + u.loc)}</loc>${u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : ""}</url>`,
  )
  .join("\n")}
</urlset>`;

        return new Response(body, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
