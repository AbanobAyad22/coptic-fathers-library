import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const schema = z.object({
  q: z.string().min(1).max(300),
  ids: z.array(z.string().uuid()).max(5),
});

export const aiSummaryFn = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => {
    const { aiSummary } = await import("./ai.server");
    return { text: await aiSummary(data.q, data.ids) };
  });
