import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { EmptyState, PageContainer } from "@/components/PageStates";
import { Button } from "@/components/ui/button";
import { useGroupUnread } from "@/hooks/use-group-unread";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/groups/")({
  head: () => ({
    meta: [{ title: "القراءة الجماعية — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: GroupsPage,
});

function GroupsPage() {
  const queryClient = useQueryClient();
  const unread = useGroupUnread();
  const groups = useQuery({
    queryKey: ["groups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reading_groups")
        .select("id,name,content:contents(title)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const invites = useQuery({
    queryKey: ["group-invitations"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_group_invitations");
      if (error) throw error;
      return data;
    },
  });

  const accept = useMutation({
    mutationFn: async (group: string) => {
      const { error } = await supabase.rpc("accept_group_invitation", { _group: group });
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
      void queryClient.invalidateQueries({ queryKey: ["group-invitations"] });
      toast.success("انضممت إلى المجموعة");
    },
    onError: () => toast.error("تعذر قبول الدعوة"),
  });

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">القراءة الجماعية</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        اقرأ كتابًا مع أصدقائك، وتابعوا التقدم وتبادلوا التعليقات. لبدء مجموعة افتح أي محتوى واضغط
        «قراءة جماعية».
      </p>

      {invites.data && invites.data.length > 0 && (
        <section className="mt-6 space-y-2">
          <h2 className="font-bold">دعوات لك</h2>
          {invites.data.map((i) => (
            <div
              key={i.group_id}
              className="flex items-center justify-between gap-2 rounded-lg border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{i.group_name}</p>
                <p className="truncate text-xs text-muted-foreground">{i.content_title}</p>
              </div>
              <Button
                size="sm"
                disabled={accept.isPending}
                onClick={() => accept.mutate(i.group_id)}
              >
                قبول
              </Button>
            </div>
          ))}
        </section>
      )}

      <section className="mt-6 space-y-2">
        {groups.isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : groups.isError ? (
          <EmptyState>تعذر تحميل المجموعات. حدّث الصفحة وحاول مرة أخرى.</EmptyState>
        ) : groups.data.length === 0 ? (
          <EmptyState>لا توجد مجموعات قراءة بعد.</EmptyState>
        ) : (
          groups.data.map((g) => (
            <Link
              key={g.id}
              to="/groups/$id"
              params={{ id: g.id }}
              className="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
            >
              <p className="flex items-center justify-between gap-2 font-medium">
                {g.name}
                {(unread.byGroup[g.id] ?? 0) > 0 && (
                  <span className="rounded-full bg-[#25D366] px-2 text-xs font-bold text-white">
                    {unread.byGroup[g.id]}
                  </span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {(g.content as unknown as { title: string } | null)?.title}
              </p>
            </Link>
          ))
        )}
      </section>
    </PageContainer>
  );
}
