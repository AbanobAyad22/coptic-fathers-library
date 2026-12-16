import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/ConfirmDelete";
import { EmptyState } from "@/components/PageStates";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { MESSAGE_KIND_LABELS, isMessageKind } from "@/lib/contact";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  component: AdminMessages,
});

const KEY = ["admin", "messages"];

function AdminMessages() {
  const queryClient = useQueryClient();

  const {
    data: messages = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id,name,email,kind,body,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("messages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.success("تم حذف الرسالة");
    },
    onError: () => toast.error("تعذر الحذف."),
  });

  return (
    <div>
      <h2 className="text-lg font-bold">الرسائل ({messages.length})</h2>
      <div className="mt-4 flex flex-col gap-3">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : isError ? (
          <EmptyState>تعذر تحميل الرسائل. حدّث الصفحة وحاول مرة أخرى.</EmptyState>
        ) : messages.length === 0 ? (
          <EmptyState>لا توجد رسائل بعد.</EmptyState>
        ) : (
          messages.map((m) => (
            <article key={m.id} className="rounded-xl border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-bold">{m.name}</h3>
                    <Badge variant="secondary">
                      {isMessageKind(m.kind) ? MESSAGE_KIND_LABELS[m.kind] : m.kind}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <a href={`mailto:${m.email}`} dir="ltr" className="hover:text-gold">
                      {m.email}
                    </a>
                    <span> · {new Date(m.created_at).toLocaleString("ar-EG")}</span>
                  </p>
                </div>
                <ConfirmDelete name={`رسالة ${m.name}`} onConfirm={() => remove.mutate(m.id)} />
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
                {m.body}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
