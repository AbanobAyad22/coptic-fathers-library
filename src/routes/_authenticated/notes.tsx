import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, PageContainer } from "@/components/PageStates";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/notes")({
  head: () => ({
    meta: [{ title: "ملاحظاتي — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: NotesPage,
});

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

function NotesPage() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("user_notes")
        .select("id,quote,note,created_at,content:contents(id,title)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return rows;
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["notes"] }),
    onError: () => toast.error("تعذر الحذف"),
  });

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">ملاحظاتي</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        اقتباساتك وملاحظاتك الخاصة، لا يراها أحد غيرك. أضفها من صفحة أي محتوى بزر «حفظ ملاحظة».
      </p>
      <div className="mt-6 space-y-3">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : isError ? (
          <EmptyState>تعذر تحميل الملاحظات. حدّث الصفحة وحاول مرة أخرى.</EmptyState>
        ) : data.length === 0 ? (
          <EmptyState>لا توجد ملاحظات بعد.</EmptyState>
        ) : (
          data.map((n) => {
            const content = n.content as unknown as { id: string; title: string } | null;
            return (
              <article key={n.id} className="rounded-lg border bg-card p-4 text-sm">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  {content ? (
                    <Link
                      to="/content/$id"
                      params={{ id: content.id }}
                      className="truncate font-bold text-foreground hover:text-gold"
                    >
                      {content.title}
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="flex shrink-0 items-center gap-2">
                    {dateFmt.format(new Date(n.created_at))}
                    <button
                      aria-label="حذف"
                      onClick={() => remove.mutate(n.id)}
                      className="hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </div>
                {n.quote && (
                  <blockquote className="my-2 border-s-4 border-gold ps-3 font-serif leading-loose">
                    {n.quote}
                  </blockquote>
                )}
                {n.note && <p className="whitespace-pre-wrap">{n.note}</p>}
              </article>
            );
          })
        )}
      </div>
    </PageContainer>
  );
}
