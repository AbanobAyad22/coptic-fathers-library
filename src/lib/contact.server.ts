import { notifyOwner } from "@lovable.dev/email-js";

import { MESSAGE_KIND_LABELS, type ContactInput } from "./contact";
import { publicDb } from "./library.server";

/** Stores one contact message, then tells the project's owner about it. */
export async function saveMessage(input: ContactInput): Promise<{ ok: boolean }> {
  // A filled hidden field means a bot: answer as if it worked, store and send nothing.
  if (input.website) return { ok: true };

  const id = crypto.randomUUID();
  const { error } = await publicDb()
    .from("messages")
    .insert({ id, name: input.name, email: input.email, kind: input.kind, body: input.body });
  if (error) {
    console.error("contact message not stored", error.message);
    return { ok: false };
  }

  await notifyOwner(
    {
      subject: `رسالة جديدة من مكتبة الآباء — ${MESSAGE_KIND_LABELS[input.kind]}`,
      text: `الاسم: ${input.name}\nالبريد: ${input.email}\nالنوع: ${MESSAGE_KIND_LABELS[input.kind]}\n\n${input.body}`,
      replyTo: input.email,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `contact-${id}` },
  );
  return { ok: true };
}
