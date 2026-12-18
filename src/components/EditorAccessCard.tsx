import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

/** Lets a signed-in user ask the owner for permission to edit the library. */
export function EditorAccessCard({ userId, email }: { userId: string; email: string }) {
  const { staffRole } = useAuth();
  const isAdmin = staffRole !== null;
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const key = ["editor-request", userId];

  const { data: request, isPending } = useQuery({
    queryKey: key,
    enabled: !isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("editor_requests")
        .select("status,created_at")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("editor_requests")
        .insert({ user_id: userId, email, note: note.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setNote("");
      void queryClient.invalidateQueries({ queryKey: key });
      toast.success("وصل طلبك. سيراجعه صاحب الموقع.");
    },
    onError: () => toast.error("تعذر إرسال الطلب"),
  });

  const withdraw = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("editor_requests").delete().eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
    onError: () => toast.error("تعذر سحب الطلب"),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    send.mutate();
  }

  return (
    <section className="mt-6 rounded-xl border bg-card p-5" aria-labelledby="editor-access">
      <h2 id="editor-access" className="font-bold">
        صلاحية التعديل
      </h2>
      {isAdmin ? (
        <p className="mt-2 text-sm text-muted-foreground">
          لديك صلاحية تعديل المحتوى. ستجد «لوحة التحكم» في قائمة حسابك.
        </p>
      ) : isPending ? (
        <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : request?.status === "pending" ? (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          <p className="text-muted-foreground">طلبك قيد المراجعة عند صاحب الموقع.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => withdraw.mutate()}
            disabled={withdraw.isPending}
          >
            سحب الطلب
          </Button>
        </div>
      ) : request?.status === "rejected" ? (
        <p className="mt-2 text-sm text-muted-foreground">
          لم تتم الموافقة على طلبك. يمكنك التواصل مع صاحب الموقع من صفحة «تواصل معنا».
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            تريد المساعدة في إضافة المحتوى أو تعديله؟ أرسل طلبًا وسيراجعه صاحب الموقع.
          </p>
          <Label htmlFor="editor-note">من أنت ولماذا تريد التعديل؟ (اختياري)</Label>
          <Textarea
            id="editor-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
          />
          <Button type="submit" disabled={send.isPending}>
            طلب صلاحية التعديل
          </Button>
        </form>
      )}
    </section>
  );
}
