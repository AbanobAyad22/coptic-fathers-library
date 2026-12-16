import { MESSAGE_KIND_LABELS, type ContactInput } from "./contact";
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

  await notifyOwner(input);
  return { ok: true };
}

/** Optional email through Resend; never blocks or fails the form. Needs RESEND_API_KEY and CONTACT_NOTIFY_EMAIL. */
async function notifyOwner(input: ContactInput): Promise<void> {
  const key = process.env["RESEND_API_KEY"];
  const to = process.env["CONTACT_NOTIFY_EMAIL"];
  if (!key || !to) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: process.env["CONTACT_FROM_EMAIL"] ?? "onboarding@resend.dev",
        to,
        reply_to: input.email,
        subject: `رسالة جديدة من مكتبة الآباء — ${MESSAGE_KIND_LABELS[input.kind]}`,
        text: `الاسم: ${input.name}\nالبريد: ${input.email}\n\n${input.body}`,
      }),
    });
    if (!res.ok) console.error("contact email failed", res.status);
  } catch (e) {
    console.error("contact email failed", e instanceof Error ? e.message : e);
  }
}
