import { z } from "zod";

export const MESSAGE_KINDS = ["suggestion", "correction", "copyright", "other"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

export const MESSAGE_KIND_LABELS: Record<MessageKind, string> = {
  suggestion: "اقتراح",
  correction: "تصحيح خطأ",
  copyright: "بلاغ حقوق نشر",
  other: "أخرى",
};

export function isMessageKind(value: string): value is MessageKind {
  return (MESSAGE_KINDS as readonly string[]).includes(value);
}

/** The contact form's rules, checked in the browser and again on the server. */
export const contactSchema = z.object({
  name: z.string().trim().min(1, "اكتب اسمك").max(100, "الاسم طويل جداً (100 حرف كحد أقصى)"),
  email: z
    .string()
    .trim()
    .min(1, "اكتب بريدك الإلكتروني")
    .max(255, "البريد الإلكتروني طويل جداً")
    .email("البريد الإلكتروني غير صحيح"),
  kind: z.enum(MESSAGE_KINDS, "اختر نوع الرسالة"),
  body: z
    .string()
    .trim()
    .min(10, "اكتب رسالتك (10 أحرف على الأقل)")
    .max(3000, "الرسالة طويلة جداً (3000 حرف كحد أقصى)"),
  /** Hidden field a person never fills in. */
  website: z.string().max(500).default(""),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type ContactField = "name" | "email" | "kind" | "body";
