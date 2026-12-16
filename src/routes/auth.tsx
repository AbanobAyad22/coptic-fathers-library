import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — مكتبة الآباء" },
      { name: "description", content: "سجّل الدخول لحفظ مفضلتك في مكتبة الآباء." },
      { property: "og:title", content: "تسجيل الدخول — مكتبة الآباء" },
      { property: "og:description", content: "سجّل الدخول لحفظ مفضلتك في مكتبة الآباء." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(
            error.message.includes("not confirmed")
              ? "يجب تأكيد الإيميل أولاً من الرسالة المرسلة إليك."
              : "الإيميل أو كلمة المرور غير صحيحة.",
          );
          return;
        }
        void navigate({ to: "/" });
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name.trim() },
          },
        });
        if (error) {
          toast.error("تعذر إنشاء الحساب. تأكد من الإيميل وأن كلمة المرور قوية.");
          return;
        }
        setNotice("تم إنشاء الحساب. افتح الرسالة المرسلة إلى إيميلك لتأكيده ثم سجّل الدخول.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error("تعذر إرسال الرسالة. حاول مرة أخرى.");
          return;
        }
        setNotice("إن كان الإيميل مسجلاً فستصلك رسالة لتغيير كلمة المرور.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <h1 className="text-xl font-bold">أنت مسجّل الدخول بالفعل</h1>
        <p className="mt-2 truncate text-sm text-muted-foreground">{user.email}</p>
        <Button className="mt-6" asChild>
          <Link to="/">العودة للرئيسية</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-10">
      <h1 className="text-center text-2xl font-bold">
        {mode === "forgot" ? "نسيت كلمة المرور" : "حسابك في مكتبة الآباء"}
      </h1>

      {mode !== "forgot" && (
        <Tabs
          dir="rtl"
          value={mode}
          onValueChange={(v) => {
            setMode(v === "signup" ? "signup" : "signin");
            setNotice("");
          }}
          className="mt-6"
        >
          <TabsList className="grid h-10 w-full grid-cols-2">
            <TabsTrigger value="signin">تسجيل الدخول</TabsTrigger>
            <TabsTrigger value="signup">حساب جديد</TabsTrigger>
          </TabsList>
          <TabsContent value="signin" />
          <TabsContent value="signup" />
        </Tabs>
      )}

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4 rounded-xl border bg-card p-5">
        {mode === "signup" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">الاسم</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">الإيميل</Label>
          <Input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        {mode !== "forgot" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">كلمة المرور</Label>
            <Input
              id="password"
              type="password"
              dir="ltr"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
        )}
        {notice && (
          <p role="status" className="rounded-md bg-secondary p-3 text-sm leading-relaxed">
            {notice}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {mode === "signin" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "إرسال رابط التغيير"}
        </Button>
        <button
          type="button"
          className="text-sm font-semibold text-muted-foreground hover:text-foreground"
          onClick={() => {
            setMode(mode === "forgot" ? "signin" : "forgot");
            setNotice("");
          }}
        >
          {mode === "forgot" ? "العودة لتسجيل الدخول" : "نسيت كلمة المرور؟"}
        </button>
      </form>
    </div>
  );
}
