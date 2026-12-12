import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  getContent,
  getFatherPage,
  getHome,
  listFathers,
  listTopics,
  searchContents,
} from "./library.server";

export const getHomeFn = createServerFn({ method: "GET" }).handler(async () => getHome());

export const listFathersFn = createServerFn({ method: "GET" }).handler(async () => listFathers());

export const listTopicsFn = createServerFn({ method: "GET" }).handler(async () => listTopics());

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
});

export const searchContentsFn = createServerFn({ method: "GET" })
  .inputValidator((d) => searchSchema.parse(d))
  .handler(async ({ data }) => searchContents(data));
