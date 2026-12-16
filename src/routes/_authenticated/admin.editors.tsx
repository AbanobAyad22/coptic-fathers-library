import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/ConfirmDelete";
import { EmptyState } from "@/components/PageStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addEditorFn, listEditorsFn, removeEditorFn } from "@/lib/editors.functions";

export const Route = createFileRoute("/_authenticated/admin/editors")({
  component: AdminEditors,
});

const KEY = ["admin", "editors"];

function AdminEditors() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");

  const {
    data: editors = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: KEY,
    queryFn: () => listEditorsFn(),
  });

  const add = useMutation({
    mutationFn: (value: string) => addEditorFn({ data: { email: value } }),
    onSuccess: (result) => {
      setEmail("");
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.success(
        result.active
          ? "أصبح لديه صلاحية التعديل الآن"
          : "ستُمنح الصلاحية عند إنشاء الحساب وتأكيد البريد",
      );
    },
    onError: () => toast.error("تعذّرت إضافة المحرر"),
  });

  const remove = useMutation({
    mutationFn: (value: string) => removeEditorFn({ data: { email: value } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.success("تم سحب الصلاحية");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "تعذّر سحب الصلاحية"),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (email.trim()) add.mutate(email.trim());
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        أي شخص يمكنه إنشاء حساب لاستخدام المفضلة. لمنح شخص صلاحية تعديل المحتوى، أضف بريده هنا؛ يصبح
        محررًا بمجرد أن ينشئ حسابه ويؤكد بريده.
      </p>

      <form onSubmit={submit} className="flex gap-2">
        <Input
          type="email"
          dir="ltr"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          aria-label="بريد المحرر"
          className="h-11 bg-card text-left"
        />
        <Button type="submit" className="h-11 shrink-0" disabled={add.isPending}>
          إضافة محرر
        </Button>
      </form>

      {isPending ? (
        <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : isError ? (
        <EmptyState>تعذّر تحميل القائمة.</EmptyState>
      ) : editors.length === 0 ? (
        <EmptyState>لا يوجد محررون بعد.</EmptyState>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {editors.map((editor) => (
            <li key={editor.email} className="flex items-center gap-3 px-4 py-3">
              <span dir="ltr" className="min-w-0 flex-1 truncate text-left text-sm">
                {editor.email}
              </span>
              <Badge variant={editor.registered ? "secondary" : "outline"}>
                {editor.registered ? "مفعّل" : "بانتظار التسجيل"}
              </Badge>
              {!editor.isSelf && (
                <ConfirmDelete name={editor.email} onConfirm={() => remove.mutate(editor.email)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
