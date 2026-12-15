import { createServerFn } from "@tanstack/react-start";

import { contactSchema } from "./contact";
import { saveMessage } from "./contact.server";

export const sendMessageFn = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => saveMessage(data));
