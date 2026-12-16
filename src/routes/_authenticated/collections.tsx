import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ContentCard } from "@/components/ContentCard";
import { EmptyState, PageContainer } from "@/components/PageStates";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { CONTENT_ROW_SELECT, toItem, type ContentRow } from "@/lib/content-mapper";

export const Route = createFileRoute("/_authenticated/collections")({
  head: () => ({
    meta: [{ title: "مجموعاتي — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: CollectionsPage,
});

function CollectionsPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ["collections", user.id],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("collections")
        .select(`id,name,items:collection_items(content:contents(${CONTENT_ROW_SELECT}))`)
        .order("created_at");
      if (error) throw error;
      return rows.map((c) => ({
        id: c.id,
        name: c.name,
        items: c.items
          .map((i) => i.content as unknown as ContentRow | null)
          .filter((x): x is ContentRow => x !== null)
          .map(toItem),
      }));
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("collections").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      toast.success("حُذفت المجموعة");
    },
    onError: () => toast.error("تعذر حذف المجموعة"),
  });

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">مجموعاتي</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        نظّم ما تحب في قوائم، مثل «قراءات الصوم». أضف محتوى من صفحته بزر «إضافة لمجموعة».
      </p>
      <div className="mt-6 space-y-10">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : isError ? (
          <EmptyState>تعذر تحميل المجموعات. حدّث الصفحة وحاول مرة أخرى.</EmptyState>
        ) : data.length === 0 ? (
          <EmptyState>لا توجد مجموعات بعد.</EmptyState>
        ) : (
          data.map((c) => (
            <section key={c.id}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {c.name} <span className="text-sm text-muted-foreground">({c.items.length})</span>
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`حذف مجموعة ${c.name}`}
                  onClick={() => {
                    if (confirm(`حذف مجموعة «${c.name}»؟`)) remove.mutate(c.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              {c.items.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">المجموعة فارغة.</p>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {c.items.map((item) => (
                    <ContentCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          ))
        )}
      </div>
    </PageContainer>
  );
}
