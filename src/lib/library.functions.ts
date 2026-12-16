import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  getContent,
  getFatherPage,
  getHome,
  getTopic,
  listFathers,
  listFathersWithCounts,
  listTopics,
  listTopicsWithCounts,
  assistantReply,
  recordContentView,
  searchContents,
} from "./library.server";

export const getHomeFn = createServerFn({ method: "GET" }).handler(async () => getHome());

export const listFathersFn = createServerFn({ method: "GET" }).handler(async () => listFathers());

export const listTopicsFn = createServerFn({ method: "GET" }).handler(async () => listTopics());

export const listFathersWithCountsFn = createServerFn({ method: "GET" }).handler(async () =>
  listFathersWithCounts(),
);

export const listTopicsWithCountsFn = createServerFn({ method: "GET" }).handler(async () =>
  listTopicsWithCounts(),
);

export const getTopicFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => getTopic(data.slug));

export const getFatherPageFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => getFatherPage(data.slug));

export const getContentFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => getContent(data.id));

const searchSchema = z.object({
  q: z.string().max(200),
  father: z.string().max(120),
  type: z.string().max(40),
  topic: z.string().max(120),
  limit: z.number().int().min(1).max(240).optional(),
});

export const searchContentsFn = createServerFn({ method: "GET" })
  .inputValidator((d) => searchSchema.parse(d))
  .handler(async ({ data }) => searchContents(data));

const assistantSchema = z.object({
  q: z.string().max(200),
  recent: z.array(z.object({ id: z.string().uuid(), fatherSlug: z.string().max(120) })).max(30),
});

export const assistantFn = createServerFn({ method: "GET" })
  .inputValidator((d) => assistantSchema.parse(d))
  .handler(async ({ data }) => assistantReply(data));

export const recordViewFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await recordContentView(data.id);
    return { ok: true };
  });
