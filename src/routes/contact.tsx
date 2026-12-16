import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Facebook, MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  MESSAGE_KINDS,
  MESSAGE_KIND_LABELS,
  contactSchema,
  type ContactField,
} from "@/lib/contact";
import { sendMessageFn } from "@/lib/contact.functions";
import { FACEBOOK_URL, siteUrl, WHATSAPP_URL } from "@/lib/site";

const TITLE = "تواصل معنا — مكتبة الآباء";
const DESCRIPTION =
  "أرسل اقتراحاً أو تصحيحاً لخطأ أو بلاغاً عن حقوق نشر إلى القائمين على مكتبة الآباء.";
const URL = siteUrl("/contact");

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: ContactPage,
});

const EMPTY = { name: "", email: "", kind: "", body: "", website: "" };
type Errors = Partial<Record<ContactField, string>>;

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-destructive">
      {message}
    </p>
  );
}

function ContactPage() {
  const send = useServerFn(sendMessageFn);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);

  const submit = useMutation({
    mutationFn: send,
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error("تعذر إرسال الرسالة. حاول مرة أخرى.");
        return;
      }
      setForm(EMPTY);
      setSent(true);
    },
    onError: () => toast.error("تعذر إرسال الرسالة. حاول مرة أخرى."),
  });

  function set(field: keyof typeof EMPTY, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submit.isPending) return;
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "name" || field === "email" || field === "kind" || field === "body") {
          next[field] ??= field === "kind" ? "اختر نوع الرسالة" : issue.message;
        }
      }
      setErrors(next);
      return;
    }
    submit.mutate({ data: parsed.data });
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">تواصل معنا</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        نرحب باقتراحاتك وتصحيحاتك، وببلاغات أصحاب الحقوق عن أي محتوى.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl bg-[#25D366] p-4 font-bold text-white shadow-sm transition-opacity hover:opacity-90"
        >
          <MessageCircle className="size-7" aria-hidden />
          <span>
            راسلنا على واتساب
            <span className="block text-xs font-normal opacity-90" dir="ltr">
              +20 127 565 1337
            </span>
          </span>
        </a>
        <a
          href={FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl bg-[#1877F2] p-4 font-bold text-white shadow-sm transition-opacity hover:opacity-90"
        >
          <Facebook className="size-7" aria-hidden />
          <span>
            صفحتنا على فيسبوك
            <span className="block text-xs font-normal opacity-90">تابعنا وراسلنا</span>
          </span>
        </a>
      </div>

      <p className="mt-8 text-sm font-bold">أو أرسل رسالة عبر النموذج</p>

      {sent ? (
        <div
          role="status"
          className="mt-8 flex flex-col items-center gap-3 rounded-xl border-2 border-gold/60 bg-card p-8 text-center"
        >
          <CheckCircle2 className="size-10 text-gold" aria-hidden />
          <h2 className="text-xl font-bold">تم إرسال رسالتك بنجاح</h2>
          <p className="text-sm text-muted-foreground">شكراً لتواصلك معنا.</p>
          <Button variant="outline" className="mt-2" onClick={() => setSent(false)}>
            إرسال رسالة أخرى
          </Button>
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-8 flex flex-col gap-5 rounded-xl border bg-card p-5"
        >
          <div>
            <Label htmlFor="contact-name">الاسم</Label>
            <Input
              id="contact-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              maxLength={100}
              autoComplete="name"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              className="mt-1.5 h-11 text-base"
            />
            <FieldError id="contact-name-error" message={errors.name} />
          </div>

          <div>
            <Label htmlFor="contact-email">البريد الإلكتروني</Label>
            <Input
              id="contact-email"
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              maxLength={255}
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "contact-email-error" : undefined}
              className="mt-1.5 h-11 text-right text-base"
            />
            <FieldError id="contact-email-error" message={errors.email} />
          </div>

          <div>
            <Label htmlFor="contact-kind">نوع الرسالة</Label>
            <Select dir="rtl" value={form.kind} onValueChange={(value) => set("kind", value)}>
              <SelectTrigger
                id="contact-kind"
                aria-invalid={!!errors.kind}
                aria-describedby={errors.kind ? "contact-kind-error" : undefined}
                className="mt-1.5 h-11 w-full text-base"
              >
                <SelectValue placeholder="اختر نوع الرسالة" />
              </SelectTrigger>
              <SelectContent>
                {MESSAGE_KINDS.map((kind) => (
                  <SelectItem key={kind} value={kind}>
                    {MESSAGE_KIND_LABELS[kind]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError id="contact-kind-error" message={errors.kind} />
          </div>

          <div>
            <Label htmlFor="contact-body">نص الرسالة</Label>
            <Textarea
              id="contact-body"
              value={form.body}
              onChange={(e) => set("body", e.target.value)}
              maxLength={3000}
              rows={6}
              aria-invalid={!!errors.body}
              aria-describedby={errors.body ? "contact-body-error" : undefined}
              className="mt-1.5 text-base"
            />
            <FieldError id="contact-body-error" message={errors.body} />
          </div>

          {/* Hidden from people; a bot that fills it is ignored on the server. */}
          <div className="hidden" aria-hidden>
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
            />
          </div>

          <Button type="submit" className="h-11" disabled={submit.isPending}>
            {submit.isPending ? "جارٍ الإرسال…" : "إرسال"}
          </Button>
        </form>
      )}
    </div>
  );
}
