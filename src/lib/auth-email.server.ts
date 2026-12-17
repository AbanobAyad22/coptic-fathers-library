// Supabase Auth "Send Email" hook: Supabase posts here instead of sending its own mail.

const SUBJECTS: Record<string, string> = {
  signup: "تأكيد حسابك في مكتبة الآباء",
  recovery: "تغيير كلمة المرور — مكتبة الآباء",
  magiclink: "رابط الدخول — مكتبة الآباء",
  invite: "دعوة للانضمام إلى مكتبة الآباء",
  email_change: "تأكيد تغيير الإيميل — مكتبة الآباء",
};

const BODIES: Record<string, string> = {
  signup: "شكراً لتسجيلك في مكتبة الآباء. اضغط الزر لتأكيد إيميلك وتفعيل حسابك.",
  recovery:
    "طلبت تغيير كلمة المرور. اضغط الزر لاختيار كلمة مرور جديدة. إن لم تطلب ذلك فتجاهل هذه الرسالة.",
  magiclink: "اضغط الزر للدخول إلى حسابك في مكتبة الآباء.",
  invite: "دُعيت للانضمام إلى مكتبة الآباء. اضغط الزر للمتابعة.",
  email_change: "اضغط الزر لتأكيد تغيير الإيميل في حسابك.",
};

type HookPayload = {
  user?: { email?: string; user_metadata?: { display_name?: unknown } };
  email_data?: { token_hash?: string; redirect_to?: string; email_action_type?: string };
};

export async function handleSendEmailHook(request: Request): Promise<Response> {
  const secret = process.env["SEND_EMAIL_HOOK_SECRET"];
  const resendKey = process.env["RESEND_API_KEY"];
  const supabaseUrl = process.env["SUPABASE_URL"];
  if (!secret || !resendKey || !supabaseUrl) {
    console.error("auth email hook not configured");
    return json({ error: "not configured" }, 500);
  }

  const body = await request.text();
  if (!(await hasValidSignature(body, request.headers, secret))) {
    return json({ error: "invalid signature" }, 401);
  }

  let payload: HookPayload;
  try {
    payload = JSON.parse(body) as HookPayload;
  } catch {
    return json({ error: "invalid json" }, 400);
  }

  const to = payload.user?.email;
  const data = payload.email_data;
  const type = data?.email_action_type;
  if (!to || !data?.token_hash || !data.redirect_to || !type) {
    return json({ error: "invalid payload" }, 400);
  }

  const rawName = payload.user?.user_metadata?.display_name;
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const link =
    `${supabaseUrl}/auth/v1/verify?token=${encodeURIComponent(data.token_hash)}` +
    `&type=${encodeURIComponent(type)}&redirect_to=${encodeURIComponent(data.redirect_to)}`;
  const subject = SUBJECTS[type] ?? "مكتبة الآباء";
  const intro = BODIES[type] ?? "اضغط الزر للمتابعة.";
  const greeting = name ? `مرحباً ${name}،` : "مرحباً،";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendKey}` },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      from: process.env["AUTH_FROM_EMAIL"] ?? "onboarding@resend.dev",
      to,
      subject,
      text: `${greeting}\n\n${intro}\n\n${link}\n\nمكتبة الآباء`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.9;color:#222">
<p>${escapeHtml(greeting)}</p>
<p>${escapeHtml(intro)}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;padding:10px 20px;background:#1e3a5f;color:#fff;border-radius:8px;text-decoration:none">متابعة</a></p>
<p style="font-size:12px;color:#777">إن لم يعمل الزر فانسخ هذا الرابط: ${escapeHtml(link)}</p>
<p>مكتبة الآباء</p>
</div>`,
    }),
  });
  if (!res.ok) {
    console.error("auth email failed", res.status);
    return json({ error: "send failed" }, 500);
  }
  return json({}, 200);
}

// Standard Webhooks signature, as sent by Supabase Auth hooks.
async function hasValidSignature(body: string, headers: Headers, secret: string): Promise<boolean> {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signatures = headers.get("webhook-signature");
  if (!id || !timestamp || !signatures) return false;

  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > 300) return false;

  const keyBytes = Uint8Array.from(atob(secret.replace(/^v1,whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${id}.${timestamp}.${body}`),
  );
  const expected = btoa(String.fromCharCode(...new Uint8Array(signed)));

  return signatures.split(" ").some((entry) => {
    const [version, value] = entry.split(",");
    return version === "v1" && value !== undefined && safeEqual(value, expected);
  });
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
