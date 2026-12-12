import { createFileRoute } from "@tanstack/react-router";

import { publicDb } from "@/lib/library.server";

// Serves images from the private "images" bucket (public buckets are blocked
// in this workspace). Only father photos and profile photos live there.
const SAFE_PATH = /^(fathers|avatars)\/[A-Za-z0-9][A-Za-z0-9._/-]{0,200}$/;

// SVG is left out: served from the app's own address it could run scripts.
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const Route = createFileRoute("/api/images/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!SAFE_PATH.test(path) || path.includes("..")) {
          return new Response("Not found", { status: 404 });
        }
        const { data, error } = await publicDb().storage.from("images").download(path);
        if (error || !data || !ALLOWED_TYPES.includes(data.type)) {
          return new Response("Not found", { status: 404 });
        }
        return new Response(data, {
          headers: {
            "Content-Type": data.type,
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
