import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useCanChange } from "@/hooks/use-auth";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { EmptyState } from "@/components/PageStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/topics")({
  component: AdminTopics,
});

function AdminTopics() {
  const queryClient = useQueryClient();
  const canChange = useCanChange();
  const [name, setName] = useState("");

  const { data: topics = [], isPending } = useQuery({
    queryKey: ["admin", "topics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topics")
        .select("id,name,slug,created_by")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const add = useMutation({
    mutationFn: async (value: string) => {
      const slug = `topic-${crypto.randomUUID().slice(0, 8)}`;
      const { error } = await supabase.from("topics").insert({ name: value, slug });
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      setName("");
      toast.success("تمت الإضافة");
    },
    onError: (error: { code?: string; message?: string }) =>
      toast.error(
        error.code === "23505"
          ? "هذا الموضوع موجود بالفعل."
          : error.code === "42501"
            ? "ليست لديك صلاحية الإضافة. سجّل الدخول بحساب أدمن."
            : `تعذرت الإضافة: ${error.message ?? "خطأ غير معروف"}`,
      ),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("topics").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      toast.success("تم الحذف");
    },
    onError: () => toast.error("تعذر الحذف."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return void toast.error("اكتب اسم الموضوع أولًا.");
    add.mutate(name.trim());
  }

  return (
    <div className="max-w-md">
      <h2 className="text-lg font-bold">الموضوعات ({topics.length})</h2>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="اسم الموضوع، مثل: الرجاء"
          aria-label="اسم الموضوع"
          className="bg-card"
        />
        <Button type="submit" className="shrink-0" disabled={add.isPending}>
          <Plus className="size-4" />
          إضافة
        </Button>
      </form>
      <div className="mt-4 flex flex-col gap-2">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : topics.length === 0 ? (
          <EmptyState>لا توجد موضوعات بعد.</EmptyState>
        ) : (
          topics.map((t) => (
            <div
              key={t.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card px-3 py-1.5"
            >
              <span className="truncate font-semibold">{t.name}</span>
              {canChange(t.created_by) && (
                <ConfirmDelete name={t.name} onConfirm={() => remove.mutate(t.id)} />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
