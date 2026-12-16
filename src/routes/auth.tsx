import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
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
  const [providers, setProviders] = useState<{ google: boolean; facebook: boolean }>({
    google: false,
    facebook: false,
  });

  // Show a social button only when Supabase has that provider turned on.
  useEffect(() => {
    const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
    const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
    if (!url || !key) return;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { external?: { google?: boolean; facebook?: boolean } } | null) =>
        setProviders({ google: !!s?.external?.google, facebook: !!s?.external?.facebook }),
      )
      .catch(() => undefined);
  }, []);

  async function social(provider: "google" | "facebook") {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setBusy(false);
      toast.error("تعذر الدخول بهذه الطريقة الآن. جرّب الإيميل وكلمة المرور.");
    }
  }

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

      {mode !== "forgot" && (providers.google || providers.facebook) && (
        <div className="mt-6 flex flex-col gap-2">
          {providers.google && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void social("google")}
            >
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              المتابعة بحساب Google
            </Button>
          )}
          {providers.facebook && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void social("facebook")}
            >
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
                <path
                  fill="#1877F2"
                  d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
                />
              </svg>
              المتابعة بحساب Facebook
            </Button>
          )}
          <p className="my-1 text-center text-xs text-muted-foreground">أو بالإيميل</p>
        </div>
      )}

      <form onSubmit={submit} className="mt-2 flex flex-col gap-4 rounded-xl border bg-card p-5">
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
