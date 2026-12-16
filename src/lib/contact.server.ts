import type { ContactInput } from "./contact";
import { publicDb } from "./library.server";

/** Stores one contact message. */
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

  return { ok: true };
}
