import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { suggest } from "./suggest.server";

export const suggestFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().max(100) }).parse(d))
  .handler(async ({ data }) => suggest(data.q));
