import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "تغيير كلمة المرور — مكتبة الآباء" },
      { name: "description", content: "اختر كلمة مرور جديدة لحسابك في مكتبة الآباء." },
      { property: "og:title", content: "تغيير كلمة المرور — مكتبة الآباء" },
      { property: "og:description", content: "اختر كلمة مرور جديدة لحسابك في مكتبة الآباء." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("تعذر تغيير كلمة المرور. اطلب رابطاً جديداً وحاول مرة أخرى.");
      return;
    }
    toast.success("تم تغيير كلمة المرور");
    void navigate({ to: "/" });
  }

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-10">
      <h1 className="text-center text-2xl font-bold">كلمة مرور جديدة</h1>
      {ready && !user ? (
        <p className="mt-6 rounded-xl border bg-card p-5 text-center text-sm leading-relaxed">
          الرابط غير صالح أو انتهت مدته. اطلب رابطاً جديداً من صفحة تسجيل الدخول.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4 rounded-xl border bg-card p-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-password">كلمة المرور الجديدة</Label>
            <Input
              id="new-password"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
          <Button type="submit" disabled={busy || !user}>
            حفظ
          </Button>
        </form>
      )}
    </div>
  );
}
